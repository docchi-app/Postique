#!/usr/bin/env python3
"""
Builds the sample photos from scripts/samples.json.

  python3 scripts/samples.py            # encode the photos that have no files yet, write registry + credits
  python3 scripts/samples.py --all      # encode every photo again (photos with neither `src` nor `photoPath` keep their files)

Needs python3 with Pillow (WebP support) and curl. Raw downloads go to scripts/.raw (git-ignored).
Outputs (these are what gets committed):
  public/samples/thumb/<file>.webp|.jpg   long side 480, aim <= 20 KB
  public/samples/full/<file>.webp|.jpg    long side 1440, aim <= 110 KB
  public/samples/CREDITS.md               one row per file
  src/engine/samples.data.ts              the registry the app reads
See scripts/samples.md for how to add a photo.
"""
import hashlib, io, json, math, os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'scripts', '.raw')
OUT = os.path.join(ROOT, 'public', 'samples')
LIST = os.path.join(ROOT, 'scripts', 'samples.json')
DATA = os.path.join(ROOT, 'src', 'engine', 'samples.data.ts')

THUMB_SIDE, THUMB_AIM = 480, 13 * 1024
FULL_SIDE, FULL_AIM = 1440, 110 * 1024
LETTERS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'


def raw_path(e):
    return os.path.join(RAW, e['id'] + '.jpg')


def download(e):
    # A committed, already cropped source (e.g. the before/after pair): nothing to fetch.
    if e.get('src'):
        return os.path.join(ROOT, e['src'])
    p = raw_path(e)
    if os.path.exists(p):
        return p
    os.makedirs(RAW, exist_ok=True)
    # Explicit size params: the photo is never fetched bigger than needed.
    url = f"https://images.unsplash.com/{e['photoPath']}?fm=jpg&q=85&w={max(1600, e.get('side', 0))}&fit=max&auto=format"
    subprocess.run(['curl', '-sS', '-m', '90', '-f', '-o', p, url], check=True)
    return p


def made():
    """Rows of the registry whose four files are all there, by id."""
    if not os.path.exists(DATA):
        return {}
    rows = [json.loads(l.strip().rstrip(',')) for l in open(DATA) if l.startswith('  {"id"')]
    ok = lambda r: all(os.path.exists(os.path.join(OUT, s, f"{r['file']}.{x}")) for s in ('thumb', 'full') for x in ('webp', 'jpg'))
    return {r['id']: r for r in rows if ok(r)}


def fit(im, side):
    im = im.copy()
    im.thumbnail((side, side), Image.LANCZOS)
    return im


def webp_under(im, aim, floor):
    """Highest quality (from 82 down) whose file is <= aim bytes; never below floor."""
    best = None
    for q in range(82, floor - 1, -3):
        b = io.BytesIO()
        im.save(b, 'WEBP', quality=q, method=6)
        best = (q, b.getvalue())
        if len(best[1]) <= aim:
            break
    return best


def jpeg(im, q):
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=q, optimize=True, progressive=True)
    return b.getvalue()


def lin(v):
    c = v / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def luma_code(im):
    """8×8 relative luminance of the photo, one character per cell: index = round(sqrt(L) * 61)."""
    small = im.convert('RGB').resize((8, 8), Image.BOX)
    out = ''
    for y in range(8):
        for x in range(8):
            r, g, b = small.getpixel((x, y))
            L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
            out += LETTERS[max(0, min(61, round(math.sqrt(L) * 61)))]
    return out


