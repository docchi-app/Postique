/*
 * Creator Price list (cr-prices): a printed menu from the shop's own price list (kit.priceLists[0], the first one that has items), 8 rows a frame (AC-B1).
 * 4:5 = a carousel with as many slides as the list needs (the template's `pages` follows the LIVE kit, like every Creator draw); the native 9:16
 * Status draws one frame at a time: Words "Frame no." picks it (the Share sheet exports each, see `pricesFrameCount`).
 * Nothing is invented (X2): no list yet = an "Add your prices" pill; the foot is the shop's city and the number only once given.
 */
import type { Template } from '../../engine/types';
import { grain } from '../../engine/draw';
import { dateCopy } from '../datecopy';
import { PX, type Kit } from '../../creator/contract';
import { JOBS } from '../../creator/jobs';
import { themeOf } from '../../creator/oklch';
import { liveKit } from '../../creator/live';
import { W } from '../../creator/strings-b2';
import { creatorOf } from './stubs';
import { themeX } from './b2theme';
import { withMarkShift, type Photo } from './b2glue';
import { copyOf, formatWa, isHindi } from './offerCopy';
import { bandOf, drawPrices, framesOf, type PricesCopy } from './pricesDraw';
import type { PriceSection, PricesFmt } from './pricesLayout';

/**
 * The list a post draws: the first price list with a named item. An item with a name and NO price is a heading (it starts a section: "मेहंदी", "सैलून");
 * items before the first heading sit in a section with no heading row.
 */
export function rowsOf(k: Kit): { title: string; sections: PriceSection[] } {
  const l = k.priceLists.find((p) => p.items.some((i) => i.name.trim()));
  const sections: PriceSection[] = [];
  for (const i of l?.items ?? []) {
    const name = i.name.trim();
    if (!name) continue;
    const price = i.price.trim();
    if (!price) sections.push({ head: name, rows: [] });
    else {
      if (!sections.length) sections.push({ head: '', rows: [] });
      sections[sections.length - 1].rows.push({ name, price });
    }
  }
  return { title: l?.title.trim() ?? '', sections: sections.filter((s) => s.rows.length) };
}

/** How many frames the kit's list takes in a format: the 4:5 slide count (as many rows as set at ≥ 30 px), and what the Status share exports one by one (8 rows each). */
export const pricesFrameCount = (k: Kit = liveKit(), fmt: PricesFmt = 'feed45') => framesOf(rowsOf(k).sections, fmt, isHindi(k)).length;

function copyFor(k: Kit, label: string): PricesCopy {
  const c = copyOf(k);
  const { title, sections } = rowsOf(k);
  const d = dateCopy();
  const month = isHindi(k) ? d.monthHi : d.monthName.charAt(0) + d.monthName.slice(1).toLowerCase();
  return { name: k.name, label: label || (title.includes('·') ? title : `${title || c.list} · ${month}`), city: (k.city ?? '').trim(), wa: formatWa(k.wa?.number), waWord: c.waWord, addOrders: c.addOrders, addPrices: c.addPrices, sections };
}

function make(id: string, fmt: 'feed45' | 'status916'): Template {
  const post = fmt === 'feed45';
  const t: Template = {
    id,
    format: post ? 'carousel' : 'story',
    light: true,
    name: post ? 'Price list post' : 'Price list',
    nameHi: post ? 'रेट लिस्ट पोस्ट' : 'रेट लिस्ट',
    categories: ['shops'],
    slots: 1,
    duration: 6,
    fields: [
      { key: 'label', label: W.en.label, labelHi: W.hi.label, value: '', placeholder: W.en.labelHint },
      ...(post ? [] : [{ key: 'page', label: W.en.page, labelHi: W.hi.page, value: '', placeholder: W.en.pageHint }]),
    ],
    accents: ['#B5506B'],
    samples: ['thali'],
    pages: 1,
    draw(a) {
      const cd = creatorOf(a, 'cr-prices', fmt);
      const th = themeX(themeOf(cd.kit, cd.look), cd.look);
      const copy = copyFor(cd.kit, (a.text.label ?? '').trim());
      const hi = isHindi(cd.kit);
      const frames = framesOf(copy.sections, fmt, hi);
      const n = frames.length;
      const band = bandOf(fmt, hi, cd.look.size, copy.sections);
      const photo: Photo = { img: a.photos[0], sharp: !!cd.sharp[0] };
      const { ctx } = a;
      ctx.save();
      ctx.scale(1 / PX, 1 / PX);
      const pages = post ? n : 1;
      for (let i = 0; i < pages; i++) {
        ctx.save();
        ctx.translate(i * 1080, 0);
        const page = post ? i : Math.max(0, (parseInt(a.text.page ?? '', 10) || 1) - 1);
        withMarkShift(i * 1080, () => drawPrices(ctx, { fmt, page, size: cd.look.size, frame: cd.look.frame, theme: th, hi, copy, photo, frames, band, preview: !!cd.preview }));
        ctx.restore();
      }
      ctx.restore();
      for (let i = 0; i < pages; i++) {
        ctx.save();
        ctx.translate(i * 360, 0);
        grain(ctx, th.dark ? 0.08 : 0.055, 360, post ? 450 : 640);
        ctx.restore();
      }
    },
  };
  // The slide count of the 4:5 post follows the live kit's list (a getter: read when a draft opens or exports, never stored).
  if (post) Object.defineProperty(t, 'pages', { get: () => pricesFrameCount(), enumerable: true });
  return t;
}

// The rows come from the kit's price list, not from Words: no name slot for the checker to fill (long names are in the kit's list), nothing to add to the fields.
JOBS['cr-prices'].nameKeys = [];
JOBS['cr-prices'].sample = () => ({});

export const crPrices = make('cr-prices', 'feed45');
export const crPricesStatus = make('cr-prices-status916', 'status916');
export const PRICES_TEMPLATES: Template[] = [crPrices, crPricesStatus];
