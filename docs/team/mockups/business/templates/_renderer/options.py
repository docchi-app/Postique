# Round 2 (D-A3): option contact sheets. python3 options.py jobs -> renders tiles; python3 options.py sheets -> options/<tpl>-options.jpg
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
TILES = os.environ.get('TILES', '/tmp/claude-0/s/159725623311/scratchpad/tiles')
OPT = {'newin': ['scallop', 'print', 'cameo', 'stack'], 'reel': ['scallop', 'stack', 'cameo', 'bleed'], 'prices': ['print', 'deckle', 'scallop'],
       'offer': ['circle', 'scallopc', 'ticket', 'stamp'], 'love': ['print', 'stack', 'deckle'], 'restock': ['bleed', 'print', 'deckle', 'cameo'],
       'ba': ['split', 'diptych', 'stack'], 'fest': ['tag', 'stamp', 'roundel', 'garland']}
DEF = {'newin': 'scallop print cameo', 'reel': 'scallop stack cameo', 'prices': 'scallop print deckle', 'offer': 'scallopc ticket circle', 'love': 'print stack deckle',
       'restock': 'bleed print deckle', 'ba': 'split split split', 'fest': 'tag stamp roundel'}
DEFSIZE = {'prices': {'k1': 'S', 'k2': 'M', 'k3': 'M'}}
CFG = {'newin': ('k1', {'slide': 0}), 'reel': ('k3', {'fmt': 'story', 't': 0, 'beat': 0.6667}), 'prices': ('k2', {}), 'offer': ('k1', {'fmt': 'story'}),
       'love': ('k2', {'slide': 1}), 'restock': ('k2', {'fmt': 'story'}), 'ba': ('k3', {'slide': 0}), 'fest': ('k2', {})}
SIZED = {'newin', 'reel', 'prices', 'offer', 'restock', 'fest'}
def kitdef(tpl, k):
    d = {'frame': DEF[tpl].split()[int(k[1]) - 1], 'size': DEFSIZE.get(tpl, {}).get(k, 'M')}
    if tpl == 'fest' and k in ('k1', 'k3'): d['swatch'] = 'deep'
    return d
def rows(tpl):
    X, base = CFG[tpl]; R = []
    R.append(('Default for each shop', [(f'{k.upper()} default', dict(tpl=tpl, kit=k, **base, **kitdef(tpl, k))) for k in (['k3'] if tpl == 'ba' else ['k1', 'k2', 'k3'])]))
    d = kitdef(tpl, X)
    if tpl in SIZED:
        R.append((f'Photo size ({X.upper()})', [(f'Size {s}' + (' (no band)' if tpl == 'prices' and s == 'S' else ''), dict(tpl=tpl, kit=X, **base, **{**d, 'size': s})) for s in 'SML']))
    if tpl == 'offer':
        R.append(('Photo size, Reels cut (safe zone y 230-1482, right rail clear)', [(f'Reel cut, size {s}', dict(tpl=tpl, kit=X, **base, target='reel', **{**d, 'size': s})) for s in 'SML']))
    fr = [(f'Frame: {f}', dict(tpl=tpl, kit=X, **base, **{**d, 'frame': f})) for f in OPT[tpl]]
    if tpl == 'fest': fr.append(('garland, sharp photo', dict(tpl=tpl, kit='k1', **base, **{**kitdef(tpl, 'k1'), 'frame': 'garland'}, photos=[{'n': 'k1-cake2', 'fy': 55, 'hr': 1}])))
    if tpl == 'reel': fr.append(('bleed, sharp photo (K1)', dict(tpl=tpl, kit='k1', **base, **{**kitdef(tpl, 'k1'), 'frame': 'bleed'})))
    R.append((f'Frame shape ({X.upper()})', fr))
    if tpl == 'ba': d = {**d, 'frame': 'diptych'}  # the full-bleed split has no ground, so colour is shown on the diptych
    col = [(f'Colour: {c}', dict(tpl=tpl, kit=X, **base, **{**d, 'swatch': c})) for c in ['tint', 'mid', 'deep']]
    col.append(('Bold', dict(tpl=tpl, kit=X, **base, **{k: v for k, v in d.items() if k != 'swatch'}, look='bold')))
    R.append((f'Colour (kit swatches) and Bold ({X.upper()})' + (', on the diptych' if tpl == 'ba' else ''), col))
    return R
if sys.argv[1] == 'jobs':
    J = []
    for tpl in OPT:
        for ri, (_, tiles) in enumerate(rows(tpl)):
            for ti, (lab, j) in enumerate(tiles): J.append({**j, 'out': f'{tpl}-{ri}-{ti}.jpg'})
    json.dump(J, open(TILES + '/jobs.json', 'w')); print(len(J))
else:
    rep = json.load(open(TILES + '/report.json'))
    F = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 22); Fs = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 16)
    Fh = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf', 34)
    TITLE = {'newin': 'New in', 'reel': 'Product Reel (frame 0)', 'prices': 'Price list', 'offer': 'Offer (Status 9:16 + Reels cut)', 'love': 'Customer love (chat slide)', 'restock': 'Restock (Status 9:16)', 'ba': 'Before / after', 'fest': 'Festival + order'}
    for tpl in OPT:
        R = rows(tpl); tw = 280
        story = CFG[tpl][1].get('fmt') == 'story'; th = int(tw * (1920 if story else 1350) / 1080)
        ncol = max(len(t) for _, t in R); W = 40 + ncol * (tw + 24); rowh = 44 + th + 70
        S = Image.new('RGB', (W, 120 + len(R) * rowh + 20), (28, 26, 24)); d = ImageDraw.Draw(S)
        d.text((40, 34), f'{TITLE[tpl]}: options (one knob changes per tile; every combination is checked in round2-check.json)', font=Fh, fill=(240, 235, 228))
        y = 120
        for ri, (rl, tiles) in enumerate(R):
            d.text((40, y), rl, font=F, fill=(200, 190, 175))
            for ti, (lab, j) in enumerate(tiles):
                x = 40 + ti * (tw + 24); n = f'{tpl}-{ri}-{ti}.jpg'
                im = Image.open(f'{TILES}/{n}').convert('RGB').resize((tw, th), Image.LANCZOS); S.paste(im, (x, y + 34))
                r = rep[n]; ok = r['pass']
                if r.get('auto'):  # the app hides this chip for this shop: grey the tile
                    ov = Image.new('RGB', (tw, th), (28, 26, 24)); S.paste(Image.blend(im, ov, 0.72), (x, y + 34))
                    d.text((x + 16, y + 34 + th // 2 - 30), 'Hidden for this shop:', font=F, fill=(240, 235, 228)); d.text((x + 16, y + 34 + th // 2), 'needs a sharper photo', font=F, fill=(240, 235, 228))
                d.text((x, y + 40 + th), lab, font=F, fill=(240, 235, 228))
                if r.get('auto'): continue
                d.text((x, y + 66 + th), ('PASS' if ok else 'FAIL') + f"  {r['minFs']:g} px · {'safe' if not r['unsafe'] else 'UNSAFE'} · {r['loud']} loud · {'clear' if not (r.get('overlap') or r.get('onPhoto')) else 'OVERLAP'}", font=Fs, fill=(140, 200, 140) if ok else (240, 110, 100))
            y += rowh
        os.makedirs(T + 'options', exist_ok=True); S.save(T + f'options/{tpl}-options.jpg', quality=84); print(tpl, S.size)
