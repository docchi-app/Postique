import { useEffect, useMemo, useState } from 'react';
import { downloadAll, exportImages, exportVideo, shareOrDownload, videoFormat, type Exported } from '../engine/export';
import { applyFilter, exportSide, forExport, IMAGE_SIDE, VIDEO_SIDE } from '../engine/photo';
import { drawScene } from '../engine/scenes';
import type { Img } from '../engine/types';
import { isCarousel } from '../engine/types';
import type { Strings } from '../i18n';
import { slotImages, type Draft } from './Editor';
import { haptic, useEased } from './motion';

type Props = { d: Draft; setWatermark: (v: boolean) => void; s: Strings; onClose: () => void };
type Kind = 'video' | 'image';

export function ExportSheet({ d, setWatermark, s, onClose }: Props) {
  const carousel = isCarousel(d.tpl);
  const fmt = useMemo(videoFormat, []);
  const [kind, setKind] = useState<Kind>(fmt && !carousel ? 'video' : 'image');
  const [state, setState] = useState<'idle' | 'making' | 'ready' | 'error'>('idle');
  const [target, setTarget] = useState(0);
  const shown = useEased(target, state === 'making' && kind === 'image' && !carousel ? 3 : 8);
  const [outs, setOuts] = useState<Exported[]>([]);
  const [closing, setClosing] = useState(false);
  const urls = useMemo(() => outs.map((o) => URL.createObjectURL(o.blob)), [outs]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const close = () => {
    if (state === 'making') return;
    setClosing(true);
  };

  async function make() {
    haptic();
    setState('making');
    setTarget(0);
    try {
      // Every photo is rebuilt from its original file, one at a time to keep memory low.
      const side = exportSide(kind === 'video' ? VIDEO_SIDE : IMAGE_SIDE, d.tpl.slots);
      const slots = slotImages(d);
      const photos: Img[] = [];
      for (const [k, i] of slots.entries()) {
        const best = await forExport(i, side, drawScene);
        const done = applyFilter(best, d.filter, d.strength);
        // The unfiltered copy is no longer needed: release its memory now.
        if (done !== best && best.el instanceof HTMLCanvasElement && best.el !== i.el) best.el.width = 0;
        photos.push(done);
        if (kind === 'image') setTarget(0.3 * ((k + 1) / slots.length));
      }
      const input = { template: d.tpl, photos, text: d.text, accent: d.accent, watermark: d.watermark };
      let res: Exported[];
      if (kind === 'video') {
        res = [await exportVideo(input, setTarget)];
      } else {
        // A single image is quick, so the bar glides most of the way while it works.
        if (!carousel) setTarget(0.92);
        await new Promise((r) => setTimeout(r, 60));
        res = await exportImages(input, carousel ? (p) => setTarget(0.3 + 0.7 * p) : undefined);
      }
      setTarget(1);
      // Let the bar finish before showing the result.
      await new Promise((r) => setTimeout(r, 380));
      setOuts(res);
      setState('ready');
      haptic();
    } catch (e) {
      console.error(e);
      setState('error');
    }
  }

  const label = kind === 'video' ? s.making : carousel ? s.makingSlides : s.makingImg;

  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet" role="dialog" aria-label={s.exportTitle} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}>
        <div className="grabber" />
        <div className="sheet-head">
          <h2>{state === 'ready' ? s.ready : s.exportTitle}</h2>
          {state !== 'making' && (
            <button className="ghost" onClick={close} aria-label={s.close}>
              ✕
            </button>
          )}
        </div>

        <div className="sheet-body" key={state === 'error' ? 'idle' : state}>
          {state === 'idle' || state === 'error' ? (
            <>
              <div className="kinds">
                {carousel ? (
                  <button className="kind on">
                    <span className="kind-title">⇆ {s.carouselOut}</span>
                    <span className="kind-sub">{s.carouselSub(d.tpl.pages ?? 3)}</span>
                  </button>
                ) : (
                  <>
                    <button className={'kind' + (kind === 'video' ? ' on' : '')} onClick={() => setKind('video')} disabled={!fmt}>
                      <span className="kind-title">▶ {s.video}</span>
                      <span className="kind-sub">{fmt ? s.videoSub(d.tpl.duration, fmt.ext) : s.noVideo}</span>
                    </button>
                    <button className={'kind' + (kind === 'image' ? ' on' : '')} onClick={() => setKind('image')}>
                      <span className="kind-title">▢ {s.image}</span>
                      <span className="kind-sub">{s.imageSub}</span>
                    </button>
                  </>
                )}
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
              <div className="making-row">
                <p>{label}</p>
                <span className="num">{Math.round(shown * 100)}%</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ transform: `scaleX(${shown})` }} />
              </div>
            </div>
          ) : (
            <>
              <div className={'result' + (outs.length > 1 ? ' many' : '')}>
                {outs.map((o, i) =>
                  o.type.startsWith('video') ? (
                    <video key={i} src={urls[i]} autoPlay loop muted playsInline controls />
                  ) : (
                    <img key={i} src={urls[i]} alt="" style={{ animationDelay: `${i * 60}ms` }} />
                  ),
                )}
              </div>
              <div className="row">
                <button className="primary wide" onClick={() => shareOrDownload(outs)}>
                  {s.share}
                </button>
                <button className="secondary wide" onClick={() => downloadAll(outs)}>
                  {s.download}
                </button>
              </div>
              <p className="hint">{s.shareNote}</p>
              <button className="link center" onClick={() => setState('idle')}>
                {s.again}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
