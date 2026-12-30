#!/usr/bin/env bash
# Emulator smoke test (run inside reactivecircus/android-emulator-runner, see .github/workflows/android.yml).
# Passes when the app installs, launches, shows Home (the app logs "[postique] home ready"), and neither crashes nor hangs.
# Then presses the Android back button: from the editor it must land on the template's page, then on Home, with the app still in the foreground, and on Home
# it must send the app to the background (not close it). The app logs "[postique] screen home|editor|save|preview|preview-closed" on every change.
# Usage: android/ci/smoke.sh path/to/app-debug.apk [output-dir]
set -u
APK=${1:?apk path}
OUT=${2:-smoke-out}
PKG=app.postique
mkdir -p "$OUT"

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
# Banners off: with Play services switched off (emu-run.sh) other system apps post "Enable Google Play services", which covered the header button.
adb shell settings put global heads_up_notifications_enabled 0
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" || { echo "FAIL: launch"; exit 1; }

ready=0
for _ in $(seq 1 45); do
  if adb logcat -d | grep -q '\[postique\] home ready'; then ready=1; break; fi
  # Stop waiting early if the app died.
  adb shell pidof "$PKG" >/dev/null || break
  sleep 2
done
sleep 3 # let it sit on Home a moment: a late crash still counts

adb exec-out screencap -p > "$OUT/home.png"

# ---- Back button ----
status=0
# Only the app's console lines are read (a full logcat dump every second would slow the emulator down further).
screens() { adb logcat -d -s Capacitor/Console:I | grep -cE "\[postique\] screen $1([^a-z-]|$)"; }
# Waits up to $3 s for more than $2 "screen $1" log lines.
wait_screen() { for _ in $(seq 1 "$3"); do [ "$(screens "$1")" -gt "$2" ] && return 0; sleep 1; done; return 1; }
# Presses back and waits up to $2 s for the app to log "screen $1".
back_to() { local n; n=$(screens "$1"); adb shell input keyevent KEYCODE_BACK; wait_screen "$1" "$n" "$2"; }
# Forwards port 9222 to the WebView's DevTools socket, for cdp.mjs.
connect() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward tcp:9222 "localabstract:webview_devtools_remote_$pid" > /dev/null
}
# A post that still shows our example words gets a reminder before the Save sheet: go on with "Save anyway" (as qa/anyway.mjs).
# Its button is pressed over the WebView's DevTools socket, so no screen position has to be guessed.
save_anyway() {
  connect || return 1
  node "$(dirname "$0")/cdp.mjs" 9222 "(async () => { for (let i = 0; i < 40; i++) { const b = document.querySelector('.exw button.secondary'); if (b) { b.click(); return 'anyway'; } if (document.querySelector('.sheet-wrap:not(.exw) .sheet')) return 'sheet'; await new Promise((r) => setTimeout(r, 250)); } return 'neither'; })()" --await
}
# Waits up to 15 s until the template's page (D-133) shows (true) or Home shows without it (false). No answer from the app is neither.
wait_tpl() {
  for _ in $(seq 1 15); do
    [ "$(node "$(dirname "$0")/cdp.mjs" 9222 "!!document.querySelector('.tp') || (document.querySelector('.home:not([hidden])') ? false : null)" --timeout 5 2>/dev/null)" = "$1" ] && return 0
    sleep 1
  done
  return 1
}
keyboard_up() { adb shell dumpsys input_method | grep -q 'mInputShown=true'; }
focus_is_app() { adb shell "dumpsys window | grep -E 'mCurrentFocus|mFocusedApp'" | grep -q "$PKG"; }

