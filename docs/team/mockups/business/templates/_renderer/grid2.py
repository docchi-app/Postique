# Round 2 (D-A3): one profile grid per shop (3x3, 3:4 crop, 390 px phone @2x), plus the three side by side.
from PIL import Image, ImageDraw, ImageFont
import os
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
F = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 30)
G = {'k1': ['elegant/newin-k1-s1', 'elegant/reel-k1-frame0', 'elegant/offer-k1-story', 'elegant/restock-k1-feed', 'elegant/love-k1-s1', 'elegant/fest-k1', 'elegant/prices-k1', 'elegant/newin-k1-s3', 'elegant/offer-k1-feed'],
     'k2': ['elegant/newin-k2-s1', 'elegant/reel-k2-frame0', 'elegant/offer-k2-feed', 'elegant/restock-k2-story', 'elegant/love-k2-s1', 'elegant/fest-k2', 'elegant/prices-k2', 'elegant/newin-k2-s2', 'elegant/newin-k2-s5'],
     'k3': ['elegant/newin-k3-s1', 'elegant/reel-k3-frame0', 'elegant/offer-k3-story', 'elegant/restock-k3-feed', 'elegant/ba-k3-s1', 'elegant/fest-k3', 'elegant/prices-k3', 'elegant/love-k3-s1', 'elegant/newin-k3-s2']}
NAME = {'k1': 'K1 Gulmohar Bakes (scallop + full bleed)', 'k2': 'K2 Neel Threads (prints, stacks, ticket, stamp)', 'k3': 'K3 Mehr Studio (ovals, cameo, deckle)'}
def crop34(im):
    return im.crop((34, 0, 1046, 1350)) if im.height == 1350 else im.crop((0, 240, 1080, 1680))
W = 780; tw = (W - 4) // 3; th = int(tw * 4 / 3); out = {}
for k, L in G.items():
    S = Image.new('RGB', (W, 3 * th + 4 + 90), (255, 255, 255)); d = ImageDraw.Draw(S); d.text((20, 28), NAME[k], font=F, fill=(20, 20, 20))
    for i, n in enumerate(L):
        im = crop34(Image.open(T + n + '.jpg').convert('RGB')).resize((tw, th), Image.LANCZOS); S.paste(im, ((i % 3) * (tw + 2), 90 + (i // 3) * (th + 2)))
    S.save(T + f'grid/profile-grid-{k}.jpg', quality=88); out[k] = S
A = Image.new('RGB', (3 * W + 2 * 40, out['k1'].height), (255, 255, 255))
for i, k in enumerate(['k1', 'k2', 'k3']): A.paste(out[k], (i * (W + 40), 0))
A.save(T + 'grid/profile-grids-3-shops.jpg', quality=86); print(A.size)
