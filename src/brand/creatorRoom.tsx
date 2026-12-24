/*
 * Where the editor will put a Creator post's picture the first time it opens. How high its tools stand depends on the post (a chat has a switch more, a
 * Before and after a row less) and on the language, so it is not guessed: the same Items panel is laid out once, unseen, in the editor's own classes, read
 * and taken away again before anything is drawn. Mirrors three sums of Editor.tsx: the sheet's fit (`halfFitH`), the stage's room (`box`) and the width (`pw`).
 */
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { Draft } from '../ui/Editor';
import type { Lang } from '../i18n';
import { ItemsPanel } from '../creator/panels/items';
import { WhatIsIt } from '../creator/share/WhatIsIt';
import { creatorR1 } from '../ui/shellFlags';
import { isScrolling } from '../ui/scrolling';
import { arriving, type Place } from './arrive';

const no = () => {};

/** `ratio` and `peek` as in arrive(). Null: not a Creator post, or the wide screen's layout. */
export function creatorRoom(d: Draft | undefined, strip: boolean, ratio: number, peek: number, lang: Lang): Place | null {
  if (!d?.creator || !creatorR1() || matchMedia('(min-width: 900px)').matches) return null;
  const host = document.createElement('div');
  host.className = 'editor v2 cr-it is-open' + (strip ? ' a-car' : '');
  host.style.visibility = 'hidden';
  host.style.setProperty('--vvh', innerHeight + 'px');
  host.inert = true;
  // Thumb draws nothing in here.
  host.dataset.measure = '';
  const root = createRoot(host);
  try {
    document.body.append(host);
    flushSync(() =>
      root.render(
        <>
          <header className="v2-top" />
          <div className="v2-stage">
            <div className={'v2-fit' + (strip ? ' hug' : '')} />
            {strip && (
              <div className="v2-pager c a-row cr-fmt-row">
                <div className="vp cr">
                  <button className="vp-b" />
                </div>
              </div>
            )}
            <div className={'v2-pager c a-row' + (strip ? ' car' : '')}>
              <button className="pchip" />
            </div>
          </div>
          <div className="v2-dock a">
            <WhatIsIt d={d} set={no} lang={lang} />
            <div className="a-sheet half">
              <div className="a-head">
                <button className="v2-hbtn" />
              </div>
              <div className="a-ghost">
                <div className="a-scroll">
                  <div className="h-panel hz a-body">
                    <ItemsPanel d={d} set={no} hi={lang === 'hi'} addPhotos={no} fillSlot={no} />
                  </div>
                </div>
              </div>
            </div>
            <div className="v2-bar" />
          </div>
        </>,
      ),
    );
    const el = (s: string) => host.querySelector<HTMLElement>(s)!;
    const need = Math.ceil(1 + el('.a-head').offsetHeight + el('.a-body').offsetHeight);
    // Read, so no longer needed: with it in there the new height would restyle every row of the panel (inherited).
    el('.a-ghost').remove();
    el('.a-sheet').style.setProperty('--a-fit', need + 'px');
    const stage = el('.v2-stage');
    const fit = el('.v2-fit');
    const pad = parseFloat(getComputedStyle(fit).paddingTop);
    const rows = () => [...host.querySelectorAll<HTMLElement>('.v2-pager')].reduce((n, r) => n + r.offsetHeight, 0);
    // The slide's neighbours show beside it: `w` is the slide, as wide as `peek` of the editor's picture.
    const wide = () => Math.min((stage.clientWidth - (strip ? 0 : 24)) * peek, (stage.clientHeight - rows() - 2 * pad) / ratio);
    let w = wide();
    // A carousel's stage is as high as its slide, and the room left over goes above it. With no room left the rows give way down to their chips,
    // and the slide takes that: hence the second time.
    for (let i = 0; strip && i < 2; i++) {
      fit.style.height = w * ratio + 2 * pad + 'px';
      w = wide();
    }
    if (!(w > 24)) return null;
    return { x: (stage.clientWidth - w) / 2, y: fit.getBoundingClientRect().top + pad, w, tools: el('.v2-dock').getBoundingClientRect().top };
  } catch (e) {
    // Only the first guess is lost: the glide makes it good, as for any other post.
    console.error(e);
    return null;
  } finally {
    root.unmount();
    host.remove();
  }
}

let rehearsed = false;
/**
 * One measurement for nothing, while Home is idle: the first one is slow (cold fonts, styles and code), and it would fall between the tap and the cover.
 * Nothing is kept from it, so nothing can go stale. Never while the app's opening plays or the person scrolls, touches or opens something: it then waits for the next quiet second.
 */
export function rehearseRoom(make: () => Promise<Draft>, lang: Lang): () => void {
  if (rehearsed || matchMedia('(min-width: 900px)').matches) return no;
  let timer = 0;
  let turn = 0;
  const later = () => {
    turn++;
    clearTimeout(timer);
    timer = window.setTimeout(() => void run(turn), 1000);
  };
  const stop = () => {
    turn++;
    clearTimeout(timer);
    window.removeEventListener('pointerdown', later, true);
  };
  const idle = () => new Promise<void>((r) => ('requestIdleCallback' in window ? window.requestIdleCallback(() => r()) : setTimeout(r, 0)));
  const run = async (mine: number) => {
    const quiet = () => mine === turn && !isScrolling() && !arriving() && !document.querySelector('.editor, #opening');
    try {
      await idle();
      const d = quiet() ? await make() : null;
      await idle();
      if (mine !== turn) return;
      if (!d || !quiet()) return later();
      rehearsed = true;
      creatorRoom(d, true, 1.25, 0.8, lang);
    } catch (e) {
      console.error(e);
    }
    stop();
  };
  window.addEventListener('pointerdown', later, { capture: true, passive: true });
  later();
  return stop;
}
