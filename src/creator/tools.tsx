import './creator.css';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Draft } from '../ui/Editor';
import { haptic } from '../ui/motion';
import { autoFrame, JOBS } from './jobs';
import { creatorDraw, liveKit } from './live';
import { framesFor } from './lookRules';
import type { FrameId, Look, Size, Swatch } from './contract';
import { dotted, Sep } from './Dot';
import { COPY_B, HINT_B, LOOK_STR, METER_STR, SEP } from './strings-b';
import { monthTitle } from '../templates/creator/kitdraw';
import type { Field } from '../engine/types';
import { fitSpec, fitWord } from '../templates/creator/fitspecs';
import { isHi } from '../templates/creator/paint';

/*
 * MOUNT POINT (owner: builder B). Editor.tsx calls `creatorTools(d, api)` for a Creator draft when `creatorR1()` is on, and `wordsMeter(d, key)`
 * under the word being edited. Both are called conditionally: they must NOT call React hooks. State lives in the component they return.
 *
 * AC-B3: Creator tools = Photos · Words · Look (+ Music on the Offer Reel); Colour and Type live inside Look. At the half detent Look is ONE row of
 * sub-tabs (Style · Size · Frame · Colour) over ONE strip, so the ghost-measured half height does not change; the full detent shows the four rows (board 4).
 * 1 tap per change at full; the state is kept through a sequence (M → L → L·ticket → deep → Bold) and autosaves through the editor-v2 queue (api.set).
 */
export type CreatorToolId = 'photos' | 'music' | 'words' | 'look';
export type CreatorToolsApi = { set: (f: (d: Draft) => Draft) => void; hi: boolean };
export type CreatorSub = 'style' | 'size' | 'frame' | 'colour';
export const CREATOR_SUBS: CreatorSub[] = ['style', 'size', 'frame', 'colour'];
export type CreatorTools = {
  /** The tool bar, in order. Colour and Type live inside Look; Music only on the Offer Reel. */
  tools: CreatorToolId[];
  /** The sub-tabs of Look at the half detent (Editor's height ghost measures each one). */
  subs: CreatorSub[];
  /** The Look panel: one horizontal strip at the half detent (`horizontal`), the full stack otherwise. `sub` forces the strip's sub-tab (the ghost). */
  look: (horizontal: boolean, sub?: CreatorSub) => ReactNode;
};

export function creatorTools(d: Draft, api: CreatorToolsApi): CreatorTools | null {
  if (!d.creator) return null;
  return {
    tools: d.tpl.beat ? ['photos', 'music', 'look', 'words'] : ['photos', 'words', 'look'],
    subs: CREATOR_SUBS,
    look: (horizontal, sub) => <LookPanel d={d} set={api.set} hi={api.hi} horizontal={horizontal} forceSub={sub} />,
  };
}

/* ------------------------------------------------------------------ Look panel */

/** The sub-tab last used, for the same job only (a different job opens on Size). */
let last: { job: string; sub: CreatorSub } | null = null;

function FrameGlyph({ f }: { f: FrameId }) {
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 } as const;
  const shape = (() => {
    switch (f) {
      case 'bleed': return <rect x="2" y="2" width="16" height="16" fill="currentColor" stroke="none" />;
      case 'circle': return <circle cx="10" cy="10" r="7.5" {...s} />;
      case 'scallopc': return <circle cx="10" cy="10" r="7.5" {...s} strokeDasharray="2.6 1.4" />;
      case 'cameo': return <ellipse cx="10" cy="10" rx="6" ry="8" {...s} />;
      case 'scallop': return <rect x="2.5" y="2.5" width="15" height="15" rx="3" {...s} strokeDasharray="2.6 1.4" />;
      case 'deckle': return <path d="M3 3l2 1 2-1 2 1 2-1 2 1 2-1 1 2-1 2 1 2-1 2 1 2-2 1-2-1-2 1-2-1-2 1-2-1-1-2 1-2-1-2 1-2z" {...s} />;
      case 'print': return <><rect x="3" y="2.5" width="14" height="15" {...s} /><rect x="5" y="4.5" width="10" height="8" fill="currentColor" stroke="none" /></>;
      case 'stack': return <><rect x="5" y="2" width="12" height="12" rx="1.5" {...s} /><rect x="3" y="6" width="12" height="12" rx="1.5" {...s} fill="var(--surface, #1c1c1e)" /></>;
      case 'ticket': return <path d="M3 4h14v4a2 2 0 000 4v4H3v-4a2 2 0 000-4z" {...s} />;
      default: return <rect x="3" y="3" width="14" height="14" {...s} strokeDasharray="1.5 1.5" />;
    }
  })();
  return <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden>{shape}</svg>;
}

