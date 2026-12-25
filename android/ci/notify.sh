#!/usr/bin/env bash
# Notifications on an emulator (run inside reactivecircus/android-emulator-runner, see .github/workflows/android.yml, job `notify`).
# Uses the PQ_TEST build (3 h becomes 20 s, no time window, no caps) and its hook window.__pqTestNotify (src/notify/testHook.ts) to make drafts, then reads the
# result from Android: dumpsys notification (title, body, channel, lock-screen visibility, public version), a real tap on the notification (uiautomator),
# and which draft the app then opened (logcat). Usage: android/ci/notify.sh path/to/app-debug.apk [output-dir]
#   AC8b  draft nudge shows, is private with a public version that does not name the template, and a tap opens that draft: app killed, app in the
#         background, app inside another draft; a deleted draft lands on Home.
#   AC12  new designs: a fresh install schedules nothing; a template the phone has not seen schedules exactly one, unless it was on screen.
#   AC13  no exact alarm in dumpsys alarm.
set -u
APK=${1:?apk path}
OUT=${2:-notify-out}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
mkdir -p "$OUT"
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }
note() { echo "note: $*"; }

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS || fail "pm grant POST_NOTIFICATIONS"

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
cdp() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" > /dev/null || return 1
  node "$HERE/cdp.mjs" "$PORT" "$@"
}
hook_ready() {
  for _ in $(seq 1 60); do
    [ "$(cdp 'typeof window.__pqTestNotify' 2> /dev/null)" = '"object"' ] && return 0
    sleep 1
  done
  return 1
}
# A cold start: the app process is stopped first (a warm `am start` only brings the old one to the front and logs no "home ready").
cold() {
  adb shell am force-stop "$PKG"; sleep 1
  launch || return 1
  hook_ready && return 0
  # The usual cause is a web update that replaced the test bundle (the PQ_TEST bundle has the hook, the live site's has not).
  adb logcat -d | grep -E 'ota: (downloading|cold start: switching)' | head -3 | sed 's/^/note: /'
  return 1
}
home_key() { adb shell input keyevent KEYCODE_HOME; sleep 1; }
# What is in the shade for this app, with nothing redacted.
# (Only records of this app; each scenario waits for its own template's name, so a record of an earlier scenario in the archive part of the dump never counts.)
shade() { adb shell dumpsys notification --noredact | tr -d '\r' | awk -v p="pkg=$PKG" '/NotificationRecord\(/ { keep = index($0, p) > 0 } keep'; }
# Waits (up to $1 seconds) until the shade has a record for the app matching the grep -E pattern $2; prints the record.
wait_shade() {
  local s
  for _ in $(seq 1 "$1"); do
    s=$(shade)
    if grep -qE "$2" <<< "$s"; then echo "$s"; return 0; fi
    sleep 1
  done
  echo "$s"
  return 1
}
open_shade() { adb shell cmd statusbar expand-notifications; sleep 2; }
# Taps the notification whose text matches $1 (uiautomator finds it in the open shade). Other apps' notifications (the emulator's "Enable Google Play
# services" ones) can fill the first screen of the shade: when the text is not there, the shade is scrolled up and read again.
tap_notification() {
  open_shade
  local size w h xy
  size=$(adb shell wm size | tr -d '\r' | grep -oE '[0-9]+x[0-9]+' | tail -1)
  w=${size%x*}; h=${size#*x}
  for try in 1 2 3 4; do
    adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1
    adb pull /sdcard/ui.xml "$OUT/ui-$2.xml" > /dev/null 2>&1
    xy=$(node -e '
      const x = require("fs").readFileSync(process.argv[1], "utf8");
      const re = /<node [^>]*?text="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g;
      let m, hit;
      while ((m = re.exec(x))) if (new RegExp(process.argv[2]).test(m[1].replace(/&apos;/g, "\x27").replace(/&amp;/g, "&"))) { hit = m; break; }
      if (hit) console.log(Math.round((+hit[2] + +hit[4]) / 2) + " " + Math.round((+hit[3] + +hit[5]) / 2));
    ' "$OUT/ui-$2.xml" "$1")
    [ -n "$xy" ] && break
    adb shell input swipe $((w / 2)) $((h * 3 / 4)) $((w / 2)) $((h / 4)) 300
    sleep 1
  done
  [ -n "$xy" ] || return 1
  adb shell input tap $xy
}
wait_log() { # $1 pattern, $2 seconds
  for _ in $(seq 1 "$2"); do adb logcat -d | grep -qE "$1" && return 0; sleep 1; done
  return 1
}
last_opened() { adb logcat -d | grep -oE '\[postique\] draft opened [A-Za-z0-9]+' | tail -1 | awk '{print $4}'; }
# Taps the notification matching $1 and waits (up to $4 s) for the log line $3; if it does not come, goes Home and taps again, up to 3 times.
# Why: the emulator's own notifications ("Enable Google Play services", from Google, Phone, Messages...) are re-posted every so often, and one arriving between
# the uiautomator dump and the tap shifts the shade, so the tap lands on THEIR row (run 49901153063: it opened Android settings, and our notification stayed).
# $2 names the ui dump file. Returns 1 when the notification cannot be found, or the line never came.
tap_until() {
  local a
  for a in 1 2 3; do
    adb logcat -c
    tap_notification "$1" "$2" || return 1
    wait_log "$3" "$4" && return 0
    note "tap $a on '$1' did not lead to '$3' (foreground: $(adb shell dumpsys window | tr -d '\r' | grep -m1 -oE 'mCurrentFocus=.*' | cut -c1-120))"
    adb shell cmd statusbar collapse > /dev/null 2>&1
    home_key
  done
  return 1
}

# ---- AC13 on the installed app: no exact-alarm permission ----
perms=$(adb shell dumpsys package "$PKG" | tr -d '\r' | sed -n '/requested permissions:/,/install permissions:/p')
echo "$perms" > "$OUT/permissions.txt"
if grep -qE 'SCHEDULE_EXACT_ALARM|USE_EXACT_ALARM' <<< "$perms"; then fail "an exact-alarm permission is requested"; else ok "no exact-alarm permission requested"; fi
grep -q 'POST_NOTIFICATIONS' <<< "$perms" && ok "POST_NOTIFICATIONS requested" || fail "POST_NOTIFICATIONS missing"

# ---- AC12 part 1: a fresh install plans nothing ----
launch || { adb logcat -d > "$OUT/logcat.txt"; exit 1; }
hook_ready || { fail "window.__pqTestNotify is missing"; adb logcat -d > "$OUT/logcat.txt"; exit 1; }
cdp '__pqTestNotify.switchOn()' > /dev/null
st=$(cdp '__pqTestNotify.state()')
echo "$st" > "$OUT/state-fresh.json"
[ "$(jq -r '.unseen | length' <<< "$st")" = 0 ] && ok "fresh install: baseline stored, no template counts as unseen" || fail "fresh install has unseen templates: $(jq -c .unseen <<< "$st")"
[ "$(jq -r '.seen | length' <<< "$st")" = "$(jq -r '.homeIds | length' <<< "$st")" ] && ok "fresh install: seen list = every template on Home" || fail "seen list differs from Home's templates"
home_key
sleep 4
p=$(cdp '__pqTestNotify.pending()' --await)
echo "$p" > "$OUT/pending-fresh.json"
[ "$(jq -r '.pending | length' <<< "$p")" = 0 ] && ok "fresh install, app in the background: nothing scheduled" || fail "fresh install scheduled something: $p"

# ---- AC8b: leave a draft, a notification appears ----
echo "== draft nudge =="
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
# A notification calls the template by its short name (NOTIF_NAME in src/ui/homeSplit.ts): "Album", not "Album pages" as on Home.
A=$(cdp '__pqTestNotify.seedDraft({tpl:"w5-album",have:5,total:8})' --await | tr -d '"')
note "seeded draft A=$A (3 photos left)"
home_key
# The lock-screen words are not in the dumpsys record (the nested public version prints without text), so read what the web layer handed to the
# plugin: the waiting item in the app's own store (debug APK, run-as). Its public title/body must exist, not name the template and not be the private ones.
item=""
for _ in $(seq 1 15); do
  item=$(adb shell run-as "$PKG" cat shared_prefs/pq_notify.xml 2> /dev/null | tr -d '\r' | node -e '
    const x = require("fs").readFileSync(0, "utf8");
    const m = /<string name="pending">([\s\S]*?)<\/string>/.exec(x);
    if (!m) process.exit(0);
    const dec = (s) => s.replace(/&quot;/g, "\"").replace(/&apos;/g, "\x27").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    const it = JSON.parse(dec(m[1])).find((i) => i.kind === "draft");
    if (it) console.log(JSON.stringify(it));
  ' 2> /dev/null)
  [ -n "$item" ] && break
  sleep 1
done
echo "$item" > "$OUT/pending-item-draft.json"
if [ -z "$item" ]; then
  fail "could not read the waiting draft item from the app store (run-as)"
else
  pt=$(jq -r '.publicTitle // ""' <<< "$item"); pb=$(jq -r '.publicBody // ""' <<< "$item")
  t=$(jq -r '.title // ""' <<< "$item"); b=$(jq -r '.body // ""' <<< "$item")
  if [ -n "$pt" ] && [ -n "$pb" ]; then ok "the item carries a public title and body"; else fail "public title/body missing in the item: $item"; fi
  if grep -qi 'Album' <<< "$pt $pb"; then fail "the public text names the template: $pt / $pb"; else ok "public text does not name the template"; fi
  if grep -qE '[0-9]|photo' <<< "$pt $pb"; then fail "the public text carries a count or a photo word: $pt / $pb"; else ok "public text carries no count"; fi
  if [ "$pt" != "$t" ] && [ "$pb" != "$b" ]; then ok "public title and body differ from the private ones"; else fail "public text equals the private text: title '$t' / '$pt', body '$b' / '$pb'"; fi
fi
rec=$(wait_shade 90 '[Yy]our Album( |$|\))') && ok "a draft notification was posted" || { fail "no draft notification in 90 s"; echo "$rec" > "$OUT/shade-missing.txt"; adb logcat -d > "$OUT/logcat.txt"; exit 1; }
echo "$rec" > "$OUT/shade-draft.txt"
grep -q 'channel=draft_reminders' <<< "$rec" && ok "channel Draft reminders" || fail "not on the draft_reminders channel"
grep -qE 'vis=PRIVATE|visibility=PRIVATE|vis=0' <<< "$rec" && ok "lock-screen visibility PRIVATE" || fail "visibility is not PRIVATE"
grep -qE '[Yy]our Album( |$|\))' <<< "$rec" && ok "title names the template (Album)" || fail "title lacks the template name"
grep -qE '3 (more )?photos?' <<< "$rec" && ok "body says 3 photos are left" || fail "body lacks the photo count"
# The lock screen shows the public version. The dump prints it as a nested Notification without its text, so this checks that it exists; its words
# (generic, no template, no count) come from src/notify/copy.ts, which qa/notify-copy.mjs checks.
if grep -q 'publicVersion=Notification(' <<< "$rec"; then ok "the notification carries a public version"; else fail "no public version (publicVersion=null)"; fi
# What the lock screen actually draws (secure lock, private content hidden): read from the screen with uiautomator, not from the store.
# Only this one draft notification is in the shade here, so the system has nothing to bundle under a bare "Postique" header.
echo "== lock screen, public version =="
# The emulator's own apps (Phone, Google, Digital Wellbeing, "Settings Services", Messages) keep posting notifications, a different number and order each run
# (blocking them with pm revoke did not remove them: run 49894528096). The lock screen draws only as many cards as fit the screen height and puts the rest
# behind a row of small icons, so with four of theirs ahead of ours the draft notification was a bare "P" icon (runs 49882703954 and 49894528096). A tall
# screen for this one check leaves room for all of them; the size is reset before the tap scenarios.
phys=$(adb shell wm size | tr -d '\r' | grep -oE '[0-9]+x[0-9]+' | head -1)
adb shell wm size "${phys%x*}x$(( ${phys#*x} * 3 ))" > /dev/null 2>&1 || note "could not enlarge the screen"
sleep 2
adb shell locksettings set-pin 1234 > /dev/null 2>&1 || fail "could not set a lock PIN"
adb shell settings put secure lock_screen_allow_private_notifications 0
adb shell settings put secure lock_screen_show_notifications 1
adb shell input keyevent KEYCODE_SLEEP; sleep 2
adb shell input keyevent KEYCODE_WAKEUP; sleep 3
lockui=""
for _ in $(seq 1 6); do
  adb shell uiautomator dump /sdcard/lock.xml > /dev/null 2>&1
  lockui=$(adb shell cat /sdcard/lock.xml 2> /dev/null | tr -d '\r' | sed -e 's/&apos;/\x27/g' -e 's/&amp;/\&/g')
  grep -q 'Your draft is still buffering' <<< "$lockui" && break
  adb shell input keyevent KEYCODE_WAKEUP; sleep 2
done
echo "$lockui" > "$OUT/lock-public.xml"
adb exec-out screencap -p > "$OUT/lock-public.png"
if grep -q 'Your draft is still buffering' <<< "$lockui"; then ok "lock screen shows the public title"; else fail "lock screen does not show the public title (see lock-public.png / lock-public.xml)"; fi
if grep -q 'Tap to pick it back up' <<< "$lockui"; then ok "lock screen shows the public text"; else fail "lock screen does not show the public text"; fi
if grep -q 'Album' <<< "$lockui"; then fail "lock screen shows the template name"; else ok "lock screen does not show the template name"; fi
adb shell wm size reset > /dev/null 2>&1
sleep 2
# Back to an unlocked phone for the tap scenarios below: no PIN, no keyguard, shade closed.
adb shell locksettings clear --old 1234 > /dev/null 2>&1 || adb shell locksettings clear --old 1234
adb shell settings put secure lock_screen_allow_private_notifications 1
for _ in $(seq 1 6); do
  adb shell input keyevent KEYCODE_WAKEUP; sleep 1
  adb shell wm dismiss-keyguard > /dev/null 2>&1
  adb shell input swipe 540 1800 540 400 200 > /dev/null 2>&1; sleep 1
  adb shell dumpsys window | tr -d '\r' | grep -qE 'mShowingLockscreen=true|isKeyguardShowing=true|KeyguardShowing=true' || break
done
adb shell cmd statusbar collapse > /dev/null 2>&1
home_key
echo "== alarms =="
adb shell dumpsys alarm | tr -d '\r' | grep -B2 -A6 "$PKG" > "$OUT/alarm.txt" || true
if grep -qE 'exactAllowReason=(permission|policy_permission)' "$OUT/alarm.txt"; then fail "the app holds an exact alarm"; else ok "dumpsys alarm: no exact alarm for the app"; fi

echo "== tap, app killed =="
adb shell am kill "$PKG"; sleep 2
if tap_until '[Yy]our Album( |$)' killed "draft opened $A" 40; then ok "tap with the app killed opened draft $A"; else fail "tap (app killed) did not open draft $A (opened: $(last_opened))"; fi
adb exec-out screencap -p > "$OUT/after-tap-killed.png"

echo "== tap, app in the background =="
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
B=$(cdp '__pqTestNotify.seedDraft({tpl:"w0-tips",have:2,total:6})' --await | tr -d '"')
note "seeded draft B=$B"
home_key
rec=$(wait_shade 90 'Carousel') || fail "no notification for draft B"
if tap_until 'Carousel' warm "draft opened $B" 25; then ok "tap with the app in the background opened draft $B"; else fail "tap (background) did not open draft $B (opened: $(last_opened))"; fi

echo "== tap, app inside another draft =="
# Draft C is older than D: opening C and leaving means D is the one nudged.
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
C=$(cdp '__pqTestNotify.seedDraft({tpl:"dump",have:1,total:6,updated:1000})' --await | tr -d '"')
D=$(cdp '__pqTestNotify.seedDraft({tpl:"ticket",have:3,total:5})' --await | tr -d '"')
note "seeded C=$C (older, opened) and D=$D (newer, nudged)"
sleep 2
cdp "document.querySelector('[data-draft=\"$C\"] .dc-open').click()" > /dev/null
wait_log "draft opened $C" 30 && ok "draft C is open in the editor" || fail "draft C did not open"
home_key
wait_shade 90 'Trip ticket' > /dev/null || fail "no notification while inside draft C"
# 60 s, not 30: on this emulator the tap took 30.1 s (passed) and 31.6 s (failed) while the app went through Home, against 0.8 s for a tap from Home.
# It now goes straight from draft to draft (Chromium at 6x CPU slowdown: 8.9-12.2 s before, 3.2-3.5 s after); the margin is for a slow runner.
if tap_until 'Trip ticket' inside "draft opened $D" 60; then ok "tap while inside draft C opened draft D"; else fail "tap (inside another draft) did not open draft $D (opened: $(last_opened))"; fi

echo "== draft deleted: its notification goes; draft finished elsewhere: tap lands on Home =="
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
E=$(cdp '__pqTestNotify.seedDraft({tpl:"cover",have:0,total:3})' --await | tr -d '"')
home_key
wait_shade 90 'Solo cover' > /dev/null || fail "no notification for draft E"
cdp "__pqTestNotify.deleteDraft('$E')" --await > /dev/null 2>&1
gone=0
for _ in $(seq 1 30); do shade | grep -q 'Solo cover' || { gone=1; break; }; sleep 1; done
[ "$gone" = 1 ] && ok "deleting a draft took its notification out of the shade" || fail "the notification of a deleted draft is still in the shade"
# A draft finished on a route the notification code does not see (Saved ✓ written quietly): the notification stays, its tap lands on Home with a note.
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
F=$(cdp '__pqTestNotify.seedDraft({tpl:"cover",have:0,total:3})' --await | tr -d '"')
home_key
wait_shade 90 'Solo cover' > /dev/null || fail "no notification for draft F"
cdp "__pqTestNotify.finishQuietly('$F')" --await > /dev/null 2>&1
if tap_until 'Solo cover' gone "draft $F is gone, Home" 30; then ok "tap on a finished draft: Home and a note, no crash"; else fail "tap on a finished draft did not land on Home"; fi
adb shell pidof "$PKG" > /dev/null && ok "app still running after the finished-draft tap" || fail "app died"

# ---- AC12 part 2: a template the phone has not seen ----
echo "== new designs =="
X=puzzle
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
cdp "__pqTestNotify.forgetSeen('$X')" > /dev/null
# localStorage reaches the disk a moment after the write; a force-stop right away can lose it (this was the one flake of this script).
sleep 4
# Cold start without scrolling to the card: exactly one scheduled.
cold
st=$(cdp '__pqTestNotify.state()'); echo "$st" > "$OUT/state-new.json"
[ "$(jq -r --arg x "$X" '.unseen | index($x) != null' <<< "$st")" = true ] && ok "$X is unseen after the cold start" || fail "$X is not unseen"
home_key
sleep 5
p=$(cdp '__pqTestNotify.pending()' --await); echo "$p" > "$OUT/pending-new.json"
[ "$(jq -r '.pending | length' <<< "$p")" = 1 ] && ok "unseen template, not scrolled to: exactly 1 notification scheduled" || fail "expected 1 scheduled, got: $p"
rec=$(wait_shade 90 'channel=new_designs') && ok "the new-designs notification was posted" || fail "no new-designs notification"
echo "$rec" > "$OUT/shade-new.txt"
grep -q 'glow-up' <<< "$rec" && ok "new-designs copy (glow-up)" || fail "unexpected new-designs copy"
# Scrolled past the card: seen, nothing scheduled.
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp "__pqTestNotify.forgetSeen('$X')" > /dev/null
sleep 4
cold
cdp "document.querySelector('[data-tid=\"$X\"]').scrollIntoView({block:'center'})" > /dev/null
sleep 3
st=$(cdp '__pqTestNotify.state()'); echo "$st" > "$OUT/state-seen.json"
[ "$(jq -r --arg x "$X" '.unseen | index($x) == null' <<< "$st")" = true ] && ok "$X is marked seen after half a second of it on screen" || fail "$X is still unseen after scrolling to it"
home_key
sleep 5
p=$(cdp '__pqTestNotify.pending()' --await); echo "$p" > "$OUT/pending-seen.json"
[ "$(jq -r '.pending | length' <<< "$p")" = 0 ] && ok "template seen: nothing scheduled" || fail "scheduled although the template was seen: $p"

adb logcat -d > "$OUT/logcat.txt"
# The test APK must never have fetched a web update (its update address is a closed port, see apk-test in android.yml): a swapped bundle has no test hook.
if [ -f "$OUT/logcat-full.txt" ] && grep -qE 'ota: (downloaded|cold start: switching)' "$OUT/logcat-full.txt"; then fail "the test APK took a web update (ota: downloaded/switching in logcat-full.txt)"; else ok "no web update was fetched by the test APK"; fi
exit $status
