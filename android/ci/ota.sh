#!/usr/bin/env bash
# Web updates over the air, on an emulator (run inside reactivecircus/android-emulator-runner, see .github/workflows/android.yml; AC1-3, 5-8 and 10).
# The app (built at commit aaaaaaa) looks for updates at a test server on this machine (10.0.2.2 from the emulator) that stands in for GitHub Pages.
# Bundles: bbbbbbb good, ccccccc never starts, plus manifests that name a wrong checksum (eeeeeee), a newer native API (ddddddd), a kill switch (fffffff) and a reset.
# The app tells what it does in logcat ("[postique] ota: ..."), and each bundle's label shows its own commit.
# Usage: android/ci/ota.sh <apk> <bundles dir (b/, c/ made by scripts/ota-pack.mjs)> [output-dir]
set -u
APK=${1:?apk path}
BUNDLES=$(cd "${2:?bundles dir}" && pwd)
OUT=${3:-ota-out}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
mkdir -p "$OUT"
OUT=$(cd "$OUT" && pwd)
SERVE=$OUT/serve
# The channel folder is named after the app's native API (ota-pack writes ota/dev/v<NATIVE_API>); the app asks for its own.
NAPI=$(basename "$(ls -d "$BUNDLES"/b/ota/dev/v* | head -1)")
# The app's own native API as a number (the channel folder is v<N>); the "incompatible" bundle of AC3 needs one more than that.
NAPI_N=${NAPI#v}
CHAN=$SERVE/ota/dev/$NAPI
REQ=$OUT/requests.log
: > "$REQ"
mkdir -p "$CHAN"
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }

