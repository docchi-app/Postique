import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Draft } from '../../ui/Editor';
import { Thumb } from '../../ui/Thumb';
import { haptic } from '../../ui/motion';
import { addSlide, canAdd, canRemove, removeSlide, setOf } from '../../ui/seqEdit';
import { ITEMS_STR } from '../strings-b3';
import { autoTop, CUT_MAX, CUT_STEP, keptRows } from '../../engine/doc/photofx';
import { CHAT_CROP } from '../../engine/doc/chatLayouts';
import { firstLine, type Cover } from '../../engine/doc/chatlines';
import { HideLines } from './hideLines';
import { pagesFor } from '../../engine/doc/compile';
import { hasProductSwitch } from '../../engine/doc/productwords';
import { crItems, docOf, frameCount, itemsRange, moveItem, perFrameFor, setCrItem, setPerFrame, useCrItem, onePhotoSet, shownItems } from './model';

/*
 * The Items panel (S3.1, mockup 1): the item strip (photo thumb + number, current one ringed), Add item (≤ max), Reorder (‹ › on the current item), Remove,
 * "Per frame 1·2·3·4" (only the numbers the job allows), and an Undo chip after a remove. Items are the seq bodies; a template with no seq has the one item.
 * Props from the Editor: `addPhotos` opens its multi-photo picker (it grows the post for the photos), `fillSlot` its one-photo picker for an empty item.
 */
export type ItemsProps = { d: Draft; set: (f: (d: Draft) => Draft) => void; hi: boolean; addPhotos: () => void; fillSlot: (slot: number) => void; soft?: number[]; openNote?: (slot: number) => void; sel?: number | null; onSel?: (slot: number) => void };

