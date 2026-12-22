#!/usr/bin/env node
/*
 * The R1 final review's B1, B2, S1, S2, S3 (docs/team/research/r1-final-review.md): what is shared is what the preview showed, and switching
 * Post / Story / Reel never loses or swaps content. B1, B2 and S3 look at the frames of the exported MP4, not at the preview.
 *   node qa/r1-review-fix.mjs       (own vite server + Chromium; URL=… reuses one; ONLY=B1,S3 narrows)
 * Exit 1 on any failure.
 */
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5196);
const { browser, page, errors } = await openPage();
await page.addInitScript(() => localStorage.setItem('postique.dev.creator', '1'));
await page.goto(srv.url + '/');
await page.waitForSelector('.grid .card', { timeout: 120000 });

await page.evaluate(async () => {
  const { kitStore } = await import('/src/creator/kitStore.ts');
  const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
  const { buildCreatorDraft } = await import('/src/creator/draft.ts');
  const { renderDraft } = await import('/src/creator/share/render.ts');
  const { switchCreatorFmt } = await import('/src/creator/panels/format.ts');
  const { moveItem } = await import('/src/creator/panels/model.ts');
  const { removeSlide, addSlide } = await import('/src/ui/seqEdit.ts');
  const codec = await import('/src/drafts/codec.ts');
  await kitStore.put({ ...NEUTRAL_KIT, name: 'Test Shop', priceLists: [] });

  /** A fine two-colour check: a blurred stand-in of it has no pure pixel left. */
  const photo = async (a, b = a) => {
    const c = Object.assign(document.createElement('canvas'), { width: 1800, height: 2400 });
    const g = c.getContext('2d');
    for (let y = 0; y < 2400; y += 100) for (let x = 0; x < 1800; x += 100) {
      g.fillStyle = (x + y) % 200 ? b : a;
      g.fillRect(x, y, 100, 100);
    }
    return { blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95)), ow: 3000, oh: 4000 };
  };
  /** `items`: [{ colours: [photo…], name, price }] — a draft with exactly those items, in that order. */
  const make = async (job, fmt, items, text = {}) => {
    const photos = [];
    for (const it of items) for (const c of it.colours) photos.push(c ? await photo(...c.split('/')) : null);
    let d = await buildCreatorDraft({ job, fmt, photos: photos.filter(Boolean) });
    while (d.seq && d.seq.length < items.length) d = addSlide(d, 'en');
    while (d.seq && d.seq.length > items.length) d = removeSlide(d, d.seq.at(-1).id);
    // put every photo in its own spot (an empty spot stays empty)
    const { loadFile, PREVIEW_SIDE } = await import('/src/engine/photo.ts');
    const raw = d.raw.map(() => null);
    for (let i = 0; i < photos.length; i++) if (photos[i]) raw[i] = await loadFile(new File([photos[i].blob], `p${i}.jpg`, { type: 'image/jpeg' }), PREVIEW_SIDE);
    const words = { ...d.text, ...text };
    items.forEach((it, i) => {
      const id = d.seq ? d.seq[i].id : `b${i + 1}`;
      words[`${id}.name`] = it.name ?? '';
      words[`${id}.price`] = it.price ?? '';
    });
    return { ...d, raw, text: words };
  };
  /** Frames of the exported MP4, scaled to 270 × 480, one each `step` seconds. */
  const frames = async (d, step = 0.5) => {
    const [out] = await renderDraft(d, 'reel916');
    const v = document.createElement('video');
    v.muted = true;
    v.src = URL.createObjectURL(out.blob);
    await new Promise((r, f) => ((v.onloadeddata = r), (v.onerror = () => f(new Error('cannot decode the exported video')))));
    const c = Object.assign(document.createElement('canvas'), { width: 270, height: 480 });
    const g = c.getContext('2d', { willReadFrequently: true });
    const list = [];
    for (let t = 0.02; t < v.duration - 0.05; t += step) {
      await new Promise((r) => ((v.onseeked = r), (v.currentTime = t)));
      g.drawImage(v, 0, 0, 270, 480);
      list.push({ t, px: g.getImageData(0, 0, 270, 480).data });
    }
    URL.revokeObjectURL(v.src);
    return list;
  };
  /** Share of pixels that differ clearly. */
  const diff = (a, b) => {
    let n = 0;
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 90) n++;
    return n / (a.length / 4);
  };
  const worst = (a, b) => (a.length === b.length ? Math.max(...a.map((f, i) => diff(f.px, b[i].px))) : 1);
  /** Worst neighbour contrast of the frames: a sharp check keeps many hard edges, the blurred stand-in none. */
  const edges = (px) => {
    let n = 0;
    for (let y = 340; y < 440; y++) for (let x = 1; x < 270; x++) {
      const i = (y * 270 + x) * 4;
      if (Math.abs(px[i] - px[i - 4]) + Math.abs(px[i + 2] - px[i - 2]) > 30) n++;
    }
    return n;
  };
  const RED = '#e01010/#300000';
  const BLUE = '#1010e0/#000030';
  const info = (im) => (im ? im.src?.name : null);
  const summary = (d) => ({ items: d.seq?.length, raw: d.raw.map(info), words: (d.seq ?? []).map((s) => `${d.text[s.id + '.name'] ?? ''}|${d.text[s.id + '.price'] ?? ''}`) });
  const roundTrip = async (d) => {
    const ids = new Map();
    const json = codec.encode(d, (f) => (ids.has(f) || ids.set(f, 'p' + ids.size), ids.get(f)));
    const recs = new Map([...ids].map(([f, id]) => [id, { id, draftId: 'x', blob: f, name: f.name, type: f.type, modified: f.lastModified }]));
    return codec.decode(json, codec.versionOf(d), recs);
  };

  /** Hard edges of the whole frame's rows `y0..y1`, left and right half apart (a blurred stand-in has none). */
  const halves = (px, y0, y1) => {
    const n = [0, 0];
    for (let y = y0; y < y1; y++) for (let x = 8; x < 262; x++) {
      const i = (y * 270 + x) * 4;
      if (Math.abs(px[i] - px[i - 4]) + Math.abs(px[i + 2] - px[i - 2]) > 30) n[x < 135 ? 0 : 1]++;
    }
    return n;
  };
  window.q = {
    async B3() {
      const out = [];
      const lone = (f) => Math.min(...f.flatMap((x) => halves(x.px, 270, 310)));
      for (const [name, colours] of [['only Before', [RED, null]], ['only After', [null, BLUE]]]) {
        const f = await frames(await make('cr-ba', 'reel916', [{ colours }]));
        out.push([`B3 Before/after Reel, ${name}: the one photo fills both halves of every frame`, lone(f) > 150, `min edges per half ${lone(f)}`]);
        const g = await frames(await make('cr-ba', 'reel916', [{ colours: [RED, BLUE], name: 'A' }, { colours: [null, null], name: 'B' }]));
        if (colours[0]) out.push(['B3 Before/after Reel, second pair has words only: no blurred frame', lone(g) > 150, `min edges per half ${lone(g)}`]);
      }
      // the end card with several products: price and photo order follow Reorder; an empty product shows no filler
      const several = (d) => ({ ...d, creator: { ...d.creator, show: { ...d.creator.show, several: true } } });
      const p = [{ colours: [RED], name: 'RED', price: '₹100' }, { colours: [BLUE], name: 'BLUE', price: '₹999' }];
      const end = async (items, move) => {
        const d = several(await make('cr-reel', 'status916', items));
        return (await frames(move ? moveItem(d, 0, 1) : d)).slice(-1);
      };
      const two = await end([p[1], p[0]]);
      const w = worst(await end(p, true), two);
      out.push(['B3 several products, end card after Reorder = typed in that order', w < 0.001, `differs ${(100 * w).toFixed(2)}%`]);
      const e = worst(await end([p[1], p[0], { colours: [null], name: '', price: '' }]), two);
      out.push(['B3 several products, an empty third one adds nothing to the end card', e < 0.001, `differs ${(100 * e).toFixed(2)}%`]);
      // no pair at all: the export must not fail and must not be blank
      const none = await frames(await make('cr-ba', 'reel916', [{ colours: [null, null], name: '' }]));
      out.push(['B3 Before/after Reel with no photos still exports', none.length > 5, `${none.length} frames`]);
      return out;
    },
    async B1() {
      const out = [];
      for (const [name, job, items] of [
        ['Product Reel, 1 photo', 'cr-reel', [{ colours: [RED] }]],
        ['Before/after, 1 pair', 'cr-ba', [{ colours: [RED, BLUE] }]],
        ['Offer Reel, 1 photo', 'cr-offer', [{ colours: [RED] }]],
      ]) {
        const d = await make(job, 'reel916', items);
        const f = await frames(d);
        const e = f.map((x) => edges(x.px));
        // the offer Reel shows its circles together, small: any blurred one is caught by comparing with the empty-placeholder-free preview count below
        if (job !== 'cr-offer') out.push([`B1 ${name}: every exported frame shows the real photo`, Math.min(...e) > (job === 'cr-ba' ? 900 : 300), `min edges ${Math.min(...e)} of ${f.length} frames`]);
        else {
          const blurred = f.map((x) => {
            // a blurred stand-in of a red/black check is a flat dull red-grey: count flat pinkish pixels inside the photo area
            let n = 0;
            for (let i = 270 * 4 * 80; i < 270 * 4 * 420; i += 4) {
              const [r, g, b] = [x.px[i], x.px[i + 1], x.px[i + 2]];
              if (r > 130 && r < 215 && g > 80 && g < 180 && b > 75 && b < 175 && r - g > 30 && r - g < 90 && Math.abs(g - b) < 15) n++;
            }
            return n;
          });
          out.push([`B1 ${name}: no blurred filler circle in any exported frame`, Math.max(...blurred) < 500, `max filler px ${Math.max(...blurred)}`]);
        }
      }
      return out;
    },
    async B2() {
      const out = [];
      const red = { colours: [RED, RED], name: 'RED', price: '₹100' };
      const blue = { colours: [BLUE, BLUE], name: 'BLUE', price: '₹999' };
      const post = await make('cr-ba', 'feed45', [red, blue]);
      // the references: the same items typed in that order in the first place
      const refSwap = await frames(await make('cr-ba', 'feed45', [blue, red]));
      const refOne = await frames(await make('cr-ba', 'feed45', [blue]));
      const moved = moveItem(post, 0, 1);
      const removed = removeSlide(post, post.seq[0].id);
      for (const [name, d, ref] of [['Reorder', moved, refSwap], ['Remove', removed, refOne], ['Reorder, saved draft reopened', await roundTrip(moved), refSwap]]) {
        const got = await frames(d);
        out.push([`B2 ${name} → share as Reel: frames equal the same items typed in that order`, worst(got, ref) < 0.001, `worst frame differs ${(100 * worst(got, ref)).toFixed(2)}%`]);
        out.push([`B2 ${name} → switch to Reel in the editor, then share: same frames`, worst(await frames(switchCreatorFmt(d, 'reel916')), ref) < 0.001, '']);
      }
      // Product Reel: Story (items by id) → Reel
      const p = [{ colours: [RED], name: 'RED', price: '₹100' }, { colours: [BLUE], name: 'BLUE', price: '₹999' }];
      const several = (d) => ({ ...d, creator: { ...d.creator, show: { ...d.creator.show, several: true } } });
      const story = several(await make('cr-reel', 'status916', p));
      const ref = await frames(several(await make('cr-reel', 'status916', [p[1], p[0]])));
      const got = await frames(moveItem(story, 0, 1));
      out.push(['B2 Product Reel: Story reorder → Reel frames', worst(got, ref) < 0.001, `worst ${(100 * worst(got, ref)).toFixed(2)}%`]);
      // Post ↔ Story keeps every item's words with its photo
      const n = [{ colours: [RED], name: 'RED', price: '₹100' }, { colours: [BLUE], name: 'BLUE', price: '₹999' }];
      const swapped = moveItem(await make('cr-newin', 'feed45', n), 0, 1);
      const st = switchCreatorFmt(swapped, 'status916');
      const pairs = (d) => d.seq.map((s, i) => `${d.raw[i]?.src?.name}:${d.text[s.id + '.name']}`).join(' ');
      out.push(['B2 Post → Story after Reorder keeps each name on its photo', pairs(st) === pairs(swapped), `${pairs(swapped)} -> ${pairs(st)}`]);
      return out;
    },
    async N1() {
      // Customer love, exported: a magenta header 31% of the width, at every screenshot shape
      const out = [];
      for (const r of [1.33, 1.5, 1.59, 1.78, 2.22]) {
        const src = Object.assign(document.createElement('canvas'), { width: 1080, height: Math.round(1080 * r) });
        const g = src.getContext('2d');
        g.fillStyle = '#fff';
        g.fillRect(0, 0, 1080, src.height);
        g.fillStyle = '#ff00ff';
        g.fillRect(0, 0, 1080, 335);
        const blob = await new Promise((res) => src.toBlob(res, 'image/png'));
        const d = await buildCreatorDraft({ job: 'cr-love', fmt: 'feed45', photos: [{ blob, ow: 1080, oh: src.height }] });
        const [file] = await renderDraft(d, 'feed45');
        const bmp = await createImageBitmap(file.blob);
        const c = Object.assign(document.createElement('canvas'), { width: 270, height: Math.round((270 * bmp.height) / bmp.width) });
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(bmp, 0, 0, c.width, c.height);
        const px = x.getImageData(0, 0, c.width, c.height).data;
        let left = 0;
        for (let i = 0; i < px.length; i += 4) if (px[i] > 200 && px[i + 1] < 70 && px[i + 2] > 200) left++;
        out.push([`N1 no header pixel in the exported Customer love picture at ${r}`, left === 0, `${left} left`]);
      }
      return out;
    },
    async S1() {
      const d = await make('cr-newin', 'feed45', [{ colours: [RED] }]);
      const music = { src: 'own', id: 'x', start: 1, sync: true, vol: 1 };
      const a = switchCreatorFmt({ ...d, reel: { len: 'short', tr: 'auto', music } }, 'status916');
      const b = switchCreatorFmt(a, 'feed45');
      return [['S1 the song picked on a Post is still there on Story and back on Post', a.reel?.music?.id === 'x' && b.reel?.music?.id === 'x', `story ${a.reel?.music?.id}, back ${b.reel?.music?.id}`]];
    },
    async S2() {
      const out = [];
      for (const k of [4, 1]) {
        const post = await make('cr-ba', 'feed45', Array.from({ length: k }, (_, i) => ({ colours: [RED, BLUE], name: 'item ' + i, price: '₹' + i })));
        const reel = switchCreatorFmt(post, 'reel916');
        for (const [how, r] of [['', reel], [' (draft saved and reopened on the Reel)', await roundTrip(reel)]]) {
          const back = switchCreatorFmt(r, 'feed45');
          const same = back.seq.length === k && back.raw.filter(Boolean).length === 2 * k && summary(back).words.join() === summary(post).words.join();
          out.push([`S2 ${k} pair(s) Post → Reel → Post keeps the items${how}`, same, JSON.stringify(summary(back))]);
        }
      }
      const { setPerFrame } = await import('/src/creator/panels/model.ts');
      const two = setPerFrame(await make('cr-ba', 'feed45', [0, 1].map(() => ({ colours: [RED, BLUE] }))), 2);
      const viaReel = switchCreatorFmt(two, 'reel916');
      const pers = [viaReel, await roundTrip(viaReel)].map((d) => switchCreatorFmt(d, 'feed45')).map((d) => `${d.creator.perFrame}/${d.tpl.seq.perPage}`);
      out.push(['S2 two pairs per page survive a look at the Reel, also saved and reopened there', pers.join() === '2/2,2/2', pers.join()]);
      return out;
    },
    async S3() {
      const d = await make('cr-ba', 'reel916', [{ colours: ['#e01010', '#1010e0'], name: 'A', price: '' }]);
      /** Share of one row (a little below the knob, clear of the words) that is the red photo. */
      const split = (f) => {
        let n = 0;
        for (let x = 0; x < 270; x++) if (f.px[(270 * 280 + x) * 4] > f.px[(270 * 280 + x) * 4 + 2]) n++;
        return n / 270;
      };
      // one pair: revealed once, never again at a later cut; Before stays left, After comes in from the right
      const monotone = (a) => a.every((v, i) => !i || v <= a[i - 1] + 0.03);
      const run = async (motion) => (await frames({ ...d, creator: { ...d.creator, look: { ...d.creator.look, motion } } }, 0.1)).map(split);
      const live = await run('lively');
      const still = await run('none');
      // the saved picture / thumbnail of the Reel is the settled split
      const { renderFrame, STILL_TIME } = await import('/src/engine/render.ts');
      const { creatorDraw } = await import('/src/creator/live.ts');
      const c = Object.assign(document.createElement('canvas'), { width: 270, height: 480 });
      renderFrame(c, { template: d.tpl, photos: d.raw, text: d.text, accent: d.accent, watermark: false, type: d.type, creator: creatorDraw(d) }, STILL_TIME);
      const thumb = split({ px: c.getContext('2d').getImageData(0, 0, 270, 480).data });
      const range = (a) => Math.max(...a) - Math.min(...a);
      const half = (v) => Math.abs(v - 0.5) < 0.03;
      return [
        ['S3 the exported Reel sweeps the split', range(live) > 0.35, `split ${Math.min(...live).toFixed(2)}..${Math.max(...live).toFixed(2)}`],
        ['S3 the split is settled most of the time and at the end', live.filter(half).length > live.length * 0.4 && half(live.at(-1)), `${live.filter(half).length}/${live.length} settled`],
        ['S3 one reveal: Before full first, the split only ever moves right to middle', live[0] > 0.9 && monotone(live), live.map((v) => v.toFixed(1)).join(' ')],
        ['S3 the still (thumbnail) is the settled split', Math.abs(thumb - 0.5) < 0.03, `split ${thumb.toFixed(2)}`],
        ['S3 Motion None stays still', range(still) < 0.03 && half(still[0]), `${Math.min(...still).toFixed(2)}..${Math.max(...still).toFixed(2)}`],
      ];
    },
  };
});

let bad = 0;
let n = 0;
for (const k of (process.env.ONLY || 'B1,B2,B3,N1,S1,S2,S3').split(',')) {
  let res;
  try {
    res = await page.evaluate((k) => window.q[k](), k);
  } catch (e) {
    res = [[k + ' threw', false, String(e).slice(0, 300)]];
  }
  for (const [name, pass, why] of res) {
    n++;
    if (!pass) bad++;
    console.log(`${pass ? 'ok   ' : 'FAIL '}${name}${why ? '  (' + why + ')' : ''}`);
  }
}
console.log(`\n${n - bad}/${n} checks${errors.length ? ', page errors: ' + errors.slice(0, 3).join('; ') : ''}`);
await browser.close();
await srv.close();
process.exit(bad || errors.length ? 1 : 0);
