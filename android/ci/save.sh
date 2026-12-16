#!/usr/bin/env bash
# Native save / share check (run inside reactivecircus/android-emulator-runner, see .github/workflows/android.yml).
# Drives the debug-only hook window.__pqTest (src/platform/testHook.ts) over the WebView's DevTools socket, then reads the result from the
# phone's side: MediaStore (names, sizes, folder), the stored bytes (sha256 against the page's), the share sheet, the cache cleanup.
# Usage: android/ci/save.sh path/to/app-debug.apk [output-dir] [api-level]
set -u
APK=${1:?apk path}
OUT=${2:-save-out}
API=${3:-34}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
mkdir -p "$OUT"
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }
note() { echo "note: $*"; }

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
# Android 9 and older ask for storage at the first save, and nobody can tap the dialog here: grant it up front.
# Android 10+ gets nothing: a save that works there proves no permission is needed.
if [ "$API" -lt 29 ]; then adb shell pm grant "$PKG" android.permission.WRITE_EXTERNAL_STORAGE || fail "pm grant"; fi

# ---- helpers ----
launch() {
  adb logcat -c
  adb shell am start -W -n "$PKG/.MainActivity" > /dev/null || { echo "FAIL: launch"; exit 1; }
  for _ in $(seq 1 60); do
    adb logcat -d | grep -q '\[postique\] home ready' && return 0
    adb shell pidof "$PKG" > /dev/null || break
    sleep 2
  done
  fail "Home did not render"
  return 1
}
# Forwards the WebView's DevTools socket (it carries the app's pid) and runs one expression.
cdp() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" > /dev/null || return 1
  node "$HERE/cdp.mjs" "$PORT" "$@"
}
# Total memory (MB) of the app and its WebView processes, from `dumpsys meminfo`.
app_pss_mb() {
  adb shell dumpsys meminfo | tr -d '\r' | awk '
    /^Total PSS by process:/ { f = 1; next }
    f && /^$/ { exit }
    f && /postique|sandboxed_process|webview/ { v = $1; gsub(/[^0-9]/, "", v); t += v }
    END { printf "%d", t / 1024 }'
}
start_sampler() {
  : > "$OUT/mem.txt"
  ( while true; do app_pss_mb >> "$OUT/mem.txt"; echo >> "$OUT/mem.txt"; sleep 1; done ) &
  SAMPLER=$!
}
stop_sampler() { kill "$SAMPLER" 2> /dev/null; wait "$SAMPLER" 2> /dev/null; sort -n "$OUT/mem.txt" | grep -E '^[0-9]+$' | tail -1; }
# One MediaStore row for a file name: prints "size path" (the folder column differs before Android 10).
media_row() { # $1 images|video  $2 display name
  local proj="_id:_display_name:_size:relative_path"
  [ "$API" -lt 29 ] && proj="_id:_display_name:_size:_data"
  adb shell "content query --uri content://media/external/$1/media --projection $proj --where \"_display_name='$2'\"" | tr -d '\r' | grep '^Row' | head -1
}
field() { sed -n "s/.*[ ,]$2=\([^,]*\).*/\1/p" <<< "$1" | head -1; } # $1 row, $2 column
# Waits (the Android 9 media scan is asynchronous) until the row for a file exists.
wait_row() {
  local row=""
  for _ in $(seq 1 30); do row=$(media_row "$1" "$2"); [ -n "$row" ] && break; sleep 1; done
  echo "$row"
}
# Checks one file the page says it saved: it is in DCIM/Postique with the right size, and its bytes are the same.
check_file() { # $1 collection  $2 name  $3 size  $4 sha256 (the page's)
  local row size where sum
  row=$(wait_row "$1" "$2")
  if [ -z "$row" ]; then fail "$2 is not in MediaStore ($1)"; return; fi
  echo "  $row"
  size=$(field "$row" _size)
  where=$(field "$row" relative_path); [ -z "$where" ] && where=$(field "$row" _data)
  [ "$size" = "$3" ] && ok "$2: MediaStore size $size = $3" || fail "$2: MediaStore size '$size', expected $3"
  case "$where" in *DCIM/Postique*) ok "$2: in $where" ;; *) fail "$2: not in DCIM/Postique ('$where')" ;; esac
  sum=$(adb exec-out "cat '/sdcard/DCIM/Postique/$2'" | sha256sum | cut -d' ' -f1)
  [ "$sum" = "$4" ] && ok "$2: sha256 of the gallery copy matches the page's" || fail "$2: sha256 differs (phone $sum, page $4)"
}
cache_batches() { adb shell "run-as $PKG ls cache/out 2>/dev/null" | tr -d '\r' | grep -c . ; }

