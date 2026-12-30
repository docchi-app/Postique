#!/usr/bin/env bash
# Sheet touch check on a real Android WebView (run inside reactivecircus/android-emulator-runner via emu-run.sh, see .github/workflows/android.yml).
# B-041: a swipe that starts ON a photo thumbnail or a pill inside an editor sheet must scroll on the FIRST swipe. The input is Android's own
# (`adb shell input swipe`: a real MotionEvent stream through the WebView's compositor), not synthetic DOM events. The page is only read and
# positioned over the WebView's DevTools socket (cdp.mjs). Checks, on the carousel template:
#   1. Photos tool at half: swipe left starting on a photo slot/thumb -> the photo strip moves (scrollLeft).
#   2. Type tool at half: swipe up starting on a style tile, then on an effect pill -> the sheet body moves (scrollTop).
#   3. Words and Android's own keyboard: a tap selects, a second tap opens the keyboard, Back hides it, a tap outside lets go.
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
# The card opens the template's page (D-133); "Use this template" opens the editor. Taps just after the page appears are ignored.
for _ in $(seq 1 20); do
  sleep 1
  cdp "(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Use this template'); b?.click(); return !!b; })()" | grep -q true && break
done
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
# On a busy emulator the first swipe can go missing: every tap after it would land in the wrong place. Up to 5 tries, then stop and say so.
TX=; TY=
for _ in 1 2 3 4 5; do
  adb shell input swipe "$CX" "$CY" $((CX + 20)) "$CY" 120
  sleep 1
  read -r TX TY < <(cdp "JSON.stringify(window.__t)" | tr -d '"[]' | tr ',' ' ')
  [ -n "${TY:-}" ] && break
  echo "note: the measuring swipe did not reach the page, once more"
  sleep 2
done
[ -n "${TY:-}" ] || { shot no-calibration; echo "FAIL: the page got none of 5 measuring swipes"; exit 1; }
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
tool() { cdp "(() => { const t = document.querySelector('.v2-bar .v2-tool$1'); if (!t.classList.contains('on')) t.click(); return 1; })()" > /dev/null; sleep 2; }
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

# ---- 3. Words and the real keyboard (adb tap, Android's own Back): tap selects, tap again opens, Back hides, a tap outside lets go ----
tap() { adb shell input tap "$(awk -v x="$1" -v d="$DPR" -v o="$OX" 'BEGIN { printf "%d", x * d + o }')" "$(awk -v y="$2" -v d="$DPR" -v o="$OY" 'BEGIN { printf "%d", y * d + o }')"; sleep 3; }
# "1" or "0" for each: words selected (ring), a text box has the focus, the keyboard is up (Android's word for it, not the page's).
ring() { cdp "document.querySelector('.v2-outline.words') ? 1 : 0" | tr -d '"'; }
box() { cdp "document.activeElement?.matches('input, textarea') ? 1 : 0" | tr -d '"'; }
kbd() { adb shell dumpsys input_method | grep -q 'mInputShown=true' && echo 1 || echo 0; }
# want <name> <ring> <box> <keyboard> <picture>
want() {
  local got
  got="$(ring) $(box) $(kbd)"
  shot "$5"
  if [ "$got" = "$2 $3 $4" ]; then ok "words: $1"; else fail "words: $1 (ring, focus, keyboard: $got, want $2 $3 $4)"; fi
}
# A system notice that drops over the top of the screen takes the taps (seen: "Enable Google Play services"): none of those while we tap.
adb shell settings put global heads_up_notifications_enabled 0; sleep 6
tool ":nth-child(2)"; half
# Where the words are: select them through their box, read the ring.
cdp "(() => { const f = document.querySelector('.v2 .fields [data-key]'); f.focus(); f.blur(); return 1; })()" > /dev/null; sleep 3
read -r X Y < <(cdp "(() => { const b = document.querySelector('.v2-outline.words')?.getBoundingClientRect(); return b ? Math.round(b.left + b.width / 2) + ' ' + Math.round(b.top + b.height / 2) : ''; })()" | tr -d '"')
# The dark beside the picture, or above it where the picture fills the width.
read -r DX DY < <(cdp "(() => { const s = document.querySelector('.v2 .v2-stage').getBoundingClientRect(), p = document.querySelector('.v2 .preview').getBoundingClientRect(); return p.left - s.left > 24 ? Math.round(s.left + 12) + ' ' + Math.round(p.top + p.height / 2) : Math.round(s.left + 8) + ' ' + Math.round(Math.max(s.top + 3, p.top - 6)); })()" | tr -d '"')
if [ -z "${X:-}" ] || [ -z "${DX:-}" ]; then fail "words: no ring to tap"; shot words-none; else
  tap "$DX" "$DY"; want "a tap outside lets go" 0 0 0 words-0
  tap "$X" "$Y"; want "a tap on the words selects them, no keyboard" 1 0 0 words-1
  tap "$X" "$Y"; want "a tap on the selected words opens the keyboard" 1 1 1 words-2
  adb shell input keyevent 4; sleep 3; want "Back hides the keyboard, the words stay selected" 1 0 0 words-3
  tap "$DX" "$DY"; want "then a tap outside lets go" 0 0 0 words-4
fi
exit $status
