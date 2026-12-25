"""For android/ci/launch.sh: measures the mark in the held pictures (PNG, exact) and writes strip.png from launch.mp4 (to look at: video is too coarse for 1 px)."""
import glob, os, subprocess, sys, tempfile
from PIL import Image, ImageChops

out = sys.argv[1]
tmp = tempfile.mkdtemp()
subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{out}/launch.mp4', '-fps_mode', 'passthrough', f'{tmp}/%05d.png'], check=True)


def mark_box(img):
    """The box of the bone and lime pixels in the middle of an ink screen, or None when this is not such a screen."""
    w, h = img.size
    mid = img.crop((w * 3 // 10, h * 35 // 100, w * 7 // 10, h * 65 // 100))  # only round the mark: a system toast lower down must not count
    r, g, b = mid.split()
    bright = ImageChops.darker(r, g).point(lambda v: 255 if v > 150 else 0)  # bone and lime both have high red and green
    dark = sum(mid.convert('L').histogram()[:24]) / (mid.width * mid.height)
    box = bright.getbbox()
    if dark < 0.8 or not box:
        return None
    return (box[0] + w * 3 // 10, box[1] + h * 35 // 100, box[2] + w * 3 // 10, box[3] + h * 35 // 100)


bad = False
for nav in sorted({os.path.basename(f).split('-')[0] for f in glob.glob(f'{out}/*-splash.png')}):
    box = {at: mark_box(Image.open(f'{out}/{nav}-{at}.png').convert('RGB')) for at in ('splash', 'frame', 'page')}
    print(nav, box)
    if None in box.values():
        print(f'FAIL: {nav}: the mark is missing in a picture')
        bad = True
        continue
    for a, b in (('splash', 'frame'), ('frame', 'page')):
        d = [q - p for p, q in zip(box[a], box[b])]
        ok = max(map(abs, d)) <= 1
        bad |= not ok
        print(f"{'ok' if ok else 'FAIL'}: {nav}: {a} to {b}: the mark's edges move by {d} px (left, top, right, bottom; 1 allowed)")

frames = sorted(glob.glob(f'{tmp}/*.png'))
boxes, blank = [], []
for f in frames:
    img = Image.open(f).convert('RGB')
    boxes.append(mark_box(img))
    w, h = img.size
    blank.append(max(img.crop((w * 3 // 10, h * 35 // 100, w * 7 // 10, h * 65 // 100)).convert('L').getextrema()) < 40)
# Its settled place, the most frequent one: the first frames may show the window still growing out of the icon.
seen = [b for b in boxes if b]
first = boxes.index(max(seen, key=seen.count)) if seen else None
if first is None:
    sys.exit('FAIL: the mark is in no frame of the recording')
print(f'{len(frames)} frames in the recording; the mark is first in frame {first + 1}')


def at_start(b):
    return b is not None and max(abs(q - p) for p, q in zip(boxes[first], b)) <= 3  # video pixels


# Empty ink and then the launch mark again: the launch frame went before the page was there.
last = max(i for i, b in enumerate(boxes) if at_start(b))
gone = [i + 1 for i in range(first, last) if blank[i]]
if gone:
    print(f'FAIL: the mark vanishes and comes back in the recording (empty frames {gone})')
    bad = True
else:
    print(f'ok: the mark never vanishes in the recording (at its place in frames {first + 1} to {last + 1})')

times = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', f'{out}/launch.mp4'],
                       capture_output=True, text=True, check=True).stdout.split()
t = [float(x.strip(',')) for x in times]


def strip(start, name):
    """3 s from `start`, 10 frames a second."""
    picks = [frames[max(i for i in range(len(t)) if t[i] <= max(start + k / 10, t[0]) + 1e-3)] for k in range(30)]
    w, h = Image.open(picks[0]).size
    cw, ch = 216, h * 216 // w
    img = Image.new('RGB', (cw * 10 + 36, ch * 3 + 8), (128, 128, 128))
    for k, f in enumerate(picks):
        img.paste(Image.open(f).convert('RGB').resize((cw, ch)), (k % 10 * (cw + 4), k // 10 * (ch + 4)))
    img.save(f'{out}/{name}.png')


strip(t[first], 'strip')
moved = next((i for i in range(first, len(boxes)) if not at_start(boxes[i])), None)
if moved is None:
    # From API 34 the WebView runs the app, so the opening must be in the picture; otherwise the recording proves nothing about the hand-over.
    bad |= int(sys.argv[2]) >= 34
    print(f"{'FAIL' if int(sys.argv[2]) >= 34 else 'note'}: the mark stays at its place to the end of the recording: no handover.png")
else:
    strip(t[moved] - 0.5, 'handover')

sys.exit(1 if bad else 0)