# ---- merged manifest, as installed ----
perms=$(adb shell dumpsys package "$PKG" | tr -d '\r' | sed -n '/requested permissions:/,/install permissions:/p')
echo "$perms" > "$OUT/permissions.txt"
# Android 9 and older add READ_EXTERNAL_STORAGE by themselves to any app that asks to write storage; it is not in our manifest (the apk job checks that with aapt2).
banned='READ_MEDIA|READ_EXTERNAL_STORAGE|MANAGE_EXTERNAL_STORAGE'
[ "$API" -lt 29 ] && banned='READ_MEDIA|MANAGE_EXTERNAL_STORAGE'
if grep -qE "$banned" <<< "$perms"; then fail "a media read permission is requested"; else ok "no READ_MEDIA_* permission requested"; fi

launch || { adb logcat -d > "$OUT/logcat.txt"; exit 1; }
ready=0
for _ in $(seq 1 60); do
  [ "$(cdp 'typeof window.__pqTest' 2> /dev/null)" = '"object"' ] && { ready=1; break; }
  sleep 1
done
[ "$ready" = 1 ] && ok "test hook present (debug build)" || { fail "window.__pqTest is missing"; adb logcat -d > "$OUT/logcat.txt"; exit 1; }
pid0=$(adb shell pidof "$PKG" | tr -d '\r')
mem0=$(app_pss_mb)

# ---- AC3: a 20 MB video ----
echo "== save 20 MB video =="
start_sampler
res=$(cdp '__pqTest.saveVideo(20)' --await --timeout 420)
peak=$(stop_sampler)
echo "$res" > "$OUT/save-video.json"
echo "$res" | jq -c '{result, ms, peakJsHeap}'
[ "$(jq -r .result <<< "$res")" = saved ] && ok "video saved" || fail "video save result: $(jq -r .result <<< "$res")"
check_file video "$(jq -r '.files[0].name' <<< "$res")" "$(jq -r '.files[0].size' <<< "$res")" "$(jq -r '.files[0].sha256' <<< "$res")"
note "memory: app + WebView before ${mem0} MB, peak during the 20 MB save ${peak} MB; JS heap peak $(jq -r '.peakJsHeap / 1048576 | floor' <<< "$res") MB"
echo "memory_before_mb=$mem0 peak_mb=$peak js_heap_peak_bytes=$(jq -r .peakJsHeap <<< "$res") ram=2GB-emulator api=$API" > "$OUT/memory.txt"
[ "$(cache_batches)" = 0 ] && ok "cache/out is empty after the save" || fail "cache/out still holds files after the save"
[ "$(adb shell pidof "$PKG" | tr -d '\r')" = "$pid0" ] && ok "app process survived (pid $pid0)" || fail "app process changed or died during the save"

# ---- AC1: images ----
echo "== save images =="
res=$(cdp '__pqTest.saveImages()' --await --timeout 120)
echo "$res" > "$OUT/save-images.json"
[ "$(jq -r .result <<< "$res")" = saved ] && ok "images saved" || fail "image save result: $(jq -r .result <<< "$res")"
for i in 0 1; do check_file images "$(jq -r ".files[$i].name" <<< "$res")" "$(jq -r ".files[$i].size" <<< "$res")" "$(jq -r ".files[$i].sha256" <<< "$res")"; done