# ---- the server that stands in for the website ----
start_server() { node "$HERE/ota-server.mjs" "$SERVE" 8080 "$REQ" > "$OUT/server.log" 2>&1 & SERVER=$!; sleep 1; }
stop_server() { kill "$SERVER" 2> /dev/null; wait "$SERVER" 2> /dev/null; }
# publish <bundle folder> <sha as named in the manifest> [jq edit of the manifest]: copies the zip under that sha's name and writes the manifest.
publish() {
  settled
  local zip; zip=$(ls "$BUNDLES/$1"/ota/dev/$NAPI/*.zip | head -1)
  cp "$zip" "$CHAN/$2.zip"
  jq ".sha=\"$2\" | .url=\"$2.zip\" | ${3:-.}" "$BUNDLES/$1/ota/dev/$NAPI/manifest.json" > "$CHAN/manifest.json"
}
requests() { grep -c "$1" "$REQ"; }

# ---- the app ----
con() { adb logcat -d -s Capacitor/Console:I | tr -d '\r'; }
# The emulator's Google Play services restart themselves a minute or two after boot and take the app down with them (their font provider: seen in
# the smoke and save jobs too). That is not the app: start it again, at most twice, and say so.
restarts=0
# wait_log <regex> <seconds>
wait_log() {
  for _ in $(seq 1 "$2"); do
    con | grep -qE "$1" && return 0
    if [ -z "$(adb shell pidof "$PKG" | tr -d '\r')" ] && [ "$restarts" -lt 2 ]; then
      restarts=$((restarts + 1)); echo "note: the system stopped the app (emulator Play services restart); starting it again ($restarts)"
      launch
    fi
    sleep 1
  done
  return 1
}
launch() { adb shell am start -W -n "$PKG/.MainActivity" > /dev/null || { echo "FAIL: launch"; exit 1; }; }
# What the app said so far, kept for reading when a check fails (logcat is cleared at every start).
# A crash of the app is a failure (logcat is cleared at every start, so look before it is).
crashcheck() { if adb logcat -d -b crash | tr -d '\r' | grep -q 'app.postique'; then fail "the app crashed ($1)"; adb logcat -d -b crash | grep -A12 'app.postique' | head -30; fi; }
snap() { crashcheck "$1"; { echo "--- $1"; con | grep 'ota:' | sed 's/.*Msg: //'; } >> "$OUT/ota-events.txt"; con > "$OUT/console-$(date +%s).txt"; }
# Starts the app from scratch and waits for its script to run ("ota: start"); if that does not show in 30 s (the system sometimes stops the app or the
# page never loads on this emulator), starts it once more and says so.
cold_start() {
  STARTED=1
  snap "before cold start"; adb shell am force-stop "$PKG"; adb logcat -c; launch
  if ! wait_log 'ota: start' 30; then
    echo "note: the app's script did not start within 30 s; starting it again"
    adb shell am force-stop "$PKG"; adb logcat -c; launch
    wait_log 'ota: start' 90 || fail "the app's script never started"
  fi
}
# The update check of the last start has finished (every outcome logs "ota: check done"): the server may be changed now.
settled() { [ -n "${STARTED:-}" ] || return 0; wait_log 'ota: check done' 120 || echo "note: no 'ota: check done' in the last start's log"; }
# Leaving the app and coming back (a photo picker or the share sheet does the same on Android 14+): nothing may change, the page must not reload.
leave_and_return() { snap "before leave and return"; adb logcat -c; adb shell input keyevent KEYCODE_HOME; sleep 15; launch; sleep 8; }
# After leave_and_return: the page was not reloaded (a reload would log "ota: start" again).
not_reloaded() { if con | grep -q 'ota: start'; then fail "$1: the page reloaded when the app was left and reopened"; else ok "$1: leaving and reopening the app did not reload the page"; fi; }
cdp() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" > /dev/null || return 1
  node "$HERE/cdp.mjs" "$PORT" "$@"
}
# The page may be reloading (the plugin reloads it after a reset): try a few times.
label() { local l; for _ in 1 2 3 4 5 6; do l=$(cdp "document.querySelector('.ver')?.textContent ?? ''" 2> /dev/null | tr -d '"'); [ -n "$l" ] && break; sleep 3; done; echo "$l"; }
# running <sha>: the app says it is ready on that bundle (Home's first frame), and its label shows it
running() {
  if wait_log "\[postique\] ota: ready, running $1" "${2:-90}"; then
    local l
    # The page may still be switching over (a reset reloads it): look a few times.
    for _ in 1 2 3 4 5; do l=$(label); [[ "$l" == *"+$1"* ]] && break; sleep 4; done
    if [[ "$l" == *"+$1"* ]]; then ok "$3running $1 (label $l)"; else fail "$3ready on $1 but the label says '$l'"; fi
  else fail "$3never ready on $1"; con | grep 'ota:' | tail -5; fi
}

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
# A bigger log buffer: the plugin is chatty and a line the test waits for must not be pushed out.
adb logcat -G 16M > /dev/null 2>&1 || true

# ===== AC1: A -> B, offline start, AC7: what the user stored survives, AC8: the label shows the running bundle =====
publish b bbbbbbb
start_server
cold_start
running aaaaaaa 120 "AC8 first start: "
cdp "localStorage.setItem('postique.lang','hi'); localStorage.setItem('pq.ota.sentinel','kept'); 'set'" > /dev/null
wait_log "ota: downloaded bbbbbbb" 120 && ok "AC1 bbbbbbb downloaded after Home rendered" || fail "AC1 bbbbbbb not downloaded"
adb exec-out screencap -p > "$OUT/a-before.png"
leave_and_return
not_reloaded "AC1 update downloaded"
[ "$(label)" = "0.1.0+aaaaaaa" ] && ok "AC1 still running aaaaaaa after leaving and reopening" || fail "AC1 the running bundle changed without a cold start"
cold_start
running bbbbbbb 120 "AC1 after a cold start: "
adb exec-out screencap -p > "$OUT/b-running.png"
[ "$(cdp "localStorage.getItem('pq.ota.sentinel') + localStorage.getItem('postique.lang')" 2> /dev/null | tr -d '"')" = "kepthi" ] && ok "AC7 localStorage survived the update" || fail "AC7 localStorage lost"
cold_start
running bbbbbbb 120 "AC1 second cold start: "
stop_server
cold_start
running bbbbbbb 120 "AC1 offline start: "
wait_log "ota: manifest not reachable" 60 && ok "AC1 offline: update check failed quietly, the last good bundle runs" || fail "AC1 offline: no 'manifest not reachable' line"
start_server

# ===== AC5: a wrong checksum is discarded =====
publish b eeeeeee '.commitTime=9000 | .sha256="0000000000000000000000000000000000000000000000000000000000000000"'
cold_start
if wait_log "ota: (download of eeeeeee failed|checksum of eeeeeee does not match)" 120; then ok "AC5 checksum mismatch: bundle discarded"; else fail "AC5 no discard line"; con | grep 'ota:' | tail; fi
cold_start
running bbbbbbb 120 "AC5 still on the good bundle: "

# ===== AC3: a bundle that needs a newer native API is not downloaded =====
# Built relative to the app under test (one above its own native API), so a NATIVE_API bump cannot turn it into a compatible bundle.
publish b ddddddd ".nativeApi=$((NAPI_N + 1)) | .commitTime=9000"
cold_start
if wait_log "ota: bundle ddddddd needs native API $((NAPI_N + 1)), this app has $NAPI_N: not downloading" 120; then ok "AC3 incompatible bundle blocked"; else fail "AC3 no block line"; con | grep 'ota:' | tail; fi
[ "$(requests ddddddd.zip)" = 0 ] && ok "AC3 its zip was never requested" || fail "AC3 the zip of the incompatible bundle was requested"

# ===== a manifest older than the running bundle (the APK can be newer than the website) is ignored =====
publish b 1234567 '.commitTime=500'
cold_start
wait_log "ota: bundle 1234567 is older than the running one" 120 && ok "a stale manifest is ignored (no downgrade)" || fail "a stale manifest was not ignored"
[ "$(requests 1234567.zip)" = 0 ] && ok "its zip was never requested" || fail "the zip of the stale bundle was requested"

# ===== AC6: kill switch =====
publish b fffffff '.disabled=true | .commitTime=9000'
cold_start
wait_log "ota: updates are switched off in the manifest" 120 && ok "AC6 disabled flag stops updating" || fail "AC6 disabled not honoured"
[ "$(requests fffffff.zip)" = 0 ] && ok "AC6 nothing was downloaded while disabled" || fail "AC6 downloaded while disabled"

# ===== AC6: a kill switch also stops a bundle downloaded BEFORE it was set =====
publish b 7654321 '.commitTime=9000'
cold_start
wait_log "ota: downloaded 7654321" 120 && ok "AC6 7654321 downloaded (pending)" || fail "AC6 7654321 not downloaded"
settled
publish b 7654321 '.commitTime=9000 | .disabled=true'
cold_start
wait_log "ota: updates are switched off in the manifest" 120 && ok "AC6 disabled seen after the download" || fail "AC6 disabled not seen"
settled
cold_start
wait_log "ota: start" 30
running bbbbbbb 120 "AC6 the bundle downloaded before the switch did not start: "
con | grep -q "cold start: switching to 7654321" && fail "AC6 a bundle downloaded before the kill switch was applied" || ok "AC6 no switch to the pending bundle while disabled"

# ===== AC2: a bundle that never starts rolls back within one launch =====
publish c ccccccc
cold_start
wait_log "ota: downloaded ccccccc" 120 && ok "AC2 broken bundle ccccccc queued" || fail "AC2 ccccccc not downloaded"
cold_start
# Back on the good bundle by itself (the plugin gives the broken one 30 s in this test build, 10 s in the shipped app: capacitor.config.ts), and the app says why.
if wait_log "ota: bundle ccccccc did not start and was rolled back" 120; then ok "AC2 rolled back and logged"; else fail "AC2 no rollback line"; con | grep 'ota:' | tail; fi
running bbbbbbb 60 "AC2 after rollback: "
cold_start
running bbbbbbb 120 "AC2 next launch: "
sleep 20
[ "$(requests ccccccc.zip)" = 1 ] && ok "AC2 the failed bundle is not fetched again" || fail "AC2 ccccccc.zip requested $(requests ccccccc.zip) times"

# ===== AC6: reset from the manifest, and the panel's button =====
publish b bbbbbbb '.reset=true'
cold_start
wait_log "ota: manifest says reset" 120 && ok "AC6 reset flag seen" || fail "AC6 reset flag not honoured"
running bbbbbbb 30 "AC6 the reset waits for a cold start: "
leave_and_return
not_reloaded "AC6 reset flagged"
cold_start
wait_log "ota: cold start: reset to the built-in bundle" 120 && ok "AC6 reset done at the cold start" || fail "AC6 no reset at the cold start"
running aaaaaaa 120 "AC6 after manifest reset: "
publish b bbbbbbb
cold_start
wait_log "ota: downloaded bbbbbbb" 120 || fail "AC6 could not get back onto bbbbbbb for the button test"
cold_start
running bbbbbbb 120 "AC6 before the button: "
adb logcat -c
cdp "(async()=>{const v=document.querySelector('.ver');for(let t=0;t<8&&!document.querySelector('[role=dialog]');t++){for(let i=0;i<5;i++)v.click();await new Promise(r=>setTimeout(r,1500))}let b;for(let i=0;i<40&&!b;i++){await new Promise(r=>setTimeout(r,500));b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Reset to built-in')}if(!b)return 'no button';b.click();return 'clicked'})()" --await --timeout 40 > "$OUT/button.txt" 2>&1
cat "$OUT/button.txt"
adb exec-out screencap -p > "$OUT/panel.png"
grep -q clicked "$OUT/button.txt" && ok "AC6 the panel has a Reset to built-in button" || fail "AC6 no Reset to built-in button"
running aaaaaaa 120 "AC6 after the button: "
cold_start
running aaaaaaa 120 "AC6 after the button, next start: "
wait_log "ota: bundle bbbbbbb failed here before: skipped" 60 && ok "AC6 the button keeps the app on the built-in bundle" || fail "AC6 the app was not kept on the built-in bundle"

# ===== AC4: only the test server was asked for anything =====
adb logcat -d > "$OUT/logcat.txt"
if grep -i 'capgo\.app' "$OUT/logcat.txt" | grep -vi 'package\|class\|ee\.forgr'; then fail "AC4 a capgo.app address shows up in logcat"; else ok "AC4 no capgo.app address in logcat"; fi
if grep -vE  " /ota/dev/$NAPI/" "$REQ" | grep .; then fail "AC4 the server was asked for something that is not an update file"; else ok "AC4 the app asked only for update files"; fi
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG"; then fail "crash in logcat"; fi
snap "end"
con > "$OUT/console.txt"
stop_server

[ "$status" = 0 ] && echo "PASS: web updates over the air" || echo "FAILED: see the lines above"
exit $status
