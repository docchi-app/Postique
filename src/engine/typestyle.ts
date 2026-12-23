/*
 * Type styles. A type style maps the five font roles every template draws with
 * (display, serif, hand, sans, mono) to a Latin face plus a matching Devanagari face.
 *
 * "Original" is today's mapping and is never touched: its fonts are the ones in index.html.
 * Every other pack is loaded on demand. Each pack builds a few *composite* families from
 * Google Fonts files: the Latin face answers for Latin letters and the Devanagari face for
 * Devanagari, so one font stack works for English, Hindi and Hinglish without per-glyph
 * fallback surprises, and no browser ever fakes a bold or italic.
 */

export type Role = 'display' | 'serif' | 'hand' | 'sans' | 'mono';
export type PackId = 'original' | 'poster' | 'editorial' | 'handwritten' | 'rounded' | 'classic' | 'clean' | 'tech' | 'typewriter';
export type Effect = 'none' | 'outline' | 'shadow' | 'glow' | 'label';
export type TextColour = 'auto' | 'white' | 'black' | 'accent';
export type Motion = 'original' | 'typewriter' | 'rise' | 'pop' | 'fade' | 'slide';

export type TypeSel = { pack: PackId; effect: Effect; colour: TextColour; motion: Motion };

export const DEFAULT_TYPE: TypeSel = { pack: 'original', effect: 'none', colour: 'auto', motion: 'original' };

export const EFFECTS: Effect[] = ['none', 'outline', 'shadow', 'glow', 'label'];
export const COLOURS: TextColour[] = ['auto', 'white', 'black', 'accent'];
export const MOTIONS: Motion[] = ['original', 'typewriter', 'rise', 'pop', 'fade', 'slide'];

/** Fills in anything missing, so drafts saved before type styles existed still load. */
export function normalizeType(t?: Partial<TypeSel> | null): TypeSel {
  const ok = <T extends string>(v: unknown, all: readonly T[], d: T): T => (all.includes(v as T) ? (v as T) : d);
  return {
    pack: ok(t?.pack, PACK_IDS, 'original'),
    effect: ok(t?.effect, EFFECTS, 'none'),
    colour: ok(t?.colour, COLOURS, 'auto'),
    motion: ok(t?.motion, MOTIONS, 'original'),
  };
}

type Group = 'h' | 's' | 'm';
/** Which file styles a face has: normal, italic, or both. */
type Styles = 'n' | 'i' | 'ni';
type FaceSpec = {
  /** The family part of the Google Fonts css2 URL. */
  gf: string;
  /** The family name Google returns in its CSS. */
  fam: string;
  styles?: Styles;
};
type RoleStyle = {
  group: Group;
  /** Weight every use of this role is drawn at. Missing: whatever the template asks for. */
  w?: number;
  /** Missing: whatever the template asks for. */
  italic?: boolean;
  /** Size multiplier, for faces that run wide or small. */
  scale?: number;
};

export type Pack = {
  id: PackId;
  name: string;
  nameHi: string;
  /** Google Fonts files for each group: headlines (h), sans (s) and the small mono labels (m). */
  faces: Record<Group, { latin: FaceSpec; deva: FaceSpec }>;
  roles: Record<Role, RoleStyle>;
  /** What the style chip shows. */
  chip: { group: Group; weight: number; italic?: boolean };
};

const sm = (gf: string, fam: string, styles: Styles = 'n'): FaceSpec => ({ gf, fam, styles });
const SPACE_MONO = sm('Space+Mono:wght@400;700', 'Space Mono');

/** Template roles are the same in every pack; only the faces change. */
const roles = (h: Partial<Record<'display' | 'serif' | 'hand', Omit<RoleStyle, 'group'>>>, sans: Omit<RoleStyle, 'group'> = {}, mono: Omit<RoleStyle, 'group'> = {}): Record<Role, RoleStyle> => ({
  display: { group: 'h', ...h.display },
  serif: { group: 'h', ...h.serif },
  hand: { group: 'h', ...h.hand },
  sans: { group: 's', ...sans },
  mono: { group: 'm', ...mono },
});

