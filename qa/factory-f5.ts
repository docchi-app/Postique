/* Page side of qa/factory-f5.mjs (factory F5): AC-N4 change points land on beats; the five signature moves are registered and settle. */
import { DOCS } from '../src/templates/creator/docs/all';
import { compileDoc } from '../src/engine/doc/compile';
import { MOVES, SETTLED } from '../src/engine/doc/moves';
import { validateDoc } from '../src/engine/doc/validate';
import { planFor } from '../src/engine/beat/plan';
import { scheduleFor } from '../src/engine/beat/transitions';
import type { BeatSource, ReelLen } from '../src/engine/beat/types';
import '../src/templates/plugins/all';

type R = { name: string; pass: boolean; why?: string };
const BEATS = Array.from({ length: 80 }, (_, i) => i * 0.5); // 120 BPM
const SONG: BeatSource = { bpm: 120, beats: BEATS };

async function run(): Promise<R[]> {
  const out: R[] = [];
  const add = (name: string, pass: boolean, why?: string) => out.push({ name, pass, why: pass ? undefined : why });

  // moves: registered, valid in a doc, u = 1 is exactly the settle pose, u = 0 is not a visible pop-in of the whole thing
  for (const id of ['type', 'draw', 'sweep', 'drop', 'pop']) {
    const m = MOVES[id];
    add(`move ${id} registered and a signature move`, !!m && m.sig);
    for (const am of [0.4, 0.8, 1]) {
      const p = m.pose(1, am);
      add(`move ${id} am ${am}: u=1 is the settle pose`, (Object.keys(SETTLED) as (keyof typeof SETTLED)[]).every((k) => p[k] === SETTLED[k]), JSON.stringify(p));
      const q = m.pose(0, am);
      add(`move ${id} am ${am}: u=0 is out of the way (hidden or small or moved)`, q.a < 1 || q.vis < 1 || q.sc !== 1 || q.dy !== 0, JSON.stringify(q));
    }
  }
  add('pop reaches 1.15 at full strength', Math.max(...Array.from({ length: 101 }, (_, i) => MOVES.pop.pose(i / 100, 1).sc)) >= 1.14);
  add('type reveals in 4 steps', new Set(Array.from({ length: 100 }, (_, i) => MOVES.type.pose(i / 100, 1).vis)).size === 4);

  // docs with changes
  const withChanges = DOCS.filter((d) => d.changes?.length);
  add('4+ docs declare changes', withChanges.length >= 4, String(withChanges.length));
  for (const d of withChanges) add(`${d.id}: validates`, validateDoc(d).length === 0, validateDoc(d).join('; '));

  for (const d of withChanges) {
    const decls = d.changes!;
    const own = decls.filter((c) => c.own);
    if (d.job === 'cr-reel') {
      add(`${d.id}: >= 3 + 2 declared (photo, 3 words, drop, end)`, decls.length >= 6, String(decls.length));
      add(`${d.id}: exactly one must+down+own drop`, decls.filter((c) => c.keep === 'must' && c.land === 'down' && c.own && c.kind === 'frame').length === 1);
      add(`${d.id}: exactly one must+down end`, decls.filter((c) => c.keep === 'must' && c.land === 'down' && !c.own && c.kind === 'end').length === 1);
    }
    if (d.job === 'cr-ba') {
      add(`${d.id}: sweep is must+down+own`, own.length === 1 && own[0].keep === 'must' && own[0].land === 'down');
      add(`${d.id}: ends with a must+down end`, decls.some((c) => c.kind === 'end' && c.keep === 'must' && c.land === 'down'));
    }
    const tpl = compileDoc(d);
    if (!tpl.beat) continue; // a doc with no beat plan (the status still) only declares
    add(`${d.id}: compiled template carries beat.changes`, typeof tpl.beat.changes === 'function');
    for (const len of (tpl.beat.lengths ?? ['short', 'long']) as ReelLen[]) {
      for (const [label, src] of [['no song', undefined], ['120 BPM', SONG]] as const) {
        const t = planFor(tpl.beat, len, src, 'lively');
        const pts = tpl.beat.changes!(t);
        const sc = scheduleFor(tpl.beat, t, 'auto');
        const tag = `${d.id} ${len} ${label}`;
        add(`${tag}: points sorted, inside the clip`, pts.every((p, i) => p.land > 0 && p.land < t.frames && (i === 0 || p.land > pts[i - 1].land)), JSON.stringify(pts.map((p) => p.land)));
        add(`${tag}: schedule has ${pts.length} changes`, sc.changes.length >= pts.length - pts.filter((p) => p.keep === 'may').length, `${sc.changes.length} vs ${pts.length}`);
        if (src) {
          const far = sc.changes.filter((c) => !c.roll && Math.min(...t.beatFrames.map((b) => Math.abs(b - c.land))) > 1);
          add(`${tag}: every change lands within 1 frame of a beat`, far.length === 0, JSON.stringify(far.map((c) => c.land)));
          const downs = sc.changes.filter((c) => c.down).length;
          add(`${tag}: must+down points sit on a bar's first beat`, pts.filter((p) => p.keep === 'must' && p.kind !== 'photo').every((p) => { const i = t.beatFrames.findIndex((b) => Math.abs(b - p.land) <= 1); return i >= 0 && i % 4 === 0; }), `downs ${downs}`);
        }
        for (const c of sc.changes.filter((x) => x.own)) add(`${tag}: own change @${c.land} paints no transition (len 0 / cut)`, c.len === 0 || c.type === 'cut', `len ${c.len} type ${c.type}`);
        add(`${tag}: own changes kept in the schedule`, sc.changes.filter((x) => x.own).length === own.length, `${sc.changes.filter((x) => x.own).length} vs ${own.length}`);
      }
    }
  }
  return out;
}
(window as unknown as { factoryF5: () => Promise<R[]> }).factoryF5 = run;
