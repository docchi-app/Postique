// slot lists per kit and template; fx/fy = focus %; hr = source >= 1600 px (Unsplash originals), the only photos allowed full bleed
const PHOTOS = {
  k1: {
    newin: [{ n: 'k1-cake2', fy: 58, hr: 1 }],
    reel: [{ n: 'k1-cookies', fx: 50, fy: 55, hr: 1 }],           // ONE product shot; the Reel reframes it (wide, mid, close)
    prices: [{ n: 'k1-plate' }],
    offer: [{ n: 'k1-cake2', fy: 60, hr: 1 }, { n: 'k1-cookies', hr: 1 }, { n: 'k1-brownies', fy: 45, hr: 1 }],
    love: [{ n: 'k1-cookies', hr: 1 }],
    restock: [{ n: 'k1-brownies', fx: 50, fy: 40, hr: 1 }],
    fest: [{ n: 'k1-plum' }],
  },
  k2: { // Wikimedia 960 px sources: no hi-res bandhani exists on Unsplash, so K2 never goes full bleed (matted layouts)
    newin: [{ n: 'k2-indigo', fx: 45 }],
    reel: [{ n: 'k2-drape', fy: 45 }],
    prices: [{ n: 'k2-shop', fy: 55 }],
    offer: [{ n: 'k2-drape', fy: 40 }, { n: 'k2-indigo' }, { n: 'k2-redblue' }],
    love: [{ n: 'k2-indigo' }],
    restock: [{ n: 'k2-indigo', fx: 40 }],
    fest: [{ n: 'k2-redblue', fy: 40 }],
  },
  k3: {
    newin: [{ n: 'k3-hands', fx: 50, fy: 55, hr: 1 }],
    reel: [{ n: 'k3-bridal', fx: 50, fy: 45, hr: 1 }],
    prices: [{ n: 'k3-hand4', fy: 50 }],
    offer: [{ n: 'k3-hand1' }, { n: 'k3-hand4' }, { n: 'k3-hand3' }],
    love: [{ n: 'k3-hand1' }],
    restock: [{ n: 'k3-bridal', fx: 50, fy: 42, hr: 1 }],
    ba: [{ n: 'k3-paste', fx: 55, fy: 45, hr: 1 }, { n: 'k3-stain', fx: 55, fy: 45, hr: 1 }],  // MOCK pair: "after" is the same photo recoloured (prep2.py)
    fest: [{ n: 'k3-hand4' }],
  },
};
PHOTOS.c1 = { newin: [{ n: 'k2-drape', fy: 45 }], reel: [{ n: 'k2-drape', fy: 45 }] };
window.PHOTOS = PHOTOS;
