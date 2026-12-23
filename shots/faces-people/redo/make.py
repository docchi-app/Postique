#!/usr/bin/env python3
"""Redo the strips: python3 make.py <code checkout> <out folder>   (needs curl, Pillow, and node_modules in the checkout)
Works in a throwaway worktree of the checkout's HEAD, so no photo ever lands in a code branch."""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw

repo, out = (os.path.abspath(a) for a in sys.argv[1:3])
here = os.path.dirname(os.path.abspath(__file__))
photos = json.load(open(here + '/photos.json'))
# Swaps per carousel: this photo trades places with that one (two faces far apart do not fit a narrow print; mothers for Her hands).
SWAPS = {'didi-ki-shaadi': [('p05', 'p23'), ('p18', 'p21')], 'sea-line': [('p05', 'p07')], 'december-kept': [('p18', 'p04'), ('p20', 'p02')],
         'her-hands': [('p05', 'p16'), ('p03', 'p20'), ('p06', 'p09'), ('p07', 'p19'), ('p08', 'p17')], 'two-days-udaipur': [('p20', 'p08')]}
NAMES = ['didi-ki-shaadi', 'sea-line', 'december-kept', 'her-hands', 'two-days-udaipur', 'six-yards']
tmp = tempfile.mkdtemp()
wt = tmp + '/wt'
def run(*a, cwd=None):
    return subprocess.run(a, cwd=cwd or wt, check=True, capture_output=True, text=True).stdout
run('git', 'worktree', 'add', '--detach', wt, 'HEAD', cwd=repo)
try:
    os.symlink(repo + '/node_modules', wt + '/node_modules')
    faces = wt + '/qa/design-engine/faces/'
    entries = []
    for p in photos:
        raw = f"{tmp}/{p['name']}.src"
        run('curl', '-sS', '-f', '--retry', '3', '-A', 'Mozilla/5.0', '-e', 'https://pixabay.com/', '-o', raw, p['url'])
        im = Image.open(raw).convert('RGB')
        im.thumbnail((1080, 1080), Image.LANCZOS)
        im.save(faces + p['name'] + '.jpg', quality=88)
        entries.append(dict(id=p['name'], w=im.width, h=im.height, people=len(p['missed']), missed=p['missed']))
    def write(e):
        open(faces + 'faces.json', 'w').write(json.dumps(e, indent=1))
    write(entries)
    print(run('node', 'qa/design-engine/show.mjs', '--find'))
    entries = json.load(open(faces + 'faces.json'))
    def same(a, b):  # the middle of one box lies in the other
        return abs(a[0] + a[2] / 2 - b[0] - b[2] / 2) < b[2] / 2 and abs(a[1] + a[3] / 2 - b[1] - b[3] / 2) < b[3] / 2
    for e in entries:
        e['missed'] = [m for m in e['missed'] if not any(same(m, f) for f in e.get('found', []))]
    os.makedirs(out, exist_ok=True)
    json.dump(entries, open(out + '/faces-found.json', 'w'))
    log, at = [], 0
    for name in NAMES:
        design = f'src/templates/designs/{name}.json'
        n = len(json.load(open(f'{wt}/{design}'))['samples'])
        # Each carousel starts where the one before stopped, in list order, round and round.
        k = at % len(entries)
        e = entries[k:] + entries[:k]
        at += n
        for a, b in SWAPS.get(name, []):
            i, j = (next(x for x, q in enumerate(e) if q['id'] == w) for w in (a, b))
            e[i], e[j] = e[j], e[i]
        write(e)
        log.append(f"{name}: photos from {e[0]['id']}, {n} in list order")
        run('node', 'qa/design-engine/show.mjs', design, tmp + '/r', '--faces', '--big')
        log.append(run('node', 'qa/design-engine/cuts.mjs', design).rstrip())
        im = Image.open(f'{tmp}/r/{name}-faces.jpg').convert('RGB')
        q = 90
        while True:
            im.save(f'{out}/{name}.jpg', quality=q, optimize=True)
            if os.path.getsize(f'{out}/{name}.jpg') < 1_450_000: break
            q -= 4
    open(out + '/cuts.txt', 'w').write('\n'.join(log) + '\n')
    print('\n'.join(log))
    strips = [Image.open(f'{out}/{n}.jpg') for n in NAMES]
    W = 2400
    strips = [s.resize((W, round(s.height * W / s.width)), Image.LANCZOS) for s in strips]
    sheet = Image.new('RGB', (W, sum(s.height + 36 for s in strips)), 'white')
    y = 0
    for n, s in zip(NAMES, strips):
        ImageDraw.Draw(sheet).text((8, y + 12), n, fill='black')
        sheet.paste(s, (0, y + 36))
        y += s.height + 36
    sheet.save(out + '/contact-sheet.jpg', quality=85, optimize=True)
finally:
    run('git', 'worktree', 'remove', '--force', wt, cwd=repo)
