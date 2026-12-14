/** Applies a 4×5 colour matrix (see filterMatrix in photo.ts) to RGBA pixels in place. Shared by applyFilter (saving) and the preview's worker. */
export function applyMatrix(px: Uint8ClampedArray, m: number[]) {
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    px[i] = m[0] * r + m[1] * g + m[2] * b + m[4];
    px[i + 1] = m[5] * r + m[6] * g + m[7] * b + m[9];
    px[i + 2] = m[10] * r + m[11] * g + m[12] * b + m[14];
  }
}
