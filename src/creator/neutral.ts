import type { FrameId, Kit, KitColour, KitKind } from './contract';

/** Palette per kind when there are no photos to take a colour from (also the fallback for an all-beige food shop). Warm and calm; A refines. */
export const KIND_COLOUR: Record<KitKind, KitColour> = {
  food: { seed: '#B5506B', tint: '#FBEAEE', mid: '#F1C3CE', deep: '#5A1F31', bold: '#A8365A', ink: '#1B1714', paper: '#FBF6EE' },
  clothes: { seed: '#3B4A8C', tint: '#E9ECF7', mid: '#BDC6E8', deep: '#26272B', bold: '#2F3F86', ink: '#1B1714', paper: '#FBF6EE' },
  beauty: { seed: '#4F7A57', tint: '#E7F1E8', mid: '#BDD9C2', deep: '#1E3A25', bold: '#3F6C4A', ink: '#1B1714', paper: '#FBF6EE' },
  jewellery: { seed: '#9A6B1E', tint: '#F6EEDC', mid: '#E6CF98', deep: '#3A2A0C', bold: '#8A5E16', ink: '#1B1714', paper: '#FBF6EE' },
  creator: { seed: '#6B4AA3', tint: '#EEE9F7', mid: '#CFC2E8', deep: '#2A1D44', bold: '#5E3F98', ink: '#1B1714', paper: '#FBF6EE' },
  other: { seed: '#6F6A63', tint: '#F1EFEB', mid: '#D8D3CB', deep: '#2B2825', bold: '#55504A', ink: '#1B1714', paper: '#FBF6EE' },
};

/** The frame each kind opens on (the shop's "signature"; kits.md: K1 bakery scallop, K2 boutique print, K3 mehendi cameo). */
export const KIND_SIGNATURE: Record<KitKind, FrameId> = { food: 'scallop', clothes: 'print', beauty: 'cameo', jewellery: 'print', creator: 'print', other: 'print' };

/** The kit a draft draws with when the real one is missing (deleted, or not loaded yet): plain, no crash (B0 seam 5). */
export const NEUTRAL_KIT: Kit = {
  v: 1,
  // No name: with no shop kit (never made, or deleted) a Creator post draws no wordmark and no signature mark, never an invented "Your shop".
  name: '',
  kind: 'other',
  lang: 'en',
  colour: KIND_COLOUR.other,
  colourAuto: false,
  signature: 'print',
  priceLists: [],
  photoIds: [],
};
