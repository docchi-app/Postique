import { useSyncExternalStore } from 'react';
import type { Draft } from '../ui/Editor';
import { autoFrame } from './jobs';
import { autoFrameDoc } from '../engine/doc/frames';
import { docOf } from './panels/model';
import { creatorDraw, liveKit } from './live';
import { LOOK_STR } from './strings-b';
import { T as POST_STR } from './strings-b2';

/** Preview-only chips as HTML (fix-2 S3.6): ≥12 px, tappable, never in an export. The engine reports an empty Price list here (it stops painting its own prompt when `htmlChips`). */
const st = { addPrices: false };
const subs = new Set<() => void>();
/** Called by the engine on a preview draw with `htmlChips`. */
export function reportChip(key: 'addPrices', on: boolean) {
  if (st[key] === on) return;
  st[key] = on;
  queueMicrotask(() => subs.forEach((f) => f()));
}
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export function PreviewChips({ d, hi, onFrame, onItems }: { d: Draft; hi: boolean; onFrame: () => void; onItems: () => void }) {
  const addPrices = useSyncExternalStore(sub, () => st.addPrices);
  const c = d.creator;
  if (!c) return null;
  const kit = liveKit();
  const sharp = !!creatorDraw(d)?.sharp[0];
  const doc = docOf(d);
  const auto = (doc ? autoFrameDoc(doc, c.look.frame, sharp, kit) : autoFrame(c.job, c.look.frame, sharp, kit)).auto;
  const L = LOOK_STR[hi ? 'hi' : 'en'];
  const chips: { k: string; t: string; f: () => void }[] = [];
  if (auto && d.raw[0]) chips.push({ k: 'sharp', t: L.framedSharper, f: onFrame });
  if (c.job === 'cr-prices' && addPrices) chips.push({ k: 'prices', t: '+ ' + POST_STR[hi ? 'hi' : 'en'].addPrices, f: onItems });
  if (!chips.length) return null;
  return (
    <div className="cr-pchips">
      {chips.map((x) => (
        <button key={x.k} className="cr-pchip" onClick={x.f}>{x.t}</button>
      ))}
    </div>
  );
}
