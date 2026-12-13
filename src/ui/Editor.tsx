import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { applyFilter, FILTERS, loadFile, thumb, type FilterId } from '../engine/photo';
import { scene } from '../engine/scenes';
import type { Img, Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { LiveCanvas } from './LiveCanvas';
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

function shrink(img: Img, side: number): Img {
  const s = Math.min(1, side / Math.max(img.w, img.h));
  if (s === 1) return img;
  const c = document.createElement('canvas');
  c.width = Math.round(img.w * s);
  c.height = Math.round(img.h * s);
  c.getContext('2d')!.drawImage(img.el, 0, 0, c.width, c.height);
  return { el: c, w: c.width, h: c.height };
}

type Tab = 'photos' | 'filter' | 'text' | 'colour';

type Props = {
  d: Draft;
  set: (fn: (d: Draft) => Draft) => void;
  s: Strings;
  lang: Lang;
  onBack: () => void;
  onExport: () => void;
};

export function Editor({ d, set, s, lang, onBack, onExport }: Props) {
  const [tab, setTab] = useState<Tab>(d.raw.every((r) => !r) ? 'photos' : 'filter');
  const [strengthOpen, setStrengthOpen] = useState(false);
  const [holding, setHolding] = useState(false);
  const [busy, setBusy] = useState(false);
  const multiRef = useRef<HTMLInputElement>(null);
  const oneRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef(0);

  // Smaller copies for the live preview keep filtering fast on phones.
  const base = useMemo(() => slotImages(d).map((i) => shrink(i, 1000)), [d.raw, d.tpl]); // eslint-disable-line react-hooks/exhaustive-deps
  const strength = useDeferredValue(d.strength);
  const filtered = useMemo(() => base.map((i) => applyFilter(i, d.filter, strength)), [base, d.filter, strength]);
  const firstThumb = useMemo(() => thumb(base[0], 140), [base]);
  const filterThumbs = useMemo(
    () => FILTERS.map((f) => ({ ...f, img: applyFilter(firstThumb, f.id, 80) })),
    [firstThumb],
  );

  const userCount = d.raw.filter(Boolean).length;

  async function addMany(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    try {
      const list = files.slice(0, d.tpl.slots);
      const imgs = await Promise.all(list.map(loadFile));
      set((x) => {
        const raw = [...x.raw];
        // Fill empty slots first, then replace from the start.
        let k = 0;
        for (let i = 0; i < raw.length && k < imgs.length; i++) if (!raw[i]) raw[i] = imgs[k++];
        for (let i = 0; i < raw.length && k < imgs.length; i++) raw[i] = imgs[k++];
        return { ...x, raw };
      });
    } finally {
      setBusy(false);
    }
  }

  async function replaceOne(files: File[]) {
    const f = files[0];
    if (!f) return;
    setBusy(true);
    try {
      const img = await loadFile(f);
      const i = slotRef.current;
      set((x) => {
        const raw = [...x.raw];
        raw[i] = img;
        return { ...x, raw };
      });
    } finally {
      setBusy(false);
    }
  }

  function swap(i: number) {
    const j = (i + 1) % d.raw.length;
    set((x) => {
      const raw = [...x.raw];
      // Samples swap too, so the order the user sees is the order they get.
      const shown = slotImages(x);
      raw[i] = shown[j];
      raw[j] = shown[i];
      return { ...x, raw };
    });
  }

  function pickFilter(id: FilterId) {
    if (id === d.filter && id !== 'original') {
      setStrengthOpen(true);
      return;
    }
    setStrengthOpen(false);
    set((x) => ({ ...x, filter: id, strength: 70 }));
  }

  const name = lang === 'hi' ? d.tpl.nameHi : d.tpl.name;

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
        <div
          className="preview"
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <LiveCanvas
            className="preview-canvas"
            maxDpr={3}
            replayKey={d.tpl.id}
            input={{
              template: d.tpl,
              photos: holding ? base : filtered,
              text: d.text,
              accent: d.accent,
              watermark: d.watermark,
            }}
          />
          {holding && d.filter !== 'original' && <span className="badge">Original</span>}
          {busy && <span className="badge busy">…</span>}
        </div>

        <section className="panel">
          <div className="tabs" role="tablist">
            {(['photos', 'filter', 'text', 'colour'] as Tab[]).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={tab === k}
                className={tab === k ? 'on' : ''}
                onClick={() => {
                  setTab(k);
                  setStrengthOpen(false);
                }}
              >
                {k === 'photos' ? s.tabPhotos : k === 'filter' ? s.tabFilter : k === 'text' ? s.tabText : s.tabColour}
              </button>
            ))}
          </div>

          <div className="tab-body">
            {tab === 'photos' && (
              <>
                <div className="slots">
                  {slotImages(d).map((img, i) => (
                    <div className="slot" key={i}>
                      <button
                        className="slot-btn"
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
                  {userCount > 0 && <span className="count">{userCount}/{d.tpl.slots}</span>}
                </button>
                <p className="hint">{s.replace}</p>
              </>
            )}

            {tab === 'filter' &&
              (strengthOpen ? (
                <div className="strength">
                  <div className="strength-row">
                    <span>
                      {(lang === 'hi' ? FILTERS.find((f) => f.id === d.filter)?.nameHi : FILTERS.find((f) => f.id === d.filter)?.name) ?? ''}
                      {' · '}
                      {s.strength}
                    </span>
                    <span className="num">{d.strength}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={d.strength}
                    onChange={(e) => set((x) => ({ ...x, strength: Number(e.target.value) }))}
                  />
                  <button className="secondary wide" onClick={() => setStrengthOpen(false)}>
                    {s.done}
                  </button>
                </div>
              ) : (
                <>
                  <div className="filters">
                    {filterThumbs.map((f) => (
                      <button key={f.id} className={'filter' + (d.filter === f.id ? ' on' : '')} onClick={() => pickFilter(f.id)}>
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
                {d.tpl.fields.map((f) => (
                  <label key={f.key} className="field">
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
                  {d.tpl.accents.map((c) => (
                    <button
                      key={c}
                      className={'swatch' + (d.accent === c ? ' on' : '')}
                      style={{ background: c }}
                      onClick={() => set((x) => ({ ...x, accent: c }))}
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

      <input ref={multiRef} type="file" accept="image/*" multiple hidden onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void addMany(files);
        }} />
      <input ref={oneRef} type="file" accept="image/*" hidden onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          void replaceOne(files);
        }} />
    </div>
  );
}
