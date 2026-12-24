import { useEffect, useId, useState } from 'react';
import type { Lang, Strings } from '../i18n';
import { ago, sizeText, templateName, useDrafts, type DraftItem } from '../drafts/store';
import { useBack } from '../platform/back';
import { useScrollLock } from './useScrollLock';
import { useToastHold } from './useToastHold';
import { BrokenMark, brokenTitle } from './DraftRow';

/**
 * "Delete an unfinished draft?" Shown at the first edit of a new post when the drafts are full (10, or about 400 MB) and no
 * "Saved ✓" draft is left to remove quietly. The person picks one to delete, or lets this post go unsaved. Back = don't save this one.
 */
export function CapPicker({ s, lang, kind, items, onDelete, onSkip }: { s: Strings; lang: Lang; kind: 'count' | 'size'; items: DraftItem[]; onDelete: (id: string) => void; onSkip: () => void }) {
  useBack(true, onSkip);
  useScrollLock();
  useToastHold();
  const id = useId();
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const oldest = [...items].sort((a, b) => a.updated - b.updated);
  return (
    <div className="note-wrap capw">
      <div className="note cap" role="dialog" aria-modal="true" aria-labelledby={id + 't'} aria-describedby={id + 'b'}>
        <h3 id={id + 't'}>{s.capTitle}</h3>
        <p id={id + 'b'}>{kind === 'count' ? s.capCount : s.capSize}</p>
        <ul className="cap-list" role="radiogroup" aria-label={s.capTitle}>
          {oldest.map((it) => (
            <li key={it.id}>
              <button role="radio" aria-checked={pick === it.id} className={pick === it.id ? 'on' : ''} onClick={() => setPick(it.id)}>
                <span className="radio" aria-hidden />
                <span className="thumb">{!it.openable ? <BrokenMark /> : it.snap ? <img src={it.snap} alt="" /> : null}</span>
                <span className="tx">
                  <b>{it.openable ? templateName(it.tplId, lang === 'hi', it.plain) : brokenTitle(s, it)}</b>
                  <span>
                    {ago(it.updated, s)} · {sizeText(it.bytes)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button className="primary wide" disabled={!pick} onClick={() => onDelete(pick!)}>
          {s.capGo}
        </button>
        <button className="secondary wide" onClick={onSkip}>
          {s.capNo}
        </button>
        <p className="cap-note">{s.capNote}</p>
      </div>
    </div>
  );
}

/** Shown while a draft's photos are read back from the phone (after a short delay, so a quick open never flashes it). */
export function RestoreOverlay({ s, name, done, total, slow }: { s: Strings; name: string; done: number; total: number; slow: boolean }) {
  useScrollLock();
  useToastHold();
  return (
    <div className="restore" role="status" aria-live="polite">
      <div className="rs-card">
        <b>{s.restoreTitle}</b>
        <span className="rs-name">{name}</span>
        <div className="st-bar">
          <i style={{ width: (total ? Math.round((done / total) * 100) : 100) + '%' }} />
        </div>
        <span className="rs-n">{total ? s.draftPhotos(done, total) : ''}</span>
        <span className="rs-sub">{slow ? s.restoreSlow : s.restoreSub}</span>
      </div>
    </div>
  );
}

/** The picker with the drafts it can offer: only unfinished ones (a "Saved ✓" draft would already have gone quietly). */
export function CapHost({ s, lang, kind, onDelete, onSkip }: { s: Strings; lang: Lang; kind: 'count' | 'size'; onDelete: (id: string) => void; onSkip: () => void }) {
  const { items } = useDrafts();
  return <CapPicker s={s} lang={lang} kind={kind} items={items.filter((i) => i.status === 'draft')} onDelete={onDelete} onSkip={onSkip} />;
}
