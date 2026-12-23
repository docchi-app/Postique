/*
 * Page side of qa/creator-lab.mjs: moved words in Creator posts and Statuses (basic-editing spec, slice 4-3). Every cr-* template with slides,
 * fewest and most items, first, middle and last slide, English and Hindi.
 */
import { TEMPLATES } from '../src/templates';
import { JOBS, jobOf } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { moveItem } from '../src/creator/panels/model';
import { switchCreatorFmt } from '../src/creator/panels/format';
import { variantOf } from '../src/creator/share/render';
import { withPerFrame } from '../src/engine/doc/compile';
import { readEdit, sameEdit, fieldOfKey, isLockedNow, placeAt, placedBox, resized, slidesOfKey, takesPlaces, withPlace, wordBoxes, type Edit, type WordBox } from '../src/engine/placed';
import { renderFrame, slideView, STILL_TIME, type RenderInput } from '../src/engine/render';
import { textBoxes } from '../src/engine/safezones';
import { seqFields, seqOfLength, seqPages, seqSlots } from '../src/engine/seq';
import type { Template } from '../src/engine/types';
import type { Draft } from '../src/ui/Editor';
import type { Fmt, JobId } from '../src/creator/contract';
import { FAKE_KITS } from './creator-kits';
import { sampleImg } from '../src/engine/samples';

const jobFmt = (t: Template) => (Object.keys(JOBS) as JobId[]).flatMap((job) => jobOf(job)!.formats.filter((f) => jobOf(job)!.templateOf[f] === t.id).map((fmt) => ({ job, fmt })))[0] as { job: JobId; fmt: Fmt };
const HI: Record<string, string> = { name: 'काजू कतली', price: '₹450', note: 'ताज़ा रोज़', line: 'बहुत अच्छा लगा', who: 'रीना' };
const EN: Record<string, string> = { name: 'Kaju box', price: '₹450', note: 'Made daily', line: 'Loved every bite of it', who: 'Rina S' };
export type D = Draft & { creator: NonNullable<Draft['creator']> };

export async function draftFor(t: Template, n: number, hindi: boolean): Promise<{ d: D; input: (d: D) => RenderInput }> {
  const { job, fmt } = jobFmt(t);
  const kit = FAKE_KITS[hindi ? 'k3' : 'k1'];
  await kitStore.put(kit);
  const seq = seqOfLength(t.seq!, n);
  const text: Record<string, string> = { ...Object.fromEntries(t.fields.map((f) => [f.key, f.value])), ...JOBS[job].sample(kit) };
  seq.forEach((b, i) => t.seq!.body[0].fields.forEach((f) => (text[`${b.id}.${f.key}`] = (hindi ? HI : EN)[f.key] + (f.key === 'price' || !i ? '' : ' ' + 'ABCDEFGHIJKLMNOP'[i]))));
  for (const f of seqFields(t, seq)) if (!f.key.includes('.') && hindi && /[a-z]/i.test(text[f.key] ?? '')) text[f.key] = 'नया माल ' + f.label.length;
  const raw = Array.from({ length: seqSlots(t, seq) }, () => sampleImg('mithai', 'full'));
  const look = { style: 'elegant', size: 'M', frame: JOBS[job].options.frames[0], swatch: 'tint' };
  const d = { tpl: t, seq, text, raw, crop: raw.map(() => 'auto'), accent: t.accents[0], creator: { job, fmt, look, show: {}, perFrame: 1, type: { pair: 'classic', size: 'M', case: 'normal', align: 'start' } } } as unknown as D;
  const input = (x: D): RenderInput => ({ template: x.tpl, photos: x.raw.map((p) => p ?? sampleImg('mithai', 'full')), text: x.text, accent: x.accent, watermark: false, seq: x.seq, edit: x.edit, creator: { kit, look: x.creator.look, fmt: x.creator.fmt, type: x.creator.type, perFrame: x.creator.perFrame, show: x.creator.show, sharp: x.raw.map(() => true) } });
  return { d: { ...d, tpl: withPerFrame(t, 1) }, input };
}
export const near = (a: number, b: number, by = 0.6) => Math.abs(a - b) <= by;
export const strings = (i: RenderInput) => textBoxes(i).map((b) => ({ ...b, slide: Math.floor((b.x + b.w / 2) / 360) }));
export const boxAt = (i: RenderInput, key: string, slide = slidesOfKey(i, key)[0]) => wordBoxes(i, slide).find((b) => b.key === key);
const target = (b: WordBox) => ({ x: b.x + (b.x + b.w / 2 > 180 ? -30 : 30), y: b.y + (b.y + b.h / 2 > b.area.y + b.area.h / 2 ? -50 : 50) });

