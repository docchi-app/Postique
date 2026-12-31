# The frames of fade.mjs: python3 qa/smooth-review/fade.py <dir> [id ...]. Per takeover: brightness of each frame (a dip = dimming), the change
# from one frame to the next, and first against last; and a contact sheet, one row a card: picture, frames of the fade, last, difference x4.
import json, sys
from PIL import Image, ImageChops, ImageStat, ImageDraw
d = sys.argv[1]; want = sys.argv[2:]; J = json.load(open(d + '/fade.json')); rows = []
for t in J['took']:
    if want and t['id'] not in want: continue
    x, y, w, h = t['r']
    if y < 0 or y + h > 915: continue
    s = [q for q in J['shots'] if t['at'] - 120 < q[0] < t['at'] + 420]
    if len(s) < 3: print(t['id'], 'too few frames', len(s)); continue
    im = [Image.open(d + '/' + q[1]).convert('RGB') for q in s]; k = im[0].width / 412
    im = [i.crop((int(x * k), int(y * k), int((x + w) * k), int((y + h) * k))) for i in im]
    lum = [ImageStat.Stat(i.convert('L')).mean[0] for i in im]; step = [ImageStat.Stat(ImageChops.difference(a, b).convert('L')).mean[0] for a, b in zip(im, im[1:])]
    lo, hi = min(lum[0], lum[-1]), max(lum[0], lum[-1]); dip = max(0, lo - min(lum), max(lum) - hi); dif = ImageChops.difference(im[0], im[-1])
    big = sum(dif.convert('L').histogram()[40:]) / (im[0].width * im[0].height) * 100
    print(f"{t['id']:26} frames {len(im)} light {lum[0]:.1f}->{lum[-1]:.1f} out of range {dip:.2f} biggest step {max(step):.2f} first/last {ImageStat.Stat(dif.convert('L')).mean[0]:.2f} pixels far off {big:.1f}%")
    pick = [im[0]] + [im[round(i * (len(im) - 1) / 6)] for i in range(1, 6)] + [im[-1], dif.point(lambda v: min(255, v * 4))]
    r = Image.new('RGB', (8 * 160, 215), (90, 90, 90)); [r.paste(i.resize((156, int(156 * i.height / i.width))), (n * 160, 12)) for n, i in enumerate(pick)]; ImageDraw.Draw(r).text((2, 0), t['id'], fill=(255, 255, 255)); rows.append(r)
if rows:
    o = Image.new('RGB', (1280, 215 * len(rows))); [o.paste(r, (0, 215 * i)) for i, r in enumerate(rows)]; o.save(d + '/sheet.png')
