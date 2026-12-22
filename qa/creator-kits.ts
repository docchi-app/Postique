/*
 * The three fake shops of the template mockups (design/business-templates kits.md, _renderer/tpl.js), as Creator kits. Test data for qa/creator-check.mjs and the
 * diff sheets only: nothing in src/ imports this. Colours are the mockups' own oklch values.
 */
import { oklchToHex } from '../src/creator/oklch';
import type { Kit, KitColour } from '../src/creator/contract';

const h = oklchToHex;
const base = { ink: '#1B1714', paper: '#F6F1E9' };
const colour = (seed: [number, number, number], tint: [number, number, number], mid: [number, number, number], deep: [number, number, number]): KitColour => ({
  seed: h(...seed),
  tint: h(...tint),
  mid: h(...mid),
  deep: h(...deep),
  bold: h(...seed),
  ...base,
});

// A list is a title and items; an item with a name and NO price is a section heading, a line break in a name starts its note (src/templates/creator/prices.ts `rowsOf`).
const K1_ITEMS: [string, string][] = [
  ['Cakes, per kg', ''], ['Chocolate truffle', '1,100'], ['Gulkand pista', '1,200'], ['Red velvet', '1,150'], ['Lotus Biscoff', '1,350'], ['Christmas plum cake\nwith rum-soaked fruit, or without', '900'],
  ['Cookies & brownies', ''], ['Brown butter cookies, 6', '450'], ['Double choc cookies, 6', '480'], ['Fudge brownies, 4', '380'], ['Walnut brownies, 4', '420'],
  ['Tea loaves', ''], ['Banana walnut', '520'], ['Orange poppyseed', '480'], ['Marble', '450'],
];
const K2_ITEMS: [string, string][] = [['Kurtas', ''], ['Dabu indigo kurta', '1,850'], ['Bagru straight kurta', '1,650'], ['Kalamkari A-line', '2,100'], ['Dupattas', ''], ['Bandhani mul dupatta', '990'], ['Indigo bandhani dupatta', '1,450'], ['Bandhani chanderi dupatta', '1,850']];
const K3_ITEMS: [string, string][] = [['मेहंदी', ''], ['दुल्हन मेहंदी, हाथ और पैर', '5,100'], ['दुल्हन मेहंदी, सिर्फ़ हाथ', '3,100'], ['अरेबिक मेहंदी, दोनों हाथ', '500'], ['मेहमानों की मेहंदी, प्रति व्यक्ति', '250'], ['सैलून', ''], ['फ़ेशियल', '1,200'], ['थ्रेडिंग', '50'], ['वैक्सिंग, फ़ुल आर्म्स', '300']];
const list = (title: string, items: [string, string][]) => [{ id: 'l1', title, items: items.map(([name, price]) => ({ name, price })) }];

export const FAKE_KITS: Record<'k1' | 'k2' | 'k3', Kit & { photoOw: number }> = {
  k1: {
    v: 1, name: 'Gulmohar Bakes', kind: 'food', lang: 'hinglish', colourAuto: false, signature: 'scallop', city: 'Pune', handle: '@gulmohar.bakes', wa: { number: '98765 43210', app: 'wa' },
    colour: colour([0.5, 0.15, 8], [0.958, 0.016, 20], [0.86, 0.065, 12], [0.255, 0.06, 8]), priceLists: list('Menu', K1_ITEMS), photoIds: ['p1', 'p2', 'p3'], photoOw: 2000,
  },
  k2: {
    v: 1, name: 'Neel Threads', kind: 'clothes', lang: 'en', colourAuto: false, signature: 'print', city: 'Jaipur', handle: '@neel.threads', wa: { number: '98290 12345', app: 'wa' },
    colour: colour([0.4, 0.14, 268], [0.957, 0.012, 255], [0.86, 0.05, 262], [0.25, 0.012, 60]), priceLists: list('Price list', K2_ITEMS), photoIds: ['p1', 'p2', 'p3'], photoOw: 960,
  },
  k3: {
    v: 1, name: 'मेहर स्टूडियो', kind: 'beauty', lang: 'hi', colourAuto: false, signature: 'cameo', city: 'लखनऊ', handle: '@mehr.studio', wa: { number: '94150 67890', app: 'wa' },
    colour: colour([0.47, 0.095, 122], [0.958, 0.018, 105], [0.87, 0.065, 108], [0.255, 0.045, 128]), priceLists: list('रेट कार्ड', K3_ITEMS), photoIds: ['p1', 'p2', 'p3'], photoOw: 2000,
  },
};

/** The long names of the DA's round 2 (MUST 6): 35 English characters, 41 Hindi characters. */
export const LONG_NAME = { en: 'Eggless Dark Chocolate Truffle Cake', hi: 'राजस्थानी दुल्हन मेहंदी दोनों हाथ और पैर' } as const;