export const creatorLab = {
  list: () => TEMPLATES.filter((t) => t.id.startsWith('cr-') && takesPlaces(t)).map((t) => t.id),
  async run(id: string) {
    await loadCreatorFonts();
    await document.fonts.ready;
    const t = TEMPLATES.find((x) => x.id === id)!;
    const fails: string[] = [];
    const n = { fields: 0, locked: 0, checks: 0 };
    const ok = (yes: boolean, s: string) => (n.checks++, yes || fails.push(`${id} ${s}`));
    for (const hindi of [false, true])
      for (const count of new Set([Math.max(1, t.seq!.min), t.seq!.max])) {
        const { d, input } = await draftFor(t, count, hindi);
        const base = input(d);
        const pages = seqPages(d.tpl.seq!, d.seq!, d.text);
        const home = strings(base);
        const all: Edit = { v: 1, place: { [d.creator.fmt]: {} } };
        for (const slide of new Set([0, Math.floor(pages / 2), pages - 1]))
          for (const b of wordBoxes(base, slide)) {
            const say = `${hindi ? 'hi' : 'en'} ${count} s${slide} ${b.key}: `;
            const to = target(b);
            const p = placeAt(b, to.x, to.y);
            const r = placedBox(b, p);
            const e = { ...d, edit: withPlace(d, b.key, p) } as D;
            const now = strings(input(e));
            const diff = now.filter((x) => !home.some((y) => y.text === x.text && near(x.x, y.x) && near(x.y, y.y)));
            if (isLockedNow(base, b.key)) {
              n.locked++;
              ok(!diff.length, say + 'locked but moved');
              continue;
            }
            n.fields++;
            all.place[d.creator.fmt][b.key] = p;
            const on = diff.filter((x) => x.slide === slide);
            ok(b.pieces.every((q) => on.some((x) => x.text === q.text && near(x.x - slide * 360, q.x + r.x - b.x) && near(x.y, q.y + r.y - b.y))) && on.length === b.pieces.length, say + `move: ${on.length} of ${b.pieces.length}`);
            const others = [...new Set(diff.map((x) => x.slide))];
            ok(b.key.includes('@') ? others.every((s) => slidesOfKey(base, b.key).includes(s)) && slidesOfKey(base, b.key).every((s) => !wordBoxes(base, s).some((x) => x.key === b.key) || others.includes(s)) : others.length === 1, say + `slides ${others}`);
            // sizes, inside the area and as large as asked
            for (const k of [0.8, 1.5]) {
              const big = { ...e, edit: withPlace(e, b.key, resized(input(e), b.key, b.size * k)) } as D;
              const bb = boxAt(input(big), b.key, slide)!;
              const br = placedBox(bb, big.edit!.place[d.creator.fmt][b.key]);
              const inside = br.x >= b.area.x - 1.1 && br.x + br.w <= b.area.x + b.area.w + 1.1 && br.y >= b.area.y - 1 && br.y + br.h <= b.area.y + b.area.h + 1;
              ok(inside, say + `size ${k} outside`);
              const drawn = strings(input(big)).filter((x) => x.slide === slide);
              ok(bb.pieces.every((q) => drawn.some((x) => x.text === q.text && near(x.x - slide * 360, br.x + ((q.x - bb.x) * br.w) / bb.w, 1) && near(x.y, br.y + ((q.y - bb.y) * br.w) / bb.w, 1))), say + `size ${k} drawn elsewhere`);
            }
            // S/M/L, Aa/AA, pair and align: the place stays
            for (const type of [{ size: 'L' }, { case: 'upper' }, { pair: 'modern' }, { align: 'centre' }]) {
              const x = { ...e, creator: { ...e.creator, type: { ...e.creator.type, ...type } } } as D;
              const xb = boxAt(input(x), b.key, slide);
              if (!xb) { ok(false, say + JSON.stringify(type) + ' no box'); continue; }
              const xr = placedBox(xb, p);
              const a = { left: 0, center: 0.5, right: 1 }[p.a!];
              const wide = xr.x <= b.area.x + 0.1 || xr.x + xr.w >= b.area.x + b.area.w - 0.1;
              ok((wide || near(xr.x + xr.w * a, p.x)) && (near(xr.y, p.y) || near(xr.y + xr.h, b.area.y + b.area.h)), say + JSON.stringify(type) + ' place shifted');
            }
            const hid = { ...e, creator: { ...e.creator, show: { [fieldOfKey(b.key).replace(/^b\d+\./, '')]: false } } } as D;
            const hb = boxAt(input(hid), b.key, slide);
            if (!hb) ok(sameEdit(hid.edit, e.edit), say + 'hidden: place lost');
          }
        const full = { ...d, edit: all } as D;
        ok(sameEdit(readEdit(JSON.parse(JSON.stringify(all)), t), all), `${count} reopened: places lost`);
        // items per frame 1, 2, 1
        const two = { ...full, tpl: withPerFrame(t, 2), creator: { ...full.creator, perFrame: 2 } } as D;
        if (count > 1) {
          const [a, b] = [strings(input({ ...two, edit: { v: 1, place: { [d.creator.fmt]: Object.fromEntries(Object.entries(all.place[d.creator.fmt]).filter(([k]) => k.includes('@'))) } } } as D)), strings(input(two))];
          ok(JSON.stringify(a) === JSON.stringify(b), `${count} two per frame: item words moved`);
          // reorder, to the other format and a Reel and back
          const turned = moveItem(full, 0, 1) as D;
          const order = turned.seq!.map((s) => s.id);
          const own = all.place[d.creator.fmt];
          for (const fmt of ['feed45', 'status916', 'reel916'] as Fmt[]) {
            const there = switchCreatorFmt(turned, fmt) as D;
            if (there.tpl.id === turned.tpl.id) continue;
            const saved = { ...there, edit: readEdit(JSON.parse(JSON.stringify(there.edit)), there.tpl) } as D;
            ok(sameEdit(saved.edit, there.edit), `${count} via ${fmt}: places lost on reopening`);
            const back = switchCreatorFmt(saved, d.creator.fmt) as D;
            for (const [k, p] of Object.entries(own)) {
              const at = k.includes('.') ? order.indexOf(k.split('.')[0]) : -1;
              const nk = at < 0 ? k : `${back.seq![at]?.id}.${k.split('.')[1]}`;
              const q = back.edit?.place[d.creator.fmt]?.[nk];
              ok(!!q && near(q.x, p.x) && near(q.y, p.y) && (at < 0 || back.text[nk] === turned.text[k]), `${count} via ${fmt} and back: ${k}`);
            }
          }
          // Share file
          const f = variantOf(full, d.creator.fmt) as D;
          ok(JSON.stringify(strings(input(f))) === JSON.stringify(strings(input(full))), `${count} share differs`);
        }
      }
    return { ...n, fails };
  },
  /** One moved slide of each template: the first field that can move, larger. */
  async sheet() {
    const ids = creatorLab.list();
    const out = Object.assign(document.createElement('canvas'), { width: 270 * 6, height: 490 * Math.ceil(ids.length / 6) });
    for (const [i, id] of ids.entries()) {
      const t = TEMPLATES.find((x) => x.id === id)!;
      const { d, input } = await draftFor(t, Math.max(1, t.seq!.min), false);
      const last = seqPages(d.tpl.seq!, d.seq!, d.text) > 1 ? 1 : 0;
      let e = d;
      for (const b of wordBoxes(input(d), last).filter((x) => !isLockedNow(input(d), x.key)).slice(0, 2)) e = { ...e, edit: withPlace(e, b.key, placeAt(b, target(b).x, target(b).y, { x: 0, y: 0, s: b.size * 1.3 })) } as D;
      const v = slideView(t, last);
      const c = Object.assign(document.createElement('canvas'), { width: 260, height: Math.round((260 * v.h!) / 360) });
      renderFrame(c, input(e), STILL_TIME, v);
      out.getContext('2d')!.drawImage(c, (i % 6) * 270, Math.floor(i / 6) * 490);
    }
    return out.toDataURL('image/jpeg', 0.85).split(',')[1];
  },
};
(window as unknown as { creatorLab: typeof creatorLab }).creatorLab = creatorLab;
