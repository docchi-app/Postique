/** Test copy for the checker and the diff sheets (the words a shop would type), per job, in the kit's language. Builder B: cr-newin + cr-restock. Never shown to a person. */
import type { Kit } from './contract';

const hi = (k: Kit) => k.lang === 'hi';

export const newinCopy = (k: Kit): Record<string, string> =>
  hi(k)
    ? { label: 'नया डिज़ाइन · दिसंबर की दुल्हन बुकिंग खुली', name: 'राजस्थानी दुल्हन मेहंदी', price: '₹5,100 से', d1: 'हथेली से कोहनी तक, बारीक जाल वाला डिज़ाइन', d2: 'ऑर्गेनिक मेहंदी, कोई केमिकल नहीं', d3: 'घर आकर भी लगाते हैं, पूरे लखनऊ में', o1: 'व्हाट्सऐप करें', o1s: `${k.wa?.number ?? ''} पर तारीख़ और जगह भेजें`, o2: 'UPI या नकद', o2s: 'बुकिंग पर सिर्फ़ ₹1,000 एडवांस', o3: 'घर पर सेवा', o3s: 'गोमती नगर, हज़रतगंज, अलीगंज' }
    : k.kind === 'food'
      ? { label: 'New in · December · Christmas special', name: 'Dark Chocolate Truffle Cake', price: '₹1,100 / kg', d1: '70% dark chocolate ganache, eggless sponge', d2: 'Half kg bhi milega, ₹600', d3: 'Order ek din pehle, fresh bake', o1: 'WhatsApp karo', o1s: `${k.wa?.number ?? ''}, photo bhejo ya naam likho`, o2: 'UPI ya cash on delivery', o2s: 'Advance sirf custom cakes pe', o3: 'Pune mein delivery', o3s: 'Kothrud, Baner, Aundh, Viman Nagar' }
      : // another kind of shop: neutral steps (no city, no bakery words); only the phone is the kit's
        { label: 'New in · December · Christmas special', name: 'Indigo Bandhani Dupatta', price: '₹1,450', d1: 'Hand-tied bandhani on soft mul cotton', d2: 'Two colours, one-of-a-kind dye lots', d3: 'Made in small batches', o1: 'WhatsApp us', o1s: `${k.wa?.number ?? ''}, send the design name`, o2: 'UPI or bank transfer', o2s: 'Pay once the order is confirmed', o3: 'Delivery', o3s: 'Tracking link on WhatsApp' };

export const restockCopy = (k: Kit): Record<string, string> =>
  hi(k)
    ? { word: 'सिर्फ़ 3 बचे', sub: 'सिर्फ़ 3 तारीख़ें बचीं, जल्दी बुक करें', name: 'दिसंबर की दुल्हन बुकिंग', price: '₹5,100 से' }
    : k.kind === 'food'
      ? { word: 'BACK', sub: 'Wapas aa gaye. Jaldi order karo!', name: 'Fudge Brownies', price: '₹380 box of 4' }
      : { word: '3 LEFT', sub: 'Last three. Order before they go', name: 'Indigo Bandhani Dupatta', price: '₹1,450' };
