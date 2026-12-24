/* Ranks designs and arranges photos again off the page (choose.ts). It has the same designs as the page and gets the photos' readings, never a picture. */
import { DESIGNS } from '../../templates/designs';
import { againSteps } from './again';
import type { Shot } from './arrange';
import type { Ask, Told, Work } from './choose';
import { plainOf } from './compile';
import { bare, rankSteps } from './rank';

const post = (m: Told) => (self as unknown as { postMessage(m: Told): void }).postMessage(m);
const live = new Set<number>();
/** The designs asked for, `plain` ones with their plain words. */
const designs = (ids: string[], plain: string[]) => ids.flatMap((id) => DESIGNS.filter((t) => t.id === id).slice(0, 1).map((t) => (plain.includes(id) ? plainOf(t) : t)));
/** The work in steps; it ends with the message that answers it. */
function* steps(job: number, work: Work): Generator<void, Told> {
  const shots = work.shots as Shot[];
  const from = designs(work.ids, work.plain);
  if ('few' in work) return { job, list: (yield* rankSteps(from, shots, work.few, (r) => post({ job, first: bare(r) }))).map(bare) };
  return { job, again: yield* againSteps(from[0], work.seq, shots, work.held, work.now, work.shown, work.k) };
}
async function run(job: number, work: Work) {
  live.add(job);
  try {
    const all = steps(job, work);
    for (;;) {
      const s = all.next();
      if (s.done) return post(s.value);
      // The page knows from this that the worker is alive.
      post({ job, step: true });
      // Lets a stop come in.
      await new Promise((r) => setTimeout(r));
      if (!live.has(job)) return;
    }
  } catch (e) {
    post({ job, error: String(e) });
  } finally {
    live.delete(job);
  }
}
self.onmessage = (e: MessageEvent<Ask>) => {
  if ('stop' in e.data) live.delete(e.data.stop);
  else void run(e.data.job, e.data);
};
post({ ready: true });
