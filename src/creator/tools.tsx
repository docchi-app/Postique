import type { ReactNode } from 'react';
import type { Draft } from '../ui/Editor';
import { JOBS } from './jobs';
import type { Look } from './contract';

/*
 * MOUNT POINT (owner: builder B). Editor.tsx calls `creatorTools(d, api)` for a Creator draft when `creatorR1()` is on, and `wordsMeter(d, key)`
 * under the word being edited. B0 STUB: Photos · Words · Look (size + frame chips only); B replaces the body with the real Look panel
 * (AC-B3: sub-tabs Style · Size · Frame · Colour at half, board 4's four rows at full; the half height must not change) and the fit meter (AC-B4).
 * Both are called conditionally from Editor (flag + Creator draft): they must NOT call React hooks. Put state in a component they return (`<LookPanel/>`).
 */
export type CreatorToolId = 'photos' | 'music' | 'words' | 'look';
export type CreatorToolsApi = { set: (f: (d: Draft) => Draft) => void; hi: boolean };
export type CreatorTools = {
  /** The tool bar, in order. Colour and Type live inside Look; Music only on the Offer Reel. */
  tools: CreatorToolId[];
  /** The Look panel: one horizontal strip at the half detent (`horizontal`), the full stack otherwise. */
  look: (horizontal: boolean) => ReactNode;
};

export function creatorTools(d: Draft, api: CreatorToolsApi): CreatorTools | null {
  const c = d.creator;
  if (!c) return null;
  const job = JOBS[c.job];
  const setLook = (p: Partial<Look>) => api.set((x) => (x.creator ? { ...x, creator: { ...x.creator, look: { ...x.creator.look, ...p } } } : x));
  return {
    tools: d.tpl.beat ? ['photos', 'music', 'look', 'words'] : ['photos', 'words', 'look'],
    look: () => (
      <div className="hrow" role="group" aria-label="Look">
        {job.options.sizes.map((z) => (
          <button key={z} className={'chip' + (c.look.size === z ? ' on' : '')} aria-pressed={c.look.size === z} onClick={() => setLook({ size: z })}>
            {z}
          </button>
        ))}
        {job.options.frames.map((f) => (
          <button key={f} className={'chip' + (c.look.frame === f ? ' on' : '')} aria-pressed={c.look.frame === f} onClick={() => setLook({ frame: f })}>
            {f}
          </button>
        ))}
      </div>
    ),
  };
}

/** The fit meter under the word being edited: Fits / Smaller text (amber) / Too long (red). B0 stub: nothing. */
export function wordsMeter(d: Draft, key: string): ReactNode {
  void d;
  void key;
  return null;
}
