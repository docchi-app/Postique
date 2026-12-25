#!/usr/bin/env bash
# B-042b: the slow path (rung B) on an emulator, run inside reactivecircus/android-emulator-runner (see .github/workflows/android.yml, job `transcode`) through
# android/ci/emu-run.sh. The emulator's WebView has no H.264 encoder it will use, which makes it the natural test bed: frames are encoded as VP8 into a WebM by
# WebCodecs, the VideoTranscode plugin (Media3 Transformer) turns that, with the song as WAV, into H.264 + AAC on the platform encoders, and the MP4 lands in
# DCIM/Postique through the gallery plugin as always. The page is driven over the WebView's DevTools socket (window.__pqTest, PQ_TEST build, src/platform/testHook.ts);
# every file is then read from the PHONE'S side (adb pull) and measured with ffprobe / ffmpeg (qa/audio-sync.mjs for the click-and-flash sync).
#   B2 feature detection  B3 order and the up-front promise  B5 sync + format + a 30 s Reel  B6 size, intermediates deleted  B7 faults and cancel
#   B8 no WebM on the app  B9b plugin forced unavailable  (B9a is the existing ota job's AC3: a bundle that needs a newer native API is not taken)
# Usage: android/ci/transcode.sh path/to/app-debug.apk [output-dir]
set -u
APK=${1:?apk path}
OUT=${2:-transcode-out}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../.." && pwd)
PORT=9222
mkdir -p "$OUT/pulled"
OUT=$(cd "$OUT" && pwd)
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }
note() { echo "note: $*"; }

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }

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
forward() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" > /dev/null
}
cdp() { forward || return 1; node "$HERE/cdp.mjs" "$PORT" "$@"; }
# cdp_call <hook function> <file holding its JSON argument> [cdp flags]: the argument (a song, megabytes) goes in through a file, never the command line.
cdp_call() {
  local fn=$1 argsfile=$2; shift 2
  { printf '__pqTest.%s(' "$fn"; cat "$argsfile"; printf ')'; } > "$OUT/expr.js"
  cdp "@$OUT/expr.js" "$@"
}
cache_files() { adb shell "run-as $PKG sh -c 'find cache/out -type f 2>/dev/null | wc -l'" | tr -d '\r '; }
# One MediaStore row for a video of ours by name: "size path".
video_row() { adb shell "content query --uri content://media/external/video/media --projection _id:_display_name:_size:relative_path --where \"_display_name='$1'\"" | tr -d '\r' | grep '^Row' | head -1; }
video_count() { adb shell "content query --uri content://media/external/video/media --projection _display_name --where \"_display_name LIKE 'pqslow-%'\"" | tr -d '\r' | grep -c '^Row'; }

