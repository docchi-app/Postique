/* Contact sheets of the Product reel and the Photo dump reel around their cuts (driven by qa/reel-fixes.mjs; the same file runs on an older build). */
import { DOCS } from '../src/templates/creator/docs/all';
import { compileDoc } from '../src/engine/doc/compile';
import { renderFrame, inputTiming } from '../src/engine/render';
import { beatDumpTpl } from '../src/templates/wave2/beatdump';
import { FAKE_KITS } from './creator-kits';
import '../src/templates/plugins/all';
const all: any[] = Array.isArray(DOCS) ? DOCS : Object.values(DOCS);
const tpl = compileDoc(all.find((d) => d.id === 'cr-reel' && d.format === 'reel916'));
const SH = [[1600, 1200], [1200, 1600], [1200, 1200], [1080, 1920], [1600, 1200], [1200, 1600], [1200, 1200], [1080, 1920]];
const COL = ['#c96', '#69c', '#7a5', '#a6c', '#c55', '#5bb', '#bb5', '#88a'];
const photo = (i: number): any => {
  const [w, h] = SH[i]; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
  g.fillStyle = COL[i]; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, Math.min(w, h) * 0.3, 0, 7); g.fill();
  g.fillStyle = '#222'; g.font = '300px sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1), w / 2, h / 2 + 100);
  return { src: c, el: c, w, h };
};
(window as any).run = (o: any) => {
  const ph = Array.from({ length: o.n }, (_, i) => photo(i));
  const text: any = {}; for (let i = 0; i < 5; i++) { text[`b${i + 1}.name`] = ['Hand block printed cotton kurta', 'Brass lamp', 'Silk scarf', 'Eggless truffle cake', 'Clay mug'][i]; text[`b${i + 1}.price`] = '₹1,200'; }
  const dump = o.t === 'dump';
  const photos = dump ? ph : [...ph, ...Array.from({ length: 5 - o.n }, () => ({ ...photo(0), ph: true }))];
  const music = { bpm: dump ? 111.6 : 92.3, beats: Array.from({ length: 80 }, (_, i) => (i * 60) / (dump ? 111.6 : 92.3)) };
  const kit: any = FAKE_KITS.k1;
  const input: any = { template: dump ? beatDumpTpl : tpl, photos, text: dump ? { title: 'photo dump', sub: 'this month' } : text, accent: '#D7FF3D', watermark: false, reel: { len: 'short', tr: o.tr ?? 'auto', music },
    ...(dump ? {} : { creator: { kit, look: { style: 'soft', bg: 'auto', ...(kit.look ?? {}), frame: 'print', size: 'L', ...o.look }, fmt: 'reel916', sharp: photos.map(() => true), show: { several: o.n > 1 }, perFrame: 1 } }) };
  const T = inputTiming(input)!; const cuts = [...T.cutFrames, T.outroFrame];
  const fs = o.fs ?? cuts.slice(1).flatMap((c) => [c - 3, c + 2]).slice(0, 10);
  const W = 150, H = 267; const out = document.getElementById('o') as HTMLCanvasElement; out.width = W * fs.length; out.height = H; const g = out.getContext('2d')!;
  fs.forEach((f: any, i: number) => { const c = document.createElement('canvas'); c.width = 360; c.height = 640; renderFrame(c, input, (f === 'end' ? T.frames - 5 : f) / 30, undefined, undefined, true); g.drawImage(c, i * W, 0, W, H); });
  return { cuts, frames: T.frames };
};