/** Brings the selected pill into view of its sideways row with the 16 px gutter on both sides (a row the person scrolled, or one that re-rendered, never leaves the active pill cut). */
function useActiveInView(row: React.RefObject<HTMLElement | null>, dep: unknown) {
  useLayoutEffect(() => {
    const r = row.current;
    const el = r?.querySelector<HTMLElement>('.on, [aria-selected=true], [aria-pressed=true]');
    if (!r || !el) return;
    const gut = 16;
    if (el.offsetLeft - gut < r.scrollLeft) r.scrollLeft = Math.max(0, el.offsetLeft - gut);
    else if (el.offsetLeft + el.offsetWidth + gut > r.scrollLeft + r.clientWidth) r.scrollLeft = el.offsetLeft + el.offsetWidth + gut - r.clientWidth;
  }, [row, dep]);
}

type PanelProps = { d: Draft; set: (f: (d: Draft) => Draft) => void; hi: boolean; horizontal: boolean; forceSub?: CreatorSub };

function LookPanel({ d, set, hi, horizontal, forceSub }: PanelProps) {
  const c = d.creator!;
  const T = LOOK_STR[hi ? 'hi' : 'en'];
  const [sub, setSub] = useState<CreatorSub>(last?.job === c.job ? last.sub : 'size');
  const shown = forceSub ?? sub;
  const tabsRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  useActiveInView(tabsRef, shown);
  useActiveInView(stripRef, shown + c.look.frame + c.look.size + c.look.swatch + c.look.style);
  // full detent: a 1 px divider under the sheet header once the body has scrolled
  useEffect(() => {
    const sc = ruleRef.current?.closest('.a-scroll');
    const on = () => ruleRef.current?.classList.toggle('on', !!sc && sc.scrollTop > 1);
    sc?.addEventListener('scroll', on, { passive: true });
    return () => sc?.removeEventListener('scroll', on);
  }, []);
  const job = JOBS[c.job];
  const kit = liveKit();
  const sharp = !!creatorDraw(d)?.sharp[0];
  const frames = framesFor(c.job, sharp);
  const state = autoFrame(c.job, c.look.frame, sharp, kit);
  const bold = c.look.style === 'bold';
  const rowN = (n: number) => ({ '--n': n }) as CSSProperties;
  const setLook = (p: Partial<Look>) => {
    haptic();
    set((x) => (x.creator ? { ...x, creator: { ...x.creator, look: { ...x.creator.look, ...p } } } : x));
  };
  const pickSub = (s: CreatorSub) => {
    haptic();
    last = { job: c.job, sub: s };
    setSub(s);
  };

  const styleRow = (
    <div className="hrow lk-row" style={rowN(2)} role="group" aria-label={T.style}>
      {(['elegant', 'bold'] as const).map((v) => (
        <button key={v} className={'chip cr-chip' + (c.look.style === v ? ' on' : '')} aria-pressed={c.look.style === v} onClick={() => c.look.style !== v && setLook({ style: v })}>
          {T[v]}
        </button>
      ))}
    </div>
  );
  const sizeRow = (
    <div className="hrow lk-row" style={rowN(job.options.sizes.length)} role="group" aria-label={T.size}>
      {job.options.sizes.map((z: Size) => (
        <button key={z} className={'chip cr-chip cr-size' + (c.look.size === z ? ' on' : '')} aria-pressed={c.look.size === z} onClick={() => c.look.size !== z && setLook({ size: z })}>
          <i className={'sz sz-' + z} aria-hidden />
          {T[z]}
        </button>
      ))}
    </div>
  );
  const frameRow = (
    <div className="hrow lk-row" style={rowN(frames.length)} role="group" aria-label={T.frame}>
      {frames.map((f) => {
        const on = state.frame === f;
        return (
          <button key={f} className={'chip cr-chip cr-frame' + (on ? ' on' : '')} aria-pressed={on} onClick={() => !on && setLook({ frame: f })}>
            <FrameGlyph f={f} />
            <span>{T.frames[f] ?? f}</span>
            {on && state.auto && <em>{T.auto}</em>}
          </button>
        );
      })}
    </div>
  );
  const sw = (s: Swatch) => ({ ground: kit.colour[s], acc: s === 'deep' ? kit.colour.mid : kit.colour.seed });
  const colourRow = (
    <div className={'hrow lk-row lk-sw' + (bold ? ' dim' : '')} role="group" aria-label={T.colour}>
      {(['tint', 'mid', 'deep'] as Swatch[]).map((s) => (
        <button
          key={s}
          className={'swatch cr-swatch' + (!bold && c.look.swatch === s ? ' on' : '')}
          style={{ background: `linear-gradient(${sw(s).ground} 0 50%, ${sw(s).acc} 50% 100%)` }}
          aria-label={T[s]}
          aria-pressed={!bold && c.look.swatch === s}
          disabled={bold}
          onClick={() => c.look.swatch !== s && setLook({ swatch: s })}
        />
      ))}
    </div>
  );
  const rows: Record<CreatorSub, ReactNode> = { style: styleRow, size: sizeRow, frame: frameRow, colour: colourRow };

  if (horizontal) {
    return (
      <>
        <div className="hrow subs" role="tablist" key="subs" ref={tabsRef}>
          {CREATOR_SUBS.map((x) => (
            <button key={x} role="tab" aria-selected={shown === x} className={'chip' + (shown === x ? ' on' : '')} onClick={() => pickSub(x)}>
              {T[x]}
            </button>
          ))}
        </div>
        <div key={shown} className="cr-strip" ref={stripRef}>{rows[shown]}</div>
      </>
    );
  }
  const hasBleed = job.options.needsSharp.length > 0 && !sharp;
  return (
    <div className="cr-look">
      <div className="cr-look-rule" ref={ruleRef} />
      <h4 className="v2-h">{T.style}</h4>
      {styleRow}
      <h4 className="v2-h">{T.size}</h4>
      {sizeRow}
      <h4 className="v2-h">{T.frame}</h4>
      {frameRow}
      {hasBleed && <p className="hint cr-cap">{T.sharperHint}</p>}
      <div className="cr-hrow">
        <h4 className="v2-h">{T.colour}</h4>
        <span className="cr-cap">
          {T.fromKit}<Sep />{bold ? T.boldUses : T[c.look.swatch]}
        </span>
      </div>
      {colourRow}
    </div>
  );
}

