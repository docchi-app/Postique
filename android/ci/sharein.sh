#!/usr/bin/env bash
# ShareKit on an emulator: Share -> Postique (in) and send-to-app (out). NATIVE_API 4, docs/team/features/creator-r1.md "N".
# Run inside reactivecircus/android-emulator-runner through android/ci/emu-run.sh (see .github/workflows/android.yml, job `sharein`), with the PQ_TEST build
# (its hook window.__pqTest.shareKitSend stages photos and calls ShareKit.shareTo) and the fixtures from `python3 android/ci/sharein.py make <dir>`.
# Usage: android/ci/sharein.sh path/to/app-debug.apk [output-dir] [fixture-dir]
#
# The sender here is the `am` shell, so a photo is handed over as a file: URI under the app's own cache (the grant mechanics are not exercised: real
# senders give content:// URIs plus a grant; that part is the S24 pass). SEND_MULTIPLE with ClipData, which `am` cannot build, is driven by the app's own
# outbound code: shareKitSend(<this app's package>, n) sends a real ACTION_SEND_MULTIPLE + ClipData to the share-in alias.
#   AC-N1  flag off: Postique is in no share sheet and the alias cannot be started; flag on: it is listed.
#   AC-N2  one photo cold and warm; HEIC -> JPEG; EXIF turned upright; 2048 px long side; a small photo is not scaled up; 3 and 11 photos (max 10 + `over`);
#          a video is not copied (`videos`, no files).
#   AC-N3  getPending is the source of truth (records survive the page reloading and the process dying, no duplicate after a restore); ack removes the files;
#          a copy that died with its process comes back as `failed`; the WebView can read the photo through convertFileSrc.
#   AC-N4  installed() answers and does not crash; shareTo with a package the phone lacks ends in the system chooser; with the app's own package it is a direct send.
set -u
APK=${1:?apk path}
OUT=${2:-sharein-out}
FIX=${3:-sharein-fix}
PKG=app.postique
ALIAS=$PKG/.ShareInAlias
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
CACHE=/data/user/0/$PKG/cache
mkdir -p "$OUT"
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }

# ---- helpers ----
launch() { # a cold start (the process is stopped first), then wait for Home
  adb shell am force-stop "$PKG"; sleep 1
  adb logcat -c
  adb shell am start -W -n "$PKG/.MainActivity" > /dev/null || { echo "FAIL: launch"; exit 1; }
  wait_home
}
wait_home() {
  for _ in $(seq 1 60); do
    adb logcat -d | grep -q '\[postique\] home ready' && return 0
    adb shell pidof "$PKG" > /dev/null || break
    sleep 2
  done
  fail "Home did not render"
  return 1
}
# Home, then wait until Android counts the app as a background process (oom_score_adj 500 or more: what `am kill` asks for; below that it does nothing).
# Not a fixed wait: on this emulator the app's main thread can stand still for seconds while it draws, and only then does it pause and stop (2.5 s in run
# 51687572331, up to 11.7 s in earlier runs). An app that is not in the background after 30 s is a failure.
to_background() {
  local pid adj=
  adb shell input keyevent KEYCODE_HOME
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  [ -n "$pid" ] || { fail "the app is not running, so it cannot go to the background"; return 1; }
  for _ in $(seq 1 60); do
    adj=$(adb shell cat "/proc/$pid/oom_score_adj" 2> /dev/null | tr -d '\r')
    [[ "$adj" =~ ^[0-9]+$ ]] && [ "$adj" -ge 500 ] && return 0
    sleep 0.5
  done
  fail "30 s after Home the app is not in the background (oom_score_adj '$adj')"
  return 1
}
cdp() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" > /dev/null || return 1
  node "$HERE/cdp.mjs" "$PORT" "$@"
}
js_ready() { # the page has loaded ShareKit (a lazy chunk) and the test hook
  for _ in $(seq 1 60); do
    [ "$(cdp "typeof window.__pqTest + typeof Capacitor.Plugins.ShareKit" 2> /dev/null)" = '"objectobject"' ] && return 0
    sleep 1
  done
  return 1
}
pending() { cdp 'Capacitor.Plugins.ShareKit.getPending()' --await --timeout 30; } # { items: [...] }
# Every record in cache/in, read from the phone's side (the plugin's own files, not through the page).
records() { adb exec-out "run-as $PKG sh -c 'cat cache/in/*.json 2>/dev/null'" | jq -s '.'; }
in_files() { adb shell "run-as $PKG ls cache/in" 2> /dev/null | tr -d '\r' | grep -c . ; }
# Waits (up to $3 s) until at least $1 records are in state $2; prints the records.
wait_records() {
  local r
  for _ in $(seq 1 "$3"); do
    r=$(records)
    [ "$(jq "[.[] | select(.state == \"$2\")] | length" <<< "$r")" -ge "$1" ] && { echo "$r"; return 0; }
    sleep 1
  done
  echo "$r"
  return 1
}
ack_all() { cdp 'Capacitor.Plugins.ShareKit.getPending().then((p) => Capacitor.Plugins.ShareKit.ack({ ids: p.items.map((i) => i.id) }))' --await > /dev/null; }
put_file() { # $1 local file, $2 folder under the app's cache: where a file: URI can be read without any grant
  local n; n=$(basename "$1")
  adb push "$1" /data/local/tmp/ > /dev/null && adb shell "chmod 644 /data/local/tmp/$n && run-as $PKG sh -c 'mkdir -p cache/$2 && cp /data/local/tmp/$n cache/$2/$n'"
}
put_fixture() { put_file "$FIX/$1" fix; }
send() { # $1 fixture name, $2 mime type: a SEND to the share-in alias, as another app would do
  adb shell am start -W -n "$ALIAS" -a android.intent.action.SEND -t "$2" --eu android.intent.extra.STREAM "file://$CACHE/fix/$1" > /dev/null
}
# What the share sheet would list for an action and a type (`cmd package query-activities`; API 34 has no query-intent-activities). A broken command must
# never read as "nothing listed": it prints a QUERY-BROKEN line that no assertion can match, and the positive control below fails on it.
sharers() {
  local o
  o=$(adb shell cmd package query-activities --brief -a "android.intent.action.${1:-SEND}" -t "${2:-image/jpeg}" 2>&1 | tr -d '\r')
  case "$o" in *"Unknown command"*|*Exception*|*Error*) echo "QUERY-BROKEN: $o" ;; *) echo "$o" ;; esac
}
# Pulls the first photo of the oldest record and checks it with sharein.py (Pillow). $1 kind
check_photo() {
  local name msg
  name=$(records | jq -r '.[0].files[0].name')
  adb exec-out "run-as $PKG cat cache/in/$name" > "$OUT/$1.jpg"
  if msg=$(python3 "$HERE/sharein.py" check "$OUT/$1.jpg" "$1" 2>&1); then ok "${msg#ok: }"; else fail "$msg"; fi
}

