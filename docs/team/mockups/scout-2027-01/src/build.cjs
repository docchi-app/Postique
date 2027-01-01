// Scout 2027-01 mockups. Run: node build.cjs [id ...]  -> ../<id>.png (slides side by side, one third of full size; DPR=3 gives 1080 px a slide). Units: 360x450 a slide.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const S = path.resolve(__dirname, '../../../../../public/samples/full');
const all = fs.readdirSync(S).filter((f) => f.endsWith('.jpg'));
const uri = (n) => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(S, all.find((f) => f.startsWith(n + '.')))).toString('base64');
const used = new Set();
// photo: pos = object-position, zoom scales about that point
const ph = (n, x, y, w, h, o = {}) => (used.add(n), `<div class="ph" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${o.css || ''}"><i style="background-image:var(--${n});background-position:${o.pos || '50% 50%'};transform:scale(${o.zoom || 1});transform-origin:${o.at || o.pos || '50% 50%'};filter:${o.f || 'none'}"></i></div>`);
const print = (n, x, y, w, h, o = {}) => { const b = o.b ?? 6, foot = o.word ? 24 : b; return `<div class="print" style="left:${x}px;top:${y}px;width:${w + 2 * b}px;height:${h + b + foot}px;transform:rotate(${o.r || 0}deg)">${ph(n, b, b, w, h, o)}${o.word ? `<b class="hand" style="top:${h + b + 1}px;width:${w + 2 * b}px">${o.word}</b>` : ''}</div>`; };
const tx = (t, x, y, size, o = {}) => `<div class="tx ${o.c || 'serif'}" style="left:${x}px;top:${y}px;width:${o.w || 320}px;font-size:${size}px;color:${o.col || '#fff'};text-align:${o.al || 'left'};${o.css || ''}">${t}</div>`;
const shade = (css) => `<div class="ph" style="inset:0;background:${css}"></div>`;
const full = (n, o) => ph(n, 0, 0, 360, 450, o);
const low = shade('linear-gradient(transparent 62%,rgba(0,0,0,.5))');
const D = {};

// 1 One leads to another
{ const c = [['road-trip-feet', { pos: '48% 50%' }], ['himachal-road', { pos: '62% 50%' }], ['maggi-hills', { pos: '45% 50%' }], ['lake-gold', { pos: '55% 50%' }], ['friends-sunset-backs', { pos: '50% 50%' }]];
  const at = [[205, 258, 4, 112], [22, 24, -4, 100], [196, 20, 3, 128], [22, 286, -3, 102], [10, 8, -3, 70]], word = ['and then', '', '', '', 'and again?'];
  D['one-leads-to-another'] = c.map(([n, o], i) => { const [m, p] = c[(i + 1) % c.length]; return full(n, o) + print(m, at[i][0], at[i][1], at[i][3], at[i][3] * 1.25, { ...p, r: at[i][2], word: word[i] }); }); }

// 2 Open one
{ const c = [['selfie-shout', '28% 50%', '40% 50%'], ['road-trip-feet', '60% 50%', '45% 50%'], ['friends-three', '36% 50%', '50% 50%'], ['shore-blanket', '44% 50%', '42% 50%'], ['friends-sunset-backs', '44% 50%', '50% 50%']];
  const row = (open) => { let x = 0, s = ''; c.forEach(([n, shut, wide], i) => { const w = open < 0 ? 69.6 : i === open ? 248 : 25; s += ph(n, x, 0, w, 450, { pos: i === open || open < 0 ? (i === open ? wide : shut) : shut }); x += w + 3; }); return s; };
  D['open-one'] = [-1, 0, 1, 2, 3, 4].map((o) => `<div class="pg" style="background:#fff">${row(o)}</div>` + (o < 0 ? tx('open one', 145, 408, 20, { w: 69, al: 'center' }) : o === 4 ? low + tx('that’s all of us', 128, 400, 36) : '')); }

// 3 She took these
{ const her = (x, y, w) => print('call-her-laugh', x, y, w, w * 1.25, { pos: '46% 40%', b: Math.max(3, w * .035), f: 'grayscale(1)' });
  D['she-took-these'] = [full('walk-park', { pos: '50% 50%' }) + low + her(292, 22, 44) + tx('mummy took these', 18, 404, 30),
    full('walk-rocks') + her(20, 22, 72), full('walk-school', { pos: '50% 60%' }) + her(20, 22, 108), full('walk-sea', { pos: '50% 70%' }) + her(20, 20, 140),
    full('call-her-laugh', { pos: '46% 50%', f: 'sepia(.22) saturate(1.45) contrast(1.05)' }) + shade('linear-gradient(rgba(255,255,255,.72) 14%,transparent 32%)') + tx('the only one<br>of her', 20, 20, 34, { col: '#2A2420' })]; }

