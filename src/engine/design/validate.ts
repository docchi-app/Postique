/* A design (parsed JSON, not yet trusted) → plain messages: which slide, which part, what to do. Empty: it can be compiled. */
import { SAMPLES } from '../samples';
import { inShape, type PhotoShape } from '../shapes';
import { isOwn, notHeld, type OwnFace } from './latin';
import { cutOf, expand, holeCut, pictureOf, widened } from './parts';
import { drawnOf } from './ground';
import { areaOf, meet, roomOf, type Area } from './pull';
import { inkFaults } from './ink';
import { edgeFaults, stampRim } from './edge';
import { joinFaults } from './join';
import { crosses, hang, lineOf } from './thread';
import { wireFaults } from './wire';
import { ABOUT, MIN_WORD, type Band, type FreePart, type Ground, type Hole, type Part, type Thread, type WordPart } from './types';

type Kind = 'sides' | 'num' | 'str' | 'bool' | 'list' | { of: string[] } | { min: number; max: number; int?: boolean };
const range = (min: number, max: number, int = false): Kind => ({ min, max, int });
const BOX: Record<string, Kind> = { x: range(-360, 720), y: range(-450, 900), w: range(1, 720), h: range(1, 900) };
const TURN: Record<string, Kind> = { rot: range(-3.2, 3.2) };
/** Each part's fields; those in `need` must be there. */
const PARTS: Record<string, { need: string; fields: Record<string, Kind> }> = {
  photo: { need: 'x y w h frame', fields: { ...BOX, ...TURN, group: 'str', frame: { of: ['full', 'thin', 'print', 'instant', 'booth', 'circle', 'arch', 'stamp'] }, rip: 'sides', ripCorner: 'list', edge: 'bool', top: { of: ['round', 'point'] }, bw: 'bool', ink: 'list', tint: 'list', stand: 'bool' , light: 'list', slice: 'bool', onto: 'bool', wide: 'list', dim: range(0, 1), hang: 'bool', over: 'bool', lit: range(40, 600), below: 'bool', night: 'bool', fy: range(0, 1), blur: 'bool', same: range(0, 40, true), shade: { of: ['foot', 'top'] }, zoom: range(1, 4), z: 'num', onPaper: 'bool', torn: 'sides' } },
  sheet: { need: 'x y w h col', fields: { ...BOX, ...TURN, col: 'str', paper: 'bool', over: 'bool', shadow: 'bool', torn: 'sides', surface: { of: ['linen', 'stone'] }, holes: 'list', z: 'num' } },
  tape: { need: 'x y w h', fields: { ...BOX, ...TURN, col: 'str', z: 'num' } },
  line: { need: 'x1 y1 x2 y2 width col', fields: { x1: range(-360, 720), x2: range(-360, 720), y1: range(0, 450), y2: range(0, 450), width: range(0.1, 40), col: 'str', z: 'num' } },
  word: { need: 'key text x y w size face', fields: { ...TURN, key: 'str', label: 'list', text: 'list', plain: 'list', x: range(0, 360), y: range(0, 450), up: 'bool', w: range(10, 360), size: range(1, 240), hindi: range(0.5, 1), ink: 'list', count: 'list', hang: 'bool', apart: 'str', wide: 'list', min: range(1, 240), lines: range(1, 8, true), face: { of: ['hand', 'serif', 'sans', 'mono', 'display', 'poster', 'narrow', 'finger'] }, weight: range(100, 900), italic: 'bool', lead: range(0.6, 3), align: { of: ['left', 'center', 'right'] }, col: 'str', loose: 'list', under: 'bool', z: 'num', track: range(0, 2), vertical: 'bool' } },
  contact: { need: 'x y w h cols rows gap', fields: { ...BOX, ...TURN, group: 'str', cols: range(1, 8, true), rows: range(1, 8, true), gap: range(0, 60), bw: 'bool', colour: 'list', sheet: 'bool' } },
  strip: { need: 'x y w h n dir', fields: { ...BOX, ...TURN, group: 'str', n: range(1, 8, true), dir: { of: ['down', 'across'] }, bw: 'bool' } },
  grid: { need: 'x y w h cols rows gap', fields: { ...BOX, ...TURN, group: 'str', cols: 'list', rows: 'list', gap: range(0, 60) } },
};
const TOP = ['schema', 'id', 'name', 'nameHi', 'plainName', 'about', 'paper', 'fibres', 'surface', 'ink', 'accent', 'ground', 'keepTop', 'join', 'thread', 'light', 'pulledClear', 'slides', 'added', 'samples'];

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function wrong(v: unknown, k: Kind): string | undefined {
  if (k === 'num') return Number.isFinite(v) ? undefined : 'must be a number';
  if (k === 'sides') return typeof v === 'string' && /^[trbl]{1,4}$/.test(v) ? undefined : 'must name the torn edges with the letters t, r, b, l';
  if (k === 'str') return typeof v === 'string' && v ? undefined : 'must be words in quotes';
  if (k === 'bool') return typeof v === 'boolean' ? undefined : 'must be true or false';
  if (k === 'list') return v && typeof v === 'object' ? undefined : 'must be a list';
  if ('of' in k) return k.of.includes(v as string) ? undefined : `must be one of ${k.of.join(', ')}`;
  return typeof v === 'number' && v >= k.min && v <= k.max && (!k.int || Number.isInteger(v)) ? undefined : `must be a ${k.int ? 'whole ' : ''}number from ${k.min} to ${k.max}`;
}

