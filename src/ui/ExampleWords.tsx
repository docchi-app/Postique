/**
 * "Still our example words" (save-and-first.md, part C): a small sheet between the preview's Save and Share buttons and the
 * Save sheet, when the post still shows example words only the person can know. It never blocks.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { exampleWords, type ExampleWord } from '../engine/examples';
import { useBack } from '../platform/back';
import { haptic } from './motion';
import { useScrollLock } from './useScrollLock';
import type { Draft } from './Editor';

export type ExportHow = 'save' | 'share';

/** The most words the sheet writes out; the rest are counted. */
const SHOWN = 3;

function Sheet({ words, how, onChange, onAnyway, onClose }: { words: ExampleWord[]; how: ExportHow; onChange: () => void; onAnyway: () => void; onClose: () => void }) {
  useBack(true, onClose);
  useScrollLock();
  // Escape is for this sheet only: the preview under it listens on the window too.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (e.stopPropagation(), onClose());
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const texts = [...new Set(words.map((w) => w.text.replace(/\s*\n\s*/g, ' ').trim()))];
  return (
    <div className="sheet-wrap exw" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="exw-title">
        <div className="grabber" />
        <h2 id="exw-title">Still our example words</h2>
        <ul>
          {texts.slice(0, SHOWN).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {texts.length > SHOWN && <p>and {texts.length - SHOWN} more</p>}
        <button className="primary wide" onClick={() => (haptic(), onChange())}>
          Change them
        </button>
        <button className="secondary wide" onClick={() => (haptic(), onAnyway())}>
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
    const words = exampleWords(d);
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
