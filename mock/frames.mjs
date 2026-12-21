// Reel frames for Product Reel mockups: HTML at 1080x1920 (hook / mid / end), rendered with Playwright.
const IMG = (n) => `http://localhost:5173/samples/full/${n}`;
const P = { cake: 'cake-candles.dc1616.jpg', bir: 'biryani.66f779.jpg', chaat: 'chaat.f3d2e7.jpg', mith: 'mithai.254583.jpg', bang: 'bangles-hands.15f17f.jpg', chai: 'kulhad-chai.8d6dc6.jpg' };
export const COPY = {
  en: { one: { name: 'Eggless Cake', price: '₹1,200 / kg', w: ['Eggless', 'Fresh daily', 'Made to order'], cta: 'Order on WhatsApp · 98xxx xxxxx' },
        many: { head: 'This week', items: [['Chocolate cake', '₹1,200'], ['Biryani box', '₹320'], ['Mithai box', '₹450'], ['Chaat kit', '₹180']], from: 'from ₹180', cta: 'Order on WhatsApp · 98xxx xxxxx', cnt: (n, i) => `${i} of ${n}` } },
  hi: { one: { name: 'बिना अंडे का केक', price: '₹1,200 / किलो', w: ['बिना अंडे', 'रोज़ ताज़ा', 'ऑर्डर पर बनता है'], cta: 'WhatsApp पर ऑर्डर करें · 98xxx xxxxx' },
        many: { head: 'इस हफ़्ते', items: [['चॉकलेट केक', '₹1,200'], ['बिरयानी बॉक्स', '₹320'], ['मिठाई बॉक्स', '₹450'], ['चाट किट', '₹180']], from: '₹180 से', cta: 'WhatsApp पर ऑर्डर करें · 98xxx xxxxx', cnt: (n, i) => `${i} / ${n}` } },
};
const css = (hi) => `
*{box-sizing:border-box;margin:0}
body{width:1080px;height:1920px;position:relative;overflow:hidden;background:#f3eee4;color:#1b1a17;font-family:${hi ? "'Mukta'" : "'Inter Tight'"},sans-serif}
.disp{font-family:${hi ? "'Tiro Devanagari Hindi'" : "'Instrument Serif'"},serif;font-weight:400}
.arch{position:absolute;left:120px;top:260px;width:840px;height:1140px;border-radius:420px 420px 0 0;overflow:hidden;background:#ddd}
.arch img,.full img{width:100%;height:100%;object-fit:cover;display:block}
.shade{position:absolute;left:0;right:0;bottom:0;height:420px;background:linear-gradient(transparent,rgba(27,26,23,.62))}
.name{position:absolute;left:150px;right:150px;bottom:90px;color:#fff;font-size:${hi ? 112 : 130}px;line-height:1.02;text-shadow:0 2px 20px rgba(0,0,0,.35)}
.pill{position:absolute;left:auto;right:140px;top:1350px;white-space:nowrap;background:#c8553d;color:#fff;border-radius:60px;padding:22px 52px;font-size:68px;font-weight:700;box-shadow:0 8px 30px rgba(0,0,0,.25)}
.mini{position:absolute;left:0;right:0;top:130px;text-align:center;font-size:44px;letter-spacing:.14em;text-transform:uppercase;color:#6d675c;font-weight:600}
.word{position:absolute;left:0;right:0;top:1500px;text-align:center;font-size:${hi ? 96 : 110}px}
.cta{position:absolute;left:60px;right:140px;top:1440px;text-align:center;font-size:56px;font-weight:600;color:#1b1a17}
.full{position:absolute;inset:0}
.dots{position:absolute;left:0;right:0;top:1440px;text-align:center;font-size:44px;color:#fff;letter-spacing:.1em}
.card{position:absolute;left:120px;width:840px;border-radius:44px;background:#fff;box-shadow:0 14px 50px rgba(27,26,23,.18);overflow:hidden}
.grid4{position:absolute;left:120px;top:250px;width:840px;display:grid;grid-template-columns:1fr 1fr;gap:36px}
.grid4 .a{height:400px;border-radius:200px 200px 24px 24px;overflow:hidden;position:relative}
.grid4 img{width:100%;height:100%;object-fit:cover}
.grid4 .p{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);background:#c8553d;color:#fff;border-radius:40px;padding:10px 32px;font-size:48px;font-weight:700;white-space:nowrap}
.h1{position:absolute;left:0;right:0;top:1130px;text-align:center;font-size:${hi ? 110 : 128}px;line-height:1.1}
.sub{position:absolute;left:0;right:0;top:1290px;text-align:center;font-size:56px;color:#6d675c;font-weight:600}
`;
const wrap = (hi, body) => `<!doctype html><meta charset=utf-8><link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=Instrument+Serif&family=Tiro+Devanagari+Hindi&family=Mukta:wght@500;600;700&display=swap" rel=stylesheet><style>${css(hi)}</style><body>${body}</body>`;
export function oneFrames(lang) {
  const hi = lang === 'hi', c = COPY[lang].one;
  const hook = `<div class=arch><img src="${IMG(P.cake)}"><div class=shade></div><div class="name disp">${c.name}</div></div><div class=pill>${c.price}</div>`;
  return [
    wrap(hi, hook),
    wrap(hi, `<div class=full><img src="${IMG(P.cake)}" style="transform:scale(1.35)"></div><div class=shade style="height:640px"></div><div class="word disp" style="color:#fff;top:1320px">${c.w[0]}</div><div class=pill style="top:200px;right:100px">${c.price}</div>`),
    wrap(hi, hook.replace(/<div class=pill>.*?<\/div>/, '') + `<div class=cta style="top:1425px;left:60px;right:60px;font-size:48px">${c.cta}</div>`),
  ];
}
export function manyFrames(lang) {
  const hi = lang === 'hi', c = COPY[lang].many;
  const g = c.items.map(([n, p], i) => `<div class=a><img src="${IMG([P.cake, P.bir, P.mith, P.chaat][i])}"><div class=p>${p}</div></div>`).join('');
  const hook = `<div class=mini>${c.head}</div><div class=grid4>${g}</div><div class="h1 disp">${hi ? '4 चीज़ें' : '4 treats'}</div><div class=sub>${c.from}</div>`;
  const [n, p] = c.items[1];
  return [
    wrap(hi, hook),
    wrap(hi, `<div class=full><img src="${IMG(P.bir)}"></div><div class=shade style="height:700px"></div><div class="name disp" style="bottom:600px;right:150px">${n}</div><div class=pill style="top:auto;bottom:470px;left:150px;right:auto">${p}</div><div class=dots>${c.cnt(4, 2)}</div>`),
    wrap(hi, hook.replace(`<div class=sub>${c.from}</div>`, `<div class=sub style="display:none">${c.from}</div>`) + `<div class=cta style="top:1400px;left:60px;right:60px;font-size:52px">${c.cta}</div>`),
  ];
}
