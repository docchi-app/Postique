import { useEffect, useRef, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Img } from '../../engine/types';
import { fxImg, keptRows } from '../../engine/doc/photofx';
import { CHAT_CROP } from '../../engine/doc/chatLayouts';
import { lineAt, type Cover } from '../../engine/doc/chatlines';
import { useBack } from '../../platform/back';
import { useScrollLock } from '../../ui/useScrollLock';
import { haptic } from '../../ui/motion';
import { ITEMS_STR } from '../strings-b3';

/*
 * "Hide a line" (Customer love): the kept part of the screenshot at the width of the screen. A tap on a line covers it, a tap on a covered line uncovers it;
 * each tap is one change of the draft (one Undo). The picture shown is the one the post is drawn from (`fxImg`), so what is covered here is covered in every
 * saved file; the dashed outlines are only here, to find a cover again.
 */
export function HideLines({ img, blur, hi, onChange, onClose }: { img: Img; blur: boolean; hi: boolean; onChange: (covers: Cover[]) => void; onClose: () => void }) {
  const T = ITEMS_STR[hi ? 'hi' : 'en'];
  useBack(true, onClose);
  useScrollLock();
  const cv = useRef<HTMLCanvasElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => done.current?.focus(), []);
  const { sy, sh } = keptRows(img, CHAT_CROP);
  const covers = img.covers ?? [];
  useEffect(() => {
    const c = cv.current;
    const pic = fxImg(img, CHAT_CROP, blur);
    if (!c || !pic) return;
    // our own copy: the shared one can be thrown away while this is open
    c.width = pic.w;
    c.height = pic.h;
    c.getContext('2d')!.drawImage(pic.el, 0, 0);
  }, [img, blur]);
  const tap = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (sy + ((e.clientY - r.top) / r.height) * sh) / img.h;
    haptic();
    const over = (px: number, py: number) => covers.findIndex((c) => px >= c[0] && px <= c[0] + c[2] && py >= c[1] && py <= c[1] + c[3]);
    const line = lineAt(img, x, y);
    // a tap just beside a covered line finds that line again: it uncovers it too
    const on = over(x, y) >= 0 ? over(x, y) : over(line[0] + line[2] / 2, line[1] + line[3] / 2);
    onChange(on >= 0 ? covers.filter((_, k) => k !== on) : [...covers, line]);
  };
  return createPortal(
    <div className="hl" role="dialog" aria-modal="true" aria-label={T.hideLine}>
      <div className="hl-top">
        <p>{T.hideLineHow}</p>
        <button ref={done} className="chip on" onClick={() => (haptic(), onClose())}>{T.done}</button>
      </div>
      <div className="hl-scroll">
        <div className="hl-pic" onClick={tap}>
          <canvas ref={cv} role="img" aria-label={T.hideLineHow} />
          {covers.map(([x, y, w, h]) => {
            const t = Math.max(0, (y * img.h - sy) / sh);
            const b = Math.min(1, ((y + h) * img.h - sy) / sh);
            return b > t && <i key={`${x},${y}`} aria-hidden style={{ left: `${x * 100}%`, width: `${w * 100}%`, top: `${t * 100}%`, height: `${(b - t) * 100}%` }} />;
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}
