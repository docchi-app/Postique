import './creator.css';
import type { ReactNode } from 'react';
import type { Draft } from '../ui/Editor';
import { musicTab } from '../ui/shellFlags';
import { liveKit } from './live';
import { dotted } from './Dot';
import { COPY_B, HINT_B, METER_STR, SEP } from './strings-b';
import { subsFor, LookPanel, type CreatorSub } from './panels/look';
import { ItemsPanel } from './panels/items';
export type { CreatorSub } from './panels/look';
export { CREATOR_SUBS, subsFor } from './panels/look';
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
export type CreatorToolId = 'items' | 'music' | 'words' | 'look';
export type CreatorToolsApi = { set: (f: (d: Draft) => Draft) => void; hi: boolean; /** The Editor's photo pickers: many (Add item) and one (an empty item's slot). */ addPhotos: () => void; fillSlot: (slot: number) => void; /** Photo spots that may look soft where they sit, and the Editor's note for one. */ soft?: number[]; openNote?: (slot: number) => void; /** The photo picked on the picture or a thumbnail. */ sel?: number | null; onSel?: (slot: number) => void };
export type CreatorTools = {
  /** The tool bar, in order. Colour and Type live inside Look; Music on any post with a video format (hasVideo). */
  tools: CreatorToolId[];
  /** The sub-tabs of Look at the half detent (Editor's height ghost measures each one). */
  subs: CreatorSub[];
  /** The Look panel: one horizontal strip at the half detent (`horizontal`), the full stack otherwise. `sub` forces the strip's sub-tab (the ghost). */
  look: (horizontal: boolean, sub?: CreatorSub) => ReactNode;
  /** The Items panel (the 'photos' tool of a Creator post, labelled Items). */
  items: () => ReactNode;
};

/**
 * The Music tool shows for a Creator post with video output: Look Motion is not None (a 4:5 post gets a one-line note in the panel). Transitions-core S3, AC6.
 * While music is hidden (D-122) only a Reel, or a post that already has a song, keeps it.
 */
export const hasVideo = (d: Draft) => !!d.tpl.beat || (MOTION_MUSIC_UI && !!d.creator && d.creator.look.motion !== 'none' && (musicTab() || !!d.reel?.music));
/** ON (transitions-core S4): the Editor opens the Music panel for a post without `tpl.beat` and codec.ts / normalizeReel keep `reel` for Creator drafts. */
export const MOTION_MUSIC_UI = true;

// One order on every job: Items · Words · Look · Music (Music last, only when the post has video: hasVideo).
export const creatorToolIds = (d: Draft): CreatorToolId[] => (hasVideo(d) ? ['items', 'words', 'look', 'music'] : ['items', 'words', 'look']);

export function creatorTools(d: Draft, api: CreatorToolsApi): CreatorTools | null {
  if (!d.creator) return null;
  return {
    tools: creatorToolIds(d),
    subs: subsFor(d),
    items: () => <ItemsPanel d={d} set={api.set} hi={api.hi} addPhotos={api.addPhotos} fillSlot={api.fillSlot} soft={api.soft} openNote={api.openNote} sel={api.sel} onSel={api.onSel} />,
    look: (horizontal, sub) => <LookPanel d={d} set={api.set} hi={api.hi} horizontal={horizontal} forceSub={sub} />,
  };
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