const HOLE: Record<string, Kind> = { x: range(0, 720), y: range(0, 900), w: range(8, 720), h: range(8, 900), ...TURN, shape: { of: ['round', 'arch', 'point'] } };
const BAND: Record<string, Kind> = { y: range(-50, 449), h: range(1, 500), col: 'str', paper: 'bool', surface: PARTS.sheet.fields.surface };
/** A small object with these fields; the first four of a hole and the first three of a band must be there. */
function fieldsOf(v: unknown, who: string, fields: Record<string, Kind>, need: string): string[] {
  if (!isObject(v)) return [`${who} must be one { … } object.`];
  return [
    ...need.split(' ').filter((k) => k && v[k] === undefined).map((k) => `${who}: "${k}" is missing, add it.`),
    ...Object.entries(v).flatMap(([k, x]) => { const bad = fields[k] ? wrong(x, fields[k]) : 'is not a field here, remove it or fix its spelling'; return bad ? [`${who}: "${k}" ${bad}.`] : []; }),
  ];
}
function checkGround(g: unknown, single: boolean, who = '"ground"'): string[] {
  if (!isObject(g)) return [`${who} must be one { … } object.`];
  if (g.kind === 'fade') {
    const ok = Array.isArray(g.cols) && g.cols.length >= 2 && g.cols.length <= 10 && g.cols.every((c) => !wrong(c, 'str'));
    return [...fieldsOf(g, who, { kind: 'str', cols: 'list' }, 'cols'), ...(ok ? [] : [`${who}: "cols" must list 2 to 10 colours, from the first slide to the last.`])];
  }
  if (g.kind === 'bands') {
    if (!Array.isArray(g.bands) || !g.bands.length || g.bands.length > 12) return [`${who}: "bands" must list 1 to 12 bands.`];
    return [...fieldsOf(g, who, { kind: 'str', bands: 'list' }, ''), ...g.bands.flatMap((b, i) => fieldsOf(b, `${who}, band ${i + 1}`, BAND, 'y h col'))];
  }
  if (g.kind !== 'photo' || who !== '"ground"') return [`${who}: "kind" must be ${who === '"ground"' ? 'photo, ' : ''}fade or bands.`];
  return [
    ...(single ? ['A single post has no ground photo: use a photo part with the frame full.'] : []),
    ...fieldsOf(g, who, { kind: 'str', sample: 'str', fy: range(0, 1), dim: range(0, 1), shade: { of: ['foot', 'top'] }, inks: 'list', else: 'list' }, 'sample else'),
    ...(typeof g.sample === 'string' && !(g.sample in SAMPLES) ? [`${who}: the sample "${g.sample}" is not a sample photo, check its name.`] : []),
    ...(g.else === undefined ? [] : checkGround(g.else, single, '"else" of the ground')),
  ];
}

