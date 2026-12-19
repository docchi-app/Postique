/** Test copy for the checker and the diff sheets (the words a shop would type), per job, in the kit's language. Builder B: cr-newin + cr-restock. Never shown to a person. */
import type { Kit } from './contract';

const hi = (k: Kit) => k.lang === 'hi';

export const newinCopy = (k: Kit): Record<string, string> =>
  hi(k)
    ? { name: 'राजस्थानी दुल्हन मेहंदी', price: '₹5,100 से', d1: 'हथेली से कोहनी तक, बारीक जाल वाला डिज़ाइन', d2: 'ऑर्गेनिक मेहंदी, कोई केमिकल नहीं', d3: 'घर आकर भी लगाते हैं, पूरे लखनऊ में', o1: `व्हाट्सऐप करें\n${k.wa?.number ?? ''} पर तारीख़ और जगह भेजें`, o2: 'UPI या नकद\nबुकिंग पर सिर्फ़ ₹1,000 एडवांस', o3: 'घर पर सेवा\nगोमती नगर, हज़रतगंज, अलीगंज' }
    : { name: k.kind === 'food' ? 'Dark Chocolate Truffle Cake' : 'Indigo Bandhani Dupatta', price: k.kind === 'food' ? '₹1,100 / kg' : '₹1,450', d1: '70% dark chocolate ganache, eggless sponge', d2: 'Half kg bhi milega, ₹600', d3: 'Order ek din pehle, fresh bake', o1: `WhatsApp karo\n${k.wa?.number ?? ''}, photo bhejo ya naam likho`, o2: 'UPI ya cash on delivery\nAdvance sirf custom cakes pe', o3: 'Pune mein delivery\nKothrud, Baner, Aundh, Viman Nagar' };

export const restockCopy = (k: Kit): Record<string, string> =>
  hi(k)
    ? { word: 'सिर्फ़ 3 बचे', sub: 'सिर्फ़ 3 तारीख़ें बचीं, जल्दी बुक करें', name: 'दिसंबर की दुल्हन बुकिंग', price: '₹5,100 से' }
    : k.kind === 'food'
      ? { word: 'BACK', sub: 'Wapas aa gaye. Jaldi order karo!', name: 'Fudge Brownies', price: '₹380 box of 4' }
      : { word: '3 LEFT', sub: 'Last three. Order before they go', name: 'Indigo Bandhani Dupatta', price: '₹1,450' };
