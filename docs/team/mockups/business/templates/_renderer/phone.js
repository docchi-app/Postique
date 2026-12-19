const { chromium } = require('playwright'); const path = require('path');
const E = '../';
const K1 = { avBg: '#a8325a', avTxt: 'G', handle: 'gulmohar.bakes', name: 'Gulmohar Bakes' };
const K2 = { avBg: '#2e3a8f', avTxt: 'N', handle: 'neel.threads', name: 'Neel Threads' };
const K3 = { avBg: '#55702f', avTxt: 'म', handle: 'mehr.studio', name: 'मेहर स्टूडियो' };
const C1 = { avBg: '#b77a8c', avTxt: 'R', handle: 'riya.wears', name: 'Riya' };
const J = [
  ['newin-k1-feed', { ...K1, kind: 'feed', img: E + 'elegant/newin-k1-s1.jpg', slides: 5, likes: 214, comments: 18, caption: 'Naya aaya: Dark Chocolate Truffle Cake, ₹1,100/kg. Eggless. Order ek din pehle on WhatsApp 98765 43210 🎂' }],
  ['reel-k1-reels', { ...K1, kind: 'reel', img: E + 'reels/keys-product-reel-k1/00000__f0-hook.jpg', caption: 'Brown butter cookies, fresh daily. Box of 6, ₹450. DM COOKIE to order', music: 'Chai Break · Postique beats' }],
  ['prices-k2-feed', { ...K2, kind: 'feed', img: E + 'elegant/prices-k2.jpg', slides: 1, likes: 96, comments: 7, caption: 'Winter edit price list. Hand-tied and block-printed in Jaipur. Message us on WhatsApp to order.' }],
  ['offer-k3-status', { ...K3, kind: 'status', img: E + 'elegant/offer-k3-story.jpg', at: 1 }],
  ['love-k2-feed', { ...K2, kind: 'feed', img: E + 'elegant/love-k2-s1.jpg', slides: 3, likes: 152, comments: 11, caption: 'Kind words from you all this week 💙 Thank you for every order.' }],
  ['restock-k1-status', { ...K1, kind: 'status', img: E + 'elegant/restock-k1-story.jpg', at: 0 }],
  ['ba-k3-feed', { ...K3, kind: 'feed', img: E + 'elegant/ba-k3-s1.jpg', slides: 2, likes: 331, comments: 24, caption: 'लगाते ही और 2 दिन बाद। दुल्हन मेहंदी ₹5,100 से। बुकिंग के लिए व्हाट्सऐप करें 94150 67890' }],
  ['fest-k2-status', { ...K2, kind: 'status', img: E + 'status/fest-k2-status.jpg', at: 2 }],
  ['collab-c1-reels', { ...C1, kind: 'reel', img: E + 'reels/keys-product-reel-c1-collab/00000__f0-hook.jpg', caption: 'Ad · @neel.threads (free gift). This bandhani mul dupatta is so soft 💙 code RIYA10', music: 'Desi Swag · Postique beats' }],
  ['collab-c1-feed', { ...C1, kind: 'feed', img: E + 'collab/newin-c1-s1.jpg', slides: 5, likes: 612, comments: 41, caption: 'Ad · @neel.threads (free gift). New in my wardrobe: their bandhani mul dupatta 💙' }],
];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await p.goto('file://' + path.resolve(__dirname, 'phone.html')); await p.evaluate(() => document.fonts.ready);
  for (const [n, o] of J) { await p.evaluate((o) => window.phone(o), o); await p.locator('#p').screenshot({ path: path.join(__dirname, '..', 'phone', n + '.jpg'), type: 'jpeg', quality: 88 }); console.log('ok', n); }
  await b.close();
})();
