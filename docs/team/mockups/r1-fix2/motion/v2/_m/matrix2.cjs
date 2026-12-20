// node matrix2.cjs clips|review > jobs.json : M0b job tables. Review picks = 1-item / 3-item mix, both looks, a different frame per clip.
// o = out name, then job. All 9:16 (story). tpl, style, fr (frame kind), items, kit (optional), inten.
const A = [ // [tpl, style, fr, items, kit, review?]
  ['newin', 'elegant', 'scallopc', 1, 'k1', 1], ['newin', 'bold', 'arch', 3, 'k3'],
  ['offer', 'bold', 'tag', 1, 'k1', 1], ['offer', 'elegant', 'deckle', 3, 'k2'],
  ['restock', 'elegant', 'circle', 3, 'k3', 1], ['restock', 'bold', 'stamp', 1, 'k1'],
  ['prices', 'bold', 'deckle', 3, 'k2', 1], ['prices', 'elegant', 'scallop', 3, 'k1'],
  ['love', 'elegant', 'print', 1, 'k2', 1], ['love', 'bold', 'circle', 3, 'k3'],
  ['ba', 'bold', 'deckle', 1, 'k1', 1], ['ba', 'elegant', 'rounded', 1, 'k3'],
  ['fest', 'elegant', 'garland', 3, 'k1', 1], ['fest', 'bold', 'roundel', 1, 'k3'],
  ['reel', 'bold', 'stack', 1, 'k2', 1], ['reel', 'elegant', 'scallop', 3, 'k1'],
];
const mode = process.argv[2], jobs = [];
const nm = (t, s, f, n, i) => `${t}-${f}-${s}-${n}item${i && i !== 'lively' ? '-' + i : ''}.mp4`;
for (const [tpl, style, fr, items, kit, rv] of A) {
  if (mode === 'clips') jobs.push({ out: nm(tpl, style, fr, items), tpl, style, fr, items, kit, fmt: 'story', inten: 'lively' });
  if (mode === 'check') for (const inten of ['calm', 'lively', 'bold']) jobs.push({ out: nm(tpl, style, fr, items, inten), tpl, style, fr, items, kit, fmt: 'story', inten });
}
if (mode === 'clips') for (const inten of ['calm', 'bold']) jobs.push({ out: nm('offer', 'bold', 'tag', 1, inten), tpl: 'offer', style: 'bold', fr: 'tag', items: 1, kit: 'k1', fmt: 'story', inten });
console.log(JSON.stringify(jobs));
