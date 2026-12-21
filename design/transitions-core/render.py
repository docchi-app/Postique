#!/usr/bin/env python3
"""Transitions-core MOCKUP renderer (prototype, NOT app code).
Standalone: numpy + PIL + ffmpeg. Re-implements the *look* of the app's transitions (src/engine/beat/transitions.ts: fade, slide, whip,
zoom, flash, glitch) with the new rules R1-R4 (D-085/D-086): change lands ON a beat, the transition fills the time BEFORE it.
Usage: python3 design/transitions-core/render.py [outdir]   (needs: ffmpeg, Pillow, numpy; reads music/v1 + public/samples read-only)
"""
import json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'design', 'transitions-core', 'out')
W, H, FPS = 540, 960, 30
os.makedirs(OUT, exist_ok=True)
INTER = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
def font(sz, w='Bold'): return ImageFont.truetype(INTER % w, int(sz))

# ------------------------------------------------------------------ assets
SAMPLES = os.path.join(ROOT, 'public', 'samples', 'full')
_photo_cache = {}
def photo(name):
    if name not in _photo_cache:
        f = [x for x in os.listdir(SAMPLES) if x.startswith(name + '.') and x.endswith('.jpg')]
        im = Image.open(os.path.join(SAMPLES, f[0])).convert('RGB')
        _photo_cache[name] = im
    return _photo_cache[name]

def cover(im, w, h, zoom=1.0, dx=0.0):
    """cover-crop `im` to w x h with optional zoom (>=1) about the centre and a horizontal drift (-1..1)."""
    s = max(w / im.width, h / im.height) * zoom
    nw, nh = im.width * s, im.height * s
    x0 = (nw - w) / 2 + dx * (nw - w) / 2; y0 = (nh - h) / 2
    box = (x0 / s, y0 / s, (x0 + w) / s, (y0 + h) / s)
    return im.resize((w, h), Image.BILINEAR, box=box)

def music(track):
    idx = json.load(open(os.path.join(ROOT, 'music/v1/index.json')))['tracks']
    t = next(x for x in idx if x['id'] == track)
    m = json.load(open(os.path.join(ROOT, 'music/v1', t['map'])))
    return dict(file=os.path.join(ROOT, 'music/v1', t['file']), bpm=m['bpm'], beats=m['beats'], downbeats=m.get('downbeats', m['beats'][::4]), title=t['title'])

