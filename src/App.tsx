import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fontsReady } from './engine/fonts';
import type { Template } from './engine/types';
import { STRINGS, type Lang } from './i18n';
import { loadSample } from './engine/samples';
import { Editor, keepSamples, newDraft, sampleTiers, type Draft } from './ui/Editor';
import { ExportSheet } from './ui/ExportSheet';
import { DiscardDialog } from './ui/DiscardDialog';
import { sameEdits } from './ui/draftEdits';
import { Home } from './ui/Home';
import { haptic, transition } from './ui/motion';
import { setScreen } from './platform/measure';
import { closeTopOverlay, listenNativeBack } from './platform/back';
import { isNative } from './platform';

// A refresh inside the editor reloads on Home but keeps the editor's history entry: step off it now, or Home would need two backs.
if (history.state?.editor) history.back();

export function App() {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('postique.lang') === 'hi' ? 'hi' : 'en'));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [exporting, setExporting] = useState(false);
  // Bumped when the Save sheet sends the person back to the Photos tab.
  const [reviewKey, setReviewKey] = useState(0);
  const [, setFontsLoaded] = useState(false);
  const s = STRINGS[lang];
  const homeScroll = useRef(0);

  // The measurement build counts editor frames only while the editor is showing and no export runs; Home's scrolling is metered apart.
  useEffect(() => setScreen(!draft ? 'home' : exporting ? 'other' : 'editor'), [draft, exporting]);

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
  const screen = !draft ? 'home' : exporting ? 'save' : 'editor';
  useEffect(() => {
    if (isNative) console.log('[postique] screen ' + screen);
  }, [screen]);

  // Back goes one level at a time: an open sheet or panel closes first, then the editor returns to Home (see platform/back.ts).
  // Leaving an edited editor asks first. "Edited" = the draft is no longer the one from when the template opened or was last saved.
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const savedDraft = useRef<Draft | null>(null);
  const edited = () => !!draftRef.current && !!savedDraft.current && !sameEdits(draftRef.current, savedDraft.current);
  // The draft being opened, from the tap until the editor shows (a view transition can take a moment). Back in that gap cancels the open.
  const opening = useRef<Draft | null>(null);
  const [confirm, setConfirm] = useState(false);
  const showHome = () =>
    transition(() => {
      setConfirm(false);
      setExporting(false);
      setDraft(null);
    });
  // Leaves outright, taking the editor's history entry with it (the popstate that follows finds no editor and is ignored).
  const leave = () => {
    draftRef.current = null;
    history.back();
    showHome();
  };
  // The editor's own back arrow and the phone's back button, once nothing else is open on top.
  const requestLeave = () => {
    if (opening.current) {
      opening.current = null;
      history.back();
      return true;
    }
    if (!draftRef.current) return false;
    if (edited()) setConfirm(true);
    else leave();
    return true;
  };
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const d = draftRef.current;
      if (opening.current) {
        // The browser already stepped back off the entry the open pushed: just drop the open.
        opening.current = null;
        return;
      }
      if (!d) {
        // Forward onto an editor entry from earlier: step off it again.
        if (e.state?.editor) history.back();
        return;
      }
      const keep = closeTopOverlay() || (edited() && (setConfirm(true), true));
      // The browser already stepped back off the editor's entry: put it back, so the editor is still one back away.
      if (keep) history.pushState({ editor: d.tpl.id }, '');
      else showHome();
    };
    window.addEventListener('popstate', onPop);
    const stopNative = listenNativeBack(requestLeave);
    return () => {
      window.removeEventListener('popstate', onPop);
      stopNative();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const open = async (t: Template) => {
    if (opening.current || draftRef.current) return;
    haptic();
    keepSamples();
    homeScroll.current = window.scrollY;
    // Set at once, before the preload below, so a back press during it can cancel the open (see `opening`).
    history.pushState({ editor: t.id }, '');
    const fresh = newDraft(t);
    savedDraft.current = fresh;
    opening.current = fresh;
    // The sample photos the editor will show are loaded (and decoded) before the screen transition starts, so nothing
    // arrives and redraws while the intro plays. Capped, so a slow network never holds the open back for long.
    try {
      const tiers = sampleTiers(fresh);
      await Promise.race([Promise.all(t.samples.map((id, i) => loadSample(id, tiers[i], true))), new Promise((r) => setTimeout(r, 450))]);
    } catch {
      // The preload only makes the intro smoother; the editor opens without it.
    }
    // Back was pressed meanwhile: the open was dropped.
    if (opening.current !== fresh) return;
    transition(() => {
      if (opening.current !== fresh) return;
      opening.current = null;
      setDraft(fresh);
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
        onBack={requestLeave}
        onExport={() => {
          haptic();
          setExporting(true);
        }}
      />
      {confirm && <DiscardDialog s={s} onKeep={() => setConfirm(false)} onDiscard={leave} />}
      {exporting && (
        <ExportSheet
          d={draft}
          s={s}
          setWatermark={(v) => setDraft((d) => (d ? { ...d, watermark: v } : d))}
          onClose={() => setExporting(false)}
          onSaved={() => (savedDraft.current = draftRef.current)}
          onReview={() => {
            setExporting(false);
            setReviewKey((k) => k + 1);
          }}
        />
      )}
    </>
  );
}
