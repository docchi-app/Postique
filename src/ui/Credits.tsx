import { useEffect, useState } from 'react';
import { SAMPLE_LIST } from '../engine/samples.data';
import { useBack } from '../platform/back';
import { useScrollLock } from './useScrollLock';
import { useToastHold } from './useToastHold';
import type { Strings } from '../i18n';

/** The footer link and the small page that thanks the photographers of the sample photos. */
export function Credits({ s }: { s: Strings }) {
  const [open, setOpen] = useState(false);
  useBack(open, () => setOpen(false));
  useScrollLock(open);
  useToastHold(open);
  // The photographers' names are a separate small file, fetched only when this page is opened.
  const [credits, setCredits] = useState<Record<string, { by: string; page: string; licence?: string }>>({});
  useEffect(() => {
    if (open) void import('../engine/credits.data').then((m) => setCredits(m.CREDITS));
  }, [open]);
  return (
    <>
      <button className="link" onClick={() => setOpen(true)}>
        {s.credits}
      </button>
      {open && (
        <div className="sheet-wrap" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="sheet credits" role="dialog" aria-label={s.creditsTitle}>
            <div className="grabber" />
            <div className="sheet-head">
              <h2>{s.creditsTitle}</h2>
              <button className="ghost" onClick={() => setOpen(false)} aria-label={s.creditsClose}>
                ✕
              </button>
            </div>
            <div className="sheet-body">
              <p className="hint">{s.creditsIntro}</p>
              <ul className="credit-list">
                {SAMPLE_LIST.map((p) => {
                  const c = credits[p.id];
                  return (
                    <li key={p.id}>
                      {c ? (
                        <a href={c.page} target="_blank" rel="noopener noreferrer">
                          {p.alt}
                        </a>
                      ) : (
                        <span>{p.alt}</span>
                      )}
                      {c && (
                        <span>
                          {s.creditsBy} {c.by}
                          {c.licence ? ` · ${c.licence}` : ''}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
