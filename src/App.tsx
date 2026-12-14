import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fontsReady } from './engine/fonts';
import type { Template } from './engine/types';
import { STRINGS, type Lang } from './i18n';
import { Editor, newDraft, type Draft } from './ui/Editor';
import { ExportSheet } from './ui/ExportSheet';
import { Home } from './ui/Home';
import { haptic, transition } from './ui/motion';
import { setScreen } from './platform/measure';
import { closeTopOverlay, listenNativeBack } from './platform/back';
import { isNative } from './platform';

/** React's dev double-run of effects must not step back twice. */
const staleStep = { done: false };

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

  // The app and the logs know which screen is up (the emulator smoke test, android/ci/smoke.sh, reads this line).
  useEffect(() => {
    if (isNative) console.log('[postique] screen ' + (!draft ? 'home' : exporting ? 'save' : 'editor'));
  }, [draft, exporting]);

  // Back goes one level at a time: an open sheet or panel closes first, then the editor returns to Home (see platform/back.ts).
  const editorId = useRef<string | null>(null);
  editorId.current = draft ? draft.tpl.id : null;
  // The arrow in the editor's header leaves the editor outright, even with a panel open; the phone's back closes the panel first.
  const arrow = useRef(false);
  const leaveEditor = () => {
    if (!editorId.current) return false;
    // The editor's history entry goes with it; the popstate below does the actual leaving.
    history.back();
    return true;
  };
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (!editorId.current) {
        // Forward onto an editor entry from earlier, or a refresh inside the editor: step off it again.
        if (e.state?.editor) history.back();
        return;
      }
      if (arrow.current) arrow.current = false;
      else if (closeTopOverlay()) {
        // The browser already stepped back off the editor's entry: put it back, so the editor is still one back away.
        history.pushState({ editor: editorId.current }, '');
        return;
      }
      transition(() => {
        setExporting(false);
        setDraft(null);
      });
    };
    window.addEventListener('popstate', onPop);
    // A refresh inside the editor reloads on Home but keeps the editor's history entry: step off it now, or Home would need two backs.
    if (history.state?.editor && !staleStep.done) {
      staleStep.done = true;
      history.back();
    }
    const stopNative = listenNativeBack(() => leaveEditor());
    return () => {
      window.removeEventListener('popstate', onPop);
      stopNative();
    };
  }, []);

  const open = (t: Template) => {
    haptic();
    homeScroll.current = window.scrollY;
    history.pushState({ editor: t.id }, '');
    transition(() => {
      setDraft(newDraft(t));
      window.scrollTo(0, 0);
    });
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
        onBack={() => {
          arrow.current = true;
          history.back();
        }}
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
