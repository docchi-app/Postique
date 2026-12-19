/*
 * What a shop name says about the shop (AC-A1): "Gulmohar Bakes" -> Food, "मेहर स्टूडियो" -> Beauty, "@riya.wears" -> Creator, and the language of the
 * posts (a Devanagari name -> Hindi). Only a guess: the chips under the name field show it and one tap changes it. Pure, no imports.
 */
import type { ShopKind } from './colourCore';

export type { ShopKind };
export const KINDS: ShopKind[] = ['food', 'clothes', 'beauty', 'jewellery', 'creator', 'other'];

// Whole-word matches only (so 'सोनाली' is a name, not gold; 'चैनल' is not nails), lower case; the Hindi words list their common spellings.
const EN: [ShopKind, string[]][] = [
  ['food', ['bake', 'bakes', 'bakery', 'bakers', 'cake', 'cakes', 'kitchen', 'foods', 'food', 'sweets', 'mithai', 'cafe', 'café', 'caterers', 'catering', 'tiffin', 'dhaba', 'masala', 'pickle', 'pickles', 'chai', 'chocolate', 'cookies', 'snacks', 'biryani', 'pizza', 'dessert', 'desserts', 'namkeen', 'tea', 'coffee', 'restaurant', 'eats', 'meals']],
  ['clothes', ['threads', 'thread', 'wear', 'wears', 'fashion', 'boutique', 'kurti', 'kurtis', 'kurta', 'saree', 'sarees', 'sari', 'lehenga', 'dupatta', 'dupattas', 'ethnic', 'clothing', 'apparel', 'garments', 'tailor', 'tailors', 'textiles', 'fabrics', 'denim', 'couture', 'closet', 'wardrobe', 'attire', 'handloom']],
  ['beauty', ['beauty', 'salon', 'parlour', 'parlor', 'makeup', 'mehendi', 'mehndi', 'henna', 'skincare', 'glow', 'spa', 'nails', 'lashes', 'hair', 'bridal', 'cosmetics', 'studio', 'artistry']],
  ['jewellery', ['jewellery', 'jewelry', 'jewels', 'jewel', 'gems', 'gold', 'silver', 'diamond', 'diamonds', 'kundan', 'jhumka', 'jhumkas', 'bangles', 'ornaments', 'pearls', 'beads', 'oxidised', 'oxidized']],
];
const HI: [ShopKind, string[]][] = [
  ['food', ['बेकरी', 'बेक्स', 'केक', 'केक्स', 'किचन', 'मिठाई', 'मिठाइयाँ', 'स्वीट्स', 'कैफ़े', 'कैफे', 'खाना', 'रसोई', 'अचार', 'चाय', 'नमकीन', 'टिफ़िन', 'टिफिन', 'ढाबा', 'पकवान', 'भोजन', 'रेस्टोरेंट', 'फूड्स']],
  ['clothes', ['कपड़े', 'फ़ैशन', 'फैशन', 'बुटीक', 'साड़ी', 'साड़ियाँ', 'कुर्ती', 'कुर्ता', 'कुर्तियाँ', 'लहंगा', 'दुपट्टा', 'वस्त्र', 'परिधान', 'टेलर', 'टेलर्स', 'हैंडलूम', 'थ्रेड्स']],
  ['beauty', ['ब्यूटी', 'सैलून', 'पार्लर', 'मेकअप', 'मेहंदी', 'मेहन्दी', 'स्टूडियो', 'स्पा', 'नेल्स', 'हेयर', 'दुल्हन', 'ब्राइडल']],
  ['jewellery', ['ज्वेलरी', 'ज्वैलरी', 'ज्वेलर्स', 'ज्वैलर्स', 'गहने', 'गहना', 'आभूषण', 'सोना', 'चांदी', 'चाँदी', 'हीरा', 'हीरे', 'कुंदन', 'झुमके', 'चूड़ी', 'चूड़ियाँ', 'मोती']],
];

export const hasDevanagari = (s: string) => /[\u0900-\u097F]/.test(s);

/** The kind the name suggests; `other` when it says nothing. A leading @ (a handle) means Creator. */
export function guessKind(name: string): ShopKind {
  const n = name.trim();
  if (!n) return 'other';
  if (n.startsWith('@')) return 'creator';
  if (hasDevanagari(n)) {
    const tokens = n.split(/[\s,.\-_/|&]+/).filter(Boolean);
    for (const [k, ws] of HI) if (tokens.some((t) => ws.includes(t))) return k;
    return 'other';
  }
  const words = n.toLowerCase().split(/[^a-zà-ÿ]+/).filter(Boolean);
  for (const [k, ws] of EN) if (words.some((w) => ws.includes(w))) return k;
  return 'other';
}

/** The language of the posts the name implies: Devanagari -> Hindi, else English (Hinglish shop names are Latin script). */
export const guessLang = (name: string): 'hi' | 'en' => (hasDevanagari(name) ? 'hi' : 'en');
