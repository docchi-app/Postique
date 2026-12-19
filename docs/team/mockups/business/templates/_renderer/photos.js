// slot lists per kit and template; fx/fy = focus %
const PHOTOS = {
  k1: {
    newin: [{ n: 'k1-cake', fx: 50 }],
    reel: [{ n: 'k1-stack' }, { n: 'k1-pista' }, { n: 'k1-bueno' }, { n: 'k1-earlgrey' }],
    prices: [{ n: 'k1-plate' }],
    offer: [{ n: 'k1-plum' }, { n: 'k1-cake' }, { n: 'k1-stack' }],
    love: [{ n: 'k1-stack' }],
    restock: [{ n: 'k1-brownie', fx: 45 }],
    ba: [{ n: 'k1-dough' }, { n: 'k1-earlgrey' }],
    fest: [{ n: 'k1-plum' }],
  },
  k2: {
    newin: [{ n: 'k2-indigo', fx: 45 }],
    reel: [{ n: 'k2-drape' }, { n: 'k2-indigo' }, { n: 'k2-redblue' }, { n: 'k2-close' }],
    prices: [{ n: 'k2-shop', fy: 55 }],
    offer: [{ n: 'k2-indigo' }, { n: 'k2-drape' }, { n: 'k2-redblue' }],
    love: [{ n: 'k2-indigo' }],
    restock: [{ n: 'k2-indigo', fx: 40 }],
    ba: [{ n: 'k2-drying' }, { n: 'k2-indigo' }],
    fest: [{ n: 'k2-redblue', fy: 40 }],
  },
  k3: {
    newin: [{ n: 'k3-hand2', fy: 40 }],
    reel: [{ n: 'k3-hand1' }, { n: 'k3-hand3' }, { n: 'k3-hand4' }, { n: 'k3-hand5' }],
    prices: [{ n: 'k3-hand4', fy: 50 }],
    offer: [{ n: 'k3-hand1' }, { n: 'k3-hand4' }, { n: 'k3-hand3' }],
    love: [{ n: 'k3-hand1' }],
    restock: [{ n: 'k3-hand2' }],
    ba: [{ n: 'k3-hand2', fy: 45 }, { n: 'k3-hand3' }],
    fest: [{ n: 'k3-hand4' }],
  },
};
PHOTOS.c1 = { newin: [{ n: 'k2-drape', fy: 45 }], reel: [{ n: 'k2-drape' }, { n: 'k2-indigo' }, { n: 'k2-close' }, { n: 'k2-redblue' }] };
window.PHOTOS = PHOTOS;
