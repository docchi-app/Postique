#!/usr/bin/env bash
# Owner screenshots of the notifications as Android shows them: the shade (private version) and the lock screen (public version), for each wording.
# Run inside reactivecircus/android-emulator-runner (job `notify-shots`, branch feat/ci-shots only; never on main).
# The emulator image is API 34 "default" (no Google apps, no Play services): the shade holds only Postique's notification, and nothing restarts under it.
# The screen is made phone-sized (a Pixel 5 profile: 1080x2340; the default emulator screen is only 320x640 and Android stretches it to at most 1080x1920) and the status bar shows a calm demo state (09:41, full battery, full signal).
# Uses the PQ_TEST build (3 h = 20 s). Usage: android/ci/notify-shots.sh path/to/app-debug.apk [output-dir]
set -u
APK=${1:?apk path}
OUT=${2:-shots-out}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
PIN=1234
mkdir -p "$OUT"
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }
note() { echo "note: $*"; }

# An image with Play services: switch them off (they restart and take the app down); on the default image there are none.
if adb shell pm list packages | tr -d '\r' | grep -q 'package:com.google.android.gms$'; then
  for p in com.google.android.gms com.google.android.gsf com.android.vending; do adb shell pm disable-user --user 0 $p > /dev/null 2>&1 && note "disabled $p" || note "could not disable $p"; done
else
  note "no Play services on this emulator image"
fi
# Set before any notification exists: SystemUI reads them when a notification arrives, and a shot taken right after a change showed the plain redaction.
adb shell settings put secure lock_screen_allow_private_notifications 0
adb shell settings put secure lock_screen_show_notifications 1
adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS || fail "pm grant"
# An emulator whose own screen is already phone-sized (a Pixel profile) is left as it is; the default 320x640 screen is stretched as far as Android allows
# (wm size accepts at most 3x the physical size: 1080x1920).
phys=$(adb shell wm size | tr -d '\r' | grep -o 'Physical size: [0-9]*x[0-9]*' | grep -o '[0-9]*x[0-9]*')
if [ "${phys%x*}" -lt 1000 ]; then adb shell wm size 1080x1920; adb shell wm density 440; fi
sleep 2
note "wm size now: $(adb shell wm size | tr -d '\r' | tr '\n' ' ') density: $(adb shell wm density | tr -d '\r' | tr '\n' ' ')"
# Calm status bar (demo mode): the clock, the battery and the signal of a phone in somebody's hand. DEMO=0 leaves the real status bar.
demo() { adb shell am broadcast -a com.android.systemui.demo -e command "$@" > /dev/null 2>&1; }
if [ "${DEMO:-1}" = 1 ]; then
  adb shell settings put global sysui_demo_allowed 1
  demo enter
  demo clock -e hhmm 0941
  demo battery -e level 100 -e plugged false
  demo network -e wifi show -e level 4 -e fully true
  demo network -e mobile show -e datatype none -e level 4 -e fully true
  demo notifications -e visible false
  note "demo status bar on"
fi
# The whole log, live: if the emulator goes away the files up to then are still uploaded.
adb logcat -v threadtime > "$OUT/logcat-live.txt" 2> /dev/null &
trap 'kill %1 2> /dev/null' EXIT
# Other apps' notices (e.g. "Enable Google Play services" on an image with Google apps, once Play services are off) are not part of a shot:
# any package other than ours and the system with a notification in the shade is switched off, which also takes its notices away.
quiet_others() {
  local pk
  for pk in $(adb shell dumpsys notification --noredact | tr -d '\r' | grep -oE 'NotificationRecord\([^ ]* pkg=[^ ]*' | sed 's/.*pkg=//' | sort -u); do
    case "$pk" in "$PKG"|android|com.android.systemui|com.android.shell) ;; *) adb shell pm disable-user --user 0 "$pk" > /dev/null 2>&1 && note "switched off $pk (its notice was in the shade)" ;; esac
  done
}

