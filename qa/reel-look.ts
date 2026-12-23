/* The Product reel on REAL photos (the free samples: things, people, places; never animals). Driven by qa/reel-look.mjs; one row of moments per case. */
import { DOCS } from '../src/templates/creator/docs/all';
import { compileDoc } from '../src/engine/doc/compile';
import { renderFrame, inputTiming, STILL_TIME } from '../src/engine/render';
import { loadCreatorFonts } from '../src/creator/fonts';
import { seqOfLength } from '../src/engine/seq';
import { SAMPLE_LIST } from '../src/engine/samples.data';
import { FAKE_KITS } from './creator-kits';
import '../src/templates/plugins/all';
const all: any[] = Array.isArray(DOCS) ? DOCS : Object.values(DOCS);
const reel = compileDoc(all.find((d) => d.id === 'cr-reel'));
const status = compileDoc(all.find((d) => d.id === 'cr-reel-status916'));
const NAMES: Record<string, string[]> = {
  mix: ['Hand block printed cotton kurta', 'Brass lamp', 'Silk scarf', 'Eggless truffle cake', 'Clay mug'],
  short: ['Mug', 'Lamp', 'Scarf', 'Cake', 'Kurta'],
  long: ['Hand embroidered Lucknowi chikankari cotton kurta with dupatta', 'Brass lamp', 'Handwoven Banarasi silk stole in peacock blue', 'Eggless Belgian chocolate truffle cake', 'Clay mug'],
  hi: ['हाथ से छपा सूती कुर्ता', 'पीतल का दीया', 'रेशमी दुपट्टा', 'बिना अंडे का चॉकलेट केक', 'मिट्टी का कुल्हड़'],
};
const cache: Record<string, any> = {};
const load = async (id: string) => (cache[id] ??= await new Promise((ok, no) => { const im = new Image(); const c = document.createElement('canvas'); im.onload = () => { c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d')!.drawImage(im, 0, 0); ok({ el: c, w: c.width, h: c.height }); }; im.onerror = () => no(new Error('photo ' + id)); im.src = (window as any).FILES[id]; }));
(window as any).ready = loadCreatorFonts().then(() => document.fonts.ready).then(() => SAMPLE_LIST.length);
(window as any).run = async (rows: any[], W = 216) => {
  const H = Math.round((W * 16) / 9); const M = Math.max(...rows.map((o) => o.fs.length));
  const out = document.getElementById('o') as HTMLCanvasElement; out.width = (W + 6) * M; out.height = (H + 26) * rows.length; const g = out.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, out.width, out.height);
  const info: any[] = [];
  for (const [r, o] of rows.entries()) {
    const real = []; for (const id of o.ph) real.push(await load(id));
    const n = real.length; const st = o.fmt === 'status916'; const tpl = st ? status : reel;
    const photos: any[] = st ? real : [...real, ...Array.from({ length: 5 - n }, () => ({ ...real[0], ph: true }))];
    const seq = st ? seqOfLength(tpl.seq!, n) : undefined; const text: any = { w1: '', w2: '', w3: '', ...o.text };
    for (let i = 0; i < n; i++) { const id = seq ? seq[i].id : `b${i + 1}`; text[`${id}.name`] = NAMES[o.names ?? 'mix'][i]; text[`${id}.price`] = o.price ?? ['₹1,200', '₹450', '₹2,400', '₹850', '₹180'][i]; }
    if (n === 1) { text.name = NAMES[o.names ?? 'mix'][0]; text.price = '₹1,200'; }
    const kit: any = { ...(FAKE_KITS as any)[o.kit ?? 'k1'] }; if (o.wa === false) kit.wa = undefined;
    const music = o.song === false ? undefined : { bpm: 92.3, beats: Array.from({ length: o.beats ?? 80 }, (_, i) => (i * 60) / 92.3) };
    const input: any = { template: tpl, photos, text, accent: '#D7FF3D', watermark: false, ...(seq ? { seq } : {}), reel: { len: o.len ?? 'short', tr: 'auto', ...(music ? { music } : {}) },
      creator: { kit, look: { style: 'elegant', swatch: 'tint', ...(kit.look ?? {}), frame: 'print', size: 'M', ...o.look }, ...(o.type ? { type: { pair: 'classic', size: 'M', case: 'normal', align: 'start', ...o.type } } : {}), fmt: st ? 'status916' : 'reel916', sharp: photos.map(() => true), show: { several: n > 1 }, perFrame: 1 } };
    const T = inputTiming(input); info.push({ row: o.t, cuts: T?.cutFrames, outro: T?.outroFrame, frames: T?.frames });
    g.fillStyle = '#111'; g.font = '14px sans-serif'; g.fillText(o.t, 4, r * (H + 26) + 18);
    o.fs.forEach((f: any, i: number) => {
      const c = document.createElement('canvas'); c.width = 432 * (st ? n : 1); c.height = 768;
      const at = f === 'still' ? STILL_TIME : typeof f === 'string' && f[0] === 'p' && T ? ((T.cutFrames[+f.slice(1)] ?? 0) + 12) / 30 : f === 'end' ? ((T?.frames ?? 150) - 5) / 30 : f / 30;
      renderFrame(c, input, at, undefined, undefined, true); g.imageSmoothingQuality = 'high'; g.drawImage(c, st ? (i % n) * 432 : 0, 0, 432, 768, i * (W + 6), r * (H + 26) + 26, W, H);
    });
  }
  return info;
};