# ffprobe checks of one MP4 (pulled from the phone): $1 file  $2 expected frames  $3 with audio (1/0)
check_mp4() {
  local f=$1 frames=$2 audio=$3 info n pts worst w h
  info=$(ffprobe -v error -of json -count_packets -show_entries stream=codec_type,codec_name,profile,width,height,nb_read_packets,sample_rate,channels,start_time,duration:stream_side_data=rotation "$f")
  echo "$info" > "$f.json"
  [ "$(jq -r '[.streams[]|select(.codec_type=="video")][0].codec_name' <<< "$info")" = h264 ] && ok "$(basename "$f"): H.264" || fail "$(basename "$f"): video codec $(jq -r '[.streams[]|select(.codec_type=="video")][0].codec_name' <<< "$info")"
  w=$(jq -r '[.streams[]|select(.codec_type=="video")][0].width' <<< "$info"); h=$(jq -r '[.streams[]|select(.codec_type=="video")][0].height' <<< "$info")
  rot=$(jq -r '[.streams[]|select(.codec_type=="video")][0].side_data_list[0].rotation // 0' <<< "$info")
  note "$(basename "$f"): picture ${w}x${h}, rotation ${rot}"
  { [ "$w" = 1080 ] && [ "$h" = 1920 ] && [ "$rot" = 0 ]; } && ok "$(basename "$f"): 1080x1920 portrait, no rotation flag" || note "$(basename "$f"): NOT plain 1080x1920 (the Transformer chose ${w}x${h} rotation ${rot}; reported, see the plugin's fallbacks)"
  n=$(jq -r '[.streams[]|select(.codec_type=="video")][0].nb_read_packets' <<< "$info")
  [ "$n" = "$frames" ] && ok "$(basename "$f"): $n frames (want $frames)" || fail "$(basename "$f"): $n frames, want $frames"
  # constant 33.3 ms steps: presentation times sorted, every step within 0.5 ms (qa/video.mjs's rule)
  worst=$(ffprobe -v error -select_streams v:0 -show_entries packet=pts_time -of csv=p=0 "$f" | sort -n | awk 'NR>1{d=($1-p)*1000-1000/30; if(d<0)d=-d; if(d>m)m=d} {p=$1} END{printf "%.3f", m}')
  awk "BEGIN{exit !($worst <= 0.5)}" && ok "$(basename "$f"): constant 33.3 ms steps (worst error $worst ms)" || fail "$(basename "$f"): PTS steps are not constant (worst error $worst ms)"
  if [ "$audio" = 1 ]; then
    [ "$(jq -r '[.streams[]|select(.codec_type=="audio")][0].codec_name' <<< "$info")" = aac ] && ok "$(basename "$f"): AAC" || fail "$(basename "$f"): no AAC track"
    [ "$(jq -r '[.streams[]|select(.codec_type=="audio")][0].profile' <<< "$info")" = LC ] && ok "$(basename "$f"): AAC-LC" || fail "$(basename "$f"): audio profile $(jq -r '[.streams[]|select(.codec_type=="audio")][0].profile' <<< "$info")"
    [ "$(jq -r '[.streams[]|select(.codec_type=="audio")][0].sample_rate' <<< "$info")" = 48000 ] && [ "$(jq -r '[.streams[]|select(.codec_type=="audio")][0].channels' <<< "$info")" = 2 ] && ok "$(basename "$f"): 48 kHz stereo" || fail "$(basename "$f"): audio is not 48 kHz stereo"
    local st; st=$(jq -r '[.streams[]|select(.codec_type=="audio")][0].start_time' <<< "$info")
    awk "BEGIN{exit !($st < 0.05 && $st > -0.05)}" && ok "$(basename "$f"): audio starts at $st s" || fail "$(basename "$f"): audio starts at $st s (want 0)"
  else
    [ "$(jq -r '[.streams[]|select(.codec_type=="audio")]|length' <<< "$info")" = 0 ] && ok "$(basename "$f"): no audio track (a silent save)" || fail "$(basename "$f"): has an audio track but should be silent"
  fi
}

# Total memory (MB) of the app and its WebView processes, from `dumpsys meminfo` (as save.sh does).
app_pss_mb() {
  adb shell dumpsys meminfo | tr -d '\r' | awk '
    /^Total PSS by process:/ { f = 1; next }
    f && /^$/ { exit }
    f && /postique|sandboxed_process|webview/ { v = $1; gsub(/[^0-9]/, "", v); t += v }
    END { printf "%d", t / 1024 }'
}
start_sampler() {
  : > "$OUT/mem.txt"
  ( while true; do app_pss_mb >> "$OUT/mem.txt"; echo >> "$OUT/mem.txt"; sleep 2; done ) &
  SAMPLER=$!
}
stop_sampler() { kill "$SAMPLER" 2> /dev/null; wait "$SAMPLER" 2> /dev/null; sort -n "$OUT/mem.txt" | grep -E '^[0-9]+$' | tail -1; }

# ---- start ----
launch || { adb logcat -d > "$OUT/logcat.txt"; exit 1; }
ready=0
for _ in $(seq 1 60); do
  [ "$(cdp 'typeof window.__pqTest' 2> /dev/null)" = '"object"' ] && { ready=1; break; }
  sleep 1
done
[ "$ready" = 1 ] && ok "test hook present" || { fail "window.__pqTest is missing"; adb logcat -d > "$OUT/logcat.txt"; exit 1; }
pid0=$(adb shell pidof "$PKG" | tr -d '\r')
echo "webview: $(adb shell dumpsys webviewupdate | tr -d '\r' | grep -m1 -i 'current webview package')" | tee "$OUT/webview.txt"
adb shell getprop ro.product.cpu.abi > "$OUT/abi.txt"