export const ORIGINAL: Pack = {
  id: 'original',
  name: 'Original',
  nameHi: 'ओरिजिनल',
  // Original's fonts are already in the page; these are never loaded.
  faces: null as never,
  roles: null as never,
  chip: { group: 'h', weight: 400 },
};

export const PACKS: Pack[] = [
  ORIGINAL,
  {
    id: 'poster',
    name: 'Poster',
    nameHi: 'पोस्टर',
    faces: {
      h: { latin: sm('Anton', 'Anton'), deva: sm('Khand:wght@700', 'Khand') },
      s: { latin: sm('Khand:wght@600', 'Khand'), deva: sm('Khand:wght@600', 'Khand') },
      m: { latin: SPACE_MONO, deva: sm('Khand:wght@600', 'Khand') },
    },
    roles: roles({ display: {}, serif: { italic: false, scale: 0.9 }, hand: { italic: false, scale: 0.92 } }, { scale: 1.05 }),
    chip: { group: 'h', weight: 400 },
  },
  {
    id: 'editorial',
    name: 'Editorial',
    nameHi: 'एडिटोरियल',
    faces: {
      h: { latin: sm('Instrument+Serif:ital@0;1', 'Instrument Serif', 'ni'), deva: sm('Tiro+Devanagari+Hindi:ital@0;1', 'Tiro Devanagari Hindi', 'ni') },
      s: { latin: sm('Inter+Tight:wght@400..900', 'Inter Tight'), deva: sm('Mukta:wght@500;700', 'Mukta') },
      m: { latin: SPACE_MONO, deva: sm('Mukta:wght@500;700', 'Mukta') },
    },
    roles: roles({ display: { italic: false, scale: 1.12 }, serif: {}, hand: { italic: true, scale: 1.1 } }),
    chip: { group: 'h', weight: 400, italic: true },
  },
  {
    id: 'handwritten',
    name: 'Handwritten',
    nameHi: 'हस्तलिपि',
    faces: {
      h: { latin: sm('Caveat:wght@400..700', 'Caveat'), deva: sm('Kalam:wght@400;700', 'Kalam') },
      s: { latin: sm('Kalam:wght@400;700', 'Kalam'), deva: sm('Kalam:wght@400;700', 'Kalam') },
      m: { latin: SPACE_MONO, deva: sm('Kalam:wght@400;700', 'Kalam') },
    },
    roles: roles({ display: { w: 700, italic: false, scale: 1.15 }, serif: { w: 700, italic: false, scale: 1.1 }, hand: { w: 700 } }, { w: 700, scale: 0.95 }),
    chip: { group: 'h', weight: 700 },
  },
  {
    id: 'rounded',
    name: 'Rounded',
    nameHi: 'राउंडेड',
    faces: {
      h: { latin: sm('Baloo+2:wght@400..800', 'Baloo 2'), deva: sm('Baloo+2:wght@400..800', 'Baloo 2') },
      s: { latin: sm('Baloo+2:wght@400..800', 'Baloo 2'), deva: sm('Baloo+2:wght@400..800', 'Baloo 2') },
      m: { latin: SPACE_MONO, deva: sm('Baloo+2:wght@400..800', 'Baloo 2') },
    },
    roles: roles({ display: { w: 800, scale: 0.9 }, serif: { w: 800, italic: false, scale: 0.88 }, hand: { w: 700, italic: false, scale: 0.95 } }, { w: 700, scale: 0.95 }, { w: 700 }),
    chip: { group: 'h', weight: 800 },
  },
  {
    id: 'classic',
    name: 'Classic',
    nameHi: 'क्लासिक',
    faces: {
      h: { latin: sm('Playfair+Display:ital,wght@1,400..900', 'Playfair Display', 'i'), deva: sm('Yatra+One', 'Yatra One') },
      s: { latin: sm('Playfair+Display:ital,wght@1,400..900', 'Playfair Display', 'i'), deva: sm('Tiro+Devanagari+Hindi', 'Tiro Devanagari Hindi') },
      m: { latin: SPACE_MONO, deva: sm('Tiro+Devanagari+Hindi', 'Tiro Devanagari Hindi') },
    },
    roles: roles({ display: { w: 700, scale: 0.92 }, serif: { w: 500, scale: 0.95 }, hand: { w: 500, scale: 0.98 } }, { w: 600, scale: 0.95 }),
    chip: { group: 'h', weight: 700, italic: true },
  },
  {
    id: 'clean',
    name: 'Clean',
    nameHi: 'क्लीन',
    faces: {
      h: { latin: sm('Inter+Tight:wght@400..900', 'Inter Tight'), deva: sm('Mukta:wght@600;800', 'Mukta') },
      s: { latin: sm('Inter+Tight:wght@400..900', 'Inter Tight'), deva: sm('Mukta:wght@600;800', 'Mukta') },
      m: { latin: SPACE_MONO, deva: sm('Mukta:wght@600;800', 'Mukta') },
    },
    roles: roles({ display: { w: 800, italic: false, scale: 0.92 }, serif: { w: 600, italic: false, scale: 0.92 }, hand: { w: 700, italic: false, scale: 0.95 } }, {}, { w: 600 }),
    chip: { group: 'h', weight: 800 },
  },
  {
    id: 'tech',
    name: 'Tech',
    nameHi: 'टेक',
    faces: {
      h: { latin: sm('Unbounded:wght@200..900', 'Unbounded'), deva: sm('Rajdhani:wght@600;700', 'Rajdhani') },
      s: { latin: sm('Rajdhani:wght@600;700', 'Rajdhani'), deva: sm('Rajdhani:wght@600;700', 'Rajdhani') },
      m: { latin: SPACE_MONO, deva: sm('Rajdhani:wght@600;700', 'Rajdhani') },
    },
    roles: roles({ display: { w: 800, scale: 0.78 }, serif: { w: 700, italic: false, scale: 0.7 }, hand: { w: 700, italic: false, scale: 0.72 } }, { w: 700, scale: 1.12 }),
    chip: { group: 'h', weight: 800 },
  },
  {
    id: 'typewriter',
    name: 'Typewriter',
    nameHi: 'टाइपराइटर',
    faces: {
      h: { latin: SPACE_MONO, deva: sm('Martel:wght@600;700', 'Martel') },
      s: { latin: SPACE_MONO, deva: sm('Martel:wght@600;700', 'Martel') },
      m: { latin: SPACE_MONO, deva: sm('Martel:wght@600;700', 'Martel') },
    },
    roles: roles({ display: { w: 700, italic: false, scale: 0.78 }, serif: { w: 700, italic: false, scale: 0.76 }, hand: { w: 700, italic: false, scale: 0.8 } }, { w: 700, scale: 0.88 }, { w: 700 }),
    chip: { group: 'h', weight: 700 },
  },
];