put_fixture rot.jpg; put_fixture heic.heic; put_fixture small.jpg; put_fixture clip.mp4

# ---- AC-N1: flag off (the default) ----
launch || { adb logcat -d > "$OUT/logcat.txt"; exit 1; }
# Control: the query command works on this emulator (it lists the launcher entry). Without this, "not listed" below could be a broken command.
adb shell cmd package query-activities --brief -a android.intent.action.MAIN -c android.intent.category.LAUNCHER 2>&1 | tr -d '\r' > "$OUT/launchers.txt"
grep -q "$PKG" "$OUT/launchers.txt" && ok "control: query-activities lists Postique's launcher entry" || { fail "control: query-activities does not work here: $(head -c 200 "$OUT/launchers.txt")"; }
sleep 5 # syncShareIn runs a moment after the page starts
sharers > "$OUT/sharers-flag-off.txt"
grep -q "$PKG" "$OUT/sharers-flag-off.txt" && fail "flag off: Postique is listed for SEND image/jpeg" || ok "flag off: Postique is in no share sheet"
if adb shell am start -n "$ALIAS" 2>&1 | tr -d '\r' | grep -qiE 'Error|does not exist|Exception'; then ok "flag off: the share-in alias cannot be started"; else fail "flag off: the alias started"; fi
[ "$(in_files)" = 0 ] && ok "flag off: nothing in cache/in" || fail "flag off: cache/in has files"
# A SEND named straight at MainActivity (it is exported: it is the launcher entry) is ignored, whatever the flag says: share-in comes through the alias only.
direct_main() { adb shell am start -W -n "$PKG/.MainActivity" -a android.intent.action.SEND -t image/jpeg --eu android.intent.extra.STREAM "file://$CACHE/fix/small.jpg" > /dev/null; sleep 8; }
direct_main
[ "$(in_files)" = 0 ] && ok "flag off: a SEND sent straight to MainActivity makes no intake" || fail "flag off: a SEND to MainActivity made a batch"
adb shell pidof "$PKG" > /dev/null && ok "flag off: the app is fine after it" || fail "flag off: the app died on a direct SEND"

