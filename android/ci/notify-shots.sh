#!/usr/bin/env bash
# Owner screenshots of the notifications as Android shows them: the shade (private version), the lock screen (public version), for each wording.
# Run inside reactivecircus/android-emulator-runner on a Pixel 6 profile (job `notify-shots`, branch feat/draft-nudges-shots only; never on main).
# Uses the PQ_TEST build (3 h = 20 s). Usage: android/ci/notify-shots.sh path/to/app-debug.apk [output-dir]
set -u
APK=${1:?apk path}
OUT=${2:-shots-out}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
mkdir -p "$OUT"
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }

# Google Play services restart a minute or two after boot and take the app down with them (font provider). The shots do not need them: switch them off.
for p in com.google.android.gms com.google.android.gsf com.android.vending; do adb shell pm disable-user --user 0 $p > /dev/null 2>&1 && echo "note: disabled $p" || echo "note: could not disable $p"; done
adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS || fail "pm grant"
# A phone-sized screen on the CI emulator (the Pixel 6 profile took the whole emulator down on the first try).
adb shell wm size 1080x2340; adb shell wm density 440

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
shot() { adb exec-out screencap -p > "$OUT/$1.png"; ok "$1.png"; }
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
# One draft scenario: a clean start, a seeded draft, leave the app, wait for the notification, pull the shade down, screenshot.
draft_shot() { # name tpl have total rotation waitpattern
  cold
  cdp '__pqTestNotify.switchOn()' > /dev/null
  cdp '__pqTestNotify.clearLedger()' > /dev/null
  cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
  seed_rot "$2" "$3" "$4" "$5" > /dev/null || { fail "$1: no draft with rotation $5"; return; }
  home_key
  wait_shade 90 "$6" || { fail "$1: no notification"; return; }
  adb shell cmd statusbar expand-notifications; sleep 3
  shot "$1"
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
  adb shell cmd statusbar collapse; sleep 1
}

echo "== shade, private version =="
draft_shot shade-draft-A w0-dump 5 8 0 'Photo dump'
draft_shot shade-draft-B w0-tips 2 6 1 'Carousel'
draft_shot shade-draft-C w0-dump 1 6 2 'Photo dump'
draft_shot shade-draft-ready w0-dump 8 8 0 'ready to post'
new_shot shade-new-1 1
new_shot shade-new-2plus 2

echo "== lock screen, public version =="
adb shell locksettings set-pin 1234 || fail "set-pin"
adb shell settings put secure lock_screen_allow_private_notifications 0
adb shell settings put secure lock_screen_show_notifications 1
lock_shot() { # name  (a notification is already in the shade)
  adb shell input keyevent KEYCODE_SLEEP; sleep 2
  adb shell input keyevent KEYCODE_WAKEUP; sleep 3
  shot "$1"
  adb shell input keyevent KEYCODE_WAKEUP
}
draft_shot_lock() {
  cold
  cdp '__pqTestNotify.switchOn()' > /dev/null
  cdp '__pqTestNotify.clearLedger()' > /dev/null
  cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
  seed_rot w0-dump 5 8 0 > /dev/null
  home_key
  wait_shade 90 'Photo dump' || { fail "lock draft: no notification"; return; }
  lock_shot lock-draft-public
}
draft_shot_lock
cold
cdp '__pqTestNotify.clearLedger()' > /dev/null
cdp '__pqTestNotify.clearDrafts()' --await > /dev/null
id=$(cdp '__pqTestNotify.state().homeIds' | jq -r '.[-1]'); cdp "__pqTestNotify.forgetSeen('$id')" > /dev/null
sleep 4
cold
home_key
wait_shade 90 'channel=new_designs' && lock_shot lock-new-public || fail "lock new: no notification"
adb shell locksettings clear --old 1234 > /dev/null 2>&1
adb shell wm size reset; adb shell wm density reset
adb logcat -d > "$OUT/logcat.txt"
exit $status
