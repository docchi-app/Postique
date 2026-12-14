import { useEffect, useRef, useState } from 'react';
import { isNative } from './index';
import { useBack } from './back';
import { markHomeReady, report } from './measure';

/**
 * The build number on Home, app only. Tapping it five times opens the measurement panel (P0).
 * On the website it renders nothing.
 */
export function VersionLabel() {
  return isNative ? <Label /> : null;
}

function Label() {
  const [open, setOpen] = useState(false);
  useBack(open, () => setOpen(false));
  const taps = useRef<number[]>([]);
  useEffect(markHomeReady, []);
  return (
    <>
      <button
        className="ver"
        style={{ background: 'none', border: 0, color: 'inherit', opacity: 0.4, font: 'inherit', fontSize: 11, padding: '12px 8px' }}
        onClick={() => {
          const now = Date.now();
          taps.current = [...taps.current.filter((t) => now - t < 2000), now];
          if (taps.current.length >= 5) {
            taps.current = [];
            setOpen(true);
          }
        }}
      >
        {__APP_BUILD__}
      </button>
      {open && <Panel onClose={() => setOpen(false)} />}
    </>
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('Measuring…');
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    let alive = true;
    const refresh = () => report().then((t) => alive && setText(t));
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
            rows={11}
            style={{ width: '100%', boxSizing: 'border-box', background: 'var(--surface)', color: 'inherit', border: '1px solid var(--line)', borderRadius: 10, padding: 10, font: '12px/1.45 ui-monospace,monospace' }}
          />
          <button className="primary wide" onClick={copy}>
            {copied ? 'Copied' : 'Copy report'}
          </button>
          <p className="hint">Open a template for a few seconds and export once before copying, so the numbers are filled in.</p>
        </div>
      </div>
    </div>
  );
}