export const PACK_IDS = PACKS.map((p) => p.id) as readonly PackId[];
export const packOf = (id: PackId) => PACKS.find((p) => p.id === id) ?? ORIGINAL;

// ---------------------------------------------------------------------------------------------
// The style the frame being drawn uses. renderFrame sets it before a template draws and puts it
// back afterwards, so templates need no extra arguments: `f()` and `paintText()` look here.

export type Runtime = TypeSel & { accent: string; t: number };
const NEUTRAL: Runtime = { ...DEFAULT_TYPE, accent: '#ffffff', t: 0 };
let cur: Runtime = NEUTRAL;

export function currentStyle(): Runtime {
  return cur;
}
/** Sets the style for the frame about to be drawn and returns the one to restore. */
export function enterStyle(sel: TypeSel | undefined, accent: string): Runtime {
  const prev = cur;
  cur = sel ? { ...sel, accent, t: 0 } : { ...NEUTRAL, accent };
  return prev;
}
export function restoreStyle(prev: Runtime) {
  cur = prev;
}

/** True while a non-original motion is playing: templates then skip their own headline intro. */
export function motionOverride() {
  return cur.motion !== 'original';
}
/** True when a pack other than Original is drawing, even if its fonts are still on their way. */
export function packActive() {
  return cur.pack !== 'original';
}