def main():
    entries = json.load(open(LIST))
    done, again = made(), '--all' in sys.argv
    for sub in ('thumb', 'full'):
        os.makedirs(os.path.join(OUT, sub), exist_ok=True)
    keep = set()
    rows, defs = [], []
    for e in entries:
        if e.get('files'):
            # The same photo as another entry, with its own focus: one set of files for both.
            d = next(d for d in defs if d['id'] == e['files']) | {k: e[k] for k in ('id', 'focus', 'fallback', 'alt')}
            defs.append(d)
            rows.append(e | {'file': d['file'], 'kb': round(d['kb']), 'tkb': round(d['tkb'])})
            continue
        has_source = bool(e.get('src') or e.get('photoPath'))
        if e['id'] in done and not (again and has_source):
            # Encoded before: the files stay as they are; what is written by hand comes from the list.
            d = done[e['id']] | {k: e[k] for k in ('focus', 'fallback', 'alt')}
            keep |= {f"{s}/{d['file']}.{x}" for s in ('thumb', 'full') for x in ('webp', 'jpg')}
            defs.append(d)
            rows.append(e | {'file': d['file'], 'kb': round(d['kb']), 'tkb': round(d['tkb'])})
            continue
        if not has_source:
            sys.exit(f"{e['id']}: no files yet, and no `src` or `photoPath` to make them from")
        im = Image.open(download(e)).convert('RGB')
        # Quality comes down first; a photo that is still over its aim at the quality floor is also made a little smaller.
        # `side` in the list: a photo that runs behind a whole post, stretched over all its slides, is made larger.
        aim = FULL_AIM * 3 if e.get('side') else FULL_AIM
        for side in ((e['side'],) if e.get('side') else (FULL_SIDE, 1300, 1180)):
            full = fit(im, side)
            fq, fw = webp_under(full, aim, 40)
            if len(fw) <= aim:
                break
        for side in (THUMB_SIDE, 440):
            thumb = fit(im, side)
            tq, tw = webp_under(thumb, THUMB_AIM, 34)
            if len(tw) <= THUMB_AIM:
                break
        h = hashlib.sha1(fw).hexdigest()[:6]
        base = f"{e['id']}.{h}"
        files = {
            f'full/{base}.webp': fw,
            f'thumb/{base}.webp': tw,
            f'full/{base}.jpg': jpeg(full, 68),
            f'thumb/{base}.jpg': jpeg(thumb, 62),
        }
        for rel, data in files.items():
            with open(os.path.join(OUT, rel), 'wb') as f:
                f.write(data)
            keep.add(rel)
        flag = ''
        if len(fw) > aim:
            flag += ' FULL-OVER'
        if len(tw) > THUMB_AIM:
            flag += ' THUMB-OVER'
        print(f"{e['id']:22s} full {full.size} q{fq} {len(fw)/1024:5.1f}KB  thumb {thumb.size} q{tq} {len(tw)/1024:4.1f}KB{flag}")
        defs.append({
            'id': e['id'], 'file': base, 'w': full.size[0], 'h': full.size[1], 'tw': thumb.size[0], 'th': thumb.size[1],
            'focus': e['focus'], 'luma': luma_code(full), 'fallback': e['fallback'], 'alt': e['alt'],
            'kb': round(len(fw) / 1024, 1), 'tkb': round(len(tw) / 1024, 1),
        })
        rows.append(e | {'file': base, 'kb': round(len(fw) / 1024), 'tkb': round(len(tw) / 1024)})
    # Remove files of photos that are no longer in the list.
    for sub in ('thumb', 'full'):
        for name in os.listdir(os.path.join(OUT, sub)):
            if f'{sub}/{name}' not in keep:
                os.remove(os.path.join(OUT, sub, name))

    ids = ', '.join(json.dumps(d['id']) for d in defs)
    lines = [
        '// Generated by scripts/samples.py from scripts/samples.json. Do not edit by hand.',
        "import type { SceneName } from './types';",
        '',
        'export type SampleDef = {',
        '  id: string;',
        '  /** File base name under public/samples/{thumb,full}/ (id plus a short content hash, so a changed photo is a new URL). */',
        '  file: string;',
        '  /** Pixel size of the full and the thumb file. */',
        '  w: number;',
        '  h: number;',
        '  tw: number;',
        '  th: number;',
        '  /** The point to keep in frame, 0..1, set by hand. */',
        '  focus: { x: number; y: number };',
        '  /** 8×8 brightness of the photo, 64 characters (see decodeLuma in samples.ts). */',
        '  luma: string;',
        '  /** The cartoon scene shown until the photo loads, and offline. */',
        '  fallback: SceneName;',
        '  alt: string;',
        '  /** Size of the full and the thumb WebP in KB. */',
        '  kb: number;',
        '  tkb: number;',
        '};',
        '',
        f'export type SampleId = {" | ".join(json.dumps(d["id"]) for d in defs)};',
        '',
        'export const SAMPLE_LIST: SampleDef[] = [',
    ]
    for d in defs:
        lines.append('  ' + json.dumps(d, ensure_ascii=False) + ',')
    lines.append('];')
    open(DATA, 'w').write('\n'.join(lines) + '\n')

    cred = {e['id']: {'by': e['photographer'], 'page': e['page']} | ({} if e['license'] == 'Unsplash License' else {'licence': e['license']})
            for e in entries}
    open(os.path.join(ROOT, 'src', 'engine', 'credits.data.ts'), 'w').write(
        '// Generated by scripts/samples.py. Fetched only when the Photo credits page is opened.\n'
        'export const CREDITS: Record<string, { by: string; page: string; licence?: string }> = ' + json.dumps(cred, ensure_ascii=False, indent=1) + ';\n')

    today = max(e.get('fetched', '') for e in entries)
    md = ['# Sample photo credits', '',
          'Sample photos are from [Unsplash](https://unsplash.com) under the standard [Unsplash License](https://unsplash.com/license),',
          'or from [Pixabay](https://pixabay.com) under the [Pixabay Content License](https://pixabay.com/service/license-summary/),',
          'or from [Pexels](https://www.pexels.com) under the [Pexels License](https://www.pexels.com/license/): each row names its own.',
          'All are free to use, including commercially, with no permission or credit needed.',
          'No Unsplash+ (premium) image is used. Photographers are credited here and in the app (About / Photo credits).',
          'Files are re-encoded to WebP (and a JPEG fallback) at two sizes; the before/after pair is also cropped to 4:5.', '',
          '| File | Source | Photographer | Licence | Fetched |', '| --- | --- | --- | --- | --- |']
    for r in rows:
        who = r['photographer'] + (f" ({r['handle']})" if r.get('handle') else '')
        md.append(f"| `{r['file']}` (thumb/, full/) | {r['page']} | {who} | {r['license']} | {r.get('fetched', today)} |")
    open(os.path.join(OUT, 'CREDITS.md'), 'w').write('\n'.join(md) + '\n')
    tot_t = sum(d['tkb'] for d in defs)
    tot_f = sum(d['kb'] for d in defs)
    print(f"{len(defs)} photos, thumbs {tot_t:.0f} KB total, fulls {tot_f:.0f} KB total")


if __name__ == '__main__':
    main()
