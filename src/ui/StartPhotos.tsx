/*
 * "Start with your photos" from Home: the phone's picker, the arranging screen and what comes out of it
 * (docs/team/features/start-with-photos-logic.md, sections 1 and 6). App.tsx owns the history entry and opens the draft.
 */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { chooseDesigns, prepare, readAhead } from '../engine/design/choose';
import { lineOf } from '../engine/design/line';
import { loadFiles, PREVIEW_SIDE } from '../engine/photo';
import type { Img } from '../engine/types';
import type { Strings } from '../i18n';
import type { Draft } from './Editor';
import { openChoice } from './fromPhotos';
import { useScrollLock } from './useScrollLock';
import './start-photos.css';

/** Photos beyond these are never opened. */
const MOST = 20;
/** Big photos opened at the same time, as in the editor. */
const AT_ONCE = 3;
/** Many photos at once: each is kept a little smaller (the editor's sizes, `sideFor`). */
const sideFor = (n: number) => (n >= 12 ? 1280 : n >= 6 ? 1536 : PREVIEW_SIDE);

/** What the arranging screen shows. `opened[k]`: photo k, once it is open. */
export type Arranging = { opened: (Img | null)[]; broke: boolean };
export type StartJob = {
  files: File[];
  /** After a breakdown: the same photos, not opened again. */
  retry(): void;
  /** No answer comes after this. */
  stop(): void;
};
type Tell = {
  show(a: Arranging): void;
  done(d: Draft): void;
  /** Nothing to open: no photo could be read, or no design holds this few. */
  none(why: 'unreadable' | 'few'): void;
};

export function startWith(files: File[], tell: Tell): StartJob {
  let off = false;
  let cancel = () => {};
  const list = files.slice(0, MOST);
  const over = files.length - list.length;
  const opened: (Img | null)[] = list.map(() => null);
  let photos: (Img | null)[] | null = null;
  const show = (broke = false) => tell.show({ opened: [...opened], broke });
  const work = async () => {
    show();
    try {
      // Its own copy: emptied by `stop`, so that no further photo is opened.
      const queue = [...list];
      cancel = () => (queue.length = 0);
      photos ??= await loadFiles(queue, sideFor(list.length), AT_ONCE, (img) => {
        void readAhead(img).catch(() => undefined);
        if (off) return;
        opened[list.indexOf(img.src!)] = img;
        show();
      });
      if (off) return;
      const c = chooseDesigns(photos);
      cancel = c.cancel;
      const first = await c.first;
      if (off) return;
      if (!first) return tell.none(c.few ? 'unreadable' : 'few');
      // `lost` holds the files that did not open as well, so they are not counted a second time as `nulls`.
      const line = lineOf({ ...first, lost: c.lost, nulls: 0, over, took: c.took }) ?? undefined;
      const draft = openChoice(photos, first, { line, again: { k: 0, shown: [first.order], line } });
      // The other designs are asked for when the person wants one.
      c.cancel();
      tell.done(draft);
    } catch {
      if (!off) show(true);
    }
  };
  void work();
  return { files, retry: () => void work(), stop: () => { off = true; cancel(); } };
}

/** The hidden file input. `pick()` must be called from a tap; while the picker is open further calls do nothing. */
export function usePhotoPicker(onFiles: (files: File[]) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const latest = useRef(onFiles);
  latest.current = onFiles;
  useEffect(() => {
    const el = ref.current!;
    const free = () => void (busy.current = false);
    // Older WebViews do not say that the picker was closed: the page has the focus again.
    let t = 0;
    const back = () => {
      clearTimeout(t);
      t = window.setTimeout(free, 600);
    };
    el.addEventListener('cancel', free);
    window.addEventListener('focus', back);
    return () => {
      clearTimeout(t);
      el.removeEventListener('cancel', free);
      window.removeEventListener('focus', back);
    };
  }, []);
  const pick = () => {
    if (busy.current) return;
    busy.current = true;
    prepare();
    ref.current?.click();
  };
  const input = <PickerInput inputRef={ref} onFiles={(f) => { busy.current = false; if (f.length) latest.current(f); }} />;
  return { pick, input };
}
const PickerInput = ({ inputRef, onFiles }: { inputRef: RefObject<HTMLInputElement | null>; onFiles: (f: File[]) => void }) => (
  <input
    ref={inputRef}
    type="file"
    accept="image/*"
    multiple
    hidden
    data-start-photos
    onChange={(e) => {
      const files = Array.from(e.target.files ?? []);
      e.target.value = '';
      onFiles(files);
    }}
  />
);

/** "Arranging your photos": the photos come in one by one, in the order they were picked. */
export function StartPhotos({ s, a, onStop, onRetry }: { s: Strings; a: Arranging; onStop: () => void; onRetry: () => void }) {
  useScrollLock();
  const n = a.opened.length;
  const cols = n <= 4 ? Math.min(n, 2 + +(n === 3)) : n <= 9 ? 3 : n <= 16 ? 4 : 5;
  // One step is left for the arranging itself.
  const part = a.opened.filter(Boolean).length / (n + 1);
  return (
    <div className="arranging" role="dialog" aria-modal="true" aria-labelledby="arr-title">
      <div className={'arr-pile' + (a.broke ? ' still' : '')} style={{ '--cols': cols } as CSSProperties} aria-hidden>
        {a.opened.map((img, k) => (
          <span key={k} className={img ? 'in' : ''} style={{ '--tilt': `${k % 2 ? 2 : -2}deg` } as CSSProperties}>
            {img && <Small img={img} />}
          </span>
        ))}
      </div>
      <div className="arr-txt" aria-live="polite">
        <h1 id="arr-title">{a.broke ? s.swp.failed : s.swp.arranging}</h1>
        {!a.broke && <p>{s.swp.stay}</p>}
      </div>
      {!a.broke && (
        <div className="arr-bar" aria-hidden>
          <i style={{ transform: `scaleX(${part})` }} />
        </div>
      )}
      <div className="arr-btns">
        {a.broke && <button className="go" onClick={onRetry}>{s.swp.tryAgain}</button>}
        <button onClick={onStop}>{s.swp.stop}</button>
      </div>
    </div>
  );
}

const SMALL = 168;
function Small({ img }: { img: Img }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [first] = useState(img);
  useEffect(() => {
    const side = Math.min(first.w, first.h);
    // A little above the middle, where faces are.
    ref.current?.getContext('2d')?.drawImage(first.el, (first.w - side) / 2, (first.h - side) * 0.35, side, side, 0, 0, SMALL, SMALL);
  }, [first]);
  return <canvas ref={ref} width={SMALL} height={SMALL} />;
}