/** What of a part hides what is under it: a print's white edge counts as paper, not as photo. */
function under(p: FreePart): { p: FreePart; area: Area; photo: boolean; cut?: PhotoShape; holes?: Hole[] }[] {
  if (p.kind !== 'photo' && p.kind !== 'sheet') return [];
  const box = (inset: number, foot: number) => ({ x0: p.x + inset, y0: p.y + inset, x1: p.x + p.w - inset, y1: p.y + p.h - foot });
  const whole = box(0, 0);
  if (p.kind === 'sheet') return [{ p, area: whole, photo: false, holes: p.holes }];
  if (p.frame === 'circle' || p.frame === 'arch') {
    const q = pictureOf(p);
    const picture = { area: { x0: p.x + q.x, y0: p.y + q.y, x1: p.x + q.x + q.w, y1: p.y + q.y + q.h }, cut: cutOf(p, q) };
    return [...(p.edge ? [{ p, area: whole, photo: false, cut: cutOf(p, p) }] : []), { p, photo: true, ...picture }];
  }
  if (p.frame === 'full' || p.frame === 'thin') return [{ p, area: whole, photo: true }];
  const b = p.frame === 'stamp' ? stampRim(p.w, p.h) : p.frame === 'instant' ? p.w * 0.055 : Math.max(5, Math.min(p.w, p.h) * 0.04);
  return [{ p, area: whole, photo: false }, { p, area: box(b, p.frame === 'instant' ? p.w * 0.19 : b), photo: true }];
}

const inside = (a: Area, x: number, y: number) => x > a.x0 && x < a.x1 && y > a.y0 && y < a.y1;
/** How much of a word's room lies on this: by its shape when it is not a box. */
function covered(r: Area, { area, cut, holes }: { area: Area; cut?: PhotoShape; holes?: Hole[] }): number {
  if (holes?.length) return meet(r, area) - holes.reduce((s, o) => s + covered(r, { area: { x0: area.x0 + o.x, y0: area.y0 + o.y, x1: area.x0 + o.x + o.w, y1: area.y0 + o.y + o.h }, cut: holeCut(o) }), 0);
  if (!cut || cut === 'rect') return meet(r, area);
  const N = 20;
  let hit = 0;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const [x, y] = [r.x0 + ((i + 0.5) / N) * (r.x1 - r.x0), r.y0 + ((j + 0.5) / N) * (r.y1 - r.y0)];
      if (inShape(cut, (x - area.x0) / (area.x1 - area.x0), (y - area.y0) / (area.y1 - area.y0))) hit++;
    }
  return (hit / N / N) * (r.x1 - r.x0) * (r.y1 - r.y0);
}

const KINDS = ['cord', 'road', 'ribbon', 'stitch', 'wire'];
/** What is wrong with the thread; nothing: it can be drawn. */
function threadFaults(t: unknown): string[] {
  if (!isObject(t)) return ['"thread" must be one { … } object.'];
  const out = Object.keys(t).filter((k) => !['kind', 'points', 'width', 'col', ...(t.kind === 'wire' ? ['bulbs', 'cover', 'end', 'mids', 'size', 'each', 'clean', 'lead'] : [])].includes(k)).map((k) => `thread: "${k}" is not a field of it, remove it or fix its spelling.`);
  const say = (k: string, kind: Kind) => {
    const bad = wrong(t[k], kind);
    if (bad) out.push(`thread: "${k}" ${bad}.`);
  };
  say('kind', { of: KINDS });
  say('width', range(1, 90));
  say('col', 'str');
  if (t.kind === 'wire') return out.length ? out : wireFaults(t as Thread);
  const pts = t.points as [number, number][];
  if (!Array.isArray(pts) || pts.length < 2 || !pts.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) return [...out, 'thread: "points" must be a list of two or more [x, y].'];
  if (pts[0][0] !== 0 || pts[pts.length - 1][0] !== 360) out.push('thread: the first point must have x 0 and the last x 360, one slide.');
  if (pts[0][1] !== pts[pts.length - 1][1]) out.push(`thread: the last y (${pts[pts.length - 1][1]}) must be the first (${pts[0][1]}), so it meets itself on the next slide.`);
  if (pts.some((p, i) => i && p[0] - pts[i - 1][0] < 10)) out.push('thread: every point must be 10 or more to the right of the one before.');
  if (out.length) return out;
  const ys = lineOf(t as Thread).pts.map((p) => p.y);
  if (Math.min(...ys) < 0 || Math.max(...ys) > 450) out.push(`thread: between its points it swings from y ${Math.round(Math.min(...ys))} to ${Math.round(Math.max(...ys))}, outside the slide: move the points.`);
  return out;
}

