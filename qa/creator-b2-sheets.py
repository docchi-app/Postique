# usage: python3 qa/creator-b2-sheets.py <app.jpg> <mockup.jpg> <out.jpg> [label]  → mockup | app | difference (×4), one row, for the Design DA's diff sheets
import sys
from PIL import Image, ImageChops, ImageDraw
app, mock, out = sys.argv[1:4]
label = sys.argv[4] if len(sys.argv) > 4 else ''
a = Image.open(app).convert('RGB')
m = Image.open(mock).convert('RGB')
if a.width >= m.width * 2 and a.height == m.height:
    a = a.crop((0, 0, m.width, a.height))  # a carousel: the mockup still is the first slide
if m.size != a.size:
    m = m.resize(a.size)
d = ImageChops.difference(a, m).point(lambda v: min(255, v * 4))
w = Image.new('RGB', (a.width * 3 + 40, a.height + 60), '#303030')
for i, im in enumerate((m, a, d)):
    w.paste(im, (i * (a.width + 20), 60))
dr = ImageDraw.Draw(w)
dr.text((10, 20), f'{label}    mockup | app | difference x4', fill='#ffffff')
k = max(1, a.width // 540)
w.resize((w.width // k, w.height // k)).save(out, quality=88)
