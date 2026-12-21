import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Draft } from '../../ui/Editor';
import { Thumb } from '../../ui/Thumb';
import { haptic } from '../../ui/motion';
import { addSlide, canAdd, canRemove, removeSlide, setOf } from '../../ui/seqEdit';
import { ITEMS_STR } from '../strings-b3';
import { pagesFor } from '../../engine/doc/compile';
import { hasProductSwitch } from '../../engine/doc/productwords';
import { crItems, docOf, frameCount, itemsRange, moveItem, setCrItem, setPerFrame, useCrItem } from './model';

/*
 * The Items panel (S3.1, mockup 1): the item strip (photo thumb + number, current one ringed), Add item (≤ max), Reorder (‹ › on the current item), Remove,
 * "Per frame 1·2·3·4" (only the numbers the job allows), and an Undo chip after a remove. Items are the seq bodies; a template with no seq has the one item.
 * Props from the Editor: `addPhotos` opens its multi-photo picker (it grows the post for the photos), `fillSlot` its one-photo picker for an empty item.
 */
export type ItemsProps = { d: Draft; set: (f: (d: Draft) => Draft) => void; hi: boolean; addPhotos: () => void; fillSlot: (slot: number) => void; soft?: number[]; openNote?: (slot: number) => void };

export function ItemsPanel({ d, set, hi, addPhotos, fillSlot, soft, openNote }: ItemsProps) {
  const T = ITEMS_STR[hi ? 'hi' : 'en'];
  const c = d.creator!;
  const items = crItems(d);
  const cur = useCrItem(items.length);
  const { max, allowed } = itemsRange(d);
  const [reorder, setReorder] = useState(false);
  const [undo, setUndo] = useState<{ prev: Draft; n: number } | null>(null);
  // S4: the undo is the draft before the remove, so it only lives until the next edit of any kind (or 6 s)
  const afterRm = useRef<Draft | null>(null);
  useEffect(() => {
    if (!undo) return void (afterRm.current = null);
    if (!afterRm.current) afterRm.current = d;
    else if (afterRm.current !== d) return void setUndo(null);
    const id = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(id);
  }, [undo, d]);
  const many = !!d.tpl.seq && max > 1;
  // Customer love: screenshots are always cropped (header + typing bar); this switch also hides the sender name line (D-093, no drag box)
  const hasChat = !!docOf(d)?.body.some((l) => l.k === 'items' && l.chat);
  const hideName = c.show.hideName === true;
  // Product Reel: One product (every photo wears the shared name and price) | Several products (each item its own); `show.several`, default One (D-093, mockup A)
  const doc = docOf(d);
  const hasKind = !!doc && hasProductSwitch(doc);
  const several = c.show.several === true;
  const setKind = (v: boolean) => v !== several && (haptic(), set((x) => (x.creator ? { ...x, creator: { ...x.creator, show: { ...x.creator.show, several: v } } } : x)));
  const per = d.tpl.seq?.perPage ?? c.perFrame;
  // frames = the body pages the post makes (keep-with-next in a price list can add one), via the same grouping the picture uses
  const frames = d.tpl.seq && d.seq ? pagesFor(d.tpl, d.seq, per, d.text).filter((p) => p.kind === 'body').length : frameCount(items.length, per);

  const add = () => {
    haptic();
    if (canAdd(d)) {
      setUndo(null);
      set((x) => addSlide(x, setOf(x, false)));
      setCrItem(items.length);
    } else addPhotos();
  };
  const remove = () => {
    if (!canRemove(d)) return;
    haptic();
    const it = items[cur];
    setUndo({ prev: d, n: it.n });
    set((x) => removeSlide(x, it.id));
    setCrItem(Math.max(0, cur - (cur === items.length - 1 ? 1 : 0)));
  };
  const move = (dir: -1 | 1) => {
    haptic();
    set((x) => moveItem(x, cur, dir));
    setCrItem(cur + dir);
  };
  return (
    <div className="ci-items">
      {hasKind && (
        <div className="cr-per">
          <span className="cr-per-l">{T.kind}</span>
          <div className="cr-per-b" role="group" aria-label={T.kind} style={{ '--n': 2 } as CSSProperties}>
            {([false, true] as const).map((v) => (
              <button key={String(v)} className={'cr-pn' + (several === v ? ' on' : '')} aria-pressed={several === v} onClick={() => setKind(v)}>
                <span>{v ? T.severalProducts : T.oneProduct}</span>
              </button>
            ))}
          </div>
          <span className="cr-cap cr-per-t">{several ? T.severalHint(max) : T.oneHint}</span>
        </div>
      )}
      {many && items.length > 1 && (
        <div className="ci-head">
          <span className="cr-cap">{T.count(items.length)} · {T.frames(frames)}</span>
          <button className={'chip' + (reorder ? ' on' : '')} aria-pressed={reorder} onClick={() => (haptic(), setReorder((r) => !r))}>
            {reorder ? T.done : T.reorder}
          </button>
        </div>
      )}
      <div className="hrow ci-strip">
        {items.map((it, i) => (
          <div className="ci-item" key={it.id}>
            {/* a before / after item (`items.photo: 2`) is two thumbs, each with its own label and its own picker */}
            <div className={it.slot2 !== undefined ? 'ci-pair' : undefined} style={it.slot2 !== undefined ? { display: 'flex', gap: 8 } : undefined}>
              {([[it.img, it.slot, it.slot2 !== undefined ? T.before : ''], ...(it.slot2 !== undefined ? [[it.img2 ?? null, it.slot2, T.after]] : [])] as [Draft['raw'][number], number | null, string][]).map(([img, slot, lab], k) => (
                <button
                  key={k}
                  className={'ci-thumb' + (i === cur ? ' on' : '') + (img ? '' : ' empty')}
                  aria-pressed={i === cur}
                  aria-label={lab ? `${T.item(it.n)}, ${lab}` : T.item(it.n)}
                  onClick={() => (haptic(), img || slot === null ? setCrItem(i) : (setCrItem(i), fillSlot(slot)))}
                >
                  {img ? <Thumb img={img} className="slot-img" /> : slot === null ? null : <span className="ci-plus" aria-hidden>+</span>}
                  <b>{lab || it.n}</b>
                </button>
              ))}
            </div>
            {it.slot !== null && soft?.includes(it.slot) && (
              <button className="slot-soft" aria-label={T.softBadge} onClick={() => openNote?.(it.slot!)} />
            )}
            <span className="ci-cap">{it.img || it.slot === null ? T.item(it.n) : T.needPhoto}</span>
            {reorder && i === cur && (
              <div className="ci-move" role="group">
                <button className="round" disabled={i === 0} aria-label={T.moveLeft} onClick={() => move(-1)}>‹</button>
                <button className="round" disabled={i === items.length - 1} aria-label={T.moveRight} onClick={() => move(1)}>›</button>
              </div>
            )}
          </div>
        ))}
        {many && items.length < max && (
          <div className="ci-item">
            <button className="ci-thumb add" aria-label={T.add} onClick={add}>
              <span className="ci-plus" aria-hidden>+</span>
            </button>
            <span className="ci-cap">{T.add}</span>
          </div>
        )}
      </div>
      {many && items.length === max && <p className="hint cr-cap">{T.max(max)}</p>}
      {hasChat && (
        <div className="cr-per">
          <span className="cr-per-l">{T.hideName}</span>
          <button type="button" role="switch" aria-checked={hideName} aria-label={T.hideName} className={'ci-sw' + (hideName ? ' on' : '')} onClick={() => (haptic(), set((x) => (x.creator ? { ...x, creator: { ...x.creator, show: { ...x.creator.show, hideName: !(x.creator.show.hideName === true) } } } : x)))}>
            <i aria-hidden />
          </button>
          <span className="cr-cap cr-per-t">{T.hideNameHint}</span>
        </div>
      )}
      {many && allowed.length > 1 ? (
        <div className="cr-per">
          <span className="cr-per-l">{T.perFrame}</span>
          <div className="cr-per-b" role="group" aria-label={T.perFrame} style={{ '--n': allowed.length } as CSSProperties}>
            {allowed.map((n) => (
              <button
                key={n}
                className={'cr-pn' + (n === per ? ' on' : '')}
                aria-pressed={n === per}
                onClick={() => n !== per && (haptic(), set((x) => setPerFrame(x, n)))}
              >
                <span>{n}</span>
              </button>
            ))}
          </div>
          <span className="cr-cap cr-per-t">{T.count(items.length)} · {T.frames(frames)}</span>
        </div>
      ) : (
        !many && items.length === 1 && <p className="hint cr-cap">{T.count(1)} · {T.frames(1)}</p>
      )}
      {many && canRemove(d) && !reorder && (
        <button className="chip danger ci-rm" onClick={remove}>
          {T.remove}
        </button>
      )}
      {undo && (
        <div className="ci-undo" role="status">
          <span>{T.removed(undo.n)}</span>
          <button onClick={() => (haptic(), set(() => undo.prev), setUndo(null))}>{T.undo}</button>
        </div>
      )}
    </div>
  );
}