export function ItemsPanel({ d, set, hi, addPhotos, fillSlot, soft, openNote, sel, onSel }: ItemsProps) {
  const T = ITEMS_STR[hi ? 'hi' : 'en'];
  const c = d.creator!;
  const all = crItems(d);
  const cur = useCrItem(all.length);
  const items = shownItems(d, all, cur);
  const photos = onePhotoSet(d);
  const nameOf = (n: number) => (photos ? T.photoN(n) : T.item(n));
  const spare = all[items.length]; // a Reel's next free spot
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
  // The selected photo (the current item's, or its "after"): Replace, and the crop for a chat screenshot
  const picked = items[cur] && sel != null && sel === items[cur].slot2 ? sel : (items[cur]?.slot ?? null);
  const hasPhoto = picked !== null && !!d.raw[picked];
  // Customer love: screenshots are always cropped (header + typing bar); this switch also hides the sender name line (D-093, no drag box)
  const hasChat = !!docOf(d)?.body.some((l) => l.k === 'items' && l.chat);
  const hideName = c.show.hideName === true;
  // Cut the top (owner round 5, S3): per photo, starts at the automatic cut; Reset goes back to it
  const chatPic = hasChat && picked !== null ? d.raw[picked] : null;
  const cutNow = chatPic ? (chatPic.cut ?? autoTop(chatPic, CHAT_CROP.top!)) : 0;
  const setCut = (v?: number) => (haptic(), set((x) => ({ ...x, raw: x.raw.map((r, k) => (r && k === picked ? { ...r, cut: v === undefined ? undefined : Math.round(Math.min(CUT_MAX, Math.max(0, v)) * 1000) / 1000 } : r)) })));
  // Hide a line: the covers sit on this spot's picture, like the cut
  const [lines, setLines] = useState(false);
  const setCovers = (v: Cover[]) => set((x) => ({ ...x, raw: x.raw.map((r, k) => (r && k === picked ? { ...r, covers: v.length ? v : undefined } : r)) }));
  const noFirst = useMemo(() => {
    if (!hideName || !chatPic || chatPic.ph) return false;
    const { sy, sh } = keptRows(chatPic, CHAT_CROP);
    return !firstLine(chatPic, sy, sh);
  }, [hideName, chatPic]);
  // A short picture keeps only 12% off by itself, so its name bar may still show: say so, once
  const [askFor, setAskFor] = useState<unknown>(null);
  const short = chatPic && chatPic.h / chatPic.w < 1.2 ? chatPic.el : null;
  const root = useRef<HTMLDivElement>(null);
  const askRef = useRef<HTMLParagraphElement>(null);
  const asking = !!short && askFor === short;
  useEffect(() => {
    if (askFor && askFor !== short) return setAskFor(null); // left that photo: it does not come back
    // the editor also mounts an inert copy of this panel to measure its height: that one must not use up the one showing
    if (!short || root.current?.closest('[inert]') || localStorage.getItem('pq.cutAsk')) return;
    setAskFor(short);
  }, [short]);
  // shown once: used up only when the line has really been on screen (on a short phone it starts under the fold)
  useEffect(() => {
    const el = askRef.current;
    if (!asking || !el) return;
    const io = new IntersectionObserver(([e]) => e.intersectionRatio >= 0.9 && localStorage.setItem('pq.cutAsk', '1'), { threshold: 0.9 });
    io.observe(el);
    return () => io.disconnect();
  }, [asking]);
  // Product Reel: One product (every photo wears the shared name and price) | Several products (each item its own); `show.several`, default One (D-093, mockup A)
  const doc = docOf(d);
  const hasKind = !!doc && hasProductSwitch(doc);
  const several = c.show.several === true;
  // Going to Several, the name and price already typed become the first product's (never overwriting its own).
  const carry = (text: Record<string, string>) => ({ ...text, ...Object.fromEntries(['name', 'price'].filter((k) => text[k]?.trim() && !text[`b1.${k}`]?.trim()).map((k) => [`b1.${k}`, text[k]])) });
  const setKind = (v: boolean) => v !== several && (haptic(), set((x) => (x.creator ? { ...x, text: v ? carry(x.text) : x.text, creator: { ...x.creator, show: { ...x.creator.show, several: v } } } : x)));
  const per = d.tpl.seq?.perPage ?? perFrameFor(docOf(d), c.perFrame);
  // frames = the body pages the post makes (keep-with-next in a price list can add one), via the same grouping the picture uses
  const frames = d.tpl.seq && d.seq ? pagesFor(d.tpl, d.seq, per, d.text).filter((p) => p.kind === 'body').length : frameCount(items.length, per);

  const add = () => {
    haptic();
    if (canAdd(d)) {
      setUndo(null);
      // A new item starts empty and asks for its photo: spares stay spare until the person places them.
      const grow = (x: Draft) => ({ ...addSlide({ ...x, spare: [] }, setOf(x, false)), spare: x.spare });
      const made = grow(d).raw.length - d.raw.length;
      set(grow);
      setCrItem(items.length);
      if (made === 1) fillSlot(d.raw.length);
      else if (made > 1) addPhotos();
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
    <div className="ci-items" ref={root}>
      {hasChat && (
        <>
          <div className="cr-hide">
            <span className="cr-hide-l">
              <span id="cr-hide-l">{T.hideName}</span>
              <small className="ci-inside">{T.insideNote}</small>
            </span>
            <button type="button" role="switch" aria-checked={hideName} aria-labelledby="cr-hide-l" className={'ci-sw' + (hideName ? ' on' : '')} onClick={() => (haptic(), set((x) => (x.creator ? { ...x, creator: { ...x.creator, show: { ...x.creator.show, hideName: !(x.creator.show.hideName === true) } } } : x)))}>
              <i aria-hidden />
            </button>
          </div>
          <p className="hint cr-cap" role={noFirst ? 'status' : undefined}>{noFirst ? T.noFirstLine : T.hideNameHint}</p>
        </>
      )}
      {hasKind && (
        <>
          <div className="ci-kind" role="group" aria-label={T.kind}>
            {([false, true] as const).map((v) => (
              <button key={String(v)} className={'chip cr-chip' + (several === v ? ' on' : '')} aria-pressed={several === v} onClick={() => setKind(v)}>
                {v ? T.severalProducts : T.oneProduct}
              </button>
            ))}
          </div>
          <p className="hint cr-cap">{several ? T.severalHint(max) : T.oneHint}</p>
        </>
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
                  aria-label={lab ? `${nameOf(it.n)}, ${lab}` : nameOf(it.n)}
                  onClick={() => (haptic(), setCrItem(i), slot !== null && (img ? onSel?.(slot) : fillSlot(slot)))}
                >
                  {img ? <Thumb img={img} className="slot-img" /> : slot === null ? null : <span className="ci-plus" aria-hidden>+</span>}
                  <b>{lab || it.n}</b>
                </button>
              ))}
            </div>
            {it.img && (it.slot2 === undefined || it.img2) && it.slot !== null && soft?.includes(it.slot) && (
              <button className="slot-soft" aria-label={T.softBadge} onClick={() => openNote?.(it.slot!)} />
            )}
            <span className="ci-cap" onClick={!it.img && it.slot !== null ? () => (haptic(), setCrItem(i), fillSlot(it.slot!)) : undefined}>{it.img || it.slot === null ? nameOf(it.n) : T.needPhoto}</span>
            {reorder && i === cur && (
              <div className="ci-move" role="group">
                <button className="round" disabled={i === 0} aria-label={T.moveLeft} onClick={() => move(-1)}>‹</button>
                <button className="round" disabled={i === items.length - 1} aria-label={T.moveRight} onClick={() => move(1)}>›</button>
              </div>
            )}
          </div>
        ))}
        {!d.tpl.seq && spare && spare.slot !== null && (
          <div className="ci-item">
            <button className="ci-thumb add" aria-label={T.more} onClick={() => (haptic(), setCrItem(items.length), fillSlot(spare.slot!))}>
              <span className="ci-plus" aria-hidden>+</span>
            </button>
            <span className="ci-cap">{T.more}</span>
          </div>
        )}
        {many && items.length < max && (
          <div className="ci-item">
            <button className="ci-thumb add" aria-label={T.add} onClick={add}>
              <span className="ci-plus" aria-hidden>+</span>
            </button>
            <span className="ci-cap">{T.add}</span>
          </div>
        )}
      </div>
      {asking && <p ref={askRef} className="hint cr-cap ci-cut-ask" role="status">{T.cutAsk}</p>}
      {hasPhoto && (
        <div className="hrow h-actions ci-photo">
          <button className="chip" onClick={() => (haptic(), fillSlot(picked))}>
            {T.replace}
          </button>
          {chatPic && (
            <button className="chip" aria-haspopup="dialog" onClick={() => (haptic(), setLines(true))}>
              {T.hideLine}
            </button>
          )}
          {!hasChat && typeof d.crop[picked!] === 'object' && (
            <button className="chip put-back" onClick={() => (haptic(), set((x) => ({ ...x, crop: x.crop.map((c, k) => (k === picked ? 'auto' : c)) })))}>
              {T.putBack}
            </button>
          )}
        </div>
      )}
      {lines && chatPic && <HideLines img={chatPic} blur={hideName} hi={hi} onChange={setCovers} onClose={() => setLines(false)} />}
      {chatPic && (
        <div className="ci-cut" role="group" aria-label={T.cutTop}>
          <span>{T.cutTop}</span>
          <button className="round" aria-label={T.cutLess} disabled={cutNow <= 0} onClick={() => setCut(cutNow - CUT_STEP)}>−</button>
          <button className="round" aria-label={T.cutMore} disabled={cutNow >= CUT_MAX} onClick={() => setCut(cutNow + CUT_STEP)}>+</button>
          <button className="chip" disabled={chatPic.cut === undefined} onClick={() => setCut()}>{T.cutReset}</button>
        </div>
      )}
      {many && items.length === max && <p className="hint cr-cap">{T.max(max)}</p>}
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