# ---- AC-N1: flag on ----
js_ready || { fail "window.__pqTest / ShareKit missing"; adb logcat -d > "$OUT/logcat.txt"; exit 1; }
# The test build keeps failed/video shares on disk (pq.test.holdShareAcks): the page would otherwise show its notice and ack them at once, and the records
# this script reads from the plugin's side would be gone before it looks. The page's own acking stays covered by qa/creator-share.mjs.
cdp "localStorage.setItem('postique.dev.creator', '1'); localStorage.setItem('pq.test.holdShareAcks', '1')" > /dev/null
# The WebView writes localStorage to disk a little later: go to the background and wait before the cold start, or the flag is lost (it was, in run 50495094285).
adb shell input keyevent KEYCODE_HOME; sleep 8
launch || exit 1
js_ready || { fail "page not ready after the flag"; exit 1; }
[ "$(cdp "localStorage.getItem('postique.dev.creator')")" = '"1"' ] && ok "the Creator flag survived the restart" || { fail "the Creator flag was lost (localStorage not flushed)"; exit 1; }
listed=0
for _ in $(seq 1 30); do sharers > "$OUT/sharers-flag-on.txt"; grep -q "$PKG" "$OUT/sharers-flag-on.txt" && { listed=1; break; }; sleep 1; done
[ "$listed" = 1 ] && ok "flag on: Postique is listed for SEND image/jpeg" || fail "flag on: Postique is not listed"
sharers SEND_MULTIPLE | grep -q "$PKG" && ok "flag on: listed for SEND_MULTIPLE too" || fail "flag on: not listed for SEND_MULTIPLE"
sharers SEND video/mp4 | grep -q "$PKG" && fail "flag on: listed for video (photos only in R1)" || ok "flag on: not listed for video"

direct_main
[ "$(in_files)" = 0 ] && ok "flag on: a SEND sent straight to MainActivity is still ignored (only the alias takes shares)" || fail "flag on: a SEND to MainActivity made a batch"

# ---- AC-N4: installed() and the chooser fallback ----
inst=$(cdp 'Capacitor.Plugins.ShareKit.installed()' --await)
echo "$inst" > "$OUT/installed.json"
[ "$(jq -r 'keys | join(",")' <<< "$inst")" = "ig,wa,wab" ] && ok "installed() answers: $inst" || fail "installed() answered: $inst"
adb logcat -c
r=$(cdp "__pqTest.shareKitSend('com.whatsapp', 1)" --await --timeout 60)
[ "$(jq -r .via <<< "$r")" = chooser ] && ok "a package the phone lacks ends in the system chooser" || fail "shareTo(com.whatsapp) via: $r"
chooser=0
for _ in $(seq 1 20); do
  adb shell dumpsys activity activities | tr -d '\r' | grep -iE 'topResumedActivity|mResumedActivity|ResumedActivity' | grep -qi chooser && { chooser=1; break; }
  sleep 1
done
[ "$chooser" = 1 ] && ok "ChooserActivity is on top" || fail "no ChooserActivity on top"
adb shell input keyevent KEYCODE_BACK; sleep 2

# ---- AC-N2/N3: one photo, cold ----
echo "== one photo, cold =="
adb shell am force-stop "$PKG"; sleep 1; adb logcat -c
send rot.jpg image/jpeg || fail "am start (cold) failed"
wait_home
recs=$(wait_records 1 ready 60) || fail "cold share: no ready record: $recs"
echo "$recs" > "$OUT/cold.json"
[ "$(jq length <<< "$recs")" = 1 ] && ok "cold share: exactly one batch" || fail "cold share: $(jq length <<< "$recs") batches"
check_photo rot
js_ready || fail "page not ready"
p=$(pending)
[ "$(jq '.items | length' <<< "$p")" = 1 ] && ok "getPending (page side) lists the batch" || fail "getPending: $p"
ok_read=$(cdp "(async () => { const f = (await Capacitor.Plugins.ShareKit.getPending()).items[0].files[0]; const r = await fetch(Capacitor.convertFileSrc('file://' + f.path)); return (await r.blob()).size === f.bytes; })()" --await)
[ "$ok_read" = true ] && ok "the WebView reads the photo through convertFileSrc, same byte count" || fail "fetch(convertFileSrc) did not return the photo ($ok_read)"
adb shell input keyevent KEYCODE_HOME; sleep 1
adb shell am start -W -n "$PKG/.MainActivity" > /dev/null; sleep 2
[ "$(jq '.items | length' <<< "$(pending)")" = 1 ] && ok "the batch is still listed after the app came back (never delivered twice)" || fail "batch count changed after resume"
ack_all
sleep 1
[ "$(in_files)" = 0 ] && ok "ack removed the record and the photo" || fail "cache/in not empty after ack: $(adb shell "run-as $PKG ls cache/in" | tr -d '\r' | tr '\n' ' ')"

