import { useDeferredValue, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { applyFilter, FILTERS, loadFile, PREVIEW_SIDE, resize, thumb, type FilterId } from '../engine/photo';
import { scene } from '../engine/scenes';
import { isCarousel, type Img, type Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { GUIDES } from '../templates/guides';
import { LiveCanvas } from './LiveCanvas';
import { haptic } from './motion';
import { Thumb } from './Thumb';

export type Draft = {
  tpl: Template;
  /** One entry per slot. Empty means the sample picture is used. */
  raw: (Img | null)[];
  filter: FilterId;
  strength: number;
  text: Record<string, string>;
  accent: string;
  watermark: boolean;
};

export function newDraft(tpl: Template): Draft {
  return {
    tpl,
    raw: Array(tpl.slots).fill(null),
    filter: 'original',
    strength: 70,
    text: Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])),
    accent: tpl.accents[0],
    watermark: true,
  };
}

/** The picture each slot shows: the user's photo, or the sample until they add one. */
export function slotImages(d: Draft): Img[] {
  return d.raw.map((r, i) => r ?? scene(d.tpl.samples[i % d.tpl.samples.length]));
}

type Tab = 'photos' | 'filter' | 'text' | 'colour';
const TABS: Tab[] = ['photos', 'filter', 'text', 'colour'];

type Props = {
  d: Draft;
  set: (fn: (d: Draft) => Draft) => void;
  s: Strings;
  lang: Lang;
  onBack: () => void;
  onExport: () => void;
};

