import '../creator.css';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Draft } from '../../ui/Editor';
import { haptic } from '../../ui/motion';
import { autoFrame, JOBS } from '../jobs';
import { creatorDraw, liveKit } from '../live';
import { autoFrameDoc, offeredFrames } from '../../engine/doc/frames';
import { crItems, docOf, setLayout } from './model';
import { defaultLayout, layoutsFor, LAYOUT_A, pickLayout, skipOf, slotsOf, type LayoutOpt } from '../../engine/doc/layouts';
import { MOTIONS, type FrameId, type Look, type MotionLevel, type Size, type Swatch } from '../contract';
import { Sep } from '../Dot';
import { LOOK_STR } from '../strings-b';
import { pairLayersOf, pairLayoutsFor } from '../../engine/doc/pairLayouts';
import { chatLayersOf, chatLayoutsFor } from '../../engine/doc/chatLayouts';
import type { PBox } from '../../engine/doc/types';

/* The Look panel (S3.3): Style · Photo size · Frame · Colour. Half detent = one row of sub-tabs over one strip; full = the four rows. Moved from tools.tsx (fix-2 S3). */
/** Layout families a template registered (factory hook, I-4): id -> the options for a photo count. Empty today. */
export const LAYOUT_FAMILIES: Partial<Record<string, typeof layoutsFor>> = {};
export const registerLayoutFamily = (id: string, f: typeof layoutsFor) => void (LAYOUT_FAMILIES[id] = f);
/** A family option also carries the boxes of its photos (post px) so the glyph can draw them; the built-in table draws its glyph from `slotsOf`. */
type FamOpt = LayoutOpt & { boxes?: PBox[] };
const famBoxes = (layers: ReturnType<typeof pairLayersOf>): PBox[] => layers.flatMap((l) => (l.k === 'photo' && typeof l.box === 'object' ? [l.box as PBox] : []));
// The pair family (Before/after, `pairLayouts.ts`) and the chat-card family (Customer love, `chatLayouts.ts`): the doc's items layer names them with `family`.
registerLayoutFamily('pair', (n, tall) => pairLayoutsFor(n).map((o): FamOpt => ({ id: o.id, name: o.name, nameHi: o.nameHi, slots: [], boxes: famBoxes(pairLayersOf(o.id, n, tall ? LAYOUT_A.tall : LAYOUT_A.feed45, tall)) })));
registerLayoutFamily('chat', (n, tall) => chatLayoutsFor(n).map((o): FamOpt => ({ id: o.id, name: o.name, nameHi: o.nameHi, slots: [], boxes: famBoxes(chatLayersOf(o.id, n, tall ? LAYOUT_A.tall : LAYOUT_A.feed45)) })));
export type CreatorSub = 'style' | 'size' | 'layout' | 'frame' | 'colour' | 'motion';
export const CREATOR_SUBS: CreatorSub[] = ['style', 'size', 'layout', 'frame', 'colour', 'motion'];
/** Subs a draft offers: Layout only for a doc whose items the engine lays out (not a plugin's own rows, not a price list). */
/** Photo size does nothing on a cut Reel whose photo fills the frame: it is not offered there. */
const sizeless = (d: Draft) => {
  const doc = docOf(d);
  return d.tpl.beat?.split === 'framed' && !!doc && autoFrameDoc(doc, d.creator!.look.frame, !!creatorDraw(d)?.sharp[0], liveKit()).frame === 'bleed';
};
export const subsFor = (d: Draft): CreatorSub[] => CREATOR_SUBS.filter((s) => (s !== 'layout' || hasLayouts(d)) && (s !== 'size' || !sizeless(d)));
export const hasLayouts = (d: Draft) => !!docOf(d)?.body.some((l) => l.k === 'items' && (!!l.layouts || (!!l.family && !!LAYOUT_FAMILIES[l.family])));

/* ------------------------------------------------------------------ Look panel */

/** The sub-tab last used, for the same job only (a different job opens on Size). */
let last: { job: string; sub: CreatorSub } | null = null;

/** Opens the Look sheet on this sub-tab next time (the preview chip "Framed to look sharper" lands on Frame). */
export const openLookSub = (job: string, sub: CreatorSub) => void (last = { job, sub });

