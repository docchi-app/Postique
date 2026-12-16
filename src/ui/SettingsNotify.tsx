import type { Strings } from '../i18n';
import { useNotifySettings } from '../notify/api';
import { haptic } from './motion';

/** Settings › Notifications (app only): Draft reminders and New designs. When Android blocks notifications the switches wait and a row opens Android's settings. */
export function NotifyPage({ s }: { s: Strings }) {
  const n = useNotifySettings();
  const row = (key: 'draft' | 'newDesigns', title: string, sub: string) => {
    const on = n.prefs[key] && !n.blocked;
    return (
      <button
        className={'setrow' + (n.blocked ? ' dim' : '')}
        role="switch"
        aria-checked={on}
        onClick={() => {
          haptic();
          void n.set(key, !on);
        }}
      >
        <span className="tx">
          <b>{title}</b>
          <span className="s">{sub}</span>
        </span>
        <span className={'sw' + (on ? ' on' : '')} aria-hidden />
      </button>
    );
  };
  return (
    <div className="st-body">
      {n.blocked && (
        <div className="warnrow">
          <span className="note-i">!</span>
          <span>
            {s.nBlock}
            <br />
            <button onClick={n.openAndroidSettings}>{s.nOpen}</button>
          </span>
        </div>
      )}
      <div className="setlist">
        {row('draft', s.nDraftT, s.nDraftS)}
        {row('newDesigns', s.nNewT, s.nNewS)}
      </div>
      <p className="st-fine">{s.nHours}</p>
      <p className="st-fine">{s.nEng}</p>
    </div>
  );
}

/** The row on the main Settings page: how many are on, or why not. */
export function notifySub(s: Strings, prefs: { draft: boolean; newDesigns: boolean }, blocked: boolean) {
  return blocked ? s.rowAlertsOff : s.rowAlertsSub(Number(prefs.draft) + Number(prefs.newDesigns));
}
