// node matrix.cjs review|variants|checkall > jobs.json : the M0 job matrices
const TPL = ['newin', 'offer', 'restock', 'prices', 'love', 'ba', 'fest', 'reel'], ST = ['elegant', 'bold'], FM = [['9x16', 'story'], ['4x5', 'feed']];
const CAR = { newin: 1, love: 1, ba: 1 }; // 4:5 carousels: one clip per slide, slide 1 is in the review set
const mode = process.argv[2], jobs = [];
for (const tpl of TPL) for (const [fn, fmt] of FM) for (const style of ST) {
  const base = { tpl, style, fmt, xc: true, ...(fmt === 'feed' && CAR[tpl] ? { only: 0 } : {}) };
  if (mode === 'review') jobs.push({ out: `${tpl}-${fn}-${style}.mp4`, ...base });
  if (mode === 'checkall') for (const [vn, v] of [['3', {}], ['1item', { items: 1 }], ['ugly', { ugly: true }], ['2item', { items: 2 }]]) jobs.push({ out: `${vn}-${tpl}-${fn}-${style}`, ...base, ...v });
  if (mode === 'variants' && ((fn === '9x16' && style === 'bold') || (fn === '4x5' && style === 'elegant'))) {
    jobs.push({ out: `chk-1item-${tpl}-${fn}-${style}.mp4`, ...base, items: 1 });
    if (fn === '9x16' && style === 'bold') jobs.push({ out: `chk-ugly-${tpl}-${fn}-${style}.mp4`, ...base, ugly: true });
  }
}
console.log(JSON.stringify(jobs));
