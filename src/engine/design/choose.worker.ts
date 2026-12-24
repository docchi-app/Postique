/* Ranks designs off the page (choose.ts). It has the same designs as the page and gets the photos' readings, never a picture. */
import { DESIGNS } from '../../templates/designs';
import type { Shot } from './arrange';
import type { Ask, Told } from './choose';
import { plainOf } from './compile';
import { bare, rankSteps } from './rank';

const post = (m: Told) => (self as unknown as { postMessage(m: Told): void }).postMessage(m);
const live = new Set<number>();
async function run({ job, ids, plain: words, shots, few }: Extract<Ask, { ids: string[] }>) {
  live.add(job);
  try {
    const steps = rankSteps(ids.flatMap((id) => DESIGNS.filter((t) => t.id === id).slice(0, 1).map((t) => (words.includes(id) ? plainOf(t) : t))), shots as Shot[], few, (r) => post({ job, first: bare(r) }));
    for (;;) {
      const s = steps.next();
      if (s.done) return post({ job, list: s.value.map(bare) });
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
  else void run(e.data);
};
post({ ready: true });
