/**
 * "Still our example words" (save-and-first.md, part C): a small sheet between the preview's Save and Share buttons and the
 * Save sheet, when the post still shows example words only the person can know. It never blocks.
 */
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { exampleWords, written, type ExampleWord } from '../engine/examples';
import { dateCopy } from '../templates/datecopy';
import { useBack } from '../platform/back';
import { haptic } from './motion';
import { useScrollLock } from './useScrollLock';
import type { Draft } from './Editor';

export type ExportHow = 'save' | 'share';

/**
 * A date field that holds today's date, as the templates write it: the app filled it in, so it is not an example of ours. The same for a
 * month alone, as they write a recap's (`DateCopy.recap`): "March 2027", "MAR '27", or "MARCH" in a field of its own.
 */
function filledIn({ key, text }: ExampleWord): boolean {
  const { day, dd, mm, dmy, yy, weekday, monthShort, monthHi, recap } = dateCopy();
  const month = monthShort[0] + monthShort.slice(1).toLowerCase();
  const ways = [`${day} ${monthShort}`, `${weekday}, ${day} ${monthShort}`, `${day} ${month} '${yy}`, `${day} ${monthHi}`, `${dd} ${mm} '${yy}`, dmy];
  const name = recap.monthName[0] + recap.monthName.slice(1).toLowerCase();
  const months = [`${name} ${recap.year}`, `${recap.monthShort} '${recap.yy}`];
  const field = key.slice(key.indexOf('.') + 1);
  return field === 'date' ? [...ways, ...months].includes(text.trim()) : field === 'month' && text.trim() === recap.monthName;
}

/** Taps on the reminder's buttons are ignored for this long after it appears. */
const TAP_AFTER_MS = 400;

function Sheet({ words, how, onChange, onAnyway, onClose }: { words: ExampleWord[]; how: ExportHow; onChange: () => void; onAnyway: () => void; onClose: () => void }) {
  useBack(true, onClose);
  useScrollLock();
  // Escape is for this sheet only: the preview under it listens on the window too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), onClose());
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  // The second tap of a double tap on "Save to phone" lands on a button that has just appeared under the finger. Only taps and
  // clicks of a mouse are held back: a press from the keyboard or a screen reader carries no click count (`detail` 0).
  const [shownAt] = useState(() => performance.now());
  const press = (e: MouseEvent, then: () => void) => {
    if (e.detail && e.timeStamp - shownAt < TAP_AFTER_MS) return;
    haptic();
    then();
  };
  const { list, more } = written([...new Set(words.map((w) => w.text.replace(/\s*\n\s*/g, ' ').trim()))]);
  return (
    <div className="sheet-wrap exw" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="exw-title">
        <div className="grabber" />
        <h2 id="exw-title">Still our example words</h2>
        <ul>
          {list.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {more > 0 && <p>and {more} more</p>}
        <button className="primary wide" onClick={(e) => press(e, onChange)}>
          Change them
        </button>
        <button className="secondary wide" onClick={(e) => press(e, onAnyway)}>
          {how === 'share' ? 'Share anyway' : 'Save anyway'}
        </button>
      </div>
    </div>
  );
}

/**
 * `go` stands where `onExport` stood: it asks first when the post still shows example words. "Save anyway" is remembered for
 * the same words while the post is open; other example words (another design) ask again. `open` false: the preview is closed
 * and so is the sheet.
 */
export function useExampleWords(d: Draft, open: boolean, onExport: (how: ExportHow) => void, onChange: (first: ExampleWord) => void): { go: (how: ExportHow) => void; sheet: ReactNode } {
  const [ask, setAsk] = useState<{ how: ExportHow; words: ExampleWord[] } | null>(null);
  const allowed = useRef(new Set<string>());
  const mark = (w: ExampleWord) => JSON.stringify([d.tpl.id, w.key, w.text]);
  useEffect(() => {
    if (!open) setAsk(null);
  }, [open]);
  const go = (how: ExportHow) => {
    const words = exampleWords(d).filter((w) => !filledIn(w));
    if (words.every((w) => allowed.current.has(mark(w)))) return onExport(how);
    setAsk({ how, words });
  };
  const sheet = open && ask && (
    <Sheet
      words={ask.words}
      how={ask.how}
      onClose={() => setAsk(null)}
      onChange={() => (setAsk(null), onChange(ask.words[0]))}
      onAnyway={() => (ask.words.forEach((w) => allowed.current.add(mark(w))), setAsk(null), onExport(ask.how))}
    />
  );
  return { go, sheet };
}
