/** The photo rule: a photo shows big once. A repeat is only a small print, a blurred ground, or a black and white print. */
export type PhotoSpot = { small: boolean };
export type Shown = { /** Index into the spots: whose photo to draw. */ from: number; blur: boolean };

/**
 * What each spot shows. `ids[i]` names the photo in spot i (the same name = the same photo). A photo's first big spot keeps it sharp;
 * every other big spot shows it blurred (in a white print: black and white, see parts.ts). Small spots may repeat. Which photo goes to which spot is not changed here.
 */
export function showOnce(spots: readonly PhotoSpot[], ids: readonly unknown[]): Shown[] {
  const big = new Set<unknown>();
  return spots.map((s, i) => {
    const id = ids[i];
    if (s.small || id === undefined || id === null) return { from: i, blur: false };
    if (big.has(id)) return { from: i, blur: true };
    big.add(id);
    return { from: i, blur: false };
  });
}
