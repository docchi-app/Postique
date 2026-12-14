import { useMemo, useState, type CSSProperties } from 'react';
import { loadSamples, sampleImgs } from '../engine/samples';
import { defaultGrid, layoutOf } from '../engine/layout';
import { isCarousel, isPuzzle, pagesOf, type Category, type Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { TEMPLATES } from '../templates';
import { GUIDES } from '../templates/guides';
import { VersionLabel } from '../platform/MeasurePanel';
import { Credits } from './Credits';
import { LiveCanvas } from './LiveCanvas';
import { haptic, transition } from './motion';

/** Cards rise in on the first visit only; coming back from the editor should feel instant. */
let firstVisit = true;
/** The chosen category survives a trip to the editor and back. */
let lastCat: 'all' | Category = 'all';

const CATS: ('all' | Category)[] = ['all', 'trending', 'carousel', 'grids', 'flashy', 'friends', 'travel', 'birthday', 'shops', 'recap'];

type Props = {
  s: Strings;
  lang: Lang;
  setLang: (l: Lang) => void;
  onPick: (t: Template) => void;
};

export function Home({ s, lang, setLang, onPick }: Props) {
  const [cat, setCatState] = useState<'all' | Category>(lastCat);
  const setCat = (c: 'all' | Category) => {
    lastCat = c;
    setCatState(c);
  };
  const [intro] = useState(() => {
    const v = firstVisit;
    firstVisit = false;
    return v;
  });
  // Thumbnails are fetched only for cards that come near the screen. Until a photo has loaded, the card shows its
  // cartoon stand-in, which is the same shape, so nothing jumps. (A ref callback may return its own clean-up.)
  const watchCard = (t: Template) => (el: HTMLButtonElement | null) => {
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        void loadSamples(t.samples, 'thumb');
        io.disconnect();
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  };
  const list = useMemo(() => (cat === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.categories.includes(cat))), [cat]);

  return (
    <div className={'home' + (intro ? ' intro' : '')}>
      <header className="top">
        <div className="brand">
          <span className="logo">Postique</span>
          <span className="dot" />
        </div>
        <LangSwitch lang={lang} setLang={setLang} />
      </header>
      <p className="tagline">{s.tagline}</p>
      <nav className="chips" aria-label="Categories">
        {CATS.map((c) => (
          <button
            key={c}
            className={'chip' + (c === cat ? ' on' : '')}
            onClick={() => {
              if (c === cat) return;
              haptic();
              transition(() => setCat(c));
            }}
          >
            {s[c]}
          </button>
        ))}
      </nav>
      <div className="grid">
        {list.map((t, i) => (
          <button key={t.id} ref={watchCard(t)} className="card" style={{ '--i': i } as CSSProperties} onClick={() => onPick(t)}>
            <span className="card-frame">
              <LiveCanvas
                className="card-canvas"
                vtName={`card-${t.id}`}
                autoPan
                input={{
                  template: t,
                  photos: sampleImgs(t.samples, 'thumb'),
                  text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])),
                  accent: t.accents[0],
                  watermark: false,
                  grid: defaultGrid(t),
                }}
              />
              {isCarousel(t) && <span className="card-badge">⇆ {s.carouselBadge}</span>}
              {t.layouts && <span className="card-badge low">▦ {s.layoutsBadge(t.layouts.length)}</span>}
            </span>
            <span className="card-meta">
              <span className="card-name">{lang === 'hi' ? t.nameHi : t.name}</span>
              {GUIDES[t.id] && <span className="card-best">{GUIDES[t.id].best[lang === 'hi' ? 1 : 0]}</span>}
              <span className="card-sub">
                {isCarousel(t)
                  ? `${s.slides(pagesOf(t, layoutOf(t)))} · ${s.photos(t.slots)}`
                  : isPuzzle(t)
                    ? `${s.tiles((t.puzzle?.cols ?? 3) * Math.max(...(t.layouts ?? []).map((l) => l.rows ?? 3)))} · ${s.photos(t.slots)}`
                    : `${s.photos(t.slots)} · ${s.seconds(t.duration)}`}
              </span>
            </span>
          </button>
        ))}
      </div>
      <footer className="foot">
        <Credits s={s} />
        <VersionLabel />
      </footer>
    </div>
  );
}

export function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="lang" role="group" aria-label="Language">
      <span className="lang-pill" style={{ transform: lang === 'hi' ? 'translateX(100%)' : 'none' }} />
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
        EN
      </button>
      <button className={'hi' + (lang === 'hi' ? ' on' : '')} onClick={() => setLang('hi')}>
        हिं
      </button>
    </div>
  );
}