# The emulator posts two notices of its own (Android System: "Serial console enabled", "keyboard configured"). They exist before Postique's first
# notification, so "Clear all" in the shade removes them once, at the start; they are not posted again.
clear_noise() {
  adb shell cmd statusbar expand-notifications; sleep 3
  adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1
  adb pull /sdcard/ui.xml "$OUT/ui-clear-noise.xml" > /dev/null 2>&1
  local xy
  xy=$(node -e '
    const x = require("fs").readFileSync(process.argv[1], "utf8");
    const m = /<node [^>]*?text="Clear all"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(x);
    if (m) console.log(Math.round((+m[1] + +m[3]) / 2) + " " + Math.round((+m[2] + +m[4]) / 2));
  ' "$OUT/ui-clear-noise.xml")
  if [ -n "$xy" ]; then adb shell input tap $xy; sleep 2; note "cleared the emulator's own notices"; else note "no Clear all button (nothing to clear)"; fi
  adb shell cmd statusbar collapse; sleep 1
  note "left in the shade after clearing: $(adb shell dumpsys notification --noredact | tr -d '\r' | grep -oE 'NotificationRecord\([^ ]* pkg=[^ ]*' | sed 's/.*pkg=//' | sort | uniq -c | tr '\n' ' ')"
}

launch() {
  adb logcat -c
  adb shell am start -W -n "$PKG/.MainActivity" > /dev/null || { echo "FAIL: launch"; exit 1; }
  for _ in $(seq 1 60); do
    adb logcat -d | grep -q '\[postique\] home ready' && return 0
    sleep 2
  done
  fail "Home did not render"; return 1
}
cdp() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" > /dev/null || return 1
  node "$HERE/cdp.mjs" "$PORT" "$@"
}
hook_ready() { for _ in $(seq 1 60); do [ "$(cdp 'typeof window.__pqTestNotify' 2> /dev/null)" = '"object"' ] && return 0; sleep 1; done; return 1; }
cold() { adb shell am force-stop "$PKG"; sleep 1; launch && hook_ready; }
home_key() { adb shell input keyevent KEYCODE_HOME; sleep 1; }
shade() { adb shell dumpsys notification --noredact | tr -d '\r' | awk -v p="pkg=$PKG" '/NotificationRecord\(/ { keep = index($0, p) > 0 } keep'; }
wait_shade() { for _ in $(seq 1 "$1"); do shade | grep -qE "$2" && return 0; sleep 1; done; return 1; }
shot() { quiet_others; sleep 2; adb exec-out screencap -p > "$OUT/$1.png"; ok "$1.png"; }
# Rotation of a draft id, the same hash as src/notify/copy.ts rotationOf.
rot() { node -e 'let h=5381;for(const c of process.argv[1])h=((h<<5)+h+c.charCodeAt(0))|0;console.log(Math.abs(h)%3)' "$1"; }
# Seeds a draft of template $1 with $2 of $3 photos until its id has rotation $4 (other drafts are deleted); prints the id.
seed_rot() {
  local id
  for _ in $(seq 1 30); do
    id=$(cdp "__pqTestNotify.seedDraft({tpl:\"$1\",have:$2,total:$3})" --await | tr -d '"')
    [ "$(rot "$id")" = "$4" ] && { echo "$id"; return 0; }
    cdp "__pqTestNotify.deleteDraft('$id')" --await > /dev/null 2>&1
  done
  return 1
}
# What the open shade (or the lock screen) shows, as text: proof that a shot shows the words it is meant to.
screen_text() { # $1 name
  adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1
  adb pull /sdcard/ui.xml "$OUT/ui-$1.xml" > /dev/null 2>&1
  grep -o 'text="[^"]\+"' "$OUT/ui-$1.xml" 2> /dev/null | sed 's/^text="//; s/"$//' | tr '\n' '|'
}

