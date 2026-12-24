#!/usr/bin/env bash
# Sheet touch check on a real Android WebView (run inside reactivecircus/android-emulator-runner via emu-run.sh, see .github/workflows/android.yml).
# B-041: a swipe that starts ON a photo thumbnail or a pill inside an editor sheet must scroll on the FIRST swipe. The input is Android's own
# (`adb shell input swipe`: a real MotionEvent stream through the WebView's compositor), not synthetic DOM events. The page is only read and
# positioned over the WebView's DevTools socket (cdp.mjs). Checks, on the carousel template:
#   1. Photos tool at half: swipe left starting on a photo slot/thumb -> the photo strip moves (scrollLeft).
#   2. Type tool at half: swipe up starting on a style tile, then on an effect pill -> the sheet body moves (scrollTop).
# Usage: android/ci/touch.sh path/to/app-debug.apk [output-dir]
set -u
APK=${1:?apk path}
OUT=${2:-touch-out}
PKG=app.postique
HERE=$(cd "$(dirname "$0")" && pwd)
PORT=9222
MIN=${MIN:-24}
mkdir -p "$OUT"
status=0
fail() { echo "FAIL: $*"; status=1; }
ok() { echo "ok: $*"; }

adb install -r "$APK" || { echo "FAIL: install"; exit 1; }
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" > /dev/null || { echo "FAIL: launch"; exit 1; }
ready=0
for _ in $(seq 1 60); do
  adb logcat -d | grep -q '\[postique\] home ready' && { ready=1; break; }
  adb shell pidof "$PKG" > /dev/null || break
  sleep 2
done
[ "$ready" = 1 ] || { echo "FAIL: Home did not render"; exit 1; }
sleep 2

cdp() {
  local pid
  pid=$(adb shell pidof "$PKG" | tr -d '\r' | awk '{print $1}')
  adb forward --remove-all > /dev/null 2>&1
  adb forward "tcp:$PORT" "localabstract:webview_devtools_remote_$pid" > /dev/null || return 1
  node "$HERE/cdp.mjs" "$PORT" "$@"
}
shot() { adb exec-out screencap -p > "$OUT/$1.png"; }

# ---- open the first template (carousel) and wait for its sheet ----
cdp "document.querySelectorAll('.grid .card')[0].click(), 1" > /dev/null || fail "could not click the first card"
for _ in $(seq 1 40); do
  [ "$(cdp "!!document.querySelector('.editor.v2 .a-sheet')")" = true ] && break
  sleep 1
done
[ "$(cdp "!!document.querySelector('.editor.v2 .a-sheet')")" = true ] || { shot no-editor; echo "FAIL: the editor did not open"; exit 1; }
sleep 3