const familyName = (pack: PackId, g: Group) => `pq ${pack} ${g}`;
const loaded = new Set<PackId>(['original']);
const loading = new Map<PackId, Promise<boolean>>();
const listeners = new Set<() => void>();

export const packLoaded = (id: PackId) => loaded.has(id);
export const packLoading = (id: PackId) => loading.has(id);
/** Called whenever a pack finishes loading (or fails). */
export function onPackChange(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
const notify = () => listeners.forEach((fn) => fn());

/**
 * The CSS font shorthand for a role under the current style. `fallback` is the template's own
 * stack, which is also kept at the end so symbols (✳ → ✦) and a pack that is still loading, or
 * that failed to load offline, still draw something.
 */
export function styledFont(role: Role, weight: string | number, size: number, italic: boolean, fallback: string): string {
  const p = cur.pack;
  if (p === 'original') return `${italic ? 'italic ' : ''}${weight} ${size}px ${fallback}`;
  const pack = packOf(p);
  const r = pack.roles[role];
  const w = r.w ?? weight;
  const it = r.italic ?? italic;
  const sz = Math.round(size * (r.scale ?? 1) * 100) / 100;
  // A pack that is not loaded draws with the original stack at the original size until it arrives.
  if (!loaded.has(p)) return `${italic ? 'italic ' : ''}${weight} ${size}px ${fallback}`;
  return `${it ? 'italic ' : ''}${w} ${sz}px "${familyName(p, r.group)}", ${fallback}`;
}

// ---------------------------------------------------------------------------------------------
// Loading

type Block = { fam: string; style: 'normal' | 'italic'; lo: number; hi: number; subset: string; src: string; range: string };

/** Reads the @font-face rules Google Fonts sends back. */
function parseCss(css: string): Block[] {
  const out: Block[] = [];
  const re = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css))) {
    const body = m[2];
    const fam = /font-family:\s*'([^']+)'/.exec(body)?.[1];
    const style = /font-style:\s*(\w+)/.exec(body)?.[1];
    const wt = /font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(body);
    const src = /src:\s*([^;]+);/.exec(body)?.[1];
    const range = /unicode-range:\s*([^;]+);/.exec(body)?.[1] ?? '';
    if (!fam || !style || !wt || !src) continue;
    out.push({ fam, style: style === 'italic' ? 'italic' : 'normal', lo: +wt[1], hi: +(wt[2] ?? wt[1]), subset: m[1], src, range });
  }
  return out;
}

const cssUrl = (families: string[], extra = '') => `https://fonts.googleapis.com/css2?${families.map((f) => 'family=' + f).join('&')}${extra}&display=swap`;

/**
 * Faces for one script of one group: normal and italic requests both get a face, so the browser
 * never has to slant or embolden anything itself.
 */
function composite(name: string, spec: FaceSpec, blocks: Block[], subsets: string[], range?: string): FontFace[] {
  // One CSS request covers the whole pack, so keep only the weights this face asked for.
  const want = specWeights(spec.gf);
  const mine = blocks.filter((b) => b.fam === spec.fam && (subsets.length === 0 || subsets.includes(b.subset)) && (!want || want.has(`${b.lo}-${b.hi}`)));
  const out: FontFace[] = [];
  for (const style of ['normal', 'italic'] as const) {
    // Fall back to the other style's files when the family has only one.
    let pool = mine.filter((b) => b.style === style);
    if (!pool.length) pool = mine.filter((b) => b.style !== style);
    // One file per subset and weight: a single weight stands in for every weight.
    const weights = new Set(pool.map((b) => `${b.lo}-${b.hi}`));
    const single = weights.size === 1;
    for (const b of pool) {
      out.push(
        new FontFace(name, b.src, {
          style,
          weight: single ? '1 1000' : b.lo === b.hi ? String(b.lo) : `${b.lo} ${b.hi}`,
          unicodeRange: range ?? b.range,
          display: 'swap',
        }),
      );
    }
  }
  return out;
}

