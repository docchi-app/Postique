// Real app (dev server) shots for the Personal side, at 390x812 (phone minus the 32 px status bar), @2x.
const { chromium } = require('playwright');
const OUT = process.argv[2];
const THUMB = 'data:image/jpeg;base64,' + require('fs').readFileSync(OUT + '/pcard-photo-dump.jpg').toString('base64');
const T = {
  en: { q: "Who's this for?", p: 'Personal', ps: 'Trips, friends, Reels', c: 'Creator', cs: 'Your shop or your page. Your name on every post.',
        today: 'Today · Saturday', tt: 'Your week, as a dump', ts: 'This week’s photos come first', go: 'Pick photos' },
  hi: { q: 'ये किसके लिए है?', p: 'पर्सनल', ps: 'ट्रिप, दोस्त, रील', c: 'क्रिएटर', cs: 'आपकी दुकान या पेज। हर पोस्ट पर आपका नाम।',
        today: 'आज · शनिवार', tt: 'आपका हफ़्ता, एक डंप में', ts: 'इस हफ़्ते की फ़ोटो पहले दिखेंगी', go: 'फ़ोटो चुनें' },
};
const CSS = `
.fr{margin:4px 16px 16px;padding:16px;border-radius:20px;background:var(--surface,#161618);border:1px solid #2a2a2e}
.fr-q{font:600 17px/22px var(--font,Geist);margin:0 0 12px 2px}
.fr-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fr-opt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:112px;padding:14px;border-radius:16px;background:#1c1c1f;border:1px solid #2a2a2e;text-align:left;color:#f5f5f5}
.fr-opt svg{margin-bottom:6px}
.fr-opt b{font:600 16px/20px inherit;font-family:inherit}
.fr-opt span{font-size:13px;line-height:17px;color:#a1a1a6}
.pt{display:flex;gap:14px;align-items:center;margin:12px 16px 4px;padding:12px;border-radius:20px;background:#161618;border:1px solid #2a2a2e}
.pt img{width:84px;height:105px;border-radius:12px;object-fit:cover;flex:none}
.pt .k{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:#d7ff3d}
.pt .k i{width:7px;height:7px;border-radius:50%;background:#d7ff3d}
.pt .t{font-size:17px;font-weight:600;line-height:22px;margin-top:4px}
.pt .s{font-size:13px;color:#a1a1a6;line-height:17px;margin-top:2px}
.pt .b{display:inline-flex;align-items:center;height:40px;padding:0 18px;border-radius:999px;background:#d7ff3d;color:#0b0b0c;font-weight:600;font-size:15px;margin-top:10px}
`;
const ICP = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f5f5f5" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
const ICC = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#d7ff3d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v0a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 12v8h14v-8"/><path d="M10 20v-5h4v5"/></svg>';
(async () => {
  const b = await chromium.launch();
  for (const lang of ['en', 'hi']) {
    const t = T[lang];
    for (const mode of ['home', 'home21', 'firstrun', 'today']) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const p = await ctx.newPage();
      await p.addInitScript((lang) => { localStorage.setItem('postique.lang', lang); }, lang);
      await p.goto('http://localhost:5173/Postique/'); await p.waitForTimeout(3500);
      await p.addStyleTag({ content: CSS + '*{animation:none!important;transition:none!important} nav.tabs{padding-bottom:20px;height:auto!important;background:#0b0b0c}' });
      if (mode === 'firstrun') await p.evaluate(({ t, ICP, ICC }) => {
        const h = document.querySelector('.hero'); const d = document.createElement('div'); d.className = 'fr';
        d.innerHTML = `<div class="fr-q">${t.q}</div><div class="fr-row"><button class="fr-opt">${ICP}<b>${t.p}</b><span>${t.ps}</span></button><button class="fr-opt" id="fr-c">${ICC}<b>${t.c}</b><span>${t.cs}</span></button></div>`;
        h.replaceWith(d);
      }, { t, ICP, ICC });
      if (mode === 'today') await p.evaluate(({ t, src }) => {
        const d = document.createElement('div'); d.className = 'pt';
        d.innerHTML = `<img src="${src}"><div><div class="k"><i></i>${t.today}</div><div class="t">${t.tt}</div><div class="s">${t.ts}</div><span class="b">${t.go}</span></div>`;
        document.querySelector('.split').after(d);
      }, { t, src: THUMB });
      if (mode !== 'home') await p.evaluate(() => { const c = document.querySelectorAll('.split button')[1]; c.innerHTML = c.innerHTML.replace(/13/, '21'); });
      await p.waitForTimeout(600);
      // no text line may straddle the nav top (a sliver of letter tops reads as garbage): push that line fully under the nav
      const dy = await p.evaluate(() => { const nav = document.querySelector('nav.tabs'); if (!nav) return 0; const top = nav.getBoundingClientRect().top; let hit = null, need = 0;
        for (const e of document.querySelectorAll('h1,h2,h3,p,span,b,div')) { if (nav.contains(e) || !e.textContent.trim() || [...e.children].some((c) => c.textContent.trim())) continue; const r = e.getBoundingClientRect(); if (r.top < top - 1 && r.bottom > top + 1 && top - r.top + 6 > need) { need = top - r.top + 6; hit = e; } }
        if (hit) { let t = hit; while (t.parentElement && t.parentElement.children.length === 1) t = t.parentElement; t.style.marginTop = (parseFloat(getComputedStyle(t).marginTop) + need) + 'px'; }
        return need; });
      if (dy) { await p.waitForTimeout(200); console.log(lang, mode, 'pushed under nav', Math.round(dy)); }
      await p.screenshot({ path: `${OUT}/personal-${mode}-${lang}.jpg`, type: 'jpeg', quality: 88 });
      if (mode === 'today') { const r = await p.locator('.pt .b').boundingBox(); console.log(lang, 'pick btn', JSON.stringify(r)); }
      if (mode === 'firstrun') { const r = await p.locator('#fr-c').boundingBox(); console.log(lang, 'creator btn', JSON.stringify(r)); }
      if (mode === 'home' && lang === 'en' && process.env.CARDS) {
        // Personal card art for the share-into sheet (Personal side)
        for (const nm of ['Photo dump', 'Photo dump reel', 'Trip']) {
          const card = p.locator('.grid .card', { has: p.locator('.card-name', { hasText: new RegExp('^' + nm + '$') }) }).first();
          await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
          await card.locator('.card-canvas').screenshot({ path: `${OUT}/pcard-${nm.toLowerCase().replace(/ /g, '-')}.png` });
        }
      }
      await ctx.close();
    }
  }
  await b.close();
})();