# ---- calibrate CSS px -> screen px with one real swipe on the header (it only reads the first touch) ----
DPR=$(cdp "devicePixelRatio" | tr -d '"')
size=$(adb shell wm size | grep -o '[0-9]*x[0-9]*' | tail -1)
SW=${size%x*}
cdp "window.__t = null, addEventListener('touchstart', (e) => (window.__t ||= [e.touches[0].clientX, e.touches[0].clientY]), { capture: true, passive: true }), 1" > /dev/null
CX=$((SW / 2)); CY=$(awk -v d="$DPR" 'BEGIN { printf "%d", 40 * d }')
adb shell input swipe "$CX" "$CY" $((CX + 20)) "$CY" 120
sleep 1
read -r TX TY < <(cdp "JSON.stringify(window.__t)" | tr -d '"[]' | tr ',' ' ')
OX=$(awk -v s="$CX" -v t="$TX" -v d="$DPR" 'BEGIN { printf "%d", s - t * d }')
OY=$(awk -v s="$CY" -v t="$TY" -v d="$DPR" 'BEGIN { printf "%d", s - t * d }')
echo "note: dpr $DPR, screen $size, webview offset ($OX,$OY) from a header swipe at ($CX,$CY) = css ($TX,$TY)"
# A real swipe starting at css (x, y), moving (dx, dy) css px over `ms`.
swipe() { # x y dx dy ms
  adb shell input swipe \
    "$(awk -v x="$1" -v d="$DPR" -v o="$OX" 'BEGIN { printf "%d", x * d + o }')" "$(awk -v y="$2" -v d="$DPR" -v o="$OY" 'BEGIN { printf "%d", y * d + o }')" \
    "$(awk -v x="$1" -v dx="$3" -v d="$DPR" -v o="$OX" 'BEGIN { printf "%d", (x + dx) * d + o }')" "$(awk -v y="$2" -v dy="$4" -v d="$DPR" -v o="$OY" 'BEGIN { printf "%d", (y + dy) * d + o }')" "$5"
}
# Centre (css px) of an element inside the sheet: prints "x y".
centre() { cdp "(() => { const e = [...document.querySelectorAll('.a-sheet $1')].find((n) => { const b = n.getBoundingClientRect(); return b.width > 20 && b.height > 20 && b.top > 0 && b.bottom < innerHeight && b.left > 0 && b.right < innerWidth; }); if (!e) return ''; const b = e.getBoundingClientRect(); return Math.round(b.left + b.width / 2) + ' ' + Math.round(b.top + b.height / 2); })()" | tr -d '"'; }
# Opens the tool at $1 (:first-child is Photos, :last-child is Type; Colour is left out when a design has one colour) (a tap on the tool that is already on would fold the sheet, so only an off tool is clicked).
tool() { cdp "(() => { const t = document.querySelector('.v2-bar .v2-tool:$1'); if (!t.classList.contains('on')) t.click(); return 1; })()" > /dev/null; sleep 2; }
half() { [ "$(cdp "document.querySelector('.a-sheet')?.classList.contains('full') ? 1 : 0")" = 1 ] && { cdp "[...document.querySelectorAll('.a-head .a-exp')].pop().click(), 1" > /dev/null; sleep 2; }; return 0; }

# ---- 1. Photos at half: swipe left starting ON a photo slot/thumb ----
tool ":first-child"; half
sel=".hrow .h-thumb, .hrow .h-slot"
read -r X Y < <(centre "$sel")
if [ -z "${X:-}" ]; then fail "photos: no thumb/slot visible at half"; shot photos-none; else
  before=$(cdp "document.querySelector('.a-sheet .hrow').scrollLeft")
  swipe "$X" "$Y" -160 0 220
  sleep 1
  after=$(cdp "document.querySelector('.a-sheet .hrow').scrollLeft")
  shot photos
  if awk -v a="$after" -v b="$before" -v m="$MIN" 'BEGIN { exit !(a - b > m) }'; then ok "photos at half: the first swipe, started on a photo, moved the strip ($before -> $after)"
  else fail "photos at half: a swipe started on a photo moved the strip $before -> $after (need > $MIN)"; fi
fi

# ---- 2. Type at half: swipe up starting ON a style tile, then ON an effect pill ----
tool ":last-child"; half
max=$(cdp "(() => { const s = document.querySelector('.a-sheet .a-scroll'); return s.scrollHeight - s.clientHeight; })()")
echo "note: Type body scroll range at half: $max px"
for what in ".tchip" ".seg button"; do
  cdp "document.querySelector('.a-sheet .a-scroll').scrollTop = 0, 1" > /dev/null; sleep 1
  read -r X Y < <(centre "$what")
  if [ -z "${X:-}" ]; then fail "type: no '$what' visible at half"; continue; fi
  swipe "$X" "$Y" 0 -100 200
  sleep 1
  top=$(cdp "document.querySelector('.a-sheet .a-scroll').scrollTop")
  shot "type-$(echo "$what" | tr -c 'a-z' '-')"
  want=$(awk -v m="$max" -v n="$MIN" 'BEGIN { print (m - 1 < n ? m - 1 : n) }')
  if awk -v t="$top" -v w="$want" 'BEGIN { exit !(t > w) }'; then ok "type at half: the first swipe, started on '$what', scrolled the body ($top of $max)"
  else fail "type at half: a swipe started on '$what' scrolled the body $top px (range $max, need > $want)"; fi
done
exit $status
