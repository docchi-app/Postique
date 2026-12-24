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
first = next((i for i, f in enumerate(frames) if mark_box(Image.open(f).convert('RGB'))), None)
if first is None:
    sys.exit('FAIL: the mark is in no frame of the recording')
print(f'{len(frames)} frames in the recording; the mark is first in frame {first + 1}')

# The strip: 3 s from the first frame with the mark.
times = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', f'{out}/launch.mp4'],
                       capture_output=True, text=True, check=True).stdout.split()
t = [float(x.strip(',')) for x in times]
picks = []
for k in range(30):
    at = t[first] + k / 10
    picks.append(frames[max(i for i in range(len(t)) if t[i] <= at + 1e-3)])
w, h = Image.open(picks[0]).size
cw, ch = 216, h * 216 // w
strip = Image.new('RGB', (cw * 10 + 36, ch * 3 + 8), (128, 128, 128))
for k, f in enumerate(picks):
    strip.paste(Image.open(f).convert('RGB').resize((cw, ch)), (k % 10 * (cw + 4), k // 10 * (ch + 4)))
strip.save(f'{out}/strip.png')

sys.exit(1 if bad else 0)
