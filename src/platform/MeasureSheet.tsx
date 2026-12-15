import { useEffect, useRef, useState } from 'react';
import { flags, setFlag, type Flags } from './flags';
import { loadReport, setStrip, stripWanted } from './jank';
import type { OtaState } from './ota';


const SWITCHES: { k: keyof Flags; label: string }[] = [
  { k: 'filterBitmap', label: 'Filters in a worker (filterBitmap)' },
  { k: 'ladderPrefetch', label: 'Shrunk copies made ahead (ladderPrefetch)' },
  { k: 'maxDpr2', label: 'Preview pixel ratio at most 2 (maxDpr2; next time a template opens)' },
  { k: 'fps60', label: 'Draw every 2nd frame on 90/120 Hz (fps60)' },
  { k: 'feedPauseOnScroll', label: 'Home cards hold still while scrolling (feedPauseOnScroll)' },
  { k: 'feedLowDpr', label: 'Home cards at pixel ratio 2, 30 fps (feedLowDpr; next time Home shows)' },
];

/** Web updates over the air (app only; the website never loads ./ota). */
function Updates() {
  const [st, setSt] = useState<OtaState>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!__NATIVE_BUILD__) return;
    let alive = true;
    const refresh = () => import('./ota').then((m) => m.otaState()).then((s) => alive && setSt(s), () => {});
    void refresh();
    const id = window.setInterval(refresh, 2000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);
  if (!st) return null;
  return (
    <div style={{ margin: '10px 0', fontSize: 12, lineHeight: 1.45 }}>
      <div style={{ fontWeight: 600 }}>Updates over the air</div>
      <div>
        Running {st.plugin} · native API {st.nativeApi}
      </div>
      {st.updated && <div>{st.updated}</div>}
      {st.pending && <div>Pending: {st.pending} (starts the next time the app is opened from cold: close it, then open it)</div>}
      {st.resetByHand && !st.pending && <div>Reset by hand: staying on the built-in bundle; only a newer push will be fetched.</div>}
      <pre style={{ margin: '6px 0', maxHeight: 110, overflow: 'auto', whiteSpace: 'pre-wrap', opacity: 0.8 }}>{st.log.slice(-8).join('\n') || 'no events yet'}</pre>
      <button
        className="ghost"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void import('./ota').then((m) => m.resetToBuiltin()).finally(() => setBusy(false));
        }}
      >
        Reset to built-in
      </button>
    </div>
  );
}

export default function Panel({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('Measuring…');
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const [, again] = useState(0);
  const [strip, setStripOn] = useState(stripWanted);
  useEffect(() => {
    let alive = true;
    const refresh = () => loadReport().then((report) => report()).then((t) => alive && setText(t));
    void refresh();
    const id = window.setInterval(refresh, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // The WebView may refuse the clipboard API; select the text and use the old way.
      area.current?.select();
      document.execCommand('copy');
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="sheet-wrap" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Measurements">
        <div className="grabber" />
        <div className="sheet-head">
          <h2>Measurements</h2>
          <button className="ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="sheet-body">
          <textarea
            ref={area}
            readOnly
            value={text}
            rows={16}
            style={{ width: '100%', boxSizing: 'border-box', background: 'var(--surface)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 10, padding: 10, font: '12px/1.45 ui-monospace,monospace' }}
          />
          <div style={{ display: 'grid', gap: 6, margin: '10px 0', fontSize: 13 }}>
            {SWITCHES.map(({ k, label }) => (
              <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={flags[k]}
                  onChange={(e) => {
                    setFlag(k, e.target.checked);
                    again((n) => n + 1);
                  }}
                />
                {label}
              </label>
            ))}
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={strip}
                onChange={(e) => {
                  setStrip(e.target.checked);
                  setStripOn(e.target.checked);
                }}
              />
              Frame-time strip on the editor (for screen recording)
            </label>
          </div>
          {__NATIVE_BUILD__ && <Updates />}
          <button className="primary wide" onClick={copy}>
            {copied ? 'Copied' : 'Copy report'}
          </button>
          <p className="hint">Open a template for a few seconds (then come back here and copy) and export once, so the numbers are filled in.</p>
        </div>
      </div>
    </div>
  );
}
