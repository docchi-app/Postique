// Postique beats generator: Reels-first arrangement shared by the round-3 tracks.
// Modelled on the EDM tracks' energy curve: bar 1 is already the hook over a short build, the drop lands at ~2-4 s,
// a call-and-response "switch", a second drop, then a short tail that loops straight back into the build.
// Something moves every 2-4 bars: perc fills, short risers, reverse cymbals, vocal-chop calls answered by tabla/dhol.
import * as I from './inst.mjs';
import * as K from './kits.mjs';

// section list for a palette: bars = {build, drop, sw, drop2, tail}
export function reelsSections(b) {
  return [
    { name: 'build', bars: b.build, energy: 0.8 },
    { name: 'drop', kind: 'drop', bars: b.drop, energy: 1, default: true },
    { name: 'switch', bars: b.sw, energy: 0.85 },
    { name: 'drop2', kind: 'drop', bars: b.drop2, energy: 1 },
    { name: 'tail', bars: b.tail, energy: 0.7 },
  ].filter((x) => x.bars > 0);
}

// P (palette): { N, chord(bar), perc(bar,i,lvl), roll(bar,x), fill(bar), answer(bar), chords(bar,lvl), bass(bar,lvl),
//   hook: [{bar,beat,dur,d}] (8 bars), lead(notes, barOffset, oct, gain), kick: '4otf'|'bhangra'|'hiphop'|'boombap',
//   chopOct, chopGain, clap, hats }
export function arrangeReels(s, P) {
  const r = s.r, sec = (n) => s.section(n);
  const kickHit = (bar, b, g) => { s.hit('kick', K.punchKick(P.kickF0 ?? 48), s.t(bar, b), { gain: g, vel: 0, jitter: 0 }); s.pump.push(s.t(bar, b)); };
  const kicks = (bar, lvl, half = false) => {
    const pat = half ? [[0, 1], [2.5, 0.8]] : {
      '4otf': [[0, 1], [1, 0.85], [2, 1], [3, 0.85]],
      bhangra: [[0, 1], [1, 0.8], [2, 1], [3, 0.8]],
      hiphop: [[0, 1], [1.75, 0.7], [2.5, 0.85]],
      boombap: [[0, 1], [1.75, 0.6], [2.5, 0.85]],
    }[P.kick ?? '4otf'];
    for (const [b, g] of pat) kickHit(bar, b, g * lvl);
  };
  const claps = (bar, g, half = false) => { for (const b of half ? [2] : [1, 3]) s.hit('drums', P.kick === 'boombap' ? I.snare({ lpf: 11000, decay: 0.15, tone: 195, snap: 1.2 }) : K.bigClap(), s.t(bar, b) + (P.kick === 'boombap' ? 0.006 : 0), { gain: g }); if (P.kick === 'boombap') for (const b of half ? [2] : [1, 3]) s.hit('drums', I.clap({ decay: 0.1 }), s.t(bar, b) + 0.006, { gain: g * 0.4 }); };
  const hats = (bar, g, open = true) => {
    for (let k = 0; k < 8; k++) s.hit('drums', I.hat({ decay: k % 2 && open ? 0.09 : 0.028, open: false, tone: 1.05 }), s.t(bar, k / 2), { gain: g * (k % 2 ? 1 : 0.55), pan: 0.3, vel: 0.25 });
  };
  const snareRoll = (bar, x, div) => { for (let k = 0; k < 4 * div; k++) s.hit('drums', I.snare({ decay: 0.07 }), s.t(bar, k / div), { gain: 0.06 + 0.16 * (x + (k / (4 * div)) / 2) }); };
  const miniRiser = (bar) => { s.addM('fx', I.riser(s.barLen, { f0: 600, f1: 7000 }), s.t(bar), 0.18); };
  const rev = (bar) => s.addM('fx', I.revCymbal(s.beat * 2), s.t(bar + 1) - s.beat * 2, 0.3);
  const crash = (bar, g = 0.3) => { s.addM('fx', I.crash(), s.t(bar), g, (r() - 0.5) * 0.4); };
  // vocal chops: chord-tone hits on a syncopated 16th rhythm; vowels alternate
  const CH = [[0, 0.5], [0.75, 0.25], [1.5, 0.5], [2.25, 0.5], [3, 0.25], [3.5, 0.5]];
  const chopBar = (bar, beats = [0, 4], g = 1) => {
    const c = P.chord(bar), tones = [c + 4, c + 2, c + 7, c + 4, c + 9, c + 7];
    CH.forEach(([b, d], k) => { if (b < beats[0] || b >= beats[1]) return; s.addM('chop', I.vox(P.N(tones[k], P.chopOct ?? 1), { vowel: 'aoea'[k % 4], dur: d * s.beat * 0.8 }), s.t(bar, b), (P.chopGain ?? 0.5) * g, k % 2 ? 0.25 : -0.25); });
  };

  // BUILD: hook already playing (filtered pad + lead), perc roll rising, riser, snare roll
  const bs = sec('build');
  P.lead(P.hook.filter((n) => n.bar >= 8 - bs.bars).map((n) => ({ ...n, bar: n.bar - (8 - bs.bars) })), bs.start, 0, 0.8);
  s.eachBar(['build'], (bar, i) => {
    const x = (i + 1) / bs.bars;
    P.roll(bar, x); P.chords(bar, 0.6 + 0.3 * x); hats(bar, 0.12 + 0.1 * x, false);
    snareRoll(bar, x, i === bs.bars - 1 ? 4 : 2);
    if (i === bs.bars - 1) kicks(bar, 0.6, true);
  });
  s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 300, f1: 9000 }), s.t(bs.start), 0.3);
  rev(bs.end - 1);

  // DROP: full groove, hook lead, chops answer the lead every other 2 bars, fill + mini riser every 4 bars
  const ds = sec('drop');
  s.addM('fx', I.impact(), s.t(ds.start), 0.5); crash(ds.start, 0.35);
  P.lead(P.hook, ds.start, 0, 1);
  const dropBar = (bar, i, lvl = 1) => {
    kicks(bar, lvl); claps(bar, 0.55 * lvl); hats(bar, 0.2 * lvl);
    P.perc(bar, i, lvl); P.bass(bar, lvl); P.chords(bar, lvl);
    if (i % 4 === 2 || i % 4 === 3) chopBar(bar, i % 4 === 2 ? [2, 4] : [0, 4], 0.9);
    if (i % 4 === 3) { P.fill(bar); miniRiser(bar); }
    if (i % 4 === 0 && i > 0) crash(bar, 0.22);
  };
  s.eachBar(['drop'], (bar, i) => dropBar(bar, i));

  // SWITCH: call and response. Chops call on beats 1-2, tabla/dhol answer on 3-4; half-time kick, pumping chords.
  s.eachBar(['switch'], (bar, i, sc) => {
    chopBar(bar, [0, 2], 1); P.answer(bar);
    kicks(bar, 0.9, true); claps(bar, 0.5, true); hats(bar, 0.16);
    P.bass(bar, 0.8); P.chords(bar, 0.8);
    if (i === sc.bars - 1) { miniRiser(bar); rev(bar); snareRoll(bar, 0.6, 4); }
  });

  // DROP 2: lead up an octave, perc doubled, chops on every bar end
  const d2 = sec('drop2');
  if (d2) {
    s.addM('fx', I.impact(), s.t(d2.start), 0.45); crash(d2.start, 0.35);
    P.lead(P.hook.filter((n) => n.bar < d2.bars), d2.start, 1, 0.75);
    s.eachBar(['drop2'], (bar, i) => { dropBar(bar, i + 2, 1); chopBar(bar, [3, 4], 0.8); });
  }

  // TAIL: groove keeps going, chords drop back, perc fill leads into bar 1 (the build) when looping
  s.eachBar(['tail'], (bar, i, sc) => {
    P.perc(bar, i, 0.8); P.chords(bar, 0.6); P.bass(bar, 0.6); kicks(bar, 0.7, true); hats(bar, 0.14, false);
    if (i === sc.bars - 1) P.fill(bar);
  });
}

// default round-3 mix: everything melodic pumps against the kick
export const reelsMix = (bpm, extra = {}) => ({
  spec: {
    kick: { gain: 0.2 },
    drums: { gain: 0.8, rev: 0.1, hp: 160 },
    bass: { gain: 0.21, lp: 420, pump: 0.35 },
    chop: { gain: 0.5, rev: 0.3, dly: 0.25, hp: 300, pump: 0.3 },
    fx: { gain: 0.3, rev: 0.2 },
    ...extra,
  },
  opts: (s) => ({ rev: { room: 0.75, damp: 0.45, gain: 0.85, pump: 0.4 }, dly: { time: (60 / bpm) * 0.75, feedback: 0.3, gain: 0.6 }, pumpTimes: s.pump, pump: { depth: 0.8, recover: 0.2 } }),
});
