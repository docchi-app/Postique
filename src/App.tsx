import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fontsReady } from './engine/fonts';
import type { Template } from './engine/types';
import { STRINGS, type Lang } from './i18n';
import { loadSample } from './engine/samples';
import { Editor, keepSamples, newDraft, sampleTiers, type Draft } from './ui/Editor';
import { ExportSheet } from './ui/ExportSheet';
import { Home } from './ui/Home';
import { haptic, transition } from './ui/motion';
import { setScreen } from './platform/measure';

export function App() {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('postique.lang') === 'hi' ? 'hi' : 'en'));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [exporting, setExporting] = useState(false);
  // Bumped when the Save sheet sends the person back to the Photos tab.
  const [reviewKey, setReviewKey] = useState(0);
  const [, setFontsLoaded] = useState(false);
  const s = STRINGS[lang];
  const homeScroll = useRef(0);

  // The measurement build counts editor frames only while the editor is showing and no export runs.
  useEffect(() => setScreen(draft && !exporting ? 'editor' : 'other'), [draft, exporting]);

  // Coming back to Home lands where you left it.
  useLayoutEffect(() => {
    if (!draft) window.scrollTo(0, homeScroll.current);
  }, [draft]);

  const setLang = (l: Lang) => {
    if (l === lang) return;
    haptic();
    transition(() => {
      setLangState(l);
      document.documentElement.lang = l;
    });
    localStorage.setItem('postique.lang', l);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Sample pictures use fonts, so they are drawn again once fonts are in.
  useEffect(() => {
    fontsReady().then(() => setFontsLoaded(true));
  }, []);

  // The phone's back button leaves the editor instead of the app.
  useEffect(() => {
    const onPop = () =>
      transition(() => {
        setExporting(false);
        setDraft(null);
      });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const opening = useRef(false);
  const open = async (t: Template) => {
    if (opening.current) return;
    opening.current = true;
    try {
      haptic();
      keepSamples();
      homeScroll.current = window.scrollY;
      const d = newDraft(t);
      // The sample photos the editor will show are loaded (and decoded) before the screen transition starts, so nothing
      // arrives and redraws while the intro plays. Capped, so a slow network never holds the open back for long.
      const tiers = sampleTiers(d);
      await Promise.race([Promise.all(t.samples.map((id, i) => loadSample(id, tiers[i], true))), new Promise((r) => setTimeout(r, 450))]);
      history.pushState({ editor: t.id }, '');
      transition(() => {
        setDraft(d);
        window.scrollTo(0, 0);
      });
    } finally {
      opening.current = false;
    }
  };

  if (!draft) return <Home s={s} lang={lang} setLang={setLang} onPick={open} />;

  return (
    <>
      <Editor
        d={draft}
        set={(fn) => setDraft((d) => (d ? fn(d) : d))}
        s={s}
        lang={lang}
        reviewKey={reviewKey}
        onBack={() => history.back()}
        onExport={() => {
          haptic();
          setExporting(true);
        }}
      />
      {exporting && (
        <ExportSheet
          d={draft}
          s={s}
          setWatermark={(v) => setDraft((d) => (d ? { ...d, watermark: v } : d))}
          onClose={() => setExporting(false)}
          onReview={() => {
            setExporting(false);
            setReviewKey((k) => k + 1);
          }}
        />
      )}
    </>
  );
}
