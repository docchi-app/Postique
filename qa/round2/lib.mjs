/* Round 2 review: helpers. */
/** Bigger text like Android's text size setting: every px font-size in the style sheets times `z`, before the first draw that uses it. */
export const zoomText = (page, z) => page.addInitScript((z) => {
  const done = new WeakSet();
  const walk = (rules) => { for (const r of rules) { if (r.style && !done.has(r)) { done.add(r); const f = r.style.fontSize; if (/px$/.test(f)) r.style.fontSize = parseFloat(f) * z + 'px'; } if (r.cssRules) walk(r.cssRules); } };
  const go = () => { for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { /* another origin */ } } };
  new MutationObserver(go).observe(document, { childList: true, subtree: true });
}, z);
/** Real touch through CDP. */
export async function finger(page) {
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const press = async (x, y, ms = 40) => { await touch('touchStart', [[x, y]]); await page.waitForTimeout(ms); await touch('touchEnd', []); };
  const tap = async (loc) => { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); await press(b.x + b.width / 2, b.y + b.height / 2); };
  const drag = async (x, y, dx, dy, steps = 8) => { await touch('touchStart', [[x, y]]); for (let i = 1; i <= steps; i++) { await touch('touchMove', [[x + (dx * i) / steps, y + (dy * i) / steps]]); await page.waitForTimeout(16); } await touch('touchEnd', []); };
  return { cdp, press, tap, drag };
}