# ---- B2 + B3: what the phone can do, asked the way the Save sheet asks (the natural probe first, before anything is forced) ----
echo "== natural probe (no forcing) =="
res=$(cdp '__pqTest.slowState()' --await --timeout 120)
echo "$res" > "$OUT/slow-state-natural.json"
echo "$res" | jq -c '{h264Rung, saveWithMusic, format, plugin: .transcode.plugin, vp8: .transcode.vp8, encoders: [.transcode.encoders[]?|.name]}'
natural=$(jq -r .h264Rung <<< "$res")
if [ "$natural" = none ]; then
  ok "B3: this WebView has no H.264 rung, so rung B is taken NATURALLY: saveWithMusic=$(jq -r .saveWithMusic <<< "$res"), format $(jq -c .format <<< "$res")"
  [ "$(jq -r .saveWithMusic <<< "$res")" = true ] && [ "$(jq -r .format.ext <<< "$res")" = mp4 ] && ok "B3: the Save sheet promises music and names MP4 up front" || fail "B3: rung B available but the sheet would not promise music/MP4"
else
  note "B3: this emulator's WebView HAS an H.264 rung ($natural): rung B is forced below instead (the natural case is covered on desktop by qa/rungb.mjs)"
fi

# ---- force rung B (dev/test switch; the real probe stays what it was above) ----
cdp "__pqTest.forceRung('b')" --await --timeout 60 > "$OUT/force-b.json" || fail "forceRung(b)"
res=$(cdp '__pqTest.slowState()' --await --timeout 60)
[ "$(jq -r .saveWithMusic <<< "$res")" = true ] && ok "forced rung B: the sheet promises music" || fail "forced rung B: saveWithMusic $(jq -r .saveWithMusic <<< "$res")"
echo "$res" > "$OUT/slow-state-forced.json"
[ "$(jq -r .transcode.plugin <<< "$res")" = v1 ] && ok "B2: the plugin answers (transcodeVersion 1) and the page found it" || fail "B2: plugin not found by the page: $(jq -c .transcode <<< "$res")"
[ "$(jq '[.transcode.encoders[]?|select(.type=="video/avc")]|length' <<< "$res")" -ge 1 ] && [ "$(jq '[.transcode.encoders[]?|select(.type=="audio/mp4a-latm")]|length' <<< "$res")" -ge 1 ] && ok "B2: NativeInfo lists the H.264 and AAC encoders: $(jq -c '[.transcode.encoders[]|.name]' <<< "$res")" || fail "B2: no encoder list"

# ---- B5: sync and format, 10 s 128 BPM click track + flash (qa/audio-sync.mjs reads the file the page made, over CDP, and measures every beat) ----
forward
echo "== B5: 10 s click + flash through the slow path =="
SYNC="$OUT/sync"
SLOW_TOLERANCE=1 CDP="http://127.0.0.1:$PORT" CASES=wav-128-10 OUT="$SYNC" node "$ROOT/qa/audio-sync.mjs" 2>&1 | tee "$OUT/audio-sync-10s.txt"
[ "${PIPESTATUS[0]}" = 0 ] && ok "B5: every beat within one frame (33.3 ms), AAC-LC 48 kHz stereo, audio as long as the video (qa/audio-sync.mjs)" || fail "B5: qa/audio-sync.mjs failed on the slow path (see audio-sync-10s.txt)"
[ "$(jq -r '.cases[0].encoder' "$SYNC/results.json" 2> /dev/null)" = transcode ] && ok "B5: that file came from the transcode path" || fail "B5: the file did not come from the transcode path ($(jq -r '.cases[0].encoder' "$SYNC/results.json" 2> /dev/null))"

# ---- the same, saved to the gallery and read from the phone's side (B5 + B8): the pulled file is what the owner would have ----
echo "== B5: saved to the gallery, pulled from the phone =="
# qa/audio-sync.mjs writes the song. Without it every case below would send an empty song and "lose its music": a fault of this test, not of the app.
[ -s "$SYNC/song-128.wav" ] || { fail "no test song ($SYNC/song-128.wav): qa/audio-sync.mjs did not get that far, the cases with music cannot run"; exit 1; }
song=$(base64 -w0 "$SYNC/song-128.wav")
adb shell "run-as $PKG sh -c 'find cache/out -type f 2>/dev/null'" | tr -d '\r' > "$OUT/cache-before.txt"
printf '{"fileB64":"%s","start":4.5,"seconds":10,"bpm":128,"save":true}' "$song" > "$OUT/args-save.json"
# the arguments are big (a 6 MB song): they go in as a JS expression read from a file
cdp_call audioSync "$OUT/args-save.json" --await --timeout 900 > "$OUT/r.json" 2> "$OUT/r.err"
jq -c 'del(.b64)' "$OUT/r.json" > "$OUT/save-result.json" 2> /dev/null; cat "$OUT/save-result.json" "$OUT/r.err"
name=$(jq -r '.extra.files[0].name' "$OUT/r.json" 2> /dev/null)
if [ "$(jq -r '.extra.result' "$OUT/r.json" 2> /dev/null)" = saved ] && [ "$name" != null ]; then
  ok "saved to the gallery: $name"
  row=$(video_row "$name"); echo "  $row"
  mkdir -p "$OUT/pulled"
  adb exec-out "cat '/sdcard/DCIM/Postique/$name'" > "$OUT/pulled/$name"
  sum=$(sha256sum "$OUT/pulled/$name" | cut -d' ' -f1)
  [ "$sum" = "$(jq -r '.extra.files[0].sha256' "$OUT/r.json")" ] && ok "sha256 of the pulled file matches the page's" || fail "sha256 differs (phone $sum)"
  check_mp4 "$OUT/pulled/$name" 300 1
