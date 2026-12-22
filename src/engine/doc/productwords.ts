/*
 * Product words (factory F4, Product Reel): a doc that has the same key as a SHARED field and as an ITEM field (`name`, `price`) lets the post's own word
 * stand for the product. One product (default): every photo wears the shared word. Several products (`show.several`): each item wears its own word, blank = none.
 * A doc with no such key is untouched: its item words are the item's own, exactly as before.
 */
import type { TemplateDoc } from './types';

/** Does this doc have both a shared and an item field of this key? */
const twin = (doc: TemplateDoc, key: string) => !!doc.fields?.some((f) => f.key === key) && doc.items.fields.some((f) => f.key === key);

/** The words as drawn: every switched-off line empty (shared lines read outside `wordOf` too). */
export const shownText = (text: Record<string, string>, show: Record<string, boolean> | undefined): Record<string, string> =>
  show ? Object.fromEntries(Object.entries(text).map(([k, v]) => [k, show[k] === false ? '' : v])) : text;

/** One item's own word; an optional line switched off reads as empty, in the picture and in the saved file. */
export const itemWord = (text: Record<string, string>, show: Record<string, boolean> | undefined, id: string, key: string): string => (show?.[`${id}.${key}`] === false ? '' : (text[`${id}.${key}`] ?? ''));

/** The word item `id` shows for `key` (name | price | note). */
export function productWord(doc: TemplateDoc, text: Record<string, string>, show: Record<string, boolean> | undefined, id: string, key: 'name' | 'price' | 'note'): string {
  // an item's line switched off is stored under its own key (`b1.price`); the shared word's switch under the bare one
  const own = itemWord(text, show, id, key);
  if (!twin(doc, key)) return own;
  return show?.several === true ? own : show?.[key] === false ? '' : (text[key] ?? '');
}

/** True when this doc's item words follow the One / Several products switch. */
export const hasProductSwitch = (doc: TemplateDoc) => twin(doc, 'name');

/** Day-1 Product Reel: the kit's best product name (its first named price-list item), never a price. Empty = the kit has none. */
export const bestProductName = (kit: { priceLists?: { items: { name: string }[] }[] }): string => {
  for (const l of kit.priceLists ?? []) for (const it of l.items) if (it.name?.trim()) return it.name.trim();
  return '';
};
