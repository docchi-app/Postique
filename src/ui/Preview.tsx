/**
 * Full-screen preview (editor v2, owner O1): the post plays as it will look, in the frame of the app it is going to
 * (Story · Status · Reels), and the export actions live here. "Save to phone" and "Share" open the Save sheet (ExportSheet),
 * which starts that job by itself.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { LiveCanvas } from './LiveCanvas';
import { haptic } from './motion';
import { useScrollLock } from './useScrollLock';
import { useBack } from '../platform/back';
import { isNative } from '../platform';
import type { RenderInput } from '../engine/render';
import type { Strings } from '../i18n';
import { STRIP_VIEW } from '../engine/strip';
import { SLIDE_W } from '../engine/types';
import { mr } from '../music/strings-reel';
import { reelClock, useReelSound } from './reels/useSound';
import type { MusicCtx } from './reels/useMusic';

/** The part of the strip's width that is the current slide; the rest is the peek of the neighbours (the editor shows it, the full-screen preview does not). */
const SLIDE_SHARE = SLIDE_W / STRIP_VIEW.w;

/** A Reel with no song: what the sound hook is given when the template has none. */
const NO_MUSIC: MusicCtx = { m: undefined, song: null, state: 'none', beat: undefined, start: 0, seconds: 0 };

export type FormatOpt = { id: string; label: string };

type Props = {
  input: RenderInput;
  /** Width / height of what is shown (one slide of a carousel is shown at a time). */
  ar: number;
  /** Design-unit width of what is shown, so a carousel view can be sized from its peek view. */
  carousel: boolean;
  pages: number;
  slide: number;
  onSlide: (i: number) => void;
  profile?: boolean;
  /** Story/Status/Reels (story posts) or Puzzle/Profile: the frame the post is shown in. */
  formats?: { value: string; options: FormatOpt[]; set: (id: string) => void };
  /** Safe-zone overlay of the chosen frame (story posts). */
  overlay?: ReactNode;
  /** A Reel's song (music R1, W3b): the preview plays it from the first beat and shows "Playing with <song>" or "No music". Absent on templates that are not Reels. */
  music?: MusicCtx;
  s: Strings;
  strings: { title: string; close: string; save: string; share: string; replay: string; frame: string };
  onClose: () => void;
  /** Which button was pressed. */
  onExport: (mode: 'save' | 'share') => void;
  /** "Made with Postique", switched before saving. Absent where the post has no such choice. */
  watermark?: { on: boolean; set: (v: boolean) => void };
};

export function Preview({ input, ar, carousel, pages, slide, onSlide, profile, formats, overlay, music, s, strings: t, onClose, onExport, watermark }: Props) {
  useBack(true, onClose);
  useScrollLock();
  // The emulator smoke test (android/ci/smoke.sh) waits for these lines, like the screen lines of App.tsx.
  useEffect(() => {
    if (!isNative) return;
    console.log('[postique] screen preview');
    return () => console.log('[postique] screen preview-closed');
  }, []);
  const room = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [replay, setReplay] = useState(0);
  // The tap that opened this screen was the gesture: the song starts by itself, from the first beat, and stops when the screen closes.
  const sound = useReelSound(music ?? NO_MUSIC, true);
  const ms = mr();
  const startSound = sound.start;
  // The Save sheet opens over this screen: the song stops, so it does not play through the export.
  const send = (mode: 'save' | 'share') => (sound.stop(), onExport(mode));
  const canPlay = !!music && music.state === 'ready' && !!music.m && music.m.vol > 0;
  useEffect(() => {
    if (canPlay) void startSound();
  }, [canPlay]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = room.current;
    if (!el) return;
    const m = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    m();
    const ro = new ResizeObserver(m);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // A carousel keeps the strip (swipe works) but is cropped to the current slide, centred, so no sliver of the next one shows.
  const pw = box.w ? Math.max(72, Math.min((box.w - 32) / (carousel ? SLIDE_SHARE : 1), (box.h - 16) * ar)) : 0;
  return (
    <div className="pv" role="dialog" aria-modal="true" aria-label={t.title}>
      <header className="pv-top">
        <button className="v2-back" onClick={onClose} aria-label={t.close}>
          ✕
        </button>
        <span className="pv-title">{t.title}</span>
        <button className="v2-hbtn" aria-label={t.replay} title={t.replay} onClick={() => (haptic(), setReplay((n) => n + 1), canPlay && void startSound())}>
          ↻
        </button>
      </header>
      <div className="pv-room" ref={room}>
        {pw > 0 && (
          <div className={'pv-clip' + (carousel ? ' crop' : '')} style={{ '--clip': pw * (carousel ? SLIDE_SHARE : 1) + 'px' } as CSSProperties}>
            <div className={'preview' + (carousel ? ' carousel strip' : '')} style={{ '--ar': ar, '--pw': pw + 'px' } as CSSProperties}>
              <LiveCanvas
                key={profile ? 'profile' : 'plain'}
                className="preview-canvas"
                input={{ ...input, guides: false }}
                replayKey={replay}
                slide={slide}
                strip={carousel}
                profile={profile}
                onSlide={onSlide}
                maxDpr={1.5}
                audioClock={canPlay ? reelClock : undefined}
                audioStart={music?.start ?? 0}
              />
              {overlay}
            </div>
          </div>
        )}
      </div>
      {music && (
        <p className="pv-music" role="status">
          {canPlay ? ms.previewWith(music.song?.title ?? '') : ms.previewNone}
        </p>
      )}
      {carousel && pages > 1 && (
        <div className="pv-dots" role="group">
          {Array.from({ length: pages }, (_, i) => (
            <button key={i} className={'pchip' + (i === slide ? ' on' : '')} aria-pressed={i === slide} aria-label={s.slideChip(i + 1, pages)} onClick={() => onSlide(i)}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
      {formats && (
        <div className="fmt pv-fmt" role="group" aria-label={t.frame}>
          <span className="fmt-l">{t.frame}</span>
          {formats.options.map((o) => (
            <button key={o.id} className={'fmt-b' + (formats.value === o.id ? ' on' : '')} aria-pressed={formats.value === o.id} onClick={() => (haptic(), formats.set(o.id))}>
              {o.label}
            </button>
          ))}
        </div>
      )}
      {watermark && (
        <label className="toggle pv-mark">
          <input type="checkbox" checked={watermark.on} onChange={(e) => (haptic(), watermark.set(e.target.checked))} />
          <span className="knob" />
          <span>{s.watermark}</span>
        </label>
      )}
      <footer className="pv-actions">
        <button className="primary wide" onClick={() => send('save')}>
          {t.save}
        </button>
        <button className="chip wide" onClick={() => send('share')}>
          {t.share}
        </button>
      </footer>
    </div>
  );
}