/** A tiny diagram of a layout: the post's rect with a block per photo slot (text sits beside/under, not drawn). */
function LayoutGlyph({ o, tall }: { o: FamOpt; tall: boolean }) {
  const A = tall ? LAYOUT_A.tall : LAYOUT_A.feed45;
  const W = 18;
  const H = tall ? 28 : 22;
  const k = W / A.w;
  if (o.boxes) {
    const bx = (b: PBox) => ({ x: (b.x - A.x) * ((W - 4) / A.w) + 2, y: (b.y - A.y) * ((H - 4) / A.h) + 2, w: Math.max(2, b.w * ((W - 4) / A.w)), h: Math.max(2, b.h * ((H - 4) / A.h)) });
    return (
      <svg className="lay-g" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <rect x=".5" y=".5" width={W - 1} height={H - 1} rx="2.5" fill="none" stroke="currentColor" opacity=".35" />
        {o.boxes.map(bx).map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx="1" fill="currentColor" opacity={0.85} />)}
      </svg>
    );
  }
  const slots = slotsOf(o.id, o.slots.length, tall, A);
  return (
    <svg className="lay-g" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden>
      <rect x=".5" y=".5" width={W - 1} height={H - 1} rx="2.5" fill="none" stroke="currentColor" opacity=".35" />
      {slots.map((s, i) => {
        const p = s.p === 'full' ? { x: 0, y: 0, w: 1080, h: tall ? 1920 : 1350 } : s.p;
        const y = s.p === 'full' ? 0 : (p.y - A.y) * k * (H - 4) / (A.h * k) + 2;
        const h = s.p === 'full' ? H : Math.max(2, (p.h * (H - 4)) / A.h);
        const x = s.p === 'full' ? 0 : (p.x - A.x) * ((W - 4) / A.w) + 2;
        const w = s.p === 'full' ? W : Math.max(2, p.w * ((W - 4) / A.w));
        return <rect key={i} x={x} y={y} width={w} height={h} rx="1" fill="currentColor" opacity={s.p === 'full' ? 0.5 : 0.85} />;
      })}
    </svg>
  );
}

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

export type PanelProps = { d: Draft; set: (f: (d: Draft) => Draft) => void; hi: boolean; horizontal: boolean; forceSub?: CreatorSub };