// 4 The cloth is the page
D['cloth-is-the-page'] = [full('saree-wind', { zoom: 2.5, at: '92% 42%', pos: '92% 42%' }) + print('saree-wind', 30, 218, 148, 184, { pos: '22% 50%', r: -2 }), full('saree-wind', { pos: '24% 50%' }),
  full('saree-back', { zoom: 2.6, at: '52% 78%' }) + print('saree-back', 178, 30, 148, 184, { r: 2 }), full('saree-back'),
  `<div class="pg" style="background:#FBF7F0"></div>` + ph('saree-wind', 0, 0, 178, 360, { pos: '24% 50%' }) + ph('saree-back', 182, 0, 178, 360, { pos: '45% 50%' }) + tx('₹2,400', 16, 372, 30, { col: '#2A1712' }) + tx('₹1,850', 198, 372, 30, { col: '#2A1712' }) + tx('message to order', 16, 413, 15, { col: '#2A1712', c: 'sans' })];

const R = [[217, 306, 14], [20, 24], [180, 262, 50], [297, 407, 19]];
// 5 That dot is me
{ const ring = (x, y, r) => `<svg class="ph" style="inset:0;width:360px;height:450px" viewBox="0 0 360 450"><path d="M${x - r} ${y + 2}C${x - r} ${y - r * 1.25} ${x + r * 1.1} ${y - r * 1.2} ${x + r} ${y + 1}C${x + r * .9} ${y + r * 1.3} ${x - r * 1.1} ${y + r * 1.15} ${x - r * .86} ${y - r * .45}" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg>`;
  D.ring = ring; D['that-dot-is-me'] = [full('shore-walk') + ring(...R[0]) + tx('that dot is me', ...R[1], 30), full('delhi-lane') + ring(...R[2]), full('gokarna-coast', { pos: '60% 50%' }) + ring(150, 405, 20).replace('#fff', '#1B3550') + tx('I was here', 20, 24, 30, { col: '#1B3550' })]; delete D.ring; }

// 6 Dawn to dusk
{ const c = [['sunrise-road', '50% 50%', '#8D97AC', '5:58'], ['kulhad-chai', '50% 60%', '#D9C7A8', ''], ['jaipur-gate', '50% 50%', '#F0DCC6', '12:20'], ['goa-beach-wide', '40% 50%', '#DDA477', ''], ['mumbai-seaface', '50% 50%', '#3A3450', '6:41']], n = 5;
  const y = (X) => 372 - 300 * Math.sin(Math.PI * X / (360 * n));
  D['dawn-to-dusk'] = c.map(([p, pos, bg, t], i) => { let d = ''; for (let k = 0; k <= 360; k += 10) d += (k ? 'L' : 'M') + k + ' ' + y(i * 360 + k).toFixed(1); const sy = y(i * 360 + 180);
    return `<div class="pg" style="background:linear-gradient(90deg,${i ? mix(c[i - 1][2], bg) : bg},${bg} 50%,${i < 4 ? mix(bg, c[i + 1][2]) : bg})"></div>` + ph(p, 22, 22, 316, 406, { pos }) + `<svg class="ph" style="inset:0;width:360px;height:450px"><path d="${d}" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="180" cy="${sy}" r="8" fill="#fff"/></svg>` + (t ? tx(t, i === 2 ? 156 : 198, sy + (i === 0 ? 10 : i === 2 ? -44 : -44), 30) : ''); }); }
function mix(a, b) { const h = (s) => [1, 3, 5].map((i) => parseInt(s.substr(i, 2), 16)); const A = h(a), B = h(b); return `rgb(${A.map((v, i) => (v + B[i]) >> 1)})`; }

// 7 Colour, slowly (Holi)
{ const c = [['selfie-wave', '52% 50%'], ['selfie-pout', '45% 50%'], ['saree-wind', '24% 50%'], ['haldi-palms', '50% 50%'], ['holi-colour', '50% 50%']];
  D['colour-slowly'] = c.map(([n, pos], i) => { const m = [38, 28, 18, 8, 0][i], f = `saturate(${[0, .15, .35, .65, 1.15][i]})`, foot = i === 0 ? 20 : 0; return '<div class="pg" style="background:#fff"></div>' + ph(n, m, m, 360 - 2 * m, 450 - 2 * m - foot, { pos, f }) + (i === 0 ? tx('8 am, still clean', 38, 399, 26, { col: '#16130F' }) : i === 4 ? low + tx('oh well', 18, 400, 32) : ''); }); }