export function Editor({ d, set, s, lang, onBack, onExport }: Props) {
  const [tab, setTab] = useState<Tab>('photos');
  const [strengthOpen, setStrengthOpen] = useState(false);
  const [holding, setHolding] = useState(false);
  const [busy, setBusy] = useState<number[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [slide, setSlide] = useState(0);
  const guide = GUIDES[d.tpl.id];
  const guideKey = 'postique.guide.' + d.tpl.id;
  // The guide opens by itself the first time a template is used.
  const [guideOpen, setGuideOpen] = useState(() => !!guide && !localStorage.getItem(guideKey));
  const closeGuide = () => {
    localStorage.setItem(guideKey, '1');
    setGuideOpen(false);
  };
  const multiRef = useRef<HTMLInputElement>(null);
  const oneRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef(0);
  const drag = useRef<{ x: number; moved: boolean; timer: number } | null>(null);

  const carousel = isCarousel(d.tpl);
  const pages = d.tpl.pages ?? 1;

  // Smaller copies for the live preview keep filtering fast on phones.
  const base = useMemo(() => slotImages(d).map((i) => ({ ...i, ...resize(i.el, i.w, i.h, PREVIEW_SIDE) })), [d.raw, d.tpl]); // eslint-disable-line react-hooks/exhaustive-deps
  const strength = useDeferredValue(d.strength);
  const filtered = useMemo(() => base.map((i) => applyFilter(i, d.filter, strength)), [base, d.filter, strength]);
  const firstThumb = useMemo(() => thumb(base[0], 256), [base]);
  const filterThumbs = useMemo(() => FILTERS.map((f) => ({ ...f, img: applyFilter(firstThumb, f.id, 80) })), [firstThumb]);
  // A new object only when the look changes: that is what triggers the crossfade.
  const fadeKey = useMemo(() => ({}), [d.filter, d.accent, holding, base]);

  const userCount = d.raw.filter(Boolean).length;

  async function addMany(files: File[]) {
    if (!files.length) return;
    const list = files.slice(0, d.tpl.slots);
    // Which slots these photos will land in, so only those shimmer.
    const empty = d.raw.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0);
    const targets = [...empty, ...d.raw.map((_, i) => i)].slice(0, list.length);
    setBusy(targets);
    setLoadError(false);
    try {
      // A photo that fails to open is skipped; the rest still go in.
      const imgs = await Promise.all(list.map((f) => loadFile(f).catch(() => null)));
      if (imgs.some((i) => !i)) setLoadError(true);
      set((x) => {
        const raw = [...x.raw];
        targets.forEach((slot, k) => {
          const img = imgs[k];
          if (img) raw[slot] = img;
        });
        return { ...x, raw };
      });
    } finally {
      setBusy([]);
    }
  }

  async function replaceOne(files: File[]) {
    const f = files[0];
    if (!f) return;
    const i = slotRef.current;
    setBusy([i]);
    setLoadError(false);
    try {
      const img = await loadFile(f).catch(() => null);
      if (!img) {
        setLoadError(true);
        return;
      }
      set((x) => {
        const raw = [...x.raw];
        raw[i] = img;
        return { ...x, raw };
      });
    } finally {
      setBusy([]);
    }
  }

  function swap(i: number) {
    haptic();
    const j = (i + 1) % d.raw.length;
    set((x) => {
      const raw = [...x.raw];
      const shown = slotImages(x);
      raw[i] = shown[j];
      raw[j] = shown[i];
      return { ...x, raw };
    });
  }

  function pickFilter(id: FilterId) {
    haptic();
    if (id === d.filter && id !== 'original') {
      setStrengthOpen(true);
      return;
    }
    setStrengthOpen(false);
    set((x) => ({ ...x, filter: id, strength: 70 }));
  }

  const go = (n: number) => {
    const next = Math.max(0, Math.min(pages - 1, n));
    if (next !== slide) haptic();
    setSlide(next);
  };

  // Press and hold compares. On a carousel, a sideways drag changes slide instead.
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const timer = window.setTimeout(() => setHolding(true), carousel ? 160 : 0);
    drag.current = { x: e.clientX, moved: false, timer };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g || g.moved || !carousel) return;
    if (Math.abs(e.clientX - g.x) > 10) {
      g.moved = true;
      clearTimeout(g.timer);
      setHolding(false);
    }
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    drag.current = null;
    setHolding(false);
    if (!g) return;
    clearTimeout(g.timer);
    const dx = e.clientX - g.x;
    if (carousel && g.moved && Math.abs(dx) > 36) go(slide + (dx < 0 ? 1 : -1));
  };

  const name = lang === 'hi' ? d.tpl.nameHi : d.tpl.name;
  const tabLabel = (k: Tab) => (k === 'photos' ? s.tabPhotos : k === 'filter' ? s.tabFilter : k === 'text' ? s.tabText : s.tabColour);
  const filterName = (id: FilterId) => {
    const f = FILTERS.find((x) => x.id === id);
    return (lang === 'hi' ? f?.nameHi : f?.name) ?? '';
  };

  return (
    <div className="editor">
      <header className="top bar">
        <button className="ghost" onClick={onBack} aria-label={s.back}>
          ← <span className="hide-sm">{s.back}</span>
        </button>
        <span className="title">{name}</span>
        <button className="primary small" onClick={onExport}>
          {s.next}
        </button>
      </header>

      <div className="stage">
        <div className="preview-col">
          <div
            className={'preview' + (carousel ? ' carousel' : '')}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onContextMenu={(e) => e.preventDefault()}
          >
            <LiveCanvas
              className="preview-canvas"
              vtName={`card-${d.tpl.id}`}
              maxDpr={3}
              replayKey={d.tpl.id}
              fadeKey={fadeKey}
              slide={slide}
              input={{ template: d.tpl, photos: holding ? base : filtered, text: d.text, accent: d.accent, watermark: d.watermark }}
            />
            <span className={'badge' + (holding && d.filter !== 'original' ? ' show' : '')}>Original</span>
          </div>
          {carousel && (
            <div className="pager" aria-label={s.slideOf(slide + 1, pages)}>
              <button className="round" onClick={() => go(slide - 1)} disabled={slide === 0} aria-label="Previous slide">
                ‹
              </button>
              <div className="dots">
                {Array.from({ length: pages }, (_, i) => (
                  <button key={i} className={'pdot' + (i === slide ? ' on' : '')} onClick={() => go(i)} aria-label={s.slideOf(i + 1, pages)} />
                ))}
              </div>
              <button className="round" onClick={() => go(slide + 1)} disabled={slide === pages - 1} aria-label="Next slide">
                ›
              </button>
            </div>
          )}
        </div>

        <section className="panel">
          {guide && (
            <div className={'guide' + (guideOpen ? ' open' : '')}>
              <button className="guide-toggle" onClick={() => (guideOpen ? closeGuide() : setGuideOpen(true))} aria-expanded={guideOpen}>
                <span className="guide-i" aria-hidden>
                  i
                </span>
                <span className="guide-title">{s.howTo}</span>
                <span className="guide-best">{guide.best[lang === 'hi' ? 1 : 0]}</span>
                <span className="chev" aria-hidden>
                  ⌄
                </span>
              </button>
              <div className="guide-body">
                <div className="guide-inner">
                  <ol>
                    {guide.steps.map((st, i) => (
                      <li key={i}>
                        <span className="step-n">{i + 1}</span>
                        <span>{st[lang === 'hi' ? 1 : 0]}</span>
                      </li>
                    ))}
                  </ol>
                  <button className="secondary small-btn" onClick={closeGuide}>
                    {s.gotIt}
                  </button>
                </div>
              </div>
            </div>
          )}
          <div className="tabs" role="tablist" style={{ '--tab': TABS.indexOf(tab) } as CSSProperties}>
            <span className="tab-pill" />
            {TABS.map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                className={tab === k ? 'on' : ''}
                onClick={() => {
                  if (k !== tab) haptic();
                  setTab(k);
                  setStrengthOpen(false);
                }}
              >
                {tabLabel(k)}
              </button>
            ))}
          </div>

          <div className="tab-body" key={tab + (strengthOpen ? '-s' : '')}>
            {tab === 'photos' && (
              <>
                <div className="slots">
                  {slotImages(d).map((img, i) => (
                    <div className="slot" key={i} style={{ '--i': i } as CSSProperties}>
                      <button
                        className={'slot-btn' + (busy.includes(i) ? ' loading' : '')}
                        onClick={() => {
                          slotRef.current = i;
                          oneRef.current?.click();
                        }}
                      >
                        <Thumb img={img} className="slot-img" />
                        <span className="slot-n">{i + 1}</span>
                        {!d.raw[i] && <span className="slot-tag">{s.sample}</span>}
                      </button>
                      {d.raw.length > 1 && (
                        <button className="swap" onClick={() => swap(i)} aria-label={s.swap} title={s.swap}>
                          ⇄
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button className="primary wide" onClick={() => multiRef.current?.click()}>
                  {s.addPhotos(d.tpl.slots)}
                  {userCount > 0 && (
                    <span className="count">
                      {userCount}/{d.tpl.slots}
                    </span>
                  )}
                </button>
                {loadError && <p className="warn photo-error">{s.photoError}</p>}
                <p className="hint">{carousel ? s.replace + ' · ' + s.swipeHint : s.replace}</p>
              </>
            )}

            {tab === 'filter' &&
              (strengthOpen ? (
                <div className="strength">
                  <div className="strength-row">
                    <span>
                      {filterName(d.filter)} · {s.strength}
                    </span>
                    <span className="num">{d.strength}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={d.strength}
                    style={{ '--p': `${d.strength}%` } as CSSProperties}
                    onChange={(e) => set((x) => ({ ...x, strength: Number(e.target.value) }))}
                  />
                  <button className="secondary wide" onClick={() => setStrengthOpen(false)}>
                    {s.done}
                  </button>
                </div>
              ) : (
                <>
                  <div className="filters">
                    {filterThumbs.map((f, i) => (
                      <button
                        key={f.id}
                        className={'filter' + (d.filter === f.id ? ' on' : '')}
                        style={{ '--i': i } as CSSProperties}
                        onClick={() => pickFilter(f.id)}
                      >
                        <Thumb img={f.img} className="filter-img" />
                        <span>{lang === 'hi' ? f.nameHi : f.name}</span>
                      </button>
                    ))}
                  </div>
                  <p className="hint">{d.filter === 'original' ? s.holdCompare : s.tapAgain + ' · ' + s.holdCompare}</p>
                </>
              ))}

            {tab === 'text' && (
              <div className="fields">
                {d.tpl.fields.map((f, i) => (
                  <label key={f.key} className="field" style={{ '--i': i } as CSSProperties}>
                    <span>{lang === 'hi' ? f.labelHi : f.label}</span>
                    <input
                      value={d.text[f.key] ?? ''}
                      maxLength={40}
                      onChange={(e) => set((x) => ({ ...x, text: { ...x.text, [f.key]: e.target.value } }))}
                    />
                  </label>
                ))}
                <p className="hint">
                  {s.textHint}{' '}
                  <button
                    className="link"
                    onClick={() => set((x) => ({ ...x, text: Object.fromEntries(x.tpl.fields.map((f) => [f.key, f.value])) }))}
                  >
                    {s.reset}
                  </button>
                </p>
              </div>
            )}

            {tab === 'colour' && (
              <>
                <div className="swatches">
                  {d.tpl.accents.map((c, i) => (
                    <button
                      key={c}
                      className={'swatch' + (d.accent === c ? ' on' : '')}
                      style={{ background: c, '--i': i } as CSSProperties}
                      onClick={() => {
                        haptic();
                        set((x) => ({ ...x, accent: c }));
                      }}
                      aria-label={c}
                    />
                  ))}
                </div>
                <p className="hint">{s.colourHint}</p>
              </>
            )}
          </div>
        </section>
      </div>

      <input
        ref={multiRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void addMany(files);
        }}
      />
      <input
        ref={oneRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void replaceOne(files);
        }}
      />
    </div>
  );
}