# One draft scenario: a clean start, a seeded draft, leave the app, wait for the notification, pull the shade down, screenshot.
draft_shot() { # name tpl have total rotation waitpattern
  cold
  cdp '__pqTestNotify.switchOn()' > /dev/null
  cdp '__pqTestNotify.clearLedger()' > /dev/null
  cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
  seed_rot "$2" "$3" "$4" "$5" > /dev/null || { fail "$1: no draft with rotation $5"; return; }
  home_key
  wait_shade 90 "$6" || { fail "$1: no notification"; return; }
  if [ "$1" = shade-draft-A ]; then
    # The small icon in the status bar (demo mode hides notification icons by default: show them for this one shot).
    demo notifications -e visible true; sleep 3
    shot statusbar-icon
    demo notifications -e visible false; sleep 1
  fi
  adb shell cmd statusbar expand-notifications; sleep 3
  shot "$1"
  note "$1 shows: $(screen_text "$1")"
  adb shell cmd statusbar collapse; sleep 1
}
new_shot() { # name count
  cold
  cdp '__pqTestNotify.switchOn()' > /dev/null
  cdp '__pqTestNotify.clearLedger()' > /dev/null
  cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
  local ids
  ids=$(cdp '__pqTestNotify.state().homeIds' | jq -r '.[]' | tail -"$2")
  for x in $ids; do cdp "__pqTestNotify.forgetSeen('$x')" > /dev/null; done
  sleep 4 # localStorage reaches the disk a moment after the write; a force-stop right away can lose it
  cold
  home_key
  wait_shade 90 'channel=new_designs' || { fail "$1: no notification"; return; }
  adb shell cmd statusbar expand-notifications; sleep 3
  shot "$1"
  note "$1 shows: $(screen_text "$1")"
  adb shell cmd statusbar collapse; sleep 1
}

# Other apps first (their notices fill the shade and push the Clear all button off the screen), then what is left.
quiet_others; sleep 6; quiet_others; sleep 2
clear_noise
echo "== lock screen, public version: the draft first (a fresh state: one notification, nothing unseen) =="
# The lock screen shows the public version only when private notifications are off for the lock screen.
lock_on() { adb shell locksettings set-pin "$PIN" > /dev/null || fail "set-pin"; }
# The app cannot be started over a locked screen: take the PIN off again between two scenarios.
lock_off() {
  adb shell input keyevent KEYCODE_WAKEUP; sleep 1
  adb shell locksettings clear --old "$PIN" > /dev/null 2>&1
  adb shell wm dismiss-keyguard > /dev/null 2>&1; sleep 2
}
lock_shot() { # name  expected-public-title  (exactly one Postique notification is in the shade)
  # Android folds several notifications of one app into a bare "Postique" row: a shot needs exactly one.
  note "$1: Postique notifications in the shade: $(shade | grep -c 'NotificationRecord(')"
  lock_on
  adb shell input keyevent KEYCODE_SLEEP; sleep 3
  adb shell input keyevent KEYCODE_WAKEUP; sleep 4
  local ui="" i
  for i in 1 2 3 4 5 6; do
    ui=$(screen_text "$1")
    grep -q "$2" <<< "$ui" && break
    adb shell input keyevent KEYCODE_WAKEUP; sleep 2
  done
  shot "$1"
  note "$1 shows: $ui"
  grep -q "$2" <<< "$ui" && ok "$1: the lock screen shows '$2'" || fail "$1: the lock screen does not show '$2'"
  lock_off
}
cold
cdp '__pqTestNotify.switchOn()' > /dev/null
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
cdp '__pqTestNotify.seedDraft({tpl:"w0-dump",have:5,total:8})' --await > /dev/null
home_key
wait_shade 90 'Photo dump' && lock_shot lock-draft-public 'still buffering' || fail "lock draft: no notification"
echo "== shade, private version =="
draft_shot shade-draft-A w0-dump 5 8 0 'Photo dump'
draft_shot shade-draft-B w0-tips 2 6 1 'Carousel'
draft_shot shade-draft-C w0-dump 1 6 2 'Photo dump'
draft_shot shade-draft-ready w0-dump 8 8 0 'ready to post'
new_shot shade-new-1 1
new_shot shade-new-2plus 2

echo "== lock screen, public version: new designs =="
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
id=$(cdp '__pqTestNotify.state().homeIds' | jq -r '.[-1]'); cdp "__pqTestNotify.forgetSeen('$id')" > /dev/null
sleep 4
cold
home_key
wait_shade 90 'channel=new_designs' && lock_shot lock-new-public 'New designs just dropped' || fail "lock new: no notification"
demo exit
adb shell wm size reset; adb shell wm density reset
adb logcat -d > "$OUT/logcat.txt"
exit $status