size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
W=${size%x*}; H=${size#*x}
editors=$(screens editor); saves=$(screens save)

# Open a template: tap where the first cards are (a miss only changes the category chip, so try a few heights).
connect || echo "WARN: no connection to the app's WebView"
opened=0
for pct in 45 55 40 60 35 50; do
  adb shell input tap $((W / 4)) $((H * pct / 100))
  # The card opens the template's page (D-133): on to the editor with "Use this template". No button means the tap missed a card.
  sleep 2
  node "$(dirname "$0")/cdp.mjs" 9222 "(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Use this template'); b?.click(); return !!b; })()" > /dev/null 2>&1 || true
  # The editor can be slow to appear on the emulator. Wait long enough that a late open is not tapped again (that would hit a photo slot).
  if wait_screen editor "$editors" 12; then opened=1; break; fi
done
sleep 2 # let the editor settle before the next tap
adb exec-out screencap -p > "$OUT/editor.png"
if [ "$opened" != 1 ]; then
  echo "FAIL: back test could not open a template (no '[postique] screen editor' in logcat)"; status=1
else
  # The header button (top right) opens the full-screen Preview, and its "Save to phone" button (bottom left) opens the Save sheet over it.
  # Back must close them one at a time: first the sheet, then Preview, and leave the editor open.
  previews=$(screens preview); closed=$(screens preview-closed)
  adb shell input tap $((W * 88 / 100)) $((H * 8 / 100))
  if wait_screen preview "$previews" 30; then
    sleep 3
    adb exec-out screencap -p > "$OUT/preview.png"
    adb shell input tap $((W * 27 / 100)) $((H * 94 / 100))
    save_anyway || echo "WARN: could not look for the example-words reminder"
    if wait_screen save "$saves" 30; then
      adb exec-out screencap -p > "$OUT/save-sheet.png"
      if back_to editor 20 && focus_is_app && [ "$(screens preview-closed)" = "$closed" ]; then echo "ok: back closed the Save sheet and stayed in Preview"
      else echo "FAIL: back from the Save sheet did not return to Preview in the app"; status=1; fi
    else
      echo "FAIL: 'Save to phone' in Preview did not open the Save sheet (no '[postique] screen save')"; status=1
    fi
    if back_to preview-closed 20 && focus_is_app; then echo "ok: back closed Preview and stayed in the editor"
    else echo "FAIL: back from Preview did not return to the editor in the app"; status=1; fi
  else
    echo "FAIL: the header button did not open Preview (no '[postique] screen preview')"; status=1
  fi
  # On-screen keyboard: back must hide the keyboard only (Android's default), not leave the editor.
  # The WebView shows no page content to uiautomator, so the taps use positions worked out for the CI emulator's 320x640 screen with
  # the first template ("Seamless dump", guide open): scroll to the bottom, drag back up 300 px, then the Text tab sits at (195,272)
  # and, once it is open and the page is scrolled the same way, the first text field at (160,303). On any other screen size this is skipped.
  scroll_to() { for _ in 1 2 3; do adb shell input swipe 160 560 160 80 200; done; adb shell input swipe 160 200 160 500 1500; sleep 1; }
  if [ "$W" = 320 ] && [ "$H" = 640 ]; then
    scroll_to; adb shell input tap 195 272; sleep 1
    adb exec-out screencap -p > "$OUT/text-tab.png"
    scroll_to; adb shell input tap 160 303; sleep 3
  fi
  if keyboard_up; then
    adb exec-out screencap -p > "$OUT/keyboard.png"
    homes=$(screens home)
    adb shell input keyevent KEYCODE_BACK; sleep 4
    if ! keyboard_up && focus_is_app && [ "$(screens home)" = "$homes" ]; then echo "ok: back hid the on-screen keyboard and stayed in the editor"
    else echo "FAIL: back with the keyboard open did not just hide the keyboard"; status=1; fi
  else
    echo "WARN: could not bring up the keyboard by tapping (screen geometry); keyboard back not checked"
  fi
  # Back from the editor: the template's page it was opened from (D-133), app still in the foreground.
  # Editor v2: back first steps the bottom sheet down (full -> half -> closed), then leaves: allow up to 4 presses.
  # The app logs "screen home" for the template's page too (it lies over Home), so the page itself is asked which of the two shows.
  # The CI emulator is slow (a back press can take ten seconds to show), hence the long waits; never press again once Home showed.
  home_n=$(screens home); presses=0
  while [ $presses -lt 4 ]; do
    presses=$((presses + 1)); adb shell input keyevent KEYCODE_BACK
    if wait_screen home "$home_n" 15; then break; fi
  done
  echo "info: $presses back press(es) to leave the editor"
  if [ "$(screens home)" -gt "$home_n" ] && focus_is_app && adb shell pidof "$PKG" >/dev/null; then echo "ok: back left the editor, app in the foreground"
  else echo "FAIL: back from the editor did not leave it with the app in the foreground"; status=1; fi
  connect
  if wait_tpl true; then echo "ok: back from the editor landed on the template's page"
  else echo "FAIL: back from the editor did not land on the template's page"; status=1; fi
  adb exec-out screencap -p > "$OUT/after-back.png"
  # Back from the template's page: Home, app still in the foreground.
  adb shell input keyevent KEYCODE_BACK
  if wait_tpl false && focus_is_app; then echo "ok: back from the template's page returned to Home, app in the foreground"
  else echo "FAIL: back from the template's page did not return to Home in the foreground app"; status=1; fi
  adb exec-out screencap -p > "$OUT/after-page-back.png"
  # Back on Home: the app goes to the background, still running.
  adb shell input keyevent KEYCODE_BACK
  for _ in $(seq 1 15); do focus_is_app || break; sleep 1; done
  if adb shell pidof "$PKG" >/dev/null && ! focus_is_app; then echo "ok: back on Home sent the app to the background"
  else echo "FAIL: back on Home did not minimize the app (still focused, or the process is gone)"; status=1; fi
  adb exec-out screencap -p > "$OUT/after-home-back.png"
fi
adb logcat -d > "$OUT/logcat.txt"

if [ "$ready" != 1 ]; then echo "FAIL: Home did not render (no '[postique] home ready' in logcat)"; status=1; fi
if ! adb shell pidof "$PKG" >/dev/null; then echo "FAIL: app process is not running"; status=1; fi
# Only this app's crashes count (other system apps on the emulator image may crash too).
if grep -A3 'FATAL EXCEPTION' "$OUT/logcat.txt" | grep "Process: $PKG" || grep "ANR in $PKG" "$OUT/logcat.txt"; then echo "FAIL: crash or ANR in logcat"; status=1; fi
# Not a failure (the emulator has no sound, fonts may be slow), but worth reading.
grep -E 'Capacitor/Console.*(Error|Uncaught)' "$OUT/logcat.txt" | head -20

[ "$status" = 0 ] && echo "PASS: app launched, Home rendered, no crash"
exit $status
