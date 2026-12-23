/*
 * "What is it?" (screens 18 / 18b): after Share → Postique the post says "Fresh today" (the one true thing about a photo we know nothing else about).
 * The person may tap an item from THEIR OWN price list: the name and price go on every slide and into the caption (+1 tap, optional).
 * Shown only while the headline is "Fresh today" or one of the list's items (a post whose words the person wrote themselves is left alone).
 * Contract note for the lead: "this draft came from intake" is inferred from that text; a `creator.seed` marker would make it exact.
 * Mount: Editor.tsx dock, creator drafts only.
 */
import { oneSpaced } from '../../engine/lines';
import type { Lang } from '../../i18n';
import { haptic } from '../../ui/motion';
import type { Draft } from '../../ui/Editor';
import type { PriceItem } from '../contract';
import { useKit } from '../live';
import { dStrings } from '../strings-d';
import { inputPages } from '../../engine/render';
import { variantOf } from './render';
import { feedSlidesOf, freshText, headlineKeyIn, isFresh, postLang } from './headline';
import './share.css';

const MAX_CHIPS = 12;

export function WhatIsIt({ d, set, lang }: { d: Draft; set: (fn: (d: Draft) => Draft) => void; lang: Lang }) {
  const t = dStrings(lang);
  const kit = useKit();
  if (!d.creator || !kit) return null;
  const items = kit.priceLists.flatMap((l) => l.items).filter((i) => i.name.trim()).slice(0, MAX_CHIPS);
  const key = headlineKeyIn(d.creator.job, d.tpl, d.creator.show);
  const cur = oneSpaced(d.text[key] ?? '');
  const picked = items.find((i) => oneSpaced(i.name) === cur);
  if (!items.length || (!picked && !isFresh(cur))) return null;
  const priceKey = key.replace(/name$/, 'price');
  const hasPrice = d.tpl.fields.some((f) => f.key === priceKey);
  // The headline goes back to "Fresh today" in the POST's language (the kit's), whatever the menus say.
  const pick = (item?: PriceItem) => {
    haptic();
    set((x) => ({ ...x, text: { ...x.text, [key]: item?.name ?? freshText(postLang(kit)), ...(hasPrice ? { [priceKey]: item?.price ?? '' } : {}) } }));
  };
  // the 4:5 post's slides RIGHT NOW (this draft's own items and words), as the Share sheet counts them
  const slides = () => {
    const dv = variantOf(d, 'feed45');
    return dv?.seq ? inputPages({ template: dv.tpl, seq: dv.seq, text: dv.text }) : feedSlidesOf(d.creator!.job);
  };
  return (
    <section className="wii" aria-label={t.whatHead}>
      <div className="wii-h">
        <b>{t.whatHead}</b>
        <small>{t.whatFrom}</small>
      </div>
      <div className="wii-chips" role="group" aria-label={t.whatHead}>
        {items.map((i) => {
          const on = picked === i;
          return (
            <button key={i.name} className={'wii-chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => pick(on ? undefined : i)}>
              {on && <span aria-hidden>✓ </span>}
              {i.name}
              {i.price && <span className="wii-p"> {i.price}</span>}
            </button>
          );
        })}
      </div>
      <p className="wii-n">{picked ? t.whatNamed(slides()) : t.whatHint}</p>
    </section>
  );
}
