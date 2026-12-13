import { useEffect, useMemo, useState } from 'react';
import { downloadAll, exportImages, exportVideo, shareOrDownload, videoFormat, type Exported } from '../engine/export';
import { applyFilter, exportSide, forExport, IMAGE_SIDE, VIDEO_SIDE } from '../engine/photo';
import { drawScene } from '../engine/scenes';
import { ensurePack } from '../engine/typestyle';
import type { Img } from '../engine/types';
import { isCarousel, isPuzzle } from '../engine/types';
import { layoutOf } from '../engine/layout';
import type { Strings } from '../i18n';
import { slotImages, visibleSlots, type Draft } from './Editor';
import { haptic, useEased } from './motion';

type Props = { d: Draft; setWatermark: (v: boolean) => void; s: Strings; onClose: () => void };
type Kind = 'video' | 'image';

export function ExportSheet({ d, setWatermark, s, onClose }: Props) {
  const puzzle = isPuzzle(d.tpl);
  // Carousels and puzzles save several images and are images only.
  const carousel = isCarousel(d.tpl) || puzzle;
  const tiles = (d.tpl.puzzle?.cols ?? 3) * (layoutOf(d.tpl, d.grid?.layout)?.rows ?? 3);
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
      // Only the photos the chosen layout uses are decoded.
      const used = visibleSlots(d);
      const side = exportSide(kind === 'video' ? VIDEO_SIDE : IMAGE_SIDE, used);
      const slots = slotImages(d).slice(0, used);
      const photos: Img[] = [];
      for (const [k, i] of slots.entries()) {
        const best = await forExport(i, side, drawScene);
        const done = applyFilter(best, d.filter, d.strength);
        // The unfiltered copy is no longer needed: release its memory now.
        if (done !== best && best.el instanceof HTMLCanvasElement && best.el !== i.el) best.el.width = 0;
        photos.push(done);
        if (kind === 'image') setTarget(0.3 * ((k + 1) / slots.length));
      }
      // The chosen type style's fonts must be in before anything is drawn for the file.
      await ensurePack(d.type.pack);
      const input = { template: d.tpl, photos, text: d.text, accent: d.accent, watermark: d.watermark, grid: d.grid, type: d.type };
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

  const label = kind === 'video' ? s.making : puzzle ? s.makingTiles : carousel ? s.makingSlides : s.makingImg;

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
                {puzzle ? (
                  <button className="kind on">
                    <span className="kind-title">▦ {s.puzzleOut}</span>
                    <span className="kind-sub">{s.puzzleSub(tiles)}</span>
                  </button>
                ) : carousel ? (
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
              {puzzle && <p className="post-hint">{s.puzzleHint}</p>}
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
              {puzzle && <p className="post-hint">{s.puzzleHint}</p>}
              <div className={'result' + (outs.length > 1 ? ' many' : '') + (puzzle ? ' tiles' : '')}>
                {outs.map((o, i) =>
                  o.type.startsWith('video') ? (
                    <video key={i} src={urls[i]} autoPlay loop muted playsInline controls />
                  ) : puzzle ? (
                    <span className="res-item" key={i}>
                      <img src={urls[i]} alt={s.postNo(i + 1, outs.length)} style={{ animationDelay: `${i * 60}ms` }} />
                      <span>{i + 1}</span>
                    </span>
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
