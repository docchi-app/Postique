import { useMemo, useState } from 'react';
import { scene } from '../engine/scenes';
import type { Category, Template } from '../engine/types';
import type { Lang, Strings } from '../i18n';
import { TEMPLATES } from '../templates';
import { LiveCanvas } from './LiveCanvas';

const CATS: ('all' | Category)[] = ['all', 'trending', 'friends', 'travel', 'birthday', 'shops', 'recap'];

type Props = {
  s: Strings;
  lang: Lang;
  setLang: (l: Lang) => void;
  onPick: (t: Template) => void;
};

export function Home({ s, lang, setLang, onPick }: Props) {
  const [cat, setCat] = useState<'all' | Category>('all');
  const list = useMemo(() => (cat === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.categories.includes(cat))), [cat]);

  return (
    <div className="home">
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
          <button key={c} className={'chip' + (c === cat ? ' on' : '')} onClick={() => setCat(c)}>
            {s[c]}
          </button>
        ))}
      </nav>
      <div className="grid">
        {list.map((t) => (
          <button key={t.id} className="card" onClick={() => onPick(t)}>
            <LiveCanvas
              className="card-canvas"
              input={{
                template: t,
                photos: t.samples.map(scene),
                text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])),
                accent: t.accents[0],
                watermark: false,
              }}
            />
            <span className="card-meta">
              <span className="card-name">{lang === 'hi' ? t.nameHi : t.name}</span>
              <span className="card-sub">
                {s.photos(t.slots)} · {s.seconds(t.duration)}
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
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>
        EN
      </button>
      <button className={'hi' + (lang === 'hi' ? ' on' : '')} onClick={() => setLang('hi')}>
        हिं
      </button>
    </div>
  );
}