# ------------------------------------------------------------------ transitions (prototype ports)
def ease(p): return p * p * (3 - 2 * p)
def _blur_h(a, k):
    if k < 1: return a
    out = np.zeros_like(a, dtype=np.float32)
    for j in range(-k, k + 1, max(1, k // 3)): out += np.roll(a, j, axis=1)
    return out / len(range(-k, k + 1, max(1, k // 3)))
def scale(a, s):
    if abs(s - 1) < 1e-3: return a
    im = Image.fromarray(a); nw, nh = int(W * s), int(H * s)
    im = im.resize((nw, nh), Image.BILINEAR)
    l, t = (nw - W) // 2, (nh - H) // 2
    return np.asarray(im.crop((l, t, l + W, t + H)))
def rng(seed):
    a = [seed & 0xffffffff]
    def r():
        a[0] = (a[0] * 1664525 + 1013904223) & 0xffffffff
        return a[0] / 4294967296
    return r

def blend(kind, out, inn, p, seed, auto=False):
    """p in (0,1): 0 = plain outgoing, 1 = plain incoming (the beat). auto=True adds Auto's gentle camera drift so it is never pixel-identical to the named one (R4)."""
    o = out.astype(np.float32); i = inn.astype(np.float32)
    if auto:  # drift: outgoing pushes in a touch, incoming settles
        out = scale(out, 1 + 0.05 * p); inn = scale(inn, 1.05 - 0.05 * p); o = out.astype(np.float32); i = inn.astype(np.float32)
    e = ease(p)
    if kind == 'fade':
        return (o * (1 - e) + i * e).astype(np.uint8)
    if kind == 'slide':
        x = int(round(e * W)); r = np.empty_like(out)
        r[:, :W - x] = out[:, x:]; r[:, W - x:] = inn[:, :x]; return r
    if kind == 'whip':
        x = int(round(e * W)); sm = int(W * 0.09 * math.sin(math.pi * p))
        r = np.empty_like(o); r[:, :W - x] = o[:, x:]; r[:, W - x:] = i[:, :x]
        return _blur_h(r, sm).astype(np.uint8)
    if kind == 'zoom':
        a = scale(out, 1 + 0.30 * p ** 1.2).astype(np.float32); b = scale(inn, 1 + 0.22 * (1 - p) ** 2.2).astype(np.float32)
        m = ease(min(1, max(0, (p - 0.45) / 0.55)))
        r = a * (1 - m) + b * m
        r = r + (255 - r) * (0.30 * math.sin(math.pi * p) ** 2)
        return np.clip(r, 0, 255).astype(np.uint8)
    if kind == 'flash':
        m = ease(min(1, max(0, (p - 0.5) / 0.5)))
        base = o * (1 - m) + i * m
        w = 0.95 * math.sin(math.pi * min(1, p * 1.1)) ** 1.6
        return np.clip(base + (255 - base) * w, 0, 255).astype(np.uint8)
    if kind == 'glitch':
        k = math.sin(math.pi * p) ** 0.8; r = rng(seed * 131 + int(p * 97))
        base = (o if p < 0.5 else i).copy(); other = i if p < 0.5 else o
        for _ in range(8 + int(r() * 6)):
            y = int(r() * H * 0.92); sh = max(4, int((0.02 + r() * 0.07) * H)); dx = int((r() - 0.5) * 2 * k * W * 0.14)
            src = other if r() < 0.3 * k + (0.5 if p > 0.5 else 0) * 0 else base
            if r() > 0.35 + 0.65 * k: continue
            sl = np.roll(src[y:y + sh], dx, axis=1).copy()
            col = np.array([0, 229, 255] if r() < 0.5 else [255, 0, 128], np.float32)
            sl = sl + (255 - sl) * 0.0; sl[:, :, :] = np.clip(sl * (1 - .22 * k) + col * .22 * k, 0, 255)
            base[y:y + sh] = sl
        m = ease(min(1, max(0, (p - 0.5) / 0.5)))
        return np.clip(base * (1 - 0.0) if p < 0.5 else base * (1 - 0) , 0, 255).astype(np.uint8) if m < 0 else np.clip(o * (1 - e) * 0 + base, 0, 255).astype(np.uint8)
    return inn

# R4 Auto pools: strength from Look Motion. Calm fades, Lively mixes, Bold punches / whips.
AUTO_POOL = {'calm': ['fade', 'slide', 'fade', 'fade', 'slide'], 'lively': ['slide', 'zoom', 'fade', 'whip', 'zoom'], 'bold': ['whip', 'zoom', 'glitch', 'flash', 'whip', 'zoom']}
# R2 length from the beat grid (fraction of a beat, minimum frames). Bold = short snap just before the beat.
LEN = {'calm': (0.5, 4), 'lively': (0.4, 4), 'bold': (0.18, 3)}
def window_frames(level, beat_frames): f, mn = LEN[level]; return max(mn, int(round(f * beat_frames)))
def pick(tr, level, i): return AUTO_POOL[level][(i * 7 + 3) % len(AUTO_POOL[level])] if tr == 'auto' else tr

# ------------------------------------------------------------------ timeline + render
class Timeline:
    """changes: list of dicts {f: frame of the change, label, screen_out, screen_in}. screens: callables (local_seconds)->uint8 HxWx3."""
    def __init__(s, n_frames, beats_s, downbeats_s, bpm, start_s=0.0):
        s.n = n_frames; s.beat_f = [(b - start_s) * FPS for b in beats_s if 0 <= b - start_s <= n_frames / FPS + 1]
        s.down_f = [(b - start_s) * FPS for b in downbeats_s if 0 <= b - start_s <= n_frames / FPS + 1]; s.bpm = bpm

def render_variant(name, screens, starts, labels, tl, mode, tr='auto', level='lively', skipped_beats=(), title='', note='', music_cfg=None, music_start=0.0, tempo=1.0, legacy=None):
    """screens[k] shows from frame starts[k]. mode 'after' = new rules (transition at every change, ends ON the change frame, which is snapped to a beat by the caller);
    mode 'before' = today: hard cuts, ONE transition straddling the end-card boundary (last change), window 125+125 ms = 7+8 frames of the named/auto pick."""
    changes = list(zip(starts[1:], labels[1:]))
    beat_frames = 60 * FPS / tl.bpm
    win = {}; used = []
    for k, (c, lab) in enumerate(changes, start=1):
        if mode == 'after':
            n = window_frames(level, beat_frames); t = pick(tr, level, k)
            win[k] = (c - n, c, t, n)
        else:
            if k == len(changes):  # today: only the end card gets a transition, +-125 ms around the cut, 'flash' (template autoPref)
                t = legacy or 'fade'; pre = 4; post = 6; win[k] = (c - pre, c + post, t, pre + post)
        used.append(win[k][2] if k in win else 'cut')
    path = os.path.join(OUT, name + '.mp4')
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if music_cfg: cmd += ['-ss', f'{music_start}', '-i', music_cfg['file']] + (['-af', f'atempo={tempo}'] if tempo != 1 else [])
    cmd += ['-t', f'{tl.n / FPS:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
    if music_cfg: cmd += ['-c:a', 'aac', '-b:a', '96k', '-shortest']
    pr = subprocess.Popen(cmd + [path], stdin=subprocess.PIPE)
    def cur(f):  # index of screen showing at frame f
        k = 0
        for j, s in enumerate(starts):
            if f >= s: k = j
        return k
    f_big = font(15, 'Bold'); f_sm = font(12, 'SemiBold'); f_pill = font(17, 'Bold')
    prev_cache = {}
    for f in range(tl.n):
        k = cur(f); img = screens[k]((f - starts[k]) / FPS)
        for kk, (a, b, t, n) in win.items():
            if a <= f < b and t != 'cut':
                out_s = screens[kk - 1]; in_s = screens[kk]
                c = starts[kk]
                p = (f - a + 1) / (n + 1)
                o = out_s((f - starts[kk - 1]) / FPS); i = in_s(max(0.0, (f - c) / FPS))
                img = blend(t, o, i, p, kk, auto=(tr == 'auto' and mode == 'after'))
                break
        pr.stdin.write(overlay(img, f, tl, starts, labels, win, skipped_beats, title, note, f_big, f_sm, f_pill, mode).tobytes())
    pr.stdin.close(); pr.wait()
    return dict(name=name, changes=[c for c, _ in changes], types=used, win=win, size=os.path.getsize(path))

def overlay(img, f, tl, starts, labels, win, skipped, title, note, f_big, f_sm, f_pill, mode):
    im = Image.fromarray(img).convert('RGBA'); ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    # top strip
    d.rounded_rectangle((8, 8, W - 8, 46), 10, fill=(0, 0, 0, 150))
    d.text((18, 14), title, font=f_big, fill=(255, 255, 255, 255)); d.text((18, 31), note, font=f_sm, fill=(255, 255, 255, 200))
    # beat tick: filled dot, flashes on each beat (bigger + orange on a bar's first beat), hollow for skipped beats
    t_dot = None
    for bi, b in enumerate(tl.beat_f):
        if 0 <= f - b < 6: t_dot = (bi, b, f - b)
    cx, cy = W - 30, 27
    d.ellipse((cx - 10, cy - 10, cx + 10, cy + 10), outline=(255, 255, 255, 120), width=2)
    if t_dot:
        bi, b, age = t_dot; down = any(abs(b - x) < .5 for x in tl.down_f); a = int(255 * (1 - age / 6)); r = 9 if down else 6
        col = (255, 140, 0, a) if down else (255, 255, 255, a)
        if bi in skipped: d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=col, width=2)
        else: d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)
    # bottom timeline
    y0 = H - 40; d.rounded_rectangle((8, y0 - 14, W - 8, H - 10), 8, fill=(0, 0, 0, 150))
    x = lambda fr: 18 + (W - 36) * fr / tl.n
    for bi, b in enumerate(tl.beat_f):
        h = 9 if any(abs(b - dd) < .5 for dd in tl.down_f) else 5
        d.line((x(b), y0 + 8 - h, x(b), y0 + 8), fill=(255, 255, 255, 70 if bi in skipped else 150), width=1)
    for (c, lab) in zip(starts[1:], labels[1:]):
        d.polygon([(x(c), y0 - 2), (x(c) + 4, y0 + 2), (x(c), y0 + 6), (x(c) - 4, y0 + 2)], fill=(255, 140, 0, 255))
    d.line((x(f), y0 - 6, x(f), y0 + 12), fill=(255, 255, 255, 255), width=2)
    # change label pill for ~0.6 s around a change: what the change is, which beat it landed on, which transition leads in
    for kk, (c, lab) in enumerate(zip(starts[1:], labels[1:]), start=1):
        if c - 14 <= f <= c + 14:
            bi = int(np.argmin([abs(c - b) for b in tl.beat_f])); off = c - tl.beat_f[bi]
            w = win.get(kk); tn = (f'{w[2]} {w[3]}f' if w else 'hard cut')
            txt = f'{lab}  |  beat {bi + 1}  {off:+.1f}f  |  {tn}'
            tw = d.textlength(txt, font=f_sm)
            d.rounded_rectangle((W / 2 - tw / 2 - 10, 56, W / 2 + tw / 2 + 10, 80), 8, fill=(255, 140, 0, 230))
            d.text((W / 2 - tw / 2, 61), txt, font=f_sm, fill=(20, 10, 0, 255))
    return Image.alpha_composite(im, ov).convert('RGB')

# ------------------------------------------------------------------ "templates" (prototype approximations, not the real renderers)
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
PH12 = ['golden-field', 'diya-diwali', 'holi-colour', 'goa-beach-wide', 'monsoon-rain', 'himachal-road', 'cake-candles', 'jaipur-gate', 'chai-hand', 'friends-dhaba', 'night-city-neon', 'sunrise-road']
def txt(im, s, xy, f, fill=(255, 255, 255), shadow=True, anchor='mm'):
    d = ImageDraw.Draw(im)
    if shadow: d.text((xy[0] + 2, xy[1] + 3), s, font=f, fill=(0, 0, 0), anchor=anchor)
    d.text(xy, s, font=f, fill=fill, anchor=anchor)
def shade(im, a=0.45):
    g = np.linspace(0, 1, H)[:, None, None]; arr = np.asarray(im).astype(np.float32)
    arr = arr * (1 - a * (0.35 + 0.65 * g)); return Image.fromarray(arr.astype(np.uint8))
def photo_screen(name, caption=None, sub=None, dur=1.0, drift=1):
    ph = photo(name)
    def fn(lt):
        z = 1.0 + 0.05 * min(1, lt / max(dur, .5)); im = cover(ph, W, H, z, drift * (lt / max(dur, .5) - .5) * .3)
        if caption:
            im = shade(im, .5); txt(im, caption, (W / 2, H * 0.80), font(64 if len(caption) < 9 else 52, 'ExtraBold'))
            if sub: txt(im, sub, (W / 2, H * 0.88), font(26, 'SemiBold'))
        return np.asarray(im)
    return fn
def cover_screen(year='2026'):
    def fn(lt):
        im = Image.new('RGB', (W, H), (24, 18, 40)); ph = cover(photo('sunset-silhouette'), W, H, 1.04); im = shade(ph, .55)
        txt(im, 'TWELVE FRAMES', (W / 2, H * .38), font(34, 'Bold')); txt(im, year, (W / 2, H * .5), font(150, 'ExtraBold'))
        txt(im, 'one year, month by month', (W / 2, H * .6), font(24, 'SemiBold')); return np.asarray(im)
    return fn
def end_screen(title, sub, ph='friends-citylights'):
    def fn(lt):
        im = shade(cover(photo(ph), W, H, 1.0 + .03 * min(1, lt)), .6)
        txt(im, title, (W / 2, H * .45), font(70, 'ExtraBold')); txt(im, sub, (W / 2, H * .55), font(28, 'SemiBold')); return np.asarray(im)
    return fn
def snap(tl_beats, t):  # nearest beat to time t (seconds) -> frame
    b = min(tl_beats, key=lambda x: abs(x - t)); return int(round(b * FPS))
def beat_frames_at(beats, idxs): return [int(round(beats[i] * FPS)) for i in idxs]

def clip_dur(beats, n_beats, tail=0.0): return beats[n_beats] + tail

def run():
    report = []
    # ---------- Clip 1: Twelve frames, one year. cover 3 beats, 12 months x 1 beat, end card 5 beats (Dhol Bounce 124 BPM)
    M = music('punjabi-dhol-bounce'); b = M['beats']
    idx = [0, 3] + [3 + k for k in range(1, 12)] + [15, 20]   # cover, Jan..Dec starting at beat 3.., end card at beat 15
    # months: Jan at beat 3, Feb 4 ... Dec 14; end card at 15; clip ends at beat 20
    starts_b = [0, 3] + [3 + k for k in range(1, 12)] + [15]
    st = beat_frames_at(b, starts_b); n = int(round(b[20] * FPS)); labels = ['cover'] + [m[:3] for m in MONTHS] + ['end card']
    scr = [cover_screen()] + [photo_screen(PH12[k], MONTHS[k].upper(), '2026', dur=.5) for k in range(12)] + [end_screen('SEE YOU IN 2027', 'made with Postique')]
    tl = Timeline(n, b, M['downbeats'], M['bpm'])
    for nm, mode, lv, tr, note in [('1a-twelve-frames-BEFORE', 'before', 'lively', 'auto', 'today: hard cuts, one blip at the end card'),
                                   ('1b-twelve-frames-AFTER-lively', 'after', 'lively', 'auto', 'every month = transition, lands on the beat')]:
        report.append(render_variant(nm, scr, st, labels, tl, mode, tr, lv, title=('BEFORE' if mode == 'before' else 'AFTER') + ' | Twelve frames | ' + M['title'] + f" {M['bpm']} BPM", note=note, music_cfg=M, legacy='flash'))
    # ---------- Clip 2: personal photo-cut Reel, cuts every 2 beats (Chai Break would be slow; use Desi Swag 104)
    M = music('punjabi-desi-swag'); b = M['beats']; nb = 20
    names = ['friends-dhaba', 'mumbai-seaface', 'thali', 'kerala-backwater', 'holi-colour', 'jaipur-gate', 'chai-hand', 'goa-beach-wide', 'night-city-neon', 'sunrise-road']
    sb = list(range(0, nb, 2)); st = beat_frames_at(b, sb); n = int(round(b[nb] * FPS)); labels = [f'photo {i + 1}' for i in range(len(sb))]
    scr = [photo_screen(nm, dur=2) for nm in names[:len(sb)]]; tl = Timeline(n, b, M['downbeats'], M['bpm'])
    for nm, lv, tr, note in [('2a-photo-reel-AFTER-Auto-Calm', 'calm', 'auto', 'Look Motion Calm: Auto = soft fades/slides, ~1/2 beat'),
                             ('2b-photo-reel-AFTER-Auto-Bold', 'bold', 'auto', 'Look Motion Bold: Auto = whip/zoom/glitch/flash snaps before the beat'),
                             ('2c-photo-reel-AFTER-named-Fade-Calm', 'calm', 'fade', 'named Fade, Calm length (compare with 2a)'),
                             ('2d-photo-reel-AFTER-named-Whip-Bold', 'bold', 'whip', 'named Whip, Bold length (compare with 2b)')]:
        report.append(render_variant(nm, scr, st, labels, tl, 'after', tr, lv, title='AFTER | Photo Reel | ' + ('Auto ' if tr == 'auto' else 'Named ') + (tr if tr != 'auto' else lv.title()), note=note, music_cfg=M))
    # ---------- Clip 3: Creator template (offer ticket) - screens approximate the Creator motion frames of cr-offer-reel916
    M = music('edm-neon-drop'); b = M['beats']; nb = 20
    def offer(i):
        items = [('15%', 'OFF', 'on every order above Rs 1,500', 'friends-citylights'), ('2 for 1', 'Chai', 'Till Sunday, 21 Dec', 'kulhad-chai'), ('Rs 99', 'Mithai box', 'Festive pack', 'mithai'), ('Rs 249', 'Thali', 'Lunch special', 'thali'), ('Rs 149', 'Dosa combo', 'Breakfast, 8-11', 'dosa-breakfast'), ('FREE', 'Delivery', 'This weekend only', 'market-spice')][i]
        def fn(lt):
            im = shade(cover(photo(items[3]), W, H, 1 + .04 * min(1, lt)), .35); d = ImageDraw.Draw(im, 'RGBA')
            d.rounded_rectangle((50, 300, W - 50, 660), 34, fill=(255, 245, 225, 245)); d.ellipse((30, 455, 70, 505), fill=(0, 0, 0, 0))
            d.line((70, 560, W - 70, 560), fill=(150, 110, 70), width=2)
            d.text((W / 2, 410), items[0], font=font(120 if len(items[0]) < 5 else 90, 'ExtraBold'), fill=(160, 40, 20), anchor='mm')
            d.text((W / 2, 510), items[1], font=font(44, 'Bold'), fill=(60, 40, 30), anchor='mm'); d.text((W / 2, 610), items[2], font=font(22, 'SemiBold'), fill=(90, 60, 40), anchor='mm')
            d.text((W / 2, 250), 'SPECIAL OFFER', font=font(26, 'Bold'), fill=(255, 255, 255), anchor='mm'); return np.asarray(im)
        return fn
    sb = [0, 4, 8, 12, 16]; st = beat_frames_at(b, sb); n = int(round(b[nb] * FPS)); labels = ['offer 1', 'offer 2', 'offer 3', 'offer 4', 'offer 5']
    scr = [offer(0), offer(1), offer(2), offer(3), offer(4)]; tl = Timeline(n, b, M['downbeats'], M['bpm'])
    # BEFORE = Creator today: fixed 0.3 s dissolve (9 f) between frames at template timing (seconds, not beat-landed): change at fixed 2.0 s steps
    st_old = [0, 61, 121, 181, 241]; 
    report.append(render_variant('3a-creator-offer-BEFORE', scr, st_old, labels, tl, 'after', 'fade', 'calm', title='BEFORE | Creator offer | today', note='fixed 0.3 s dissolve, template timing (not on the beat)', music_cfg=M) | {'note': 'before uses a fixed 9-frame dissolve'})
    report.append(render_variant('3b-creator-offer-AFTER-Lively', scr, st, labels, tl, 'after', 'auto', 'lively', title='AFTER | Creator offer | Auto Lively', note='same engine as Personal; Creator Auto replaces the fixed dissolve', music_cfg=M))
    # ---------- Clip 4: Countdown 8..1 + end card, every 2 beats (Neon Drop 126)
    nb = 20; sb = list(range(0, 16, 2)) + [16]; st = beat_frames_at(b, sb); n = int(round(b[nb] * FPS)); labels = [str(8 - i) for i in range(8)] + ['end card']
    PHC = ['night-city-neon', 'concert-crowd', 'party-balloons', 'friends-citylights', 'cake-candles', 'delhi-lane', 'mumbai-seaface', 'friends-sunset-backs']
    def num(i):
        ph = photo(PHC[i])
        def fn(lt):
            im = shade(cover(ph, W, H, 1 + .05 * min(1, lt)), .5); r = 1 + .18 * max(0, 1 - lt * 5)
            txt(im, str(8 - i), (W / 2, H * .46), font(330 * r, 'ExtraBold')); txt(im, 'NEW YEAR COUNTDOWN', (W / 2, H * .2), font(30, 'Bold')); return np.asarray(im)
        return fn
    scr = [num(i) for i in range(8)] + [end_screen('HAPPY 2027', 'new year, new reels', 'party-balloons')]; tl = Timeline(n, b, M['downbeats'], M['bpm'])
    report.append(render_variant('4a-countdown-BEFORE', scr, st, labels, tl, 'before', 'auto', 'lively', title='BEFORE | Countdown | today', note='numbers hard-cut, one blip at the end card', music_cfg=M, legacy='flash'))
    report.append(render_variant('4b-countdown-AFTER-Bold', scr, st, labels, tl, 'after', 'auto', 'bold', title='AFTER | Countdown | Auto Bold', note='a punch at every number, each lands on a beat', music_cfg=M))
    # ---------- Clip 5: fast song >150 BPM -> change every 2nd beat. Neon-free: edm-baraat-trap 145 BPM sped up x1.08 = 156.6 BPM (PROTOTYPE FAKE)
    M = music('edm-baraat-trap'); T = 1.08; b = [x / T for x in M['beats']]; db = [x / T for x in M['downbeats']]; bpm = M['bpm'] * T
    nb = 26; sb = list(range(0, nb, 2)); st = beat_frames_at(b, sb); n = int(round(b[nb] * FPS)); labels = [f'photo {i + 1}' for i in range(len(sb))]
    nm5 = ['friends-roadtrip', 'goa-beach-wide', 'holi-colour', 'chaat', 'ladakh-tall', 'party-balloons', 'rajasthan-wall', 'biryani', 'autorickshaw', 'sunset-tall', 'friends-two-now', 'coffee-view', 'spiti-valley']
    scr = [photo_screen(nm5[i % 13], dur=1) for i in range(len(sb))]; tl = Timeline(n, b, db, bpm)
    report.append(render_variant('5-fast-song-every-2nd-beat', scr, st, labels, tl, 'after', 'auto', 'bold', skipped_beats=set(range(1, nb, 2)), title=f'AFTER | Photo Reel | {bpm:.0f} BPM > 150', note='change on every 2nd beat (hollow dot = skipped beat)', music_cfg=M, tempo=T))
    return report

if __name__ == '__main__':
    rep = run()
    json.dump([{k: (v if k != 'win' else {str(a): b for a, b in v.items()}) for k, v in r.items()} for r in rep], open(os.path.join(OUT, 'report.json'), 'w'), indent=1, default=str)
    for r in rep: print(r['name'], r['size'] // 1024, 'KB', r['types'])