/** The weights named in a css2 family spec: "Khand:wght@600;700" gives 600-600 and 700-700. Null when none. */
function specWeights(gf: string): Set<string> | null {
  const axes = gf.split('@')[1];
  if (!axes || !/wght/.test(gf)) return null;
  const withItal = gf.split('@')[0].includes('ital,wght');
  const out = new Set<string>();
  for (const tuple of axes.split(';')) {
    const w = withItal ? tuple.split(',')[1] : tuple;
    const [lo, hi] = w.split('..');
    out.add(`${lo}-${hi ?? lo}`);
  }
  return out;
}

async function fetchCss(url: string): Promise<string> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error('css ' + r.status);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Loads every face a pack needs and registers them with the page. Resolves true when the pack is
 * ready; false when it could not be loaded (offline), in which case drawing keeps using Original.
 */
export function loadPack(id: PackId): Promise<boolean> {
  if (loaded.has(id)) return Promise.resolve(true);
  const hit = loading.get(id);
  if (hit) return hit;
  const pack = packOf(id);
  if (!pack.faces) return Promise.resolve(true);
  const p = (async () => {
    try {
      const specs = new Map<string, true>();
      for (const g of Object.values(pack.faces)) {
        specs.set(g.latin.gf, true);
        specs.set(g.deva.gf, true);
      }
      const blocks = parseCss(await fetchCss(cssUrl([...specs.keys()])));
      const faces: FontFace[] = [];
      (Object.keys(pack.faces) as Group[]).forEach((g) => {
        const name = familyName(id, g);
        const { latin, deva } = pack.faces[g];
        faces.push(...composite(name, latin, blocks, ['latin', 'latin-ext']));
        faces.push(...composite(name, deva, blocks, ['devanagari']));
      });
      if (!faces.length) throw new Error('no fonts');
      await Promise.all(
        faces.map(async (f) => {
          await f.load();
          document.fonts.add(f);
        }),
      );
      loaded.add(id);
      // faces added already loaded send no `loadingdone`: words measured with the stand-in font must be measured again
      document.fonts.dispatchEvent(new Event('loadingdone'));
      return true;
    } catch {
      return false;
    } finally {
      loading.delete(id);
      notify();
    }
  })();
  loading.set(id, p);
  notify();
  return p;
}

/** Waits for a pack's fonts. Used by exports, so a video or image never draws with a fallback. */
export async function ensurePack(id: PackId): Promise<boolean> {
  return id === 'original' ? true : loadPack(id);
}

// Tiny subset fonts for the style chips: just "Aa" and "आ", a few hundred bytes per pack.
const chipsLoaded = new Set<PackId>();
export const chipFamily = (id: PackId) => (id === 'original' ? '' : `pq chip ${id}`);
export const chipText = 'Aa आ';

/** Loads the chip lettering for every pack (only when the Text tab is first opened). */
export async function loadChipFonts(): Promise<void> {
  const todo = PACKS.filter((p) => p.faces && !chipsLoaded.has(p.id));
  await Promise.all(
    todo.map(async (p) => {
      chipsLoaded.add(p.id);
      try {
        const g = p.faces[p.chip.group];
        const url = cssUrl([...new Set([g.latin.gf, g.deva.gf])], '&text=' + encodeURIComponent(chipText));
        const blocks = parseCss(await fetchCss(url).then((c) => c.replace(/@font-face/g, '/* chip */ @font-face')));
        const faces = [
          ...composite(chipFamily(p.id), { ...g.latin, styles: 'ni' }, blocks, [], 'U+0020-007E'),
          ...composite(chipFamily(p.id), { ...g.deva, styles: 'ni' }, blocks, [], 'U+0900-097F'),
        ];
        await Promise.all(
          faces.map(async (f) => {
            await f.load();
            document.fonts.add(f);
          }),
        );
      } catch {
        chipsLoaded.delete(p.id);
      }
    }),
  );
  notify();
}
