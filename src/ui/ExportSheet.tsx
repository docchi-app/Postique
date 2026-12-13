import { useEffect, useMemo, useState } from 'react';
import { download, exportImage, exportVideo, shareOrDownload, videoFormat, type Exported } from '../engine/export';
import { applyFilter } from '../engine/photo';
import type { Strings } from '../i18n';
import { slotImages, type Draft } from './Editor';

type Props = { d: Draft; setWatermark: (v: boolean) => void; s: Strings; onClose: () => void };

export function ExportSheet({ d, setWatermark, s, onClose }: Props) {
  const fmt = useMemo(videoFormat, []);
  const [kind, setKind] = useState<'video' | 'image'>(fmt ? 'video' : 'image');
  const [state, setState] = useState<'idle' | 'making' | 'ready' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [out, setOut] = useState<Exported | null>(null);
  const url = useMemo(() => (out ? URL.createObjectURL(out.blob) : ''), [out]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  async function make() {
    setState('making');
    setProgress(0);
    try {
      // Full-size photos for the export, not the preview copies.
      const photos = slotImages(d).map((i) => applyFilter(i, d.filter, d.strength));
      const input = { template: d.tpl, photos, text: d.text, accent: d.accent, watermark: d.watermark };
      const res = kind === 'video' ? await exportVideo(input, setProgress) : await exportImage(input);
      setOut(res);
      setState('ready');
    } catch (e) {
      console.error(e);
      setState('error');
    }
  }

  return (
    <div className="sheet-wrap" onClick={(e) => e.target === e.currentTarget && state !== 'making' && onClose()}>
      <div className="sheet" role="dialog" aria-label={s.exportTitle}>
        <div className="sheet-head">
          <h2>{state === 'ready' ? s.ready : s.exportTitle}</h2>
          {state !== 'making' && (
            <button className="ghost" onClick={onClose} aria-label={s.close}>
              ✕
            </button>
          )}
        </div>

        {state === 'idle' || state === 'error' ? (
          <>
            <div className="kinds">
              <button className={'kind' + (kind === 'video' ? ' on' : '')} onClick={() => setKind('video')} disabled={!fmt}>
                <span className="kind-title">▶ {s.video}</span>
                <span className="kind-sub">{fmt ? s.videoSub(d.tpl.duration, fmt.ext) : s.noVideo}</span>
              </button>
              <button className={'kind' + (kind === 'image' ? ' on' : '')} onClick={() => setKind('image')}>
                <span className="kind-title">▢ {s.image}</span>
                <span className="kind-sub">{s.imageSub}</span>
              </button>
            </div>
            {kind === 'video' && fmt?.ext === 'webm' && <p className="warn">{s.webmNote}</p>}
            <label className="toggle">
              <input type="checkbox" checked={d.watermark} onChange={(e) => setWatermark(e.target.checked)} />
              <span className="knob" />
              <span>{s.watermark}</span>
            </label>
            {state === 'error' && <p className="warn">{s.error}</p>}
            <button className="primary wide" onClick={make}>
              {s.make}
            </button>
          </>
        ) : state === 'making' ? (
          <div className="making">
            <p>{kind === 'video' ? s.making : s.makingImg}</p>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${Math.round((kind === 'video' ? progress : 0.6) * 100)}%` }} />
            </div>
          </div>
        ) : (
          out && (
            <>
              <div className="result">
                {out.type.startsWith('video') ? (
                  <video src={url} autoPlay loop muted playsInline controls />
                ) : (
                  <img src={url} alt="" />
                )}
              </div>
              <div className="row">
                <button className="primary wide" onClick={() => shareOrDownload(out)}>
                  {s.share}
                </button>
                <button className="secondary wide" onClick={() => download(out)}>
                  {s.download}
                </button>
              </div>
              <p className="hint">{s.shareNote}</p>
              <button className="link center" onClick={() => setState('idle')}>
                {s.again}
              </button>
            </>
          )
        )}
      </div>
    </div>
  );
}