export function LookPanel({ d, set, hi, horizontal, forceSub }: PanelProps) {
  const c = d.creator!;
  const T = LOOK_STR[hi ? 'hi' : 'en'];
  const [sub, setSub] = useState<CreatorSub>(last?.job === c.job ? last.sub : 'size');
  const subs = subsFor(d);
  const shown = forceSub ?? (subs.includes(sub) ? sub : 'frame');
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
  const doc = docOf(d);
  const frames = doc ? offeredFrames(doc) : JOBS[c.job].options.frames;
  const state = doc ? autoFrameDoc(doc, c.look.frame, sharp, kit) : autoFrame(c.job, c.look.frame, sharp, kit);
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
    <div className="hrow lk-row lk-fr" style={rowN(frames.length)} role="group" aria-label={T.frame}>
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
  const swatchBtns = (['tint', 'mid', 'deep'] as Swatch[]).map((s) => (
    <button
      key={s}
      className={'swatch cr-swatch' + (!bold && c.look.swatch === s ? ' on' : '')}
      style={{ background: `linear-gradient(${sw(s).ground} 0 50%, ${sw(s).acc} 50% 100%)` }}
      aria-label={T[s]}
      aria-pressed={!bold && c.look.swatch === s}
      disabled={bold}
      onClick={() => c.look.swatch !== s && setLook({ swatch: s })}
    />
  ));
  // Paper and ink (mockup 3): the kit's own is the first dot (= today); two safe alternates each. Ink follows only on a light ground.
  const PAPERS = [undefined, '#FFFFFF', '#F3EADB'];
  const INKS = [undefined, '#141414', kit.colour.deep];
  const inkOff = bold || c.look.swatch === 'deep';
  const dot = (kind: 'paper' | 'ink', v: string | undefined) => {
    const on = c.look[kind] === v;
    const shown = v ?? (kind === 'paper' ? kit.colour.paper : kit.colour.ink);
    return (
      <button
        key={kind + String(v)}
        className={'cr-pi' + (on ? ' on' : '')}
        aria-label={T[kind] + (v ? ' ' + v : ' · ' + T.fromKit)}
        aria-pressed={on}
        disabled={kind === 'ink' && inkOff}
        onClick={() => !on && setLook({ [kind]: v } as Partial<Look>)}
      >
        <i style={{ background: shown }} />
      </button>
    );
  };
  const piDots = (
    <>
      <span className="cr-pl">{T.paper}</span>
      {PAPERS.map((v) => dot('paper', v))}
      <span className="cr-pl">{T.ink}</span>
      {INKS.map((v) => dot('ink', v))}
    </>
  );
  // ONE row at both detents (swatches, then paper and ink; it scrolls sideways with a peek): the full detent shows every row without scrolling (M2)
  const colourFlat = (
    <div className="hrow lk-row lk-sw lk-flat" role="group" aria-label={T.colour}>
      {swatchBtns}
      {piDots}
    </div>
  );
  const curMotion: MotionLevel = c.look.motion ?? 'lively';
  const motionRow = (
    <div className="hrow lk-row" style={rowN(4)} role="group" aria-label={T.motion}>
      {MOTIONS.map((v) => (
        <button key={v} className={'chip cr-chip' + (curMotion === v ? ' on' : '')} aria-pressed={curMotion === v} onClick={() => curMotion !== v && setLook({ motion: v })}>
          {v === 'bold' ? T.bold2 : T[v]}
        </button>
      ))}
    </div>
  );
  // Layout (R1 fix-3): only the options for the CURRENT photos-per-frame count; each count keeps its own pick
  // a Reel has no pages: its one page shows every item with a photo or words, so the layout row follows that count
  const reelN = !d.tpl.seq && docOf(d)?.format === 'reel916' ? crItems(d).filter((it) => (it.img && !(it.img as { ph?: boolean }).ph) || d.text[`${it.id}.name`] || d.text[`${it.id}.price`] || d.text[`${it.id}.note`]).length : 0;
  const per = d.tpl.seq?.perPage ?? (reelN || (docOf(d)?.format === 'reel916' ? 1 : c.perFrame));
  const tall = c.fmt !== 'feed45';
  const il = docOf(d)?.body.find((l) => l.k === 'items' && (l.layouts || l.family));
  const noFull = il && il.k === 'items' ? skipOf(il) : [];
  // Factory hook (I-4): a template may register its own layout family (`registerLayoutFamily`) and name it on its items layer (`family`); none registered = the built-in table, as before.
  const fam: typeof layoutsFor | undefined = LAYOUT_FAMILIES[(il as { family?: string } | undefined)?.family ?? ''];
  const opts = (fam ?? layoutsFor)(per, tall, noFull);
  const curLayout = fam ? (opts.some((o) => o.id === c.layout?.[per]) ? c.layout![per] : opts[0]?.id ?? '') : pickLayout(c.layout, per, tall, noFull);
  const def = fam ? opts[0]?.id ?? '' : defaultLayout(per, tall);
  // more than three do not fit side by side: the row looks and scrolls like Frame (glyph over name), with the picked one in view
  const many = opts.length > 3;
  const layRef = useRef<HTMLDivElement>(null);
  useActiveInView(layRef, curLayout + String(horizontal));
  const layoutRow = (
    <div ref={layRef} className={'hrow lk-row lk-lay' + (many ? ' lk-fr' : '')} style={rowN(opts.length)} role="group" aria-label={T.layout}>
      {opts.map((o) => (
        <button key={o.id} className={'chip cr-chip cr-lay' + (many ? ' cr-frame' : '') + (curLayout === o.id ? ' on' : '')} aria-pressed={curLayout === o.id} onClick={() => {
          if (curLayout === o.id) return;
          haptic();
          set((x) => setLayout(x, per, o.id, def));
        }}>
          <LayoutGlyph o={o} tall={tall} />
          <span>{hi ? o.nameHi : o.name}</span>
        </button>
      ))}
    </div>
  );
  const rows: Record<CreatorSub, ReactNode> = { style: styleRow, size: sizeRow, layout: layoutRow, frame: frameRow, colour: colourFlat, motion: motionRow };

  if (horizontal) {
    return (
      <>
        <div className="hrow subs" role="tablist" key="subs" ref={tabsRef}>
          {subs.map((x) => (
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
      {subs.includes('size') && (
        <>
          <h4 className="v2-h">{T.size}</h4>
          {sizeRow}
        </>
      )}
      {hasLayouts(d) && (
        <>
          <h4 className="v2-h">{T.layout}</h4>
          {layoutRow}
        </>
      )}
      <h4 className="v2-h">{T.frame}</h4>
      {frameRow}
      {hasBleed && <p className="hint cr-cap">{T.sharperHint}</p>}
      <div className="cr-hrow">
        <h4 className="v2-h">{T.colour}</h4>
        <span className="cr-cap">
          {T.fromKit}<Sep />{bold ? T.boldUses : T[c.look.swatch]}
        </span>
      </div>
      {colourFlat}
      <h4 className="v2-h">{T.motion}</h4>
      {motionRow}
    </div>
  );
}

