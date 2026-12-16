import { useId } from 'react';
import type { Strings } from '../i18n';
import { useBack } from '../platform/back';

/**
 * The notification soft-ask (mockup screen 4): a bottom sheet on Home, shown after the first draft is saved. It previews what a reminder looks like
 * (English, whatever the app language), then "Turn on" leads to Android's own permission prompt. Back and "Not now" both close it (asked once more after the 3rd draft).
 */
export function NotifySheet({ s, onYes, onNo }: { s: Strings; onYes: () => void; onNo: () => void }) {
  useBack(true, onNo);
  const id = useId();
  return (
    <div className="note-wrap capw">
      <div className="note cap ns-sheet" role="dialog" aria-modal="true" aria-labelledby={id + 't'}>
        <div className="ns-prev" aria-hidden="true">
          <span className="ns-h">
            <i className="ns-ico" />
            Postique · now
          </span>
          <b>Your Photo dump is still buffering 👀</b>
          <span>So close. 3 more photos and it's ready to post.</span>
        </div>
        <h3 id={id + 't'}>{s.askTitle}</h3>
        <p>{s.askBody}</p>
        <ul className="ns-bul">
          <li>{s.askB1}</li>
          <li>{s.askB2}</li>
          <li>{s.askB3}</li>
        </ul>
        <button className="primary wide" onClick={onYes}>
          {s.askYes}
        </button>
        <button className="secondary wide" onClick={onNo}>
          {s.askNo}
        </button>
        <p className="cap-note">{s.askFine}</p>
      </div>
    </div>
  );
}
