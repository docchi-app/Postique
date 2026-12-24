/* sheet.mjs <folder>: five sets of photos, before and after the photo order, for the owner. */
import { writeFileSync } from 'node:fs';
import { openShow } from '/home/user/postique/qa/design-engine/page.mjs';
const { page, close } = await openShow();
try {
  const r = await page.evaluate(async () => {
    const { arrange, spotsOf } = await import('/src/engine/design/arrange.ts');
    const { readPhoto } = await import('/src/engine/design/read.ts');
    const { loadFile } = await import('/src/engine/photo.ts');
    const { SAMPLES } = await import('/src/engine/samples.ts');
    const { DESIGNS } = await import('/src/templates/designs/index.ts');
    const { defaultSeq } = await import('/src/engine/seq.ts');
    const { draw } = await import('/qa/design-engine/show.ts');
    const get = async (s, up) => {
      let b = await (await fetch(`/samples/full/${SAMPLES[s].file}.webp`)).blob();
      const read = async () => { const img = await loadFile(new File([b], 'p.jpg', { type: b.type })); return { img, r: await readPhoto(img, 20000) }; };
      const p = await read();
      if (!up) return p;
      const bm = await createImageBitmap(b), w = bm.height * 0.75, fs = p.r.faces, mid = fs.length ? fs.reduce((n, f) => n + f.x + f.w / 2, 0) / fs.length : 0.5;
      const c = document.createElement('canvas'); c.width = w; c.height = bm.height; c.getContext('2d').drawImage(bm, -Math.max(0, Math.min(bm.width - w, mid * bm.width - w / 2)), 0);
      b = await new Promise((q) => c.toBlob(q, 'image/jpeg', 0.92)); return read();
    };
    const wides = ['call-them-table', 'move-in-door', 'call-her-sofa', 'move-in-box', 'call-them-dance', 'vintage-then', 'move-in-floor', 'call-her-laugh', 'move-in-keys'];
    const tall = [['call-her-look'], ['move-in-kiss'], ['call-them-wave']];
    const CASES = [
      ['Group photos (5 selfies of friends)', ['selfie-shout', 'selfie-table', 'selfie-notready', 'selfie-blink', 'selfie-best'].map((s) => [s])],
      ['Only wide photos (9)', wides.map((s) => [s])],
      ['Only upright photos (11)', [...tall, ...wides.filter((s) => s !== 'vintage-then').map((s) => [s, true])]],
      ['Only 3 photos', [['call-them-table'], ['move-in-door'], ['call-her-look']]],
      ['A mixed set of 11', [['call-them-table'], ['move-in-kiss'], ['selfie-shout'], ['call-her-look'], ['move-in-keys'], ['call-them-dance'], ['move-in-floor', true], ['vintage-then'], ['call-them-wave'], ['call-her-laugh', true], ['selfie-best']]],
    ];
    const SAY = { cut: 'face cut by the edge', hid: 'face covered', join: 'face split between two slides', word: 'words on a face', cover: 'poor photo on the cover', large: 'poor photo in the biggest spot', twice: 'photo shown big twice', twins: 'look-alikes side by side' };
    const say = (l) => l.map((f) => `${f.slots.length} × ${SAY[f.kind]}`).join(', ') || 'nothing wrong found';
    const out = [], log = [];
    for (const [title, list] of CASES) {
      const shots = []; for (const [s, up] of list) shots.push(await get(s, up));
      const face = (l) => l.filter((f) => ['cut', 'hid', 'join', 'word'].includes(f.kind)).reduce((n, f) => n + f.slots.length, 0);
      const all = DESIGNS.map((t) => { const seq = defaultSeq(t.seq), a = arrange(t, seq, shots), own = spotsOf(t, seq).map((_, i) => i % shots.length); return { t, seq, a, own, moved: a.order.filter((p, i) => p !== own[i]).length, gain: face(a.was) - face(a.left) }; });
      const ch = all.filter((q) => q.moved).sort((a, b) => b.gain - a.gain || a.moved - b.moved);
      log.push(`${title}: ${ch.map((q) => `${q.t.id} moved ${q.moved}: ${say(q.a.was)} -> ${say(q.a.left)}`).join(' | ')}`.slice(0, 900));
      const rows = [];
      for (const q of ch.slice(0, 2)) for (const [w, o, f] of [['BEFORE: photos in the order they were added', q.own, q.a.was], [`AFTER: ${q.moved} spots changed`, q.a.order, q.a.left]]) {
        const { c } = await draw(q.t, 'en', 2, q.seq, o.map((i) => shots[i].img)); const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0);
        rows.push([`${q.t.name} · ${w} · ${say(f)}`, k]);
      }
      const W = 2400, h = (c) => Math.min(620, (c.height * W) / c.width), o = document.createElement('canvas'); o.width = W; o.height = 70 + rows.reduce((n, [, c]) => n + h(c) + 54, 0);
      const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, o.height); g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.fillText(title, 16, 50); g.font = '28px sans-serif'; g.imageSmoothingQuality = 'high';
      let y = 70; for (const [l, c] of rows) { g.fillText(l, 16, y + 34); g.drawImage(c, 0, y + 46, (c.width * h(c)) / c.height, h(c)); y += h(c) + 54; }
      out.push(o.toDataURL('image/jpeg', 0.86));
    }
    return { out, log };
  });
  r.out.forEach((u, i) => writeFileSync(`${process.argv[2]}/${['1-group', '2-wide', '3-upright', '4-three', '5-mixed'][i]}.jpg`, Buffer.from(u.split(',')[1], 'base64'))); console.log(r.log.join('\n'));
} finally { await close(); }
