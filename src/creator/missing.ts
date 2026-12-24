/** The thing a card is FOR, when it is still missing: said in the Share sheet, with one button to its box. A warning only. */
import type { Draft } from '../ui/Editor';
import { crItems } from './panels/model';

export type Goto = { slot: number; item: number } | { key: string };
export type Missing = { line: string; button: string; to: Goto };

export function missingOf(d: Draft, hi: boolean): Missing | null {
  const job = d.creator!.job;
  const has = (k: string) => !!d.text[k]?.trim();
  const say = (en: string, h: string, to: Goto): Missing => ({ line: hi ? h : en, button: 'slot' in to ? (hi ? 'फ़ोटो जोड़ें' : 'Add photo') : hi ? 'लिखें' : 'Type it', to });
  if (job === 'cr-prices') return crItems(d).some((it) => has(`${it.id}.name`) || has(`${it.id}.price`)) ? null : say('Your price list is empty', 'रेट लिस्ट अभी खाली है', { key: 'b1.name' });
  const items = crItems(d);
  // a Reel has spare fixed spots: only the first item, and a half-filled pair, count there
  const due = items.filter((it, i) => !!d.tpl.seq || i === 0 || !!it.img !== !!it.img2);
  for (const it of due) {
    const item = items.indexOf(it);
    if (job === 'cr-ba') {
      if (!it.img && it.slot !== null) return say('Add the Before photo first', 'पहले "पहले" वाली फ़ोटो जोड़ें', { slot: it.slot, item });
      if (!it.img2 && it.slot2 != null) return say('Add the After photo first', 'पहले "बाद में" वाली फ़ोटो जोड़ें', { slot: it.slot2, item });
    } else if (!it.img && it.slot !== null) {
      const to = { slot: it.slot, item };
      if (job === 'cr-love') return say("Add the customer's message first", 'पहले ग्राहक का मैसेज जोड़ें', to);
      return item ? say(`Item ${it.n} has no photo yet`, `आइटम ${it.n} में अभी फ़ोटो नहीं है`, to) : say('Add a photo first', 'पहले फ़ोटो जोड़ें', to);
    }
  }
  if (job === 'cr-offer' && !has('big') && !has('title')) return say('Your offer has no number yet', 'ऑफ़र में अभी कोई नंबर नहीं है', { key: 'big' });
  if (job === 'cr-fest' && !has('greet')) return say('Your post has no greeting yet', 'पोस्ट में अभी शुभकामना नहीं है', { key: 'greet' });
  return null;
}

export const GOTO = 'postique:cr-goto';