else
  fail "the gallery save did not work: $(cat "$OUT/save-result.json" "$OUT/r.err" | cut -c1-300)"
fi
[ "$(cache_files)" = 0 ] && ok "B6: cache/out holds no file after the save (WebM, WAV and MP4 intermediates are gone)" || { fail "B6: files left in cache/out: $(adb shell "run-as $PKG find cache/out -type f" | tr -d '\r' | tr '\n' ' ')"; }

# ---- B8: a silent save is an MP4 too ----
echo "== B8: silent save =="
printf '{"fileB64":"%s","start":4.5,"seconds":6,"bpm":128,"silent":true,"save":true}' "$song" > "$OUT/args-silent.json"
cdp_call audioSync "$OUT/args-silent.json" --await --timeout 600 > "$OUT/r.json" 2> "$OUT/r.err"
jq -c 'del(.b64)' "$OUT/r.json" > "$OUT/silent-result.json" 2> /dev/null
name=$(jq -r '.extra.files[0].name' "$OUT/r.json" 2> /dev/null)
[ "$(jq -r .encoder "$OUT/r.json" 2> /dev/null)" = transcode ] && ok "B8: a silent save goes through the transcode, not the real-time recorder" || fail "B8: silent save encoder $(jq -r .encoder "$OUT/r.json" 2> /dev/null) $(cut -c1-200 "$OUT/r.err")"
adb exec-out "cat '/sdcard/DCIM/Postique/$name'" > "$OUT/pulled/$name" && check_mp4 "$OUT/pulled/$name" 180 0 || fail "B8: could not pull $name"

# ---- B5/B6: a 30 s Reel: time and peak JS heap; the cap ----
echo "== B5: 30 s Reel =="
SYNC30="$OUT/sync30"
start_sampler
# 30 s of 1080x1920 frames on a software emulator took 491-572 s in green runs: the default 600 s answer limit is too tight (runs 231-233), allow 25 min
SLOW_TOLERANCE=1 CALL_TIMEOUT_S=1500 CDP="http://127.0.0.1:$PORT" CASES=wav-128-30 OUT="$SYNC30" node "$ROOT/qa/audio-sync.mjs" 2>&1 | tee "$OUT/audio-sync-30s.txt"
sync30=${PIPESTATUS[0]} # read at once: the next command overwrites it
peak=$(stop_sampler)
note "30 s Reel: app + WebView memory peak ${peak} MB (dumpsys meminfo PSS; this WebView does not report the page's JS heap)"
[ "$sync30" = 0 ] && ok "30 s Reel: in sync, AAC-LC, within 15 MB" || fail "30 s Reel failed (see audio-sync-30s.txt)"
jq -c '.cases[0] | {mb, exportS, peakHeapMB, encoder, audioPath, frames}' "$SYNC30/results.json" 2> /dev/null | tee "$OUT/reel30.json"
note "30 s Reel: $(jq -r '"\(.exportS|floor) s to export, peak JS heap +\(.peakHeapMB|floor) MB, \(.mb) MB file"' "$OUT/reel30.json" 2> /dev/null)"
[ "$(jq -r '.frames' "$OUT/reel30.json")" = 900 ] && ok "30 s Reel: 900 frames" || fail "30 s Reel: frames $(jq -r '.frames' "$OUT/reel30.json")"

