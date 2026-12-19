/*
 * "What is it?" (screens 18 / 18b): after Share → Postique the post says "Fresh today" (the one true thing about a photo we know nothing else about).
 * The person may tap an item from THEIR OWN price list: the name and price go on every slide and into the caption (+1 tap, optional).
 * Shown only while the headline is "Fresh today" or one of the list's items (a post whose words the person wrote themselves is left alone).
 * Mount: Editor.tsx dock, creator drafts only.
 */
import { useMemo } from 'react';
import type { Lang } from '../../i18n';
import { haptic } from '../../ui/motion';
import type { Draft } from '../../ui/Editor';
import { kitStore } from '../kitStore';
import { liveKit } from '../live';
import { DSTRINGS } from '../strings-d';
import { templateOf } from '../../drafts/codec';
import { templateFor } from '../jobs';
import { headlineKey } from '../Intake';
import './share.css';

const FRESH = [DSTRINGS.en.freshToday, DSTRINGS.hi.freshToday];
const MAX_CHIPS = 12;

export function WhatIsIt({ d, set, lang }: { d: Draft; set: (fn: (d: Draft) => Draft) => void; lang: Lang }) {
  const t = DSTRINGS[lang];
  const kit = kitStore.peek() ? liveKit() : null;
  const key = headlineKey(d.tpl.id);
  const items = useMemo(() => (kit ? kit.priceLists.flatMap((l) => l.items).filter((i) => i.name.trim()).slice(0, MAX_CHIPS) : []), [kit]);
  if (!d.creator || !kit || !key || !items.length) return null;
  const cur = (d.text[key] ?? '').trim();
  const picked = items.find((i) => i.name.trim() === cur);
  if (!picked && !FRESH.includes(cur)) return null;
  const hasPrice = d.tpl.fields.some((f) => f.key === 'price');
  const slides = (() => {
    const id = templateFor(d.creator.job, 'feed45');
    return (id && templateOf(id)?.pages) || 1;
  })();
  const pick = (name: string, price: string, on: boolean) => {
    haptic();
    set((x) => ({ ...x, text: { ...x.text, [key]: on ? name : t.freshToday, ...(hasPrice ? { price: on ? price : '' } : {}) } }));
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
            <button key={i.name} className={'wii-chip' + (on ? ' on' : '')} aria-pressed={on} onClick={() => pick(i.name, i.price, !on)}>
              {on && <span aria-hidden>✓ </span>}
              {i.name}
              {i.price ? <span className="wii-p"> {i.price}</span> : null}
            </button>
          );
        })}
      </div>
      <p className="wii-n">{picked ? t.whatNamed(slides) : t.whatHint}</p>
    </section>
  );
}