# ---- a save that fails on its 3rd file leaves nothing behind ----
echo "== save fails halfway =="
res=$(cdp '__pqTest.saveRollback()' --await --timeout 120)
echo "$res" > "$OUT/save-rollback.json"
[ "$(jq -r .result <<< "$res")" = failed ] && ok "the save reported 'failed'" || fail "rollback save result: $(jq -r .result <<< "$res")"
for i in 0 1; do
  n=$(jq -r ".names[$i]" <<< "$res")
  [ -z "$(media_row images "$n")" ] && ok "$n was removed again (no row in MediaStore)" || fail "$n is still in MediaStore after the failed save"
done
[ "$(cache_batches)" = 0 ] && ok "cache/out is empty after the failed save" || fail "cache/out still holds files after the failed save"

# ---- AC7: the share sheet with 3 files ----
echo "== share 3 files =="
cdp '__pqTest.share3() && 1' > /dev/null || fail "could not start share3"
chooser=0
for _ in $(seq 1 30); do
  if adb shell dumpsys activity activities | tr -d '\r' | grep -iE 'topResumedActivity|mResumedActivity|ResumedActivity' | grep -qi chooser; then chooser=1; break; fi
  sleep 1
done
adb exec-out screencap -p > "$OUT/share-sheet.png"
adb shell dumpsys activity activities > "$OUT/share-activities.txt"
[ "$chooser" = 1 ] && ok "the share sheet (ChooserActivity) is on top" || fail "no ChooserActivity on top after Share(3 files)"
uris=$(grep -o "$PKG.fileprovider/out/[^ ,}\"]*" "$OUT/share-activities.txt" | sort -u | wc -l)
note "$uris distinct cache URIs visible in the chooser's intent (3 expected where the dump shows them)"
# Dismiss the sheet: the page must be told 'cancelled' (the discard prompt stays), never 'shared'.
adb shell input keyevent KEYCODE_BACK
sleep 4
if adb logcat -d -s Capacitor/Console:I | grep 'share3 end' | grep -q cancelled; then ok "dismissing the share sheet reports 'cancelled'"; else fail "dismissing the share sheet did not report 'cancelled'"; adb logcat -d -s Capacitor/Console:I | grep 'share3' | tail -3; fi

# ---- AC6: old export batches are removed at the next start, fresh ones stay ----
echo "== cleanup at start =="
now=$(adb shell date +%s | tr -d '\r')
adb shell "run-as $PKG sh -c 'mkdir -p cache/out/1000-old cache/out/$((now - 7200))000-2h cache/out/${now}000-fresh && echo x > cache/out/1000-old/a.jpg && echo x > cache/out/$((now - 7200))000-2h/a.jpg && echo x > cache/out/${now}000-fresh/a.jpg'"
adb shell am force-stop "$PKG"
# The emulator's Google Play services restart now and then and take the app down with them (their font provider; logcat says "Killing ... depends on
# provider com.google.android.gms"). That is not the app: start it once more, and say so.
before=$status
launch || { status=$before; echo "note: the system stopped the app (emulator Play services restart); starting it again"; launch; }
# The cleanup runs a moment after the page starts (a lazy chunk, then a few bridge calls): wait for it, up to 40 s.
for _ in $(seq 1 40); do
  left=$(adb shell "run-as $PKG ls cache/out" | tr -d '\r')
  grep -q -- '-old' <<< "$left" || grep -q -- '-2h' <<< "$left" || break
  sleep 1
done
echo "$left" > "$OUT/cache-after-restart.txt"
grep -q -- '-old' <<< "$left" && fail "an old batch (year 1970) survived the restart" || ok "the old batch is gone after a restart"
grep -q -- '-2h' <<< "$left" && fail "a 2 hour old batch survived the restart" || ok "the 2 hour old batch is gone after a restart"
grep -q -- '-fresh' <<< "$left" && ok "a fresh batch is kept" || fail "a fresh batch was deleted"

adb logcat -d > "$OUT/logcat.txt"
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG" || grep "ANR in $PKG" "$OUT/logcat.txt"; then fail "crash or ANR in logcat"; fi
grep -E 'Capacitor/Console.*(\[pqTest\]|postique\] (save|share) failed)' "$OUT/logcat.txt" | cut -c1-300 | head -20
[ "$status" = 0 ] && echo "PASS: native save and share (API $API)"
exit $status
