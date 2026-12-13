import { useMemo, useState, type CSSProperties } from 'react';
import { scene } from '../engine/scenes';
import { defaultGrid, layoutOf } from '../engine/layout';
import { isCarousel, isPuzzle, pagesOf, type Category, type Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { TEMPLATES } from '../templates';
import { GUIDES } from '../templates/guides';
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
          <button key={t.id} className="card" style={{ '--i': i } as CSSProperties} onClick={() => onPick(t)}>
            <span className="card-frame">
              <LiveCanvas
                className="card-canvas"
                vtName={`card-${t.id}`}
                autoPan
                input={{
                  template: t,
                  photos: t.samples.map(scene),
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