# ---- AC-N2: HEIC, cold ----
echo "== HEIC =="
adb shell am force-stop "$PKG"; sleep 1; adb logcat -c
send heic.heic image/heic || fail "am start (heic) failed"
wait_home
recs=$(wait_records 1 ready 60) || fail "HEIC: no ready record: $recs"
check_photo heic
js_ready && ack_all

# ---- AC-N2: warm, and a small photo stays small ----
echo "== warm =="
launch || exit 1
js_ready || fail "page not ready"
adb shell input keyevent KEYCODE_HOME; sleep 1
send small.jpg image/jpeg || fail "am start (warm) failed"
recs=$(wait_records 1 ready 60) || fail "warm share: no ready record: $recs"
[ "$(jq length <<< "$recs")" = 1 ] && ok "warm share: one batch" || fail "warm share: $(jq length <<< "$recs") batches"
check_photo small
js_ready && ack_all

# ---- AC-N3: process death with a batch waiting: no duplicate, no crash ----
echo "== process death =="
launch || exit 1
js_ready || fail "page not ready"
adb shell input keyevent KEYCODE_HOME; sleep 1
send rot.jpg image/jpeg || fail "am start (death) failed"
wait_records 1 ready 60 > /dev/null || fail "no ready record before the kill"
to_background
adb shell am kill "$PKG"; sleep 2
if adb shell pidof "$PKG" > /dev/null; then fail "am kill did not stop the app (it was not in the background?)"; else ok "the process is gone (kill)"; fi
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" > /dev/null
wait_home
js_ready || fail "page not ready after the restore"
n=$(jq length <<< "$(records)")
[ "$n" = 1 ] && ok "after the process died and the app came back: still exactly one batch (no duplicate)" || fail "after the restore there are $n batches"
[ "$(jq '.items | length' <<< "$(pending)")" = 1 ] && ok "getPending still lists it" || fail "getPending after the restore: $(pending)"
adb shell pidof "$PKG" > /dev/null && ok "the app is running (no crash)" || fail "the app is not running"
ack_all

# ---- AC-N3: a share that was taken and acknowledged is not taken again when the old intent comes back ----
echo "== restore after ack =="
launch || exit 1
js_ready || fail "page not ready"
adb shell input keyevent KEYCODE_HOME; sleep 1
send rot.jpg image/jpeg || fail "am start (restore) failed"
wait_records 1 ready 60 > /dev/null || fail "no ready record before the ack"
ack_all
sleep 1
to_background
adb shell am kill "$PKG"; sleep 2
adb shell pidof "$PKG" > /dev/null && fail "am kill did not stop the app" || ok "the process is gone after an acknowledged share"
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" > /dev/null # the system re-creates the task: the activity gets its original SEND intent back
wait_home
sleep 4
[ "$(jq length <<< "$(records)")" = 0 ] && ok "restored after ack: no new batch from the old intent" || fail "the old SEND intent made a second batch after the restore"
to_background
adb shell am kill "$PKG"; sleep 2
adb logcat -c
# What the recents list does: the same share intent again, carrying FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY (0x00100000).
adb shell am start -W -n "$ALIAS" -a android.intent.action.SEND -t image/jpeg --eu android.intent.extra.STREAM "file://$CACHE/fix/rot.jpg" -f 0x00100000 > /dev/null
# No wait for "home ready" here: `am kill` is a polite kill and may leave the process alive (then this is a warm start, which logs no "home ready" line).
# Either way the share must be ignored and the app must not crash.
sleep 8
adb shell pidof "$PKG" > /dev/null && ok "from history: the app is running (no crash)" || fail "from history: the app is not running"
[ "$(jq length <<< "$(records)")" = 0 ] && ok "from history: no new batch" || fail "a SEND relaunched from history made a batch"
js_ready || fail "page not ready"

# A copy that died with its process: a `copying` record nobody is working on becomes `failed` (and is gone after ack).
now=$(date +%s)
printf '{"id":"dead1","at":%s000,"state":"copying","key":"zz:1","videos":0,"over":0,"failed":0,"files":[]}' "$now" > "$OUT/dead1.json"
put_file "$OUT/dead1.json" in
st=$(jq -r '.items[] | select(.id == "dead1") | .state' <<< "$(pending)")
[ "$st" = failed ] && ok "a copy that died with its process is reported as failed" || fail "orphaned copying record shows as '$st'"
ack_all