# ---- B7: faults and cancel. After each: a clean answer, nothing in cache/out, no new gallery row ----
echo "== B7: faults =="
# Nothing may still be running from an earlier case (a timed-out 30 s export keeps going in the page and would eat the injected fault): wait for cache/out to drain, up to 10 min.
for _ in $(seq 1 120); do [ "$(cache_files)" = 0 ] && break; sleep 5; done
[ "$(cache_files)" = 0 ] && ok "B7: no export still running before the fault cases" || note "B7: cache/out still holds files before the fault cases: $(adb shell "run-as $PKG find cache/out -type f" | tr -d '\r' | tr '\n' ' ')"
rows0=$(video_count)
# fault_case <label> <extra JSON fields>: a short Reel with the song; the answer is in $OUT/r.json (the value) and $OUT/r.err (a rejection).
fault_case() {
  # A dead app answers nothing: say so at once instead of waiting out every timeout.
  [ "$(adb shell pidof "$PKG" | tr -d '\r')" = "$pid0" ] || { echo "app is gone before: $1" | tee -a "$OUT/faults.txt"; : > "$OUT/r.json"; echo "evaluation failed: app is not running" > "$OUT/r.err"; return; }
  printf '{"fileB64":"%s","start":4.5,"seconds":4,"bpm":128%s}' "$song" "$2" > "$OUT/args-fault.json"
  cdp_call audioSync "$OUT/args-fault.json" --await --timeout 400 > "$OUT/r.json" 2> "$OUT/r.err"
  echo "$1: exit $? $(jq -c 'del(.b64)' "$OUT/r.json" 2> /dev/null | cut -c1-300) $(cut -c1-300 "$OUT/r.err")" | tee -a "$OUT/faults.txt"
}
failed_cleanly() { grep -qE 'evaluation failed' "$OUT/r.err"; }
# the plugin refuses a job that has the song: the picture is finished silent from the same WebM, audioWhy 'encoder' (the picture is kept)
fault_case "song fails" ',"fault":"audio","save":true'
if [ "$(jq -r '.audio' "$OUT/r.json" 2> /dev/null)" = none ] && [ "$(jq -r '.audioWhy' "$OUT/r.json" 2> /dev/null)" = encoder ] && [ "$(jq -r '.extra.result' "$OUT/r.json" 2> /dev/null)" = saved ]; then
  ok "B7 the song fails in the plugin: a playable silent MP4 is saved, audioWhy encoder"
  n=$(jq -r '.extra.files[0].name' "$OUT/r.json"); adb exec-out "cat '/sdcard/DCIM/Postique/$n'" > "$OUT/pulled/$n"; check_mp4 "$OUT/pulled/$n" 120 0
else
  fail "B7 song fault: $(jq -c 'del(.b64)' "$OUT/r.json" 2> /dev/null | cut -c1-200) $(cut -c1-200 "$OUT/r.err")"
