import { useEffect, useMemo, useRef, useState } from 'react';
import { applyFilter, type FilterId } from '../engine/photo';
import { disposeBitmap, dropSources, filterBitmap, filterWorkerSupported } from '../engine/filterAsync';
import type { Img } from '../engine/types';
import { flags } from '../platform/flags';

type Done = { base: Img[]; id: FilterId; imgs: Img[] };

/**
 * The photos with the chosen filter on, for the live preview.
 *
 * With the worker (flag `filterBitmap`, the default) a slider step never blocks the page: the new picture arrives a moment later and
 * until then the previous one stays on screen. One round of work is in flight at a time and only the newest request waits behind it,
 * so dragging the slider never builds a queue. All photos of a round land together, so they never disagree about the strength.
 * Without it, the old synchronous path runs.
 *
 * `look` changes when the filter itself changes (what the preview crossfades on), not when only its strength does.
 */
export function useFiltered(base: Img[], id: FilterId, strength: number, shown: number): { photos: Img[]; look: object } {
  const useWorker = flags.filterBitmap && filterWorkerSupported();
  const active = id !== 'original' && strength > 0;
  const [done, setDone] = useState<Done | null>(null);
  const [failed, setFailed] = useState(false);
  const run = useRef<{ busy: boolean; want: { base: Img[]; id: FilterId; strength: number; shown: number } | null; alive: boolean; done: Done | null; active: boolean }>({
    busy: false,
    want: null,
    alive: true,
    done: null,
    active: false,
  });
  run.current.done = done;
  run.current.active = active;
  const async_ = useWorker && !failed;

  useEffect(() => {
    const r = run.current;
    r.alive = true;
    return () => {
      r.alive = false;
      if (r.done) r.done.imgs.forEach((im, k) => im !== r.done!.base[k] && disposeBitmap(im));
      dropSources(r.done?.base ?? []);
    };
  }, []);

  // Strength at 0 (or the Original filter) means no filtering: what was made is stale, let it go.
  useEffect(() => {
    const r = run.current;
    if (active || !r.done) return;
    const old = r.done;
    r.want = null;
    setDone(null);
    window.setTimeout(() => {
      old.imgs.forEach((im, k) => im !== old.base[k] && disposeBitmap(im));
      dropSources(old.base);
    }, 400);
  }, [active]);

  useEffect(() => {
    if (!async_ || !active) return;
    const r = run.current;
    r.want = { base, id, strength, shown };
    if (r.busy) return;
    const next = async () => {
      const w = r.want;
      r.want = null;
      if (!w) return;
      r.busy = true;
      try {
        const imgs = await Promise.all(w.base.map((b, k) => (k < w.shown ? filterBitmap(b, w.id, w.strength) : Promise.resolve(b))));
        const old = r.done;
        const fresh: Done = { base: w.base, id: w.id, imgs };
        if (!r.alive || !r.active) {
          imgs.forEach((im, k) => im !== w.base[k] && disposeBitmap(im));
        } else {
          setDone(fresh);
          // The frame that is drawing right now may still hold the old pictures; free them a moment later (400 ms).
          if (old) {
            window.setTimeout(() => {
              old.imgs.forEach((im, k) => im !== old.base[k] && disposeBitmap(im));
              if (old.base !== w.base) dropSources(old.base.filter((b) => !w.base.includes(b)));
            }, 400);
          }
        }
      } catch {
        // No worker here after all: use the synchronous filter from now on.
        if (r.alive) setFailed(true);
      } finally {
        r.busy = false;
      }
      if (r.alive && r.want) void next();
    };
    void next();
  }, [async_, active, base, id, strength, shown]);

  const sync = useMemo(
    () => (async_ ? null : base.map((i, k) => (k < shown ? applyFilter(i, id, strength) : i))),
    [async_, base, id, strength, shown],
  );

  const photos = useMemo(() => {
    if (sync) return sync;
    if (!active) return base;
    // A result counts for a slot while it was made from the very same photo; a replaced photo shows unfiltered until its own is ready.
    return base.map((b, k) => {
      if (k >= shown || !done) return b;
      const at = done.base.indexOf(b);
      return at >= 0 && done.imgs[at] ? done.imgs[at] : b;
    });
  }, [sync, active, base, done, shown]);

  const shownId: FilterId | 'none' = sync ? id : id === 'original' ? 'original' : done?.id ?? 'original';
  const look = useMemo(() => ({}), [shownId]);
  return { photos, look };
}
