import { useLayoutEffect, useRef } from 'react';
import type { Draft } from '../../ui/Editor';
import { haptic } from '../../ui/motion';
import { liveKit } from '../live';
import { TYPE_PAIRS, type CreatorType, type Size, type TypePair } from '../contract';
import { PHRASES, WORDS_STR } from '../strings-b3';
import { docOf, setCrItem, useCrItem, wordItems } from './model';

/*
 * The Words panel pieces (S3.2, mockup 2) that sit around the Editor's field list: Type pairs, Size S/M/L, Aa/AA, align, the item switcher ("Item 1 of 3"),
 * per-field show/hide for optional lines, phrase chips. The engine (S1) applies `creator.type` and `creator.show`; this file only sets them.
 */
type Set = (f: (d: Draft) => Draft) => void;
const setType = (set: Set, p: Partial<CreatorType>) => (haptic(), set((x) => (x.creator ? { ...x, creator: { ...x.creator, type: { ...x.creator.type, ...p } } } : x)));

/** The item switcher, above the field list (hidden while the keyboard bar is up: CSS). */
export function ItemChips({ d, hi }: { d: Draft; hi: boolean }) {
  const T = WORDS_STR[hi ? 'hi' : 'en'];
  const items = wordItems(d);
  const cur = useCrItem(items.length);
  if (items.length < 2) return null;
  return (
    <div className="cr-textopts">
      <div className="hrow cr-wi" role="tablist">
        {items.map((it, i) => (
          <button key={it.id} role="tab" aria-selected={i === cur} className={'chip' + (i === cur ? ' on' : '')} onClick={() => (haptic(), setCrItem(i))}>
            {T.item(it.n)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The text options, below the field list: the words come first (hidden while the keyboard bar is up: CSS). */
export function TextOptions({ d, set, hi }: { d: Draft; set: Set; hi: boolean }) {
  const T = WORDS_STR[hi ? 'hi' : 'en'];
  const t = d.creator!.type;
  const doc = docOf(d);
  const sizes: Size[] = doc?.type.sizes ?? ['S', 'M', 'L'];
  const pairs: TypePair[] = doc?.type.pairs ?? TYPE_PAIRS;
  const latin = !hi && liveKit().lang !== 'hi';
  return (
    <div className="cr-textopts">
      <div className="cr-orow">
        <span className="cr-ol">{T.type}</span>
        <div className="hrow cr-pairs" role="group" aria-label={T.type}>
          {pairs.map((p) => (
            <button key={p} className={'chip' + (t.pair === p ? ' on' : '')} aria-pressed={t.pair === p} onClick={() => t.pair !== p && setType(set, { pair: p })}>
              {T.pairs[p]}
            </button>
          ))}
        </div>
      </div>
      <div className="cr-orow">
        <span className="cr-ol">{T.size}</span>
        <div className="cr-seg" role="group" aria-label={T.size}>
          {sizes.map((z) => (
            <button key={z} className={'chip' + (t.size === z ? ' on' : '')} aria-pressed={t.size === z} onClick={() => t.size !== z && setType(set, { size: z })}>
              {T[z]}
            </button>
          ))}
        </div>
        {latin && (
          <div className="cr-seg" role="group" aria-label={T.caseLabel}>
            {(['normal', 'upper'] as const).map((v) => (
              <button key={v} className={'chip' + (t.case === v ? ' on' : '')} aria-pressed={t.case === v} aria-label={T.caseLabel + ' ' + (v === 'normal' ? T.caseNormal : T.caseUpper)} onClick={() => t.case !== v && setType(set, { case: v })}>
                {v === 'normal' ? T.caseNormal : T.caseUpper}
              </button>
            ))}
          </div>
        )}
        <div className="cr-seg" role="group">
          {(['start', 'centre'] as const).map((v) => (
            <button key={v} className={'chip cr-al ' + v + (t.align === v ? ' on' : '')} aria-pressed={t.align === v} aria-label={v === 'start' ? T.alignStart : T.alignCentre} onClick={() => t.align !== v && setType(set, { align: v })}>
              <i aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Is this word an optional line (it can be hidden)? From the doc when S1 attached it, else the note lines. */
export function isOptional(d: Draft, key: string): boolean {
  const doc = docOf(d);
  const k = key.includes('.') ? key.slice(key.indexOf('.') + 1) : key;
  if (doc) return !!doc.items.fields.find((f) => f.key === k)?.optional;
  return k === 'note';
}
export const isShown = (d: Draft, key: string) => d.creator?.show[key] !== false;

/** The switch on an optional line's box. */
export function ShowToggle({ d, set, k, hi }: { d: Draft; set: Set; k: string; hi: boolean }) {
  const T = WORDS_STR[hi ? 'hi' : 'en'];
  const on = isShown(d, k);
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={T.show} className={'ci-sw' + (on ? ' on' : '')} onClick={(e) => (e.preventDefault(), haptic(), set((x) => (x.creator ? { ...x, creator: { ...x.creator, show: { ...x.creator.show, [k]: !isShown(x, k) } } } : x)))}>
      <i aria-hidden />
    </button>
  );
}

/** Generic, true lines under a field that has them (in the kit's language), a tap puts one in. */
export function PhraseChips({ d, k, hi, pick }: { d: Draft; k: string; hi: boolean; pick: (text: string) => void }) {
  const c = d.creator!;
  // the chosen line is on screen when the panel opens (the row scrolls sideways; the panel itself does not move)
  const row = useRef<HTMLDivElement>(null);
  const value = d.text[k];
  useLayoutEffect(() => {
    const el = row.current;
    const on = el?.querySelector('.on');
    if (!el || !on) return;
    const a = el.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) el.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }, [value]);
  const key = k.includes('.') ? k.slice(k.indexOf('.') + 1) : k;
  const list = PHRASES[c.job]?.[key];
  if (!list) return null;
  const lines = liveKit().lang === 'hi' ? list.hi : list.en;
  return (
    <div className="hrow cr-phr" ref={row} aria-label={WORDS_STR[hi ? 'hi' : 'en'].phrases}>
      {lines.map((l) => (
        <button type="button" key={l} className={'chip' + (d.text[k] === l ? ' on' : '')} onMouseDown={(e) => e.preventDefault()} onClick={() => (haptic(), pick(l))}>
          {l}
        </button>
      ))}
    </div>
  );
}