fi
[ "$(cache_files)" = 0 ] && ok "B7: cache/out empty after the song fault" || fail "B7: files left after the song fault"
# the plugin throws on every call: a clean failure (the sheet says Try again), never a hang or a WebM
fault_case "plugin throws" ',"fault":"throw","save":true'
failed_cleanly && ok "B7 the plugin throws: the save fails cleanly (Try again); nothing is saved" || fail "B7 plugin throws: unexpected: $(cut -c1-200 "$OUT/r.json")"
[ "$(cache_files)" = 0 ] && ok "B7: cache/out empty after the throw" || fail "B7: files left after the throw"
fault_case "disk full" ',"fault":"disk"'
failed_cleanly && ok "B7 disk full: the save fails cleanly, no silent retry" || fail "B7 disk fault: unexpected: $(cut -c1-200 "$OUT/r.json")"
[ "$(cache_files)" = 0 ] && ok "B7: cache/out empty after the disk fault" || fail "B7: files left after the disk fault"
# cancel while the transcode runs (progress 0.65..1.0 is the native stage: the real Transformer is cancelled)
fault_case "cancel mid-transcode" ',"cancelAt":0.7'
[ "$(jq -r '.cancelled' "$OUT/r.json" 2> /dev/null)" = true ] && ok "B7 cancel mid-transcode: the save stopped (cancelled)" || fail "B7 cancel: $(cut -c1-200 "$OUT/r.json") $(cut -c1-200 "$OUT/r.err")"
sleep 2
[ "$(cache_files)" = 0 ] && ok "B7: cache/out empty after the cancel (intermediates deleted)" || fail "B7: files left after the cancel: $(adb shell "run-as $PKG find cache/out -type f" | tr -d '\r' | tr '\n' ' ')"
fault_case "cancel while drawing" ',"cancelAt":0.25'
[ "$(jq -r '.cancelled' "$OUT/r.json" 2> /dev/null)" = true ] && ok "B7 cancel while drawing frames: stopped" || fail "B7 cancel (frames): $(cut -c1-200 "$OUT/r.json") $(cut -c1-200 "$OUT/r.err")"
[ "$(cache_files)" = 0 ] && ok "B7: cache/out empty after the second cancel" || fail "B7: files left after the second cancel"
rows1=$(video_count)
[ "$rows1" -le "$((rows0 + 1))" ] && ok "B7: the failed and cancelled saves left no gallery file (rows $rows0 -> $rows1; only the song-fault save is new)" || fail "B7: gallery rows $rows0 -> $rows1"
# the app is still alive and can save again after all of that
printf '{"fileB64":"%s","start":4.5,"seconds":3,"bpm":128}' "$song" > "$OUT/args-after.json"
cdp_call audioSync "$OUT/args-after.json" --await --timeout 600 > "$OUT/r.json" 2> "$OUT/r.err"
[ "$(jq -r .encoder "$OUT/r.json" 2> /dev/null)" = transcode ] && [ "$(jq -r .audio "$OUT/r.json")" = native ] && ok "B7: a normal save works after the faults" || fail "B7: save after faults: $(jq -c 'del(.b64)' "$OUT/r.json" 2> /dev/null | cut -c1-200) $(cut -c1-200 "$OUT/r.err")"

# ---- B9b: the plugin forced unavailable: Part A behaviour (here: no H.264 rung -> today's honest recorder path), no crash ----
echo "== B9b: plugin unavailable =="
# The page behaves as on an APK without the plugin; rung B is forced (this WebView has an H.264 rung of its own, so it would otherwise never need the slow path).
cdp '__pqTest.plugin(false)' --await --timeout 60 > /dev/null
cdp "__pqTest.forceRung('b')" --await --timeout 60 > /dev/null
res=$(cdp '__pqTest.slowState()' --await --timeout 60)
echo "$res" | jq -c '{h264Rung, saveWithMusic, format, plugin: .transcode.plugin}' | tee "$OUT/slow-state-noplugin.json"
[ "$(jq -r .transcode.plugin <<< "$res")" = none ] && ok "B9b: the page sees no plugin" || fail "B9b: plugin still seen"
[ "$(jq -r .saveWithMusic <<< "$res")" = false ] && ok "B9b: no plugin and no H.264 rung: the sheet says 'without music' (honest copy)" || fail "B9b: still promises music"
printf '{"fileB64":"%s","start":4.5,"seconds":3,"bpm":128}' "$song" > "$OUT/args-noplugin.json"
cdp_call audioSync "$OUT/args-noplugin.json" --await --timeout 400 > "$OUT/r.json" 2> "$OUT/r.err"
[ "$(jq -r .encoder "$OUT/r.json" 2> /dev/null)" = mediarecorder ] && [ "$(jq -r .audioWhy "$OUT/r.json")" = no-h264 ] && ok "B9b: Part A behaviour (real-time recorder, silent, audioWhy no-h264), no crash" || fail "B9b: $(jq -c 'del(.b64)' "$OUT/r.json" 2> /dev/null | cut -c1-200) $(cut -c1-200 "$OUT/r.err")"
[ "$(adb shell pidof "$PKG" | tr -d '\r')" = "$pid0" ] && ok "app process survived the whole run (pid $pid0)" || fail "app process changed or died"

adb logcat -d > "$OUT/logcat.txt"
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG" || grep "ANR in $PKG" "$OUT/logcat.txt"; then fail "crash or ANR in logcat"; fi
# What the transcoder said, for the report: encoder names, picture, fallbacks.
grep -E 'Capacitor/Console.*(\[postique\] (slow path|the transcoder|the transcode|video )|pqTest\] (slowState|audioSync))' "$OUT/logcat.txt" | cut -c1-400 | head -30
grep -E 'Capacitor/Console.*the transcoder changed the picture' "$OUT/logcat.txt" | head -3 > "$OUT/picture-changes.txt"
[ "$status" = 0 ] && echo "PASS: slow path (rung B) on the emulator"
exit $status
