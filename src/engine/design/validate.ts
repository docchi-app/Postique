/* A design (parsed JSON, not yet trusted) → plain messages: which slide, which part, what to do. Empty: it can be compiled. */
import { SAMPLES } from '../samples';
import { expand } from './parts';
import { MIN_WORD, type FreePart, type Part, type WordPart } from './types';

type Kind = 'num' | 'str' | 'bool' | 'list' | { of: string[] } | { min: number; max: number; int?: boolean };
const range = (min: number, max: number, int = false): Kind => ({ min, max, int });
const BOX: Record<string, Kind> = { x: range(-360, 720), y: range(-450, 900), w: range(1, 720), h: range(1, 900) };
const TURN: Record<string, Kind> = { rot: range(-3.2, 3.2) };
/** Each part's fields; those in `need` must be there. */
const PARTS: Record<string, { need: string; fields: Record<string, Kind> }> = {
  photo: { need: 'x y w h frame', fields: { ...BOX, ...TURN, frame: { of: ['full', 'thin', 'print', 'instant', 'booth'] }, bw: 'bool', dim: range(0, 1), blur: 'bool', same: range(0, 40, true), shade: { of: ['foot', 'top'] }, zoom: range(1, 4), z: 'num', onPaper: 'bool' } },
  sheet: { need: 'x y w h col', fields: { ...BOX, ...TURN, col: 'str', paper: 'bool', over: 'bool', shadow: 'bool', z: 'num' } },
  tape: { need: 'x y w h', fields: { ...BOX, ...TURN, col: 'str', z: 'num' } },
  line: { need: 'x1 y1 x2 y2 width col', fields: { x1: range(-360, 720), x2: range(-360, 720), y1: range(0, 450), y2: range(0, 450), width: range(0.1, 40), col: 'str', z: 'num' } },
  word: { need: 'key text x y w size face', fields: { ...TURN, key: 'str', label: 'list', text: 'list', x: range(0, 360), y: range(0, 450), up: 'bool', w: range(10, 360), size: range(1, 120), min: range(1, 120), lines: range(1, 8, true), face: { of: ['hand', 'serif', 'sans', 'mono'] }, weight: range(100, 900), italic: 'bool', lead: range(0.6, 3), align: { of: ['left', 'center', 'right'] }, col: 'str', loose: 'list' } },
  contact: { need: 'x y w h cols rows gap', fields: { ...BOX, ...TURN, cols: range(1, 8, true), rows: range(1, 8, true), gap: range(0, 60), bw: 'bool', colour: 'list' } },
  strip: { need: 'x y w h n dir', fields: { ...BOX, ...TURN, n: range(1, 8, true), dir: { of: ['down', 'across'] }, bw: 'bool' } },
  grid: { need: 'x y w h cols rows gap', fields: { ...BOX, ...TURN, cols: 'list', rows: 'list', gap: range(0, 60) } },
};
const TOP = ['schema', 'id', 'name', 'nameHi', 'paper', 'fibres', 'ink', 'accent', 'slides', 'samples'];

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function wrong(v: unknown, k: Kind): string | undefined {
  if (k === 'num') return Number.isFinite(v) ? undefined : 'must be a number';
  if (k === 'str') return typeof v === 'string' && v ? undefined : 'must be words in quotes';
  if (k === 'bool') return typeof v === 'boolean' ? undefined : 'must be true or false';
  if (k === 'list') return v && typeof v === 'object' ? undefined : 'must be a list';
  if ('of' in k) return k.of.includes(v as string) ? undefined : `must be one of ${k.of.join(', ')}`;
  return typeof v === 'number' && v >= k.min && v <= k.max && (!k.int || Number.isInteger(v)) ? undefined : `must be a ${k.int ? 'whole ' : ''}number from ${k.min} to ${k.max}`;
}

type Area = { x0: number; y0: number; x1: number; y1: number };
const meet = (a: Area, b: Area) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
/** The room a word may take (its turn not counted). */
function roomOf(w: WordPart): Area {
  const x0 = w.x - (w.align === 'center' ? w.w / 2 : w.align === 'right' ? w.w : 0);
  const more = ((w.lines ?? 1) - 1) * w.size * (w.lead ?? 1.2);
  const y0 = w.y - w.size * 0.75 - (w.up ? more : 0);
  return { x0, y0, x1: x0 + w.w, y1: w.y + w.size * 0.2 + (w.up ? 0 : more) };
}
/** What of a part hides what is under it: a print's white edge counts as paper, not as photo. */
function under(p: FreePart) {
  if (p.kind !== 'photo' && p.kind !== 'sheet') return [];
  const box = (inset: number, foot: number) => ({ x0: p.x + inset, y0: p.y + inset, x1: p.x + p.w - inset, y1: p.y + p.h - foot });
  const whole = box(0, 0);
  if (p.kind === 'sheet') return [{ p, area: whole, photo: false }];
  if (p.frame === 'full' || p.frame === 'thin') return [{ p, area: whole, photo: true }];
  const b = p.frame === 'instant' ? p.w * 0.055 : Math.max(5, Math.min(p.w, p.h) * 0.04);
  return [{ p, area: whole, photo: false }, { p, area: box(b, p.frame === 'instant' ? p.w * 0.19 : b), photo: true }];
}

