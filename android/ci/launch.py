"""Reads launch.mp4 (android/ci/launch.sh): finds the mark in every frame, checks it does not move at the hand-over, writes strip.png."""
import glob, os, subprocess, sys, tempfile
from PIL import Image, ImageChops

out = sys.argv[1]
tmp = tempfile.mkdtemp()
subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{out}/launch.mp4', '-fps_mode', 'passthrough', f'{tmp}/%05d.png'], check=True)


def mark_box(img):
    """The box of the bone and lime pixels in the middle of an ink screen, or None when this is not such a screen."""
    w, h = img.size
    mid = img.crop((w // 10, h // 5, w * 9 // 10, h * 4 // 5))
    r, g, b = mid.split()
    bright = ImageChops.darker(r, g).point(lambda v: 255 if v > 150 else 0)  # bone and lime both have high red and green
    dark = sum(mid.convert('L').histogram()[:24]) / (mid.width * mid.height)
    box = bright.getbbox()
    if dark < 0.8 or not box:
        return None
    return (box[0] + w // 10, box[1] + h // 5, box[2] + w // 10, box[3] + h // 5)


frames = sorted(glob.glob(f'{tmp}/*.png'))
boxes = [mark_box(Image.open(f).convert('RGB')) for f in frames]
size = lambda b: (b[2] - b[0], b[3] - b[1])
first = next((i for i, b in enumerate(boxes) if b and 0.5 < size(b)[0] / size(b)[1] < 1.0), None)
if first is None:
    sys.exit('FAIL: the mark is in no frame of the recording')
ref = boxes[first]
# Frames where the mark still has its launch size: the launch frame and the web page's still first frame (the opening changes the size at once).
still = [(i, b) for i, b in enumerate(boxes) if i >= first and b and all(abs(a - c) <= 2 for a, c in zip(size(b), size(ref)))]
moved = [(i, b) for i, b in still if any(abs(a - c) > 1 for a, c in zip(b, ref))]
print(f'{len(frames)} frames; mark first in frame {first + 1} at {ref}; {len(still)} frames at that size')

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

if moved:
    i, b = moved[0]
    sys.exit(f'FAIL: the mark moved: frame {first + 1} {ref}, frame {i + 1} {b}')
print('ok: the mark did not move at the hand-over (1 px allowed)')