// V1 P.S.
{ const dk = shade('linear-gradient(transparent 45%,rgba(0,0,0,.72) 82%)'), up = shade('linear-gradient(rgba(0,0,0,.5),transparent 42%)'); const ps = (p, l, x, y, s, o) => tx(p, x, y, s, { ...o, css: 'font-style:italic;line-height:.9' }) + tx(l, x + 2, y + s * .98, 27, { ...o, css: 'font-style:italic;line-height:1.1' });
  D['ps'] = [full('hands-walk', { pos: '50% 60%' }) + dk + ps('P.S.', 'you still have my hoodie', 20, 322, 84), full('kulhad-chai', { pos: '50% 70%' }) + up + ps('P.P.S.', 'your chai is better than mine', 20, 24, 62),
    full('shore-picnic', { pos: '50% 70%' }), full('train-red-shoes', { pos: '50% 60%' }) + dk + ps('P.P.P.S.', 'I’d take the slow train again', 20, 356, 46), full('vintage-then', { pos: '50% 50%' }) + shade('linear-gradient(rgba(0,0,0,.35),transparent 40%)') + ps('P.P.P.P.S.', 'I love you. that was the letter.', 20, 26, 50)]; }

// V2 You, by me
{ const pair = (a, b, w) => '<div class="pg" style="background:#fff"></div>' + ph(a[0], 0, 0, w - 2, 450, a[1]) + ph(b[0], w + 2, 0, 358 - w, 450, b[1]);
  D['you-by-me'] = [pair(['dupatta-turned', { pos: '50% 50%' }], ['walk-go', { pos: '52% 50%' }], 180) + shade('linear-gradient(transparent 76%,rgba(0,0,0,.45))') + tx('you, by me', 12, 410, 26, { w: 166 }) + tx('me, by you', 194, 410, 26, { w: 160 }),
    pair(['shore-hug', { pos: '30% 50%' }], ['walk-rocks', { pos: '74% 50%', zoom: 1.5, at: '78% 38%' }], 222), pair(['call-her-look', { pos: '45% 50%' }], ['walk-sea', { pos: '90% 50%', zoom: 1.6, at: '94% 30%' }], 140), '<div class="pg" style="background:#fff"></div>' + ph('shore-hands', 0, 0, 360, 376, { pos: '78% 50%' }) + tx('us, by a stranger', 18, 393, 34, { col: '#16130F' })]; }

// V3 Not about you
D['not-about-you'] = [full('cafe-window', { pos: '52% 50%' }) + tx('this is not about you', 20, 24, 34, { col: '#3A2A1C' }), full('train-rain-table', { pos: '50% 70%' }), full('sand-feet', { pos: '50% 50%' }), full('chai-hand', { pos: '50% 50%' }), full('friends-dhaba') + low + tx('okay. one of them is.', 20, 398, 34)];

// V4 Just us two (friends)
D['just-us-two'] = [full('friends-two-now', { pos: '50% 50%' }) + shade('linear-gradient(rgba(20,40,50,.45),transparent 30%)') + tx('just us two', 20, 22, 36), '<div class="pg" style="background:#fff"></div>' + ph('friends-three', 0, 0, 360, 223) + ph('shore-hug', 0, 227, 360, 223, { pos: '50% 35%' }),
  '<div class="pg" style="background:#fff"></div>' + ph('selfie-pout', 0, 0, 200, 268, { pos: '45% 50%' }) + ph('friends-roadtrip', 204, 0, 156, 268, { pos: '60% 75%' }) + ph('shore-blanket', 0, 272, 156, 178, { pos: '48% 50%' }) + ph('friends-sunset-backs', 160, 272, 200, 178),
  full('selfie-best', { pos: '45% 50%' }) + shade('linear-gradient(transparent 60%,rgba(0,0,0,.72))') + tx('okay, all of us', 18, 400, 34)];

module.exports = D;
(async () => {
  const want = process.argv.slice(2), b = await chromium.launch(), pg = await b.newPage({ deviceScaleFactor: +process.env.DPR || 1 });
  const vars = [...used].map((n) => `--${n}:url(${uri(n)})`).join(';');
  for (const [id, sl] of Object.entries(D)) { if (want.length && !want.includes(id)) continue;
    await pg.setViewportSize({ width: sl.length * 368 - 8, height: 450 });
    await pg.setContent(`<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@500&family=Caveat:wght@500&display=swap" rel="stylesheet"><style>:root{${vars}}*{box-sizing:border-box;margin:0}body{display:flex;gap:8px;background:#77736d}.s{position:relative;width:360px;height:450px;overflow:hidden;flex:none}.pg,.ph,.print,.tx,.hand{position:absolute}.pg{inset:0}.ph{overflow:hidden}.ph i{position:absolute;inset:0;background-size:cover}.print{background:#fdfcf9;box-shadow:0 1px 2px rgba(0,0,0,.3),0 9px 22px rgba(0,0,0,.34)}.serif{font-family:'Instrument Serif'}.sans{font-family:'Inter Tight';font-weight:500}.tx{line-height:1.08;letter-spacing:-.01em}.hand{font:500 20px/22px Caveat;text-align:center;color:#26221d;left:0}</style>${sl.map((h) => `<div class="s">${h}</div>`).join('')}`, { waitUntil: 'networkidle' });
    await pg.evaluate(() => document.fonts.ready); const ok = await pg.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family).join());
    await pg.screenshot({ path: path.resolve(__dirname, '..', id + '.png') }); console.log(id, sl.length, ok); }
  await b.close(); })();
