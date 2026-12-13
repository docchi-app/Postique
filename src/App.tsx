import { useEffect, useState } from 'react';
import { clearSceneCache } from './engine/scenes';
import type { Template } from './engine/types';
import { STRINGS, type Lang } from './i18n';
import { Editor, newDraft, type Draft } from './ui/Editor';
import { ExportSheet } from './ui/ExportSheet';
import { Home } from './ui/Home';

export function App() {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('postique.lang') === 'hi' ? 'hi' : 'en'));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [exporting, setExporting] = useState(false);
  const [, setFontsReady] = useState(false);
  const s = STRINGS[lang];

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('postique.lang', l);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    // Sample pictures use fonts, so draw them again once fonts have loaded.
    document.fonts?.ready.then(() => {
      clearSceneCache();
      setFontsReady(true);
    });
  }, []);

  // The phone's back button leaves the editor instead of the app.
  useEffect(() => {
    const onPop = () => {
      setExporting(false);
      setDraft(null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const open = (t: Template) => {
    history.pushState({ editor: t.id }, '');
    setDraft(newDraft(t));
    window.scrollTo(0, 0);
  };

  if (!draft) return <Home s={s} lang={lang} setLang={setLang} onPick={open} />;

  return (
    <>
      <Editor
        d={draft}
        set={(fn) => setDraft((d) => (d ? fn(d) : d))}
        s={s}
        lang={lang}
        onBack={() => history.back()}
        onExport={() => setExporting(true)}
      />
      {exporting && (
        <ExportSheet
          d={draft}
          s={s}
          setWatermark={(v) => setDraft((d) => (d ? { ...d, watermark: v } : d))}
          onClose={() => setExporting(false)}
        />
      )}
    </>
  );
}