/** The parts that take a person's photo. */
const PHOTOS = ['photo', 'contact', 'strip', 'grid'];
/** The words for slides the person adds (`added`). They land in the first word of a middle slide with a photo: only those are ever added again. */
function addedFaults(added: unknown, slides: unknown[]): string[] {
  if (!Array.isArray(added) || !added.length) return ['"added" must be a list of words for added slides, or leave it out.'];
  if (slides.length === 1) return ['"added" is only for a carousel, nothing can be added to a single post, remove it.'];
  const partsOf = (s: unknown) => (isObject(s) && Array.isArray(s.parts) ? (s.parts as unknown[]).filter(isObject) : []);
  const middle = slides.slice(1, -1).map(partsOf);
  const shot = middle.filter((ps) => ps.some((p) => PHOTOS.includes(p.kind as string)));
  const again = shot.length ? shot : middle;
  const takes = again.flatMap((ps) => ps.filter((p) => p.kind === 'word').slice(0, 1));
  if (!takes.length) return ['"added" is never used: no middle slide with a photo has a word, add one or remove "added".'];
  const out: string[] = [];
  if (added.length > 8) out.push(`"added" has ${added.length} lines: a post never takes more than 8.`);
  const flat = (t: unknown) => String(t ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  for (const field of ['text', 'plain'] as const) {
    const seen = new Set(slides.flatMap(partsOf).flatMap((p) => (p.kind === 'word' && isObject(p[field]) ? [flat(p[field].en)] : [])));
    added.forEach((l, i) => {
      const who = `"added", line ${i + 1}`;
      if (!isObject(l)) return void (field === 'text' && out.push(`${who}: must be { "text": { "en", "hinglish", "hindi" } }.`));
      if (field === 'text') for (const k of Object.keys(l)) if (k !== 'text' && k !== 'plain') out.push(`${who}: "${k}" is not a field here, remove it.`);
      if (field === 'plain' && l.plain === undefined) return;
      const text = isObject(l[field]) ? l[field] : {};
      const of = field === 'plain' ? ' of "plain"' : '';
      for (const set of ['en', 'hinglish', ...(text.hindi === undefined ? [] : ['hindi'])]) {
        const said = text[set];
        if (typeof said !== 'string' || !said.trim()) {
          out.push(`${who}: the ${set} words${of} are missing, add them.`);
          continue;
        }
        for (const w of takes) {
          const most = typeof w.lines === 'number' ? w.lines : 1;
          if (said.split('\n').length > most) out.push(`${who}: the ${set} words${of} have ${said.split('\n').length} lines, "${w.key}" holds ${most}.`);
          if (set !== 'hindi' && isOwn(w.face as WordPart['face'])) for (const c of notHeld(w.face as OwnFace, said)) out.push(`${who}: the ${w.face} face has no "${c}" (${set}), use other words.`);
        }
      }
      const en = flat(text.en);
      if (en && seen.has(en)) out.push(`${who}: "${en}" is already in the design, an added slide must not repeat it.`);
      seen.add(en);
    });
  }
  return [...new Set(out)];
}

export function validateDesign(input: unknown): string[] {
  const out: string[] = [];
  if (!isObject(input)) return ['The file is not a design: it must be one { … } object.'];
  for (const k of Object.keys(input)) if (!TOP.includes(k)) out.push(`Unknown field "${k}": remove it or fix its spelling.`);
  if (input.schema !== 1) out.push('"schema" must be 1.');
  for (const k of ['id', 'name', 'nameHi', 'paper', 'ink', 'accent']) if (wrong(input[k], 'str')) out.push(`"${k}" is missing: add it.`);
  if (input.surface !== undefined && wrong(input.surface, PARTS.sheet.fields.surface)) out.push('"surface" must be one of linen, stone.');
  if (input.about !== undefined && !(ABOUT as readonly unknown[]).includes(input.about)) out.push(`"about" must be one of ${ABOUT.join(', ')}.`);
  if (input.keepTop !== undefined && wrong(input.keepTop, 'bool')) out.push('"keepTop" must be true or false.');
  if (input.light !== undefined) {
    const l = input.light;
    if (!isObject(l) || Object.keys(l).some((k) => !['dx', 'dy', 'soft'].includes(k)) || wrong(l.dx, range(-8, 8)) || wrong(l.dy, range(-8, 8)) || wrong(l.soft, range(0.2, 3))) out.push('"light" must be { "dx": -8 to 8, "dy": -8 to 8, "soft": 0.2 to 3 }.');
  }
  const badThread = input.thread === undefined ? [] : threadFaults(input.thread);
  out.push(...badThread);
  const thread = input.thread !== undefined && !badThread.length ? (input.thread as Thread) : undefined;
  const single = Array.isArray(input.slides) && input.slides.length === 1;
  const wrongGround = input.ground === undefined ? [] : checkGround(input.ground, single);
  out.push(...wrongGround);
  const ground = input.ground && !wrongGround.length ? (input.ground as Ground) : undefined;
  const bands: Band[] | undefined = ground && drawnOf(ground).kind === 'bands' ? (drawnOf(ground) as { bands: Band[] }).bands : undefined;
  if (input.pulledClear !== undefined && wrong(input.pulledClear, 'bool')) out.push('"pulledClear" must be true or false.');
  const { slides, samples } = input;
  if (!Array.isArray(slides)) return [...out, '"slides" is missing: add a list of slides.'];
  out.push(...joinFaults(input.join, slides.length));
  if (slides.length !== 1 && (slides.length < 3 || slides.length > 10)) out.push(`There are ${slides.length} slides: use 1 (a single post) or 3 to 10.`);
  if (!Array.isArray(samples)) out.push('"samples" is missing: add a list of sample photos.');
  else samples.forEach((s, i) => !(s in SAMPLES) && out.push(`Sample ${i + 1}, "${s}", is not a sample photo: check its name.`));

  let spots = 0;
  const endKeys = new Map<string, number>();
  slides.forEach((slide, at) => {
    const where = `Slide ${at + 1}`;
    if (!isObject(slide) || !Array.isArray(slide.parts)) return out.push(`${where}: add a "parts" list.`);
    if (slide.needs !== undefined) {
      const ok = (k: unknown) => Number.isInteger(k) && k !== at && (k as number) > 0 && (k as number) < slides.length - 1;
      if (at === 0 || at === slides.length - 1) out.push(`${where}: "needs" is only for the slides between the cover and the end, remove it.`);
      else if (!Array.isArray(slide.needs) || !slide.needs.length || !slide.needs.every(ok)) out.push(`${where}: "needs" must list other middle slides, 1 for the first after the cover.`);
    }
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
      if (p.kind === 'photo') {
        out.push(...[...inkFaults(p), ...edgeFaults(p)].map((l) => `${who}: ${l}`));
        const { frame, w, h } = p as { frame?: unknown; w?: unknown; h?: unknown };
        if (frame === 'circle' && w !== h) out.push(`${who}: a circle needs w and h to be the same.`);
        if (frame === 'arch' && typeof w === 'number' && typeof h === 'number' && h < w * 0.75) out.push(`${who}: an arch needs h of at least ${Math.ceil(w * 0.75)} (three quarters of its w), for straight sides under the curve.`);
        if (p.edge !== undefined && frame !== 'circle' && frame !== 'arch') out.push(`${who}: "edge" is only for the frames circle and arch, remove it.`);
        if (p.top !== undefined && frame !== 'arch') out.push(`${who}: "top" is only for the frame arch, remove it.`);
        if ((p.hang || p.over) && !input.thread) out.push(`${who}: "${p.hang ? 'hang' : 'over'}" needs a "thread" at the top of the file.`);
        else if ((p.hang || p.over) && frame === 'full') out.push(`${who}: "${p.hang ? 'hang' : 'over'}" is not for a full photo, use another frame.`);
        if (p.over && thread?.kind === 'wire') out.push(`${who}: a wire hangs in front of every photo, remove "over".`);
        if (p.lit !== undefined && (thread?.kind !== 'wire' || !['thin', 'full'].includes(frame as string))) out.push(`${who}: "lit" needs a thread of kind wire, and the frame thin or full.`);
        if (p.night && (p.lit === undefined || p.below || p.rot)) out.push(`${who}: "night" needs "lit", and goes with no "below" and no "rot".`);
        if (p.hang && thread && thread.kind !== 'cord' && thread.kind !== 'ribbon') out.push(`${who}: a photo hangs on a cord or a ribbon, not on a ${thread.kind}.`);
      }
      if (p.kind === 'photo' && p.stand) {
        const foot = (p.y as number) + (p.h as number);
        if (p.frame !== 'thin' && (p.frame !== 'arch' || p.edge)) out.push(`${who}: "stand" is only for the frame thin, or arch with no edge, remove it.`);
        else if (p.torn || p.rot) out.push(`${who}: a standing photo has straight, level edges, remove "torn" and "rot".`);
        else if (!bands?.some((b) => foot > b.y && foot <= b.y + b.h)) out.push(`${who}: its foot is at ${foot}, on no band of the ground, move it so y + h lies on a band.`);
      }
      // Decided: not open yet (saving within 10% and dragging a photo behind a window come first). The code for them stays.
      if (p.kind === 'sheet' && p.holes !== undefined) out.push(`${who}: "holes" are not open to designs yet.`);
      if (p.kind === 'sheet' && p.holes !== undefined) {
        if (!Array.isArray(p.holes) || p.holes.length > 12) out.push(`${who}: "holes" must be a list of at most 12 windows.`);
        else p.holes.forEach((o, k) => {
          const bad = fieldsOf(o, `${who}, window ${k + 1}`, HOLE, 'x y w h');
          out.push(...bad);
          if (!bad.length && (o.x + o.w > (p.w as number) || o.y + o.h > (p.h as number))) out.push(`${who}, window ${k + 1}: it runs past the sheet, x, y, w and h count from the sheet's own corner.`);
        });
      }
      if (p.kind !== 'word') return;
      const text = isObject(p.text) ? p.text : {};
      for (const set of ['en', 'hinglish', ...(text.hindi === undefined ? [] : ['hindi'])]) if (typeof text[set] !== 'string' || !(text[set] as string).trim()) out.push(`${who}: the ${set} words are missing, add them.`);
      if (isOwn(p.face as WordPart['face'])) for (const set of ['en', 'hinglish']) for (const c of notHeld(p.face as OwnFace, String(text[set] ?? ''))) out.push(`${who}: the ${p.face} face has no "${c}" (${set}), use other words or another face.`);
      const plain = p.plain;
      if (isObject(plain)) for (const set of ['en', 'hinglish', ...(plain.hindi === undefined ? [] : ['hindi'])]) if (typeof plain[set] !== 'string' || !(plain[set] as string).trim()) out.push(`${who}: the ${set} words of "plain" are missing, add them.`);
      for (const k of ['size', 'min'] as const) if (typeof p[k] === 'number' && (p[k] as number) < MIN_WORD) out.push(`${who}: "${k}" ${p[k]} is too small to read, use ${MIN_WORD.toFixed(2)} or more.`);
    });
    if (out.length > before) return;
    // Shortcuts opened: what is really drawn.
    const parts = hang(expand(slide.parts as Part[]), thread);
    /** Whether something lies over the thread there. */
    const hidden = (x: number, y: number) => thread?.kind !== 'wire' && parts.some((p) => (p.kind === 'photo' ? p.frame !== 'full' && !p.over : p.kind === 'sheet' && p.over) && inside(areaOf(p), x, y));
    for (const p of parts) if (p.kind === 'photo' && p.hang && Math.abs(p.rot ?? 0) > 0.3) out.push(`${where}: a photo hangs ${Math.round((Math.abs(p.rot ?? 0) * 180) / Math.PI)}° askew, at most 17°: hang it where the thread is flatter, or make the thread flatter.`);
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
      .flatMap(({ p, layer, z, i }) => under(p).map((c) => ({ ...c, over: (w: WordPart) => layer === 1 && (z - (w.z ?? 0) || i - parts.indexOf(w)) > 0 })));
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
      if (thread && thread.kind !== 'road' && !w.under && crosses(thread, r, hidden, slides.length === 1 ? 'mid' : at === 0 ? 'cover' : at === slides.length - 1 ? 'end' : 'mid')) out.push(`${who}: the thread runs through it, move the word or make its room (w) smaller.`);
      if (w.under) {
        if ((w.lines ?? 1) > 1 || w.rot || w.up || w.vertical) out.push(`${who}: a word under a print must be one straight line, remove lines, rot, up or vertical.`);
        for (const c of covers.filter((c, k) => c.over(w) && covers.findIndex((o) => o.p === c.p) === k)) {
          // The top of the letters (and the Hindi top line) is what is read: only the foot, or a little of one end, may be hidden.
          const a = areaOf(c.p);
          const wide = Math.min(r.x1, a.x1) - Math.max(r.x0, a.x0);
          if (wide <= 0 || a.y1 <= w.y - w.size * 0.75 || a.y0 >= w.y - w.size * 0.3) continue;
          if (wide > (r.x1 - r.x0) * 0.15 || (a.x0 > r.x0 && a.x1 < r.x1)) out.push(`${who}: a ${c.p.kind} hides too much of it to read, move it so it covers only the lowest third of the letters or 15% of one end.`);
        }
      }
      // The topmost thing under most of the word.
      const top = covers.filter((c) => !(w.under && c.over(w)) && covered(r, c) > (r.x1 - r.x0) * (r.y1 - r.y0) * 0.25).pop();
      if (!top && ground?.kind === 'photo' && !ground.shade && !ground.inks && !((ground.dim ?? 0) >= 0.3)) out.push(`${who}: it lies on the ground photo, give the ground "shade" or "dim": 0.3 or more, or put a sheet under the word.`);
      if (top?.photo && top.p.kind === 'photo' && !top.p.shade && !((top.p.dim ?? 0) >= 0.3)) out.push(`${who}: it lies on a photo with no shade, add "shade": "foot" or "top" to the photo, or "dim": 0.3 or more, or move the word.`);
    }
  });
  const words = slides.flatMap((s) => (isObject(s) && Array.isArray(s.parts) ? s.parts.filter((p) => isObject(p) && p.kind === 'word') : [])) as Record<string, unknown>[];
  if (input.added !== undefined) out.push(...addedFaults(input.added, slides));
  const without = words.filter((w) => w.plain === undefined);
  if (without.length && without.length < words.length) out.push(`Some words have "plain" and ${without.length} do not (${without.map((w) => `"${w.key}"`).join(', ')}): give it to all, or to none. A word already true of any photo repeats its text.`);
  if (words.length && !without.length) {
    const n = (input.plainName ?? {}) as Record<string, unknown>;
    for (const k of ['en', 'hi']) if (typeof n[k] !== 'string' || !(n[k] as string).trim()) out.push(`"plainName.${k}" is missing: a post made from a person's photos needs a name true of any photos.`);
  }
  if (Array.isArray(samples) && samples.length < spots) out.push(`There are ${spots} photo spots but only ${samples.length} samples: add ${spots - samples.length} more.`);
  // A single post has a second set of places for a wide photo: the same rules hold there.
  const parts = slides.length === 1 && isObject(slides[0]) && Array.isArray(slides[0].parts) ? (slides[0].parts as Part[]) : [];
  if (parts.some((p) => isObject(p) && (p as { wide?: unknown }).wide)) {
    if (!parts.every(isObject)) return out;
    out.push(...validateDesign({ ...input, slides: [{ ...(slides[0] as object), parts: widened(parts).map(({ wide: _, ...p }: Part & { wide?: unknown }) => p) }] }).filter((l) => !out.includes(l)).map((l) => 'For a wide photo: ' + l));
  } else if (slides.length > 1 && slides.some((s) => isObject(s) && Array.isArray(s.parts) && s.parts.some((p) => isObject(p) && p.wide))) out.push('"wide" is only for a single post, remove it.');
  return out;
}