# ---- AC-N5: a video is not taken ----
echo "== video =="
send clip.mp4 image/jpeg || fail "am start (video) failed"
recs=$(wait_records 1 failed 60) || fail "video: no failed record: $recs"
[ "$(jq -r '.[0].videos' <<< "$recs")" = 1 ] && [ "$(jq -r '.[0].files | length' <<< "$recs")" = 0 ] && ok "a video: no photo copied, videos = 1 (the page shows a notice)" || fail "video record: $recs"
ack_all

# ---- a content:// URI of Postique's OWN FileProvider, named by another app, is refused (our uid could read it, the sender could not) ----
echo "== own provider refused =="
adb shell "run-as $PKG sh -c 'mkdir -p cache/out/t && cp cache/fix/small.jpg cache/out/t/y.jpg'"
adb shell am start -W -n "$ALIAS" -a android.intent.action.SEND -t image/jpeg --eu android.intent.extra.STREAM "content://$PKG.fileprovider/out/t/y.jpg" > /dev/null
sleep 6
[ "$(jq length <<< "$(records)")" = 0 ] && ok "a SEND naming Postique's own FileProvider makes no batch" || fail "Postique read its own FileProvider URI for another app"
adb shell "run-as $PKG rm -rf cache/out/t"

# ---- AC-N2: 3 and 11 photos in one SEND_MULTIPLE (ClipData), sent by the app's own outbound code ----
echo "== several photos =="
js_ready || { launch && js_ready; } || fail "page not ready"
r=$(cdp "__pqTest.shareKitSend('$PKG', 3)" --await --timeout 90)
[ "$(jq -r .via <<< "$r")" = package ] && ok "shareTo(own package) is a direct send" || fail "shareTo(own package): $r"
recs=$(wait_records 1 ready 60) || fail "3 photos: no ready record: $recs"
[ "$(jq -r '.[0].files | length' <<< "$recs")" = 3 ] && ok "SEND_MULTIPLE with ClipData: 3 photos taken" || fail "3 photos sent, record has $(jq -r '.[0].files | length' <<< "$recs")"
ack_all
cdp "__pqTest.shareKitSend('$PKG', 11)" --await --timeout 120 > /dev/null
recs=$(wait_records 1 ready 90) || fail "11 photos: no ready record: $recs"
[ "$(jq -r '.[0].files | length' <<< "$recs")" = 10 ] && [ "$(jq -r '.[0].over' <<< "$recs")" = 1 ] && ok "11 photos: the first 10 kept, over = 1" || fail "11 photos: $(jq -c '[.[0].files | length, .[0].over]' <<< "$recs")"
ack_all

# ---- AC-N3: at most 5 shares wait; a sixth pushes the oldest out as failed ----
echo "== pending cap =="
for _ in 1 2 3 4 5 6; do cdp "__pqTest.shareKitSend('$PKG', 1)" --await --timeout 60 > /dev/null; sleep 4; done
sleep 6
recs=$(records)
[ "$(jq '[.[] | select(.state == "ready")] | length' <<< "$recs")" = 5 ] && [ "$(jq '[.[] | select(.state == "failed")] | length' <<< "$recs")" = 1 ] && ok "6 shares without an ack: 5 ready, the oldest given up as failed" || fail "pending cap: $(jq -c '[.[].state]' <<< "$recs")"
ack_all

# ---- the end ----
adb logcat -d > "$OUT/logcat.txt"
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG" || grep "ANR in $PKG" "$OUT/logcat.txt"; then
  fail "crash or ANR in logcat"
  # What the system says about it (the reason, the load, which threads used the CPU): enough to tell our code from a starved emulator.
  grep -m1 -A22 "ANR in $PKG" "$OUT/logcat.txt" | cut -c1-220
  grep -m3 -E 'Skipped [0-9]+ frames|Davey!' "$OUT/logcat.txt" | cut -c1-200
  # What the main thread was waiting for (docs/team/features/return-freeze-handoff.md): the system's own thread dump, which needs no root.
  adb shell dumpsys dropbox --print data_app_anr > "$OUT/anr-traces.txt" 2>&1
  grep -m1 -A40 '"main" prio' "$OUT/anr-traces.txt" | cut -c1-200
fi
[ "$status" = 0 ] && echo "PASS: ShareKit (share in and out)"
exit $status