/* ------------------------------------------------------------------ Words */

/**
 * The hint inside an empty Words box: what the post SHOWS for it right now (so the list reads as the post's own lines, mockup 27), or an example when the
 * post shows nothing. In the post's language for the first, the app's language for the second. Other jobs keep their own placeholders.
 */
export function crHint(d: Draft, f: Field, uiHi: boolean): string | undefined {
  const c = d.creator;
  if (!c || (c.job !== 'cr-newin' && c.job !== 'cr-restock')) return f.placeholder;
  const kit = liveKit();
  const T = COPY_B[kit.lang === 'hi' ? 'hi' : 'en'];
  const H = HINT_B[uiHi ? 'hi' : 'en'];
  const wa = kit.wa?.number?.trim();
  const hg = kit.lang === 'hinglish';
  switch (f.key) {
    case 'label':
      return `${T.newIn}${SEP}${monthTitle(kit.lang === 'hi')}`;
    case 'name':
      return c.job === 'cr-newin' ? T.newThisWeek : H.name;
    case 'ot':
      return hg ? T.howToOrderHg : T.howToOrder;
    case 'o1':
      return hg ? T.whatsappHg : T.whatsapp;
    case 'o1s':
      return wa ?? H.line;
    case 'word':
      return T.back;
    case 'sub':
      return T.restockSub;
    case 'price':
      return H.price;
    case 'o2':
    case 'o3':
      return H.step;
    case 'o2s':
    case 'o3s':
    case 'd1':
    case 'd2':
    case 'd3':
      return H.line;
    default:
      return f.placeholder;
  }
}

let mctx: CanvasRenderingContext2D | null = null;
const measureCtx = () => (mctx ??= document.createElement('canvas').getContext('2d')!);

/**
 * Under the keyboard, over the input: the header row of the word being edited, "Name · line 2 of 3" with the fit chip at its right (screens 29-30):
 * Fits / Smaller text (amber) / Too long (red); the post keeps the last text that fit (the template draws the longest whole-word prefix that fits).
 * No zoom: this only reads. Every Creator Words field has a fit box (fitspecs.ts), so every field says its state.
 */
export function wordsMeter(d: Draft, key: string, head?: { label: string; line?: { at: number; of: number }; lineOf: (at: number, of: number) => string }): ReactNode {
  const c = d.creator;
  if (!c) return null;
  const kit = liveKit();
  const text = (d.text[key] ?? '').trim();
  let chip: ReactNode = null;
  if (text) {
    const spec = fitSpec(c.job, key, { fmt: c.fmt, look: c.look, hi: kit.lang === 'hi', text, kitName: kit.name });
    if (spec) {
      const f = fitWord(measureCtx(), text, spec);
      const S = METER_STR[kit.lang === 'hi' || isHi(text) ? 'hi' : 'en'];
      // A 1–2 step trim (128 → 125) is not "smaller text" to a person; a cut-back text is "too long" even though the post keeps the part that fits.
      const state = f.over > 0 ? 'long' : f.res.size < spec.opts.size * 0.92 ? 'smaller' : 'fits';
      chip = (
        <span className={'wmeter ' + state} role="status" aria-live="polite" data-state={state}>
          <span className="dot" aria-hidden />
          {state === 'fits' ? S.fits : state === 'smaller' ? S.smaller : dotted(`${S.long} · ${S.over(f.over)}`)}
        </span>
      );
    }
  }
  if (!head) return chip;
  return (
    <div className="wmeter-row">
      <span className="wm-title">
        <b>{head.label}</b>
        {head.line && <>{SEP}{head.lineOf(head.line.at, head.line.of)}</>}
      </span>
      {chip}
    </div>
  );
}