export function validateDesign(input: unknown): string[] {
  const out: string[] = [];
  if (!isObject(input)) return ['The file is not a design: it must be one { … } object.'];
  for (const k of Object.keys(input)) if (!TOP.includes(k)) out.push(`Unknown field "${k}": remove it or fix its spelling.`);
  if (input.schema !== 1) out.push('"schema" must be 1.');
  for (const k of ['id', 'name', 'nameHi', 'paper', 'ink', 'accent']) if (wrong(input[k], 'str')) out.push(`"${k}" is missing: add it.`);
  const { slides, samples } = input;
  if (!Array.isArray(slides)) return [...out, '"slides" is missing: add a list of slides.'];
  if (slides.length !== 1 && (slides.length < 3 || slides.length > 10)) out.push(`There are ${slides.length} slides: use 1 (a single post) or 3 to 10.`);
  if (!Array.isArray(samples)) out.push('"samples" is missing: add a list of sample photos.');
  else samples.forEach((s, i) => !(s in SAMPLES) && out.push(`Sample ${i + 1}, "${s}", is not a sample photo: check its name.`));

  let spots = 0;
  const endKeys = new Map<string, number>();
  slides.forEach((slide, at) => {
    const where = `Slide ${at + 1}`;
    if (!isObject(slide) || !Array.isArray(slide.parts)) return out.push(`${where}: add a "parts" list.`);
    const before = out.length;
    slide.parts.forEach((p: unknown, i: number) => {
      const name = `${where}, part ${i + 1}`;
      const spec = isObject(p) ? PARTS[p.kind as string] : undefined;
      if (!isObject(p) || !spec) return out.push(`${name}: "kind" must be one of ${Object.keys(PARTS).join(', ')}.`);
      const who = `${name} (${p.kind}${typeof p.key === 'string' ? ` "${p.key}"` : ''})`;
      for (const k of spec.need.split(' ')) if (p[k] === undefined) out.push(`${who}: "${k}" is missing, add it.`);
      for (const [k, v] of Object.entries(p)) {
        if (k === 'kind') continue;
        const bad = spec.fields[k] ? wrong(v, spec.fields[k]) : 'is not a field of this part, remove it or fix its spelling';
        if (bad) out.push(`${who}: "${k}" ${bad}.`);
      }
      if (p.kind !== 'word') return;
      const text = isObject(p.text) ? p.text : {};
      for (const set of ['en', 'hinglish', 'hindi']) if (typeof text[set] !== 'string' || !(text[set] as string).trim()) out.push(`${who}: the ${set} words are missing, add them.`);
      for (const k of ['size', 'min'] as const) if (typeof p[k] === 'number' && (p[k] as number) < MIN_WORD) out.push(`${who}: "${k}" ${p[k]} is too small to read, use ${MIN_WORD.toFixed(2)} or more.`);
    });
    if (out.length > before) return;
    // Shortcuts opened: what is really drawn.
    const parts = expand(slide.parts as Part[]);
    const shots = parts.filter((p) => p.kind === 'photo');
    spots += shots.filter((p) => p.same === undefined).length;
    shots.forEach((p, i) => {
      if (p.same === undefined) return;
      if (p.same === i || !shots[p.same] || shots[p.same].same !== undefined)
        out.push(`${where}, photo ${i}: "same": ${p.same} must be the number (from 0) of another photo on this slide that has its own picture.`);
    });
    const keys = new Set<string>();
    const covers = parts.map((p, i) => ({ p, i, layer: p.kind === 'photo' && p.frame === 'full' ? 0 : p.kind === 'sheet' && !p.over ? 0 : 1, z: ('z' in p && p.z) || 0 }))
      .sort((a, b) => a.layer - b.layer || a.z - b.z || a.i - b.i)
      .flatMap(({ p }) => under(p));
    for (const w of parts.filter((p): p is WordPart => p.kind === 'word')) {
      const who = `${where}, word "${w.key}"`;
      if (keys.has(w.key)) out.push(`${where}: two words have the key "${w.key}", rename one.`);
      keys.add(w.key);
      if (slides.length > 1 && (at === 0 || at === slides.length - 1)) {
        if (endKeys.has(w.key) && endKeys.get(w.key) !== at) out.push(`${who}: the cover already has this key, rename one.`);
        endKeys.set(w.key, at);
      }
      const r = roomOf(w);
      if (r.x0 < 0 || r.x1 > 360 || r.y0 < 0 || r.y1 > 450) out.push(`${who}: its room runs outside the slide, change x, y or w so it stays inside 360 × 450.`);
      // The topmost thing under most of the word.
      const top = covers.filter((c) => meet(r, c.area) > (r.x1 - r.x0) * (r.y1 - r.y0) * 0.25).pop();
      if (top?.photo && top.p.kind === 'photo' && !top.p.shade && !((top.p.dim ?? 0) >= 0.3)) out.push(`${who}: it lies on a photo with no shade, add "shade": "foot" or "top" to the photo, or "dim": 0.3 or more, or move the word.`);
    }
  });
  if (Array.isArray(samples) && samples.length < spots) out.push(`There are ${spots} photo spots but only ${samples.length} samples: add ${spots - samples.length} more.`);
  return out;
}
