import { onFaces } from './engine/focus';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { App as CapApp } from '@capacitor/app';
import { fontsReady } from './engine/fonts';
import { designSize, isCarousel, SLIDE_H, SLIDE_W, type Template } from './engine/types';
import { stripViewOf } from './engine/strip';
import { STRINGS, type Lang } from './i18n';
import { loadSample, sampleImgs } from './engine/samples';
import { renderSlide } from './engine/design/slide';
import { Editor, OpeningShell, V2S, keepSamples, newDraft, sampleTiers, type Draft, type EditorUi } from './ui/Editor';
import { ExportSheet, type ExportMode } from './ui/ExportSheet';
import { DiscardDialog } from './ui/DiscardDialog';
import { sameEdits } from './ui/draftEdits';
import { Home } from './ui/Home';
import { TabBar, type Tab } from './ui/TabBar';
import { MusicTab } from './ui/MusicTab';
import { SongTemplates } from './music/ui/SongTemplates';
import { closeMusicOverlay } from './music/overlays';
import type { Song, SongSrc } from './music/types';
import { appLang, musicTab } from './ui/shellFlags';
import './ui/drafts.css';
import { Settings, type SettingsView } from './ui/Settings';
import { CapHost, RestoreOverlay } from './ui/CapPicker';
import { StartPhotos, startWith, usePhotoPicker, type Arranging, type StartJob } from './ui/StartPhotos';
import { hideUndoToast, undoToast } from './ui/undoToast';
import { haptic, reducedMotion, transition } from './ui/motion';
import { setScreen } from './platform/measure';
import { closeSheetOnPage, closeTopOverlay, guardOverlays, listenNativeBack } from './platform/back';
import { isNative } from './platform';
import { toast } from './platform/toast';
import * as db from './drafts/db';
import { CantOpen, decode, filesOf, photoIdsIn, templateOf } from './drafts/codec';
import { saver, type SaveState } from './drafts/queue';
import { draftsChanged } from './drafts/bus';
import { commitDeletes, markBroken, newId, templateName } from './drafts/store';
import { cancelDrafts } from './notify/cancel';
import { markSeen, noteDraftSaved, onNotifyTap, useSoftAsk, type TapRoute } from './notify/api';
import { readSide, SPLIT } from './ui/homeSplit';
import { NotifySheet } from './ui/NotifySheet';
import { creatorR1, templatePage } from './ui/shellFlags';
import { TemplatePage, type PageFrom } from './ui/TemplatePage';
import { afterOpening, skipOpening } from './brand/opening';
import { arrive, cancelArrive, covered, type Arrival } from './brand/arrive';
import { creatorRoom } from './brand/creatorRoom';
import { routeBar } from './brand/routeBar';
import { CreatorFirstRun } from './creator/FirstRun';
import { ShareIntake } from './creator/Intake';
import { CreatorShare } from './creator/share/CreatorShare';

// A refresh inside the editor (or Settings) reloads on Home but keeps their history entries: step off them now, or Home would need extra backs.
// Same for a Music-tab entry when the tab is off (an older bundle with the tab on, or the flag switched off since).
// The same for template pages: every entry carries the whole path (`tpls`), so one go() steps off all of it.
const leftover = () => {
  const st = history.state;
  return (st?.tpls?.length ?? 0) + (st?.editor || st?.settings || st?.guard || (st?.tab && !musicTab()) ? 1 : 0);
};
// The app restores scroll itself: the browser would put a page's scroll on Home.
if (templatePage()) history.scrollRestoration = 'manual';
if (leftover()) {
  // Settings over the editor has one entry more than the state tells: go on until a clean one, before the app's own listener sees it.
  const off = () => window.removeEventListener('popstate', unwind);
  const unwind = (e: PopStateEvent) => {
    const k = leftover();
    if (!k) return off();
    e.stopImmediatePropagation();
    history.go(-k);
  };
  window.addEventListener('popstate', unwind);
  window.setTimeout(off, 1500);
  history.go(-leftover());
}

/** Template pages (D-133): a tap this soon after one appears was meant for the screen before it. */
const PAGE_TAP_MS = 350;
const offeredTpl = (id: string) => [...SPLIT.personal, ...SPLIT.creator].some((c) => c.t.id === id);

/** One post in the editor, from when it is shown until it is left. `id`: its draft, once it has one. */
type Post = {
  id: string | null;
  /** Saved for the last time: another post is about to take its place. */
  closed?: boolean;
  /** The person let it go unsaved: nothing of it is written any more. */
  dropped?: boolean;
  /** When it left the screen. */
  left?: number;
  /** As it was then, when it had no draft yet. */
  last?: Draft;
  /** Left untouched and the same template opened again: that post goes on in its place. */
  again?: Post;
};
type Confirm = null | 'discard' | 'fail';

/** Templates for this song is a history entry of its own: {tab: 'music', song: '<src>:<id>'}. */
type SongRoute = { src: SongSrc; id: string };
const parseSong = (st: unknown): SongRoute | null => {
  const v = (st as { tab?: string; song?: unknown } | null)?.song;
  if ((st as { tab?: string } | null)?.tab !== 'music' || typeof v !== 'string') return null;
  const at = v.indexOf(':');
  const src = v.slice(0, at);
  return at > 0 && (src === 'own' || src === 'mine') ? { src, id: v.slice(at + 1) } : null;
};

/** Resolves at the next popstate (or after 500 ms when none comes): a history step has settled and a new entry can be pushed. */
const popSettled = () =>
  new Promise<void>((resolve) => {
    const done = () => {
      window.removeEventListener('popstate', done);
      clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, 500);
    window.addEventListener('popstate', done);
  });

export function App() {
  const [lang, setLangState] = useState<Lang>(appLang);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [exporting, setExporting] = useState<false | ExportMode>(false);
  // Bumped when the Save sheet sends the person back to the Photos tab.
  const [reviewKey, setReviewKey] = useState(0);
  const [, setFontsLoaded] = useState(false);
  const s = STRINGS[lang];
  const sRef = useRef(s);
  sRef.current = s;
  // Music R1: the Templates | Music tabs (flag, see ui/shellFlags.ts). Templates has no history entry; Music has one ({tab: 'music'}),
  // so back from Music is Templates and tab hopping never grows the stack. Each tab keeps its own scroll position.
  const tabs = musicTab();
  // The entries on top of a Music entry (editor, Settings) carry `tab` too, so a refresh there knows where it came from.
  const [tab, setTab] = useState<Tab>(() => (tabs && history.state?.tab === 'music' ? 'music' : 'templates'));
  const tabRef = useRef(tab);
  tabRef.current = tab;
  // Templates for this song (Music tab, W3a): on top of the Music tab, its own history entry. The entries above it (the editor) carry the song too.
  const [songRoute, setSongRoute] = useState<SongRoute | null>(() => (tabs && history.state?.tab === 'music' ? parseSong(history.state) : null));
  const songRef = useRef(songRoute);
  songRef.current = songRoute;
  const scrolls = useRef<Record<Tab, number>>({ templates: 0, music: 0 });
  // Template pages: the ids from the first to the top one. `from`: the copy of the card just tapped, for the opening movement.
  const [top, setTop] = useState<{ ids: string[]; from: PageFrom }>({ ids: [], from: null });
  const pages = top.ids;
  const pagesRef = useRef(pages);
  /** Each page's own scroll, by depth. */
  const pageScroll = useRef<number[]>([]);
  const showPages = (ids: string[], from: PageFrom = null) => {
    pagesRef.current = ids;
    setTop((t) => (!from && !t.from && ids.join() === t.ids.join() ? t : { ids, from }));
  };
  const stateOf = (o: object) => {
    const m = tabRef.current === 'music' ? { ...o, tab: 'music', ...(songRef.current ? { song: songRef.current.src + ':' + songRef.current.id } : {}) } : o;
    return pagesRef.current.length ? { ...m, tpls: [...pagesRef.current] } : m;
  };
  /** The page scroll to remember for the screen under an editor or Settings (Templates for this song is a page of its own and starts at the top). */
  const keepScroll = () => {
    const n = pagesRef.current.length;
    if (n) pageScroll.current[n - 1] = window.scrollY;
    else if (!songRef.current) scrolls.current[tabRef.current] = window.scrollY;
  };
  /** "Use this song": Templates for this song opens on top of the Music tab. */
  const onUseSong = (song: Song) => {
    if (draftRef.current || opening.current) return;
    haptic();
    // A frame later: the song sheet that was just closed holds the page still while it unmounts, and the browser notes the scroll of the entry it
    // is leaving when the new one is pushed. After the unlock both are the real position.
    requestAnimationFrame(() => {
      if (draftRef.current || opening.current || songRef.current) return;
      scrolls.current.music = window.scrollY;
      const r = { src: song.src, id: song.id };
      songRef.current = r;
      history.pushState({ tab: 'music', song: r.src + ':' + r.id }, '');
      setSongRoute(r);
    });
  };

  // The measurement build counts editor frames only while the editor is showing and no export runs; Home's scrolling is metered apart.
  useEffect(() => setScreen(!draft ? (tab === 'music' || pages.length ? 'other' : 'home') : exporting ? 'other' : 'editor'), [draft, exporting, tab, pages]);

  // Coming back to Home (or to a tab) lands where you left it.
  const appeared = useRef(-1e9);
  /** The post on screen was opened from this Settings page (the Drafts list): it shows again when the post is left. */
  const fromList = useRef<SettingsView | null>(null);
  useLayoutEffect(() => {
    // The card's copy is for the page's first appearance only, not for coming back from the editor.
    if (draft) return setTop((t) => (t.from ? { ids: t.ids, from: null } : t));
    const n = pages.length;
    if (n) appeared.current = performance.now();
    window.scrollTo(0, n ? (pageScroll.current[n - 1] ?? 0) : songRoute ? 0 : scrolls.current[tab]);
    // Only now: Settings holds the page still where it is when it opens.
    if (fromList.current) setSview(fromList.current);
    fromList.current = null;
  }, [draft, tab, songRoute, pages]);
  /** Shows a tab, remembering where the one it leaves was scrolled to. */
  const showTab = (next: Tab) => {
    if (next === tabRef.current) return;
    scrolls.current[tabRef.current] = window.scrollY;
    tabRef.current = next;
    setTab(next);
  };
  /** Music to Templates. The Music entry normally sits on top of Templates, so back is the way off it; a page that opened on it has nothing below, so it is replaced. */
  const leaveMusic = () => {
    if (history.length > 1) history.back(); // onPop shows Templates
    else {
      history.replaceState(null, '');
      showTab('templates');
    }
  };
  const onTab = (next: Tab) => {
    if (draftRef.current || opening.current) return;
    if (next === tabRef.current) {
      // The tab you are on: back to its top (the Instagram pattern).
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
      return;
    }
    haptic();
    if (next === 'music') {
      scrolls.current.templates = window.scrollY;
      history.pushState({ tab: 'music' }, '');
      showTab('music');
    } else if (history.state?.tab === 'music') leaveMusic(); // back, never a push
    else showTab('templates');
  };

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
  const screen = !draft ? (songRoute ? 'music-song' : tab === 'music' ? 'music' : 'home') : exporting ? 'save' : 'editor';
  useEffect(() => {
    if (isNative) console.log('[postique] screen ' + screen);
  }, [screen]);

  /* ---------------------------------------------------------------- drafts */
  // The id the post has in storage once the person has really edited it; null until then (open + back with no edits keeps nothing).
  const idRef = useRef<string | null>(null);
  // The draft as it was when it was exported ("Saved ✓" while it still matches).
  const exported = useRef<Draft | null>(null);
  /** The draft on screen was reopened with a picture older than its words (see `DraftRecord.snapAt`). */
  const oldPicture = useRef<{ id: string; at: number } | null>(null);
  // The draft record was made in this editor session (not opened from the phone).
  const createdHere = useRef(false);
  const uiRef = useRef<EditorUi | undefined>(undefined);
  const initialUi = useRef<EditorUi | undefined>(undefined);
  /** The post on screen was just made with "Start with your photos". */
  const fromPhotos = useRef(false);
  // Goes up each time a draft is shown: the Editor is keyed on it, so one draft replacing another (a notification tap) starts it afresh.
  const [shown, setShown] = useState(0);
  // The person said "Don't save this one" at the full-storage prompt: this post is not kept as a draft.
  const [noSaveShown, setNoSaveState] = useState(false);
  const noSave = useRef(false);
  // Set while the first edit of a post is becoming a draft (the full-storage check can take a moment).
  const creating = useRef<Promise<void> | null>(null);
  // The id that post will get, while room for it is still being looked for: what is in it by then is not lost if the page goes away.
  const coming = useRef<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>(saver.state);
  const [cap, setCap] = useState<null | { kind: 'count' | 'size'; resolve: (r: 'ok' | 'skip') => void }>(null);
  const [restoring, setRestoring] = useState<null | { tplId: string; plain?: boolean; done: number; total: number; slow: boolean }>(null);
  const [sview, setSview] = useState<SettingsView | null>(null);
  const [freeMode, setFreeMode] = useState(false);
  const sviewRef = useRef(sview);
  sviewRef.current = sview;

  useEffect(() => saver.subscribe(setSaveState), []);
  useEffect(() => {
    saver.onEvict = () => toast(sRef.current.toastEvict);
    // One after another, once the page can be seen, and after "Saved to drafts" of a leave that is running.
    let free = 0;
    saver.onGone = (name, lost) => {
      // Asked when it is about to show: the wait on leaving may have saved the photo by then.
      const say = () => (leaving.current || document.hidden ? void setTimeout(say, 300) : lost() && toast(sRef.current.photoGone(name)));
      setTimeout(say, Math.max(0, free - Date.now()));
      free = Math.max(free, Date.now()) + 4200;
    };
    // The same, when it was done at start for a post the last visit could not save: said once Home can be seen.
    let on = true;
    void db.madeRoom.then(() => afterOpening(() => on && toast(sRef.current.toastEvict)));
    db.persist();
    // Photos no draft points at (a write that was cut short) are cleaned up once, a few seconds after start and never mid-edit.
    const id = window.setTimeout(() => {
      if (!draftRef.current && !opening.current && !saver.pending) void db.sweep().catch(() => undefined);
    }, 4000);
    return () => {
      on = false;
      clearTimeout(id);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Whatever is waiting is written when the page may go away: hidden, paused, or the photo picker about to open (the phone can end the app there).
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === 'visible') return;
      soon();
    };
    const pick = (e: Event) => (e.target as Element | null)?.closest?.('input[type="file"]') && saver.flushSoon();
    const soon = () => {
      if (coming.current && draftRef.current) saver.leaveNew(coming.current, draftRef.current, uiRef.current);
      saver.flushSoon();
      void commitDeletes();
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', soon);
    document.addEventListener('click', pick, true);
    const pause = CapApp.addListener('pause', soon);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', soon);
      document.removeEventListener('click', pick, true);
      void pause.then((h) => h.remove());
    };
  }, []);

  /** Hands the newest state of the post to the save queue (cheap: nothing is written here). */
  const schedule = (d: Draft) => {
    const id = idRef.current;
    if (!id) return;
    const ex = exported.current;
    // Written again, so the queue makes its picture anew.
    oldPicture.current = null;
    saver.save(id, d, uiRef.current, ex && sameEdits(d, ex) ? 'saved' : 'draft');
  };

  /*
   * Work that was started in a post (photos opening, a song, a type style, a share) belongs to that post, whatever is on screen when it is done:
   * each Editor edits through `edit` with the post it was made for. While that post is on screen this is a plain state change; once it has left
   * (or is leaving) the change waits its turn and goes into the stored draft instead, never into the post that took its place.
   */
  const post = useRef<Post>({ id: null });
  const [shownPost, setShownPost] = useState(post.current);
  /** The draft being read back to be shown, and the one a late change is being written to: never the same one at once. */
  const reading = useRef<string | null>(null);
  const writing = useRef<string | null>(null);
  const lane = useRef<Promise<void>>(Promise.resolve());
  const onScreen = (p: Post) => post.current === p && !p.closed && !leaving.current;
  /** Left with nothing done in it, and the post on screen is the same template, just as untouched: to the person it is the same post. */
  const openedAgain = (p: Post) => {
    const d = draftRef.current;
    return !p.id && !p.dropped && !!p.last && !post.current.id && !post.current.dropped && !creating.current && !noSave.current && !!d && !d.tpl.design?.isPlain === !p.last.tpl.design?.isPlain && sameEdits(d, p.last);
  };
  /** `work(p, true)`: the post is on screen (again). `work(p, false)`: it is only in storage. */
  const later = (from: Post, work: (p: Post, here: boolean) => Promise<void> | void) => {
    lane.current = lane.current.then(async () => {
      let p = from;
      while (p.again) p = p.again;
      while (leaving.current || (p.closed && post.current === p) || (p.id && reading.current === p.id)) await new Promise((r) => setTimeout(r, 50));
      if (post.current !== p && openedAgain(p)) p = p.again = post.current;
      const here = post.current === p || (!!p.id && post.current.id === p.id);
      if (!here) writing.current = p.id;
      try {
        await work(p, here);
      } catch {
        toast(sRef.current.restoreFail);
      } finally {
        writing.current = null;
      }
    });
  };
  const edit = (p: Post, fn: (d: Draft) => Draft) => {
    const now = () => setDraft((d) => (d ? fn(d) : d));
    if (onScreen(p)) now();
    else later(p, (q, here) => (here ? now() : editStored(q, fn)));
  };
  const editStored = async (p: Post, fn: (d: Draft) => Draft) => {
    if (p.dropped) return;
    const rec = p.id ? await db.getDraft(p.id) : undefined;
    // Deleted since.
    if (p.id && !rec) return;
    let was = p.last;
    if (rec) {
      const recs = await db.getPhotos(photoIdsIn(rec.json));
      was = await decode(rec.json, rec.v, new Map(recs.flatMap((r) => (r ? [[r.id, r] as const] : []))));
    }
    if (!was) return;
    const next = fn(was);
    if (sameEdits(next, was)) return;
    if (!rec) {
      // Left before its first edit: this is the first one, and it makes the post a draft, under the same rules as any other.
      const plain = !!was.tpl.design?.isPlain;
      const open = draftRef.current;
      // One draft without photos per template: the one there is (or is on screen) goes on, not this one.
      if (!filesOf(next).length && ((open && open.tpl.id === was.tpl.id && !!open.tpl.design?.isPlain === plain) || (await db.unfinishedOf(was.tpl.id, plain)))) return;
      // Room: "Saved" drafts give way by themselves (the save queue sees to it), unfinished ones never do.
      if (db.isFull(db.usageOf((await db.listDrafts()).filter((r) => r.status !== 'saved')))) return toast(noRoom());
    }
    const id = (p.id ??= newId());
    p.last = undefined;
    const status = rec?.status === 'saved' && sameEdits(was, next) ? 'saved' : 'draft';
    // `!!rec`: only while the draft is still there; one deleted in the meantime stays deleted.
    saver.save(id, was, rec?.ui, status, !!rec);
    saver.save(id, next, rec?.ui, status, !!rec);
    await saver.flush();
    const kept = !saver.waiting(id);
    saver.forget(id);
    if (!kept) {
      saver.clearState();
      toast(noRoom());
    }
    draftsChanged(true);
  };
  const noRoom = () => V2S[document.documentElement.lang === 'hi' ? 'hi' : 'en'].notSavedQuota;
  /** The post on screen is over (left, or replaced by another). */
  const endPost = () => {
    const p = post.current;
    p.left = Date.now();
    if (noSave.current) p.dropped = true;
    if (!p.id) p.last = draftRef.current ?? undefined;
    post.current = { id: null };
  };

  /** A post was saved to the phone or shared: its draft stays as "Saved ✓" and is not nudged as unfinished (Save sheet and Creator Share sheet).
   *  `was`: the post when Save or Share was pressed; a photo that landed since is not in what was shared. */
  const markExported = (p: Post, was: Draft) => {
    if (onScreen(p)) return markOpen(was);
    later(p, async (q, here) => {
      // Opened again since: only if nothing was changed after that.
      if (here) return void (post.current === p ? markOpen(was) : !edited() && markOpen(draftRef.current!));
      const rec = q.id && !q.dropped ? await db.getDraft(q.id) : undefined;
      if (!rec || rec.updated > q.left!) return;
      if (!(await db.putDraft({ ...rec, status: 'saved' }, true))) return;
      cancelDrafts([rec.id]);
      draftsChanged(true);
    });
  };
  const markOpen = (was: Draft) => {
    savedDraft.current = was;
    if (idRef.current && draftRef.current) {
      exported.current = was;
      schedule(draftRef.current);
      cancelDrafts([idRef.current]);
    }
  };

  /**
   * The first real edit of a new post: it becomes a draft. When storage is full the oldest "Saved ✓" draft goes quietly; with none left,
   * the person picks an unfinished one to delete, or lets this post go unsaved (it keeps working either way).
   */
  const beginDraft = async () => {
    const id = (coming.current = newId());
    try {
      const recs = await db.listDrafts();
      let left = recs;
      const old = recs.filter((r) => r.status === 'saved').sort((a, b) => a.updated - b.updated);
      const gone: string[] = [];
      while (db.isFull(db.usageOf(left)) && old.length) {
        const v = old.shift()!;
        gone.push(v.id);
        left = left.filter((r) => r.id !== v.id);
      }
      if (gone.length) {
        await db.deleteDrafts(gone, true);
        draftsChanged();
        toast(sRef.current.toastEvict);
      }
      const u = db.usageOf(left);
      if (db.isFull(u)) {
        const r = await new Promise<'ok' | 'skip'>((resolve) => setCap({ kind: u.count >= db.MAX_DRAFTS ? 'count' : 'size', resolve }));
        setCap(null);
        if (r === 'skip') {
          coming.current = null;
          saver.unleave(id);
          noSave.current = true;
          setNoSaveState(true);
          return;
        }
      }
    } catch {
      // Storage is not available: the post still gets an id, the save queue reports the failure and the editor says "Not saved".
    }
    coming.current = null;
    idRef.current = post.current.id = id;
    createdHere.current = true;
    saver.clearState();
    if (draftRef.current) schedule(draftRef.current);
  };

  // The face finder answered after the draft was written: written again, or opening it would ask again (or miss the faces).
  useEffect(
    () => onFaces((info) => idRef.current && draftRef.current?.raw.some((r) => r?.info === info) && schedule(draftRef.current)),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Every real change of a post is saved; the very first one makes it a draft.
  useEffect(() => {
    if (!draft || noSave.current) return;
    // A draft just opened from the phone is the same object it was restored as: nothing changed, nothing to write.
    if (draft === savedDraft.current) return;
    if (idRef.current) return schedule(draft);
    if (creating.current || !savedDraft.current || sameEdits(draft, savedDraft.current)) return;
    creating.current = beginDraft().finally(() => (creating.current = null));
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------------------------------------------ back */
  // Back goes one level at a time: an open sheet or panel closes first, then the editor returns to Home (see platform/back.ts).
  // Leaving saves the post as a draft without asking; the question only comes up when the write failed (or the person chose not to keep it).
  // Set by leave(), cleared by show(): until then renders must not copy the old post back into draftRef (Home's state lands a frame later, in a view transition).
  const didLeave = useRef(false);
  const draftRef = useRef(draft);
  if (!didLeave.current) draftRef.current = draft;
  // The draft as it was when the template opened, was restored, or was last exported: "edited" = it differs from that.
  const savedDraft = useRef<Draft | null>(null);
  const edited = () => !!draftRef.current && !!savedDraft.current && !sameEdits(draftRef.current, savedDraft.current);
  // The draft being opened, from the tap until the editor shows (a view transition can take a moment). Back in that gap cancels the open.
  const opening = useRef<object | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const showHome = () =>
    transition(() => {
      setConfirm(null);
      setExporting(false);
      setDraft(null);
    });
  // Leaves outright, taking the editor's history entry with it (the popstate that follows finds no editor and is ignored).
  /** The editor's session ends: what the save queue holds for this post is dropped, and nothing is remembered about it. */
  const drop = () => {
    endPost();
    if (idRef.current) saver.forget(idRef.current);
    const old = oldPicture.current;
    if (old && old.id === idRef.current && draftRef.current) saver.repicture(old.id, draftRef.current, old.at);
    oldPicture.current = null;
    idRef.current = null;
    exported.current = null;
    noSave.current = false;
    setNoSaveState(false);
  };
  const leave = () => {
    didLeave.current = true;
    drop();
    draftRef.current = null;
    history.back();
    showHome();
    draftsChanged(true);
  };
  const leaving = useRef(false);
  /** Saves the post before it goes. False when it cannot be kept: the question is up and the person stays. */
  const keep = async (): Promise<boolean> => {
    await creating.current;
    const id = idRef.current;
    if (!id) {
      // Nothing is kept: a post the person chose not to save asks before it goes; one with no edits just goes.
      if (!noSave.current || !edited()) return true;
      setConfirm('discard');
      return false;
    }
    if (await saver.flush()) {
      if (!edited() && createdHere.current && !exported.current) {
        // Changed and changed back: the post is as it was when it opened, so the draft made this session was never needed.
        saver.forget(id);
        await db.deleteDrafts([id]).catch(() => undefined);
        // Should the post stay after all, its next edit makes a new draft.
        idRef.current = post.current.id = null;
        createdHere.current = false;
      } else if (edited()) {
        toast(sRef.current.toastSavedDraft);
        noteDraftSaved();
      }
      return true;
    }
    // Back to how it was when opened, restored or last exported: nothing is lost by leaving.
    if (!edited()) return true;
    setConfirm('fail');
    return false;
  };
  /** `keep`, one at a time, then `go`. False when the post stays (or another leave is already running). */
  const keepThen = async (go: () => void): Promise<boolean> => {
    if (leaving.current) return false;
    leaving.current = true;
    const end = routeBar();
    let left = false;
    try {
      if (!(await keep())) return false;
      go();
      return (left = true);
    } finally {
      end(left);
      leaving.current = false;
    }
  };
  /** Save, then leave. If the post cannot be kept, ask. */
  const leaveFlow = () => keepThen(leave);
  // Nothing was kept and nothing needs asking: leaving is just leaving.
  const nothingToKeep = () => !idRef.current && !creating.current && !(noSave.current && edited());
  // One step back and no more until it has landed: a double tap on a page's arrow would leave the site.
  const stepping = useRef(-1e9);
  const stepBack = (n = 1) => {
    if (performance.now() - stepping.current < 600) return;
    stepping.current = performance.now();
    history.go(-n);
  };
  // The editor's own back arrow and the phone's back button, once nothing else is open on top.
  const requestLeave = () => {
    cancelArrive();
    if (opening.current) {
      stopStart();
      opening.current = null;
      // With a draft still on screen (another one was about to replace it) Back leaves that one, as usual, below.
      if (!draftRef.current) {
        history.back();
        return true;
      }
    }
    if (sviewRef.current) {
      history.back();
      return true;
    }
    if (!draftRef.current) {
      if (pagesRef.current.length) {
        stepBack();
        return true;
      }
      // Templates for this song goes back to Music; Music goes back to Templates; Templates is the end of the line (the app goes to the background).
      if (songRef.current) {
        history.back(); // onPop shows the Music tab again
        return true;
      }
      if (tabRef.current !== 'music') return false;
      leaveMusic();
      return true;
    }
    if (nothingToKeep()) leave();
    else void leaveFlow();
    return true;
  };
  useEffect(() => {
    const guard = guardOverlays(
      () => !draftRef.current && !sviewRef.current && !opening.current,
      () => stateOf({}),
    );
    const onPop = (e: PopStateEvent) => {
      stepping.current = -1e9;
      if (guard.pop()) return;
      const under = covered();
      cancelArrive();
      const d = draftRef.current;
      if (opening.current) {
        // The browser already stepped back off the entry the open pushed: just drop the open. (With a draft on screen the entry was its own.)
        stopStart();
        opening.current = null;
        if (!d) return;
      }
      if (sviewRef.current) {
        // Settings: one level per step; the state says which one is showing now. A sheet on top closes first and the page stays.
        if (closeSheetOnPage()) return void history.pushState(stateOf({ settings: sviewRef.current }), '');
        setSview((e.state?.settings as SettingsView | undefined) ?? null);
        return;
      }
      if (!d) {
        // Back from a post that was opened from the Drafts list: stay on the list's entry, it shows again with Home (above).
        if (fromList.current && e.state?.settings) return;
        // Forward onto an editor or Settings entry from earlier: step off it again.
        // An overlay's entry left underneath something that has since closed goes the same way.
        if (e.state?.editor || e.state?.settings || e.state?.guard) return history.back();
        const ids: string[] = e.state?.tpls ?? [];
        // A page whose template is no longer offered: off the whole path.
        if (!ids.every(offeredTpl)) return history.go(-ids.length);
        // A tap's scroll was kept when it left; the browser's own Back and Forward leave from here.
        if (ids.join() !== pagesRef.current.join()) keepScroll();
        showPages(ids);
        if (tabs) {
          // A sheet or menu open on the Music tab: back closes it and keeps the entry (the editor does the same below).
          if (tabRef.current === 'music' && closeMusicOverlay()) return void history.pushState(stateOf({}), '');
          const r = e.state?.tab === 'music' ? parseSong(e.state) : null;
          songRef.current = r;
          setSongRoute(r);
          showTab(e.state?.tab === 'music' ? 'music' : 'templates');
        } else if (e.state?.tab) history.back();
        return;
      }
      // The browser already stepped back off the editor's entry: put it back, so the editor is still one back away.
      // Not while its template still came forward, untouched: Back leaves then (as in closeTopOverlay).
      if (!under && closeTopOverlay()) return void history.pushState(stateOf({ editor: d.tpl.id }), '');
      if (nothingToKeep()) return drop(), showHome();
      history.pushState(stateOf({ editor: d.tpl.id }), '');
      void leaveFlow();
    };
    window.addEventListener('popstate', onPop);
    const stopNative = listenNativeBack(requestLeave);
    return () => {
      window.removeEventListener('popstate', onPop);
      guard.stop();
      stopNative();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* -------------------------------------------------------------- settings */
  const openSettings = (v: SettingsView, free = false) => {
    if (!draftRef.current) keepScroll();
    setFreeMode(free);
    history.pushState(stateOf({ settings: v }), '');
    setSview(v);
  };
  const navSettings = (v: SettingsView) => {
    setFreeMode(false);
    history.pushState(stateOf({ settings: v }), '');
    setSview(v);
  };

  /* ------------------------------------------------------------------ open */
  // The sample photos the editor will show are loaded (and decoded) before the screen transition starts, so nothing
  // arrives and redraws while the intro plays. Capped, so a slow network never holds the open back for long.
  const preload = async (d: Draft) => {
    try {
      const tiers = sampleTiers(d);
      await Promise.race([Promise.all(d.tpl.samples.map((id, i) => loadSample(id, tiers[i], true))), new Promise((r) => setTimeout(r, 450))]);
    } catch {
      // The preload only makes the intro smoother; the editor opens without it.
    }
  };
  /** The tapped picture comes forward (C7). Null when the tap had no picture. */
  const bringForward = (tpl: Template, d?: Draft, pic?: HTMLCanvasElement | null) => {
    const strip = isCarousel(tpl);
    const f = strip ? { w: SLIDE_W, h: tpl.seq?.slideH ?? SLIDE_H } : designSize(tpl, d?.grid?.layout as Parameters<typeof designSize>[1]);
    // The editor opens on the first slide; the card may show another one by now.
    const slide1 = strip && d ? (c: HTMLCanvasElement) => renderSlide(c, { template: tpl, photos: sampleImgs(tpl.samples, 'thumb'), text: d.text, accent: d.accent, watermark: false, grid: d.grid }, 0) : undefined;
    const ratio = f.h / f.w;
    const peek = strip ? SLIDE_W / stripViewOf(tpl.seq?.slideH).w : 1;
    const room = tpl.id.startsWith('cr-') ? { id: tpl.id, at: () => creatorRoom(d, strip, ratio, peek, lang) } : undefined;
    return arrive(ratio, peek, 'Opening template', <OpeningShell tpl={tpl} d={d} s={sRef.current} lang={lang} onBack={requestLeave} />, slide1, room, pic);
  };
  /** The change to the editor: under the picture that came forward, else as a screen transition (going back always uses that one). */
  const bring = async (a: Arrival | null, change: () => void) => {
    if (!a) return transition(change);
    await a.veiled;
    flushSync(change);
    a.land();
  };
  /** Shows a draft in the editor (a fresh one, or one read back from the phone). */
  const show = (d: Draft, id: string | null, ex: Draft | null, ui?: EditorUi) => {
    // The emulator test (android/ci/notify.sh) reads which draft opened from this line.
    if (__PQ_LOG__) console.log('[postique] draft opened ' + (id ?? 'new'));
    didLeave.current = false;
    idRef.current = id;
    post.current = { id };
    setShownPost(post.current);
    createdHere.current = false;
    exported.current = ex;
    uiRef.current = ui;
    initialUi.current = ui;
    fromPhotos.current = false;
    noSave.current = false;
    setNoSaveState(false);
    saver.clearState();
    fromList.current = sviewRef.current;
    setSview(null);
    setDraft(d);
    setShown((n) => n + 1);
    window.scrollTo(0, 0);
  };

  const open = (t: Template) => openNew(newDraft(t), true);
  /** A card tap on Home (`depth` 0) or on the page `depth` deep. */
  const openPage = (id: string, depth: number, card?: HTMLElement | null) => {
    if (depth !== pagesRef.current.length || opening.current || draftRef.current || !offeredTpl(id)) return;
    if (depth && performance.now() - appeared.current < PAGE_TAP_MS) return;
    haptic();
    keepScroll();
    // A card not painted yet (`data-blank`) gives its ready-made picture.
    const src =
      card?.querySelector<HTMLCanvasElement>('canvas:not(.ghost):not([data-blank])') ??
      card?.querySelector<HTMLImageElement>('img.poster') ??
      (card instanceof HTMLCanvasElement ? card : null);
    let from: PageFrom = null;
    const sw = src instanceof HTMLImageElement ? src.naturalWidth : src?.width;
    const sh = src instanceof HTMLImageElement ? src.naturalHeight : src?.height;
    if (src && sw && sh) {
      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      canvas.getContext('2d')?.drawImage(src, 0, 0);
      from = { canvas, rect: src.getBoundingClientRect() };
    }
    const ids = [...pagesRef.current, id];
    pageScroll.current[depth] = 0;
    pagesRef.current = ids;
    history.pushState(stateOf({}), '');
    showPages(ids, from);
    markSeen([id]);
  };
  /** A tap on the page (its arrow, Use, See all): ignored while it has only just appeared. */
  const onPage = (go: () => void) => {
    if (performance.now() - appeared.current >= PAGE_TAP_MS) go();
  };
  const topId = pages.at(-1);
  const topTpl = topId ? [...SPLIT.personal, ...SPLIT.creator].find((c) => c.t.id === topId)?.t : undefined;
  // The editor is made ready while the page is read (D5): "Use" then opens sooner than a card did.
  useEffect(() => {
    if (!topTpl || draft) return;
    const t = window.setTimeout(() => void preload(newDraft(topTpl)), 300);
    return () => clearTimeout(t);
  }, [topTpl, draft]);
  /**
   * Opens a post that exists only in memory (a template's fresh draft, or a Creator post built from the kit): it becomes a draft on the first real change.
   * With `resume`, an unfinished draft of the same template without the person's photos is continued instead (`fresh` stays the fallback).
   */
  const openNew = async (fresh: Draft, resume = false, pic?: HTMLCanvasElement | null) => {
    if (opening.current || draftRef.current) return;
    haptic();
    keepSamples();
    keepScroll();
    // Set at once, before the preload below, so a back press during it can cancel the open (see `opening`).
    history.pushState(stateOf({ editor: fresh.tpl.id }), '');
    savedDraft.current = fresh;
    opening.current = fresh;
    const a = bringForward(fresh.tpl, fresh, pic);
    await a?.first;
    if (opening.current !== fresh) return;
    // Next to the read below, not after it: photos that come in once the editor is there redraw it each time.
    const ready = preload(fresh);
    if (resume) {
      const id = await db.unfinishedOf(fresh.tpl.id, !!fresh.tpl.design?.isPlain);
      if (opening.current !== fresh) return;
      if (id && (await restore(id, fresh, true, undefined, a))) return;
      if (opening.current !== fresh) return;
      savedDraft.current = fresh;
    }
    await ready;
    // Back was pressed meanwhile: the open was dropped.
    if (opening.current !== fresh) return;
    await bring(a, () => {
      if (opening.current !== fresh) return;
      opening.current = null;
      show(fresh, null, null);
    });
  };

  /* ------------------------------------------------- start with your photos */
  // While the photos are arranged this job is what `opening` holds: Back, Stop and every other way to open something then treat it as an open.
  const startJob = useRef<StartJob | null>(null);
  const [arranging, setArranging] = useState<Arranging | null>(null);
  /** The history step of a start that ended: the next one waits for it. */
  const startGone = useRef<Promise<void>>(Promise.resolve());
  /** Ends the job, if one runs. Its history entry is the caller's to step off. */
  const endStart = () => {
    const job = startJob.current;
    if (!job) return null;
    startJob.current = null;
    job.stop();
    setArranging(null);
    return job;
  };
  /** Back or Stop. */
  const stopStart = () => {
    const job = endStart();
    if (!job) return;
    startGone.current = popSettled();
    undoToast(sRef.current.swp.stopped, sRef.current.swp.tryAgain, () => void startPhotos(job.files), 8000);
  };
  const startPhotos = async (files: File[]) => {
    await startGone.current;
    if (opening.current || draftRef.current) return;
    hideUndoToast();
    keepSamples();
    keepScroll();
    history.pushState(stateOf({ editor: 'photos' }), '');
    const job = startWith(files, {
      show: setArranging,
      none: (why) => {
        endStart();
        opening.current = null;
        startGone.current = popSettled();
        history.back();
        undoToast(why === 'few' ? sRef.current.swp.pickMore : sRef.current.swp.unreadable, sRef.current.swp.pick, picker.pick, 8000);
      },
      done: (d) => {
        history.replaceState(stateOf({ editor: d.tpl.id }), '');
        transition(() => {
          if (startJob.current !== job) return;
          startJob.current = null;
          opening.current = null;
          setArranging(null);
          show(d, null, null);
          fromPhotos.current = true;
          // The post as it would be without photos: it differs from that, so it is saved at once and kept on leaving.
          savedDraft.current = { ...d, raw: d.raw.map(() => null), spare: undefined, pick: undefined };
        });
      },
    });
    startJob.current = job;
    opening.current = job;
  };
  const picker = usePhotoPicker((files) => void startPhotos(files));

  /** Opens a draft from the phone: its photos are read back (with progress), then the editor shows exactly where the person left. */
  const openDraft = async (id: string) => {
    if (opening.current || draftRef.current) return;
    haptic();
    keepSamples();
    if (!sviewRef.current) keepScroll();
    const token = {};
    opening.current = token;
    // Set at once, before reading the phone, so a back press during the read cancels the open (see `opening`).
    history.pushState(stateOf({ editor: id }), '');
    const end = routeBar();
    await restore(id, token, false, undefined, null, end);
    // Shown, dropped or failed: the line goes with the wait.
    end(!!draftRef.current);
  };
  /**
   * Reads a draft back and shows it, for the open that holds `token`. With `quiet` (the person tapped a template, not this draft) an unreadable draft
   * says nothing and returns false, and the caller opens the template fresh. True otherwise: shown, cancelled by Back, or the failure was reported.
   */
  const restore = async (id: string, token: object, quiet = false, replaces?: () => Promise<boolean>, a: Arrival | null = null, end?: (ok?: boolean) => void): Promise<boolean> => {
    let rec: db.DraftRecord | undefined;
    let showing = false;
    // The post on screen stays after all.
    const stay = () => void (post.current.closed = false);
    while (writing.current === id) await new Promise((r) => setTimeout(r, 50));
    reading.current = id;
    const readDone = () => void (reading.current === id && (reading.current = null));
    try {
      rec = await db.getDraft(id);
    } catch {
      rec = undefined;
    }
    if (opening.current !== token) return readDone(), true;
    if (!rec || !templateOf(rec.tplId)) {
      readDone();
      if (quiet) return false;
      opening.current = null;
      history.back();
      toast(sRef.current.restoreFail);
      if (rec) markBroken(id);
      return true;
    }
    // A quiet continue has no photos to read: no progress screen.
    // (Replacing a draft on screen always shows it: it also keeps fingers off the post that is about to be saved.)
    if (!quiet) a = bringForward(templateOf(rec.tplId)!);
    // The picture says it; no line at the top.
    if (a) end?.(false);
    if (!a && (!quiet || replaces)) setRestoring({ tplId: rec.tplId, plain: rec.plain, done: 0, total: 0, slow: false });
    const slow = window.setTimeout(() => setRestoring((r) => r && { ...r, slow: true }), 3000);
    try {
      const recs = await db.getPhotos(photoIdsIn(rec.json));
      const photos = new Map(recs.flatMap((r) => (r ? [[r.id, r] as const] : [])));
      const d = await decode(rec.json, rec.v, photos, (done, total) => opening.current === token && setRestoring((r) => r && { ...r, done, total }));
      if (opening.current !== token) return true;
      // Sample pictures only show while the post has none of the person's own.
      if (!d.raw.some(Boolean)) await preload(d);
      if (opening.current !== token) return true;
      const status = rec.status;
      const ui = rec.ui as EditorUi | undefined;
      // Another draft is on screen: it is saved now, with everything on it, and only then gives way.
      if (replaces && !(await replaces())) {
        if (opening.current === token) opening.current = null;
        return true;
      }
      if (opening.current !== token) return true;
      // The storage question on the way may have deleted this very draft: it is gone, and the post on screen stays.
      if (replaces && !(await db.getDraft(id))) {
        if (opening.current === token) opening.current = null;
        toast(sRef.current.toastNudgeGone);
        return true;
      }
      if (opening.current !== token) return true;
      cancelDrafts([id]);
      showing = true;
      await bring(a, () => {
        readDone();
        if (opening.current !== token) return stay();
        opening.current = null;
        // savedDraft moves with the screen: until here the old post is still measured against its own.
        savedDraft.current = d;
        if (replaces) {
          drop();
          // The editor's history entry stays and now names this draft, so Back from it goes Home.
          history.replaceState(stateOf({ editor: id }), '');
          draftsChanged(true);
        }
        show(d, id, status === 'saved' ? d : null, ui);
        // Its picture on Home is older than its words: made anew when it is left.
        oldPicture.current = !rec.snap || (rec.snapAt ?? 0) < rec.updated ? { id, at: rec.updated } : null;
      });
    } catch (e) {
      if (e instanceof CantOpen) markBroken(id);
      if (quiet) return false;
      if (opening.current === token) {
        opening.current = null;
        history.back();
      }
      toast(sRef.current.restoreFail);
    } finally {
      clearTimeout(slow);
      if (!showing) {
        readDone();
        stay();
      }
      setRestoring(null);
    }
    return true;
  };

  /* --------------------------------------------------- notification taps */
  // A tap on a notification (app-only; the website build has no notifications). Draft: that draft opens, even from inside another draft (it is saved
  // first). Missing or already finished draft: Home and a short note. New designs: Home, on the side holding the first new card (Home scrolls to it).
  const [reveal, setReveal] = useState<{ ids: string[]; key: number } | null>(null);
  const soft = useSoftAsk(!draft && !arranging && !sview && !restoring && !cap && !pages.length);
  const leaveForTap = async (): Promise<boolean> => {
    // Photos being arranged give way; a draft that is still opening finishes first.
    if (endStart()) {
      opening.current = null;
      const back = popSettled();
      history.back();
      await back;
    }
    for (let i = 0; i < 40 && opening.current; i++) await new Promise((r) => setTimeout(r, 100));
    setSview(null);
    if (!(await leaveEditor())) return false;
    // Off the template pages too: what comes next starts on Home.
    if (pagesRef.current.length) {
      const back = popSettled();
      history.go(-pagesRef.current.length);
      await back;
    }
    return true;
  };
  const leaveEditor = async (): Promise<boolean> => {
    if (!draftRef.current) return true;
    // Leaving takes the editor's history entry with it; wait for that to settle before anything is pushed on top.
    const popped = popSettled();
    setExporting(false);
    if (nothingToKeep()) leave();
    else await leaveFlow();
    // The "couldn't save" question is up: the person stays where they are.
    if (draftRef.current) return false;
    await popped;
    return true;
  };
  /**
   * A tapped draft takes the place of the one in the editor, without Home in between: mounting all of Home between two drafts
   * kept the phone busy for many seconds. False when this is not that case (or the tapped draft cannot be read): the long way, through Home.
   */
  const swapDraft = async (id: string): Promise<boolean> => {
    if (!draftRef.current || sviewRef.current || opening.current) return false;
    const rec = await db.getDraft(id).catch(() => undefined);
    if (!rec || rec.status === 'saved' || !templateOf(rec.tplId)) return false;
    // Something else moved while the record was read.
    if (!draftRef.current || sviewRef.current || opening.current) return false;
    haptic();
    const token = {};
    opening.current = token;
    setExporting(false);
    setConfirm(null);
    // The keyboard goes too: nothing more is typed into the post on its way out.
    (document.activeElement as HTMLElement | null)?.blur?.();
    const opened = await restore(id, token, true, () => keepThen(() => void (post.current.closed = true)));
    // Read but not openable (restore marked it): off the old draft to Home, with the note a failed open shows there.
    if (!opened && opening.current === token) {
      opening.current = null;
      if (await leaveFlow()) toast(sRef.current.restoreFail);
    }
    return true;
  };
  const onTap = async (r: TapRoute) => {
    skipOpening();
    if (r.kind === 'draft' && draftRef.current && idRef.current === r.draftId) return;
    // A tapped notification leads on from Home, wherever the post on screen was opened from.
    fromList.current = null;
    if (r.kind === 'draft' && (await swapDraft(r.draftId))) return;
    if (!(await leaveForTap())) return;
    if (r.kind === 'new') {
      // New designs live on Templates: step off the Music tab first (same settle as above), then Home picks the side and scrolls to the card.
      if (tabRef.current === 'music') {
        const back = popSettled();
        leaveMusic();
        await back;
      }
      return setReveal({ ids: r.ids, key: Date.now() });
    }
    if (r.kind === 'home') return;
    const rec = await db.getDraft(r.draftId).catch(() => undefined);
    if (!rec || rec.status === 'saved' || !templateOf(rec.tplId)) {
      if (__PQ_LOG__) console.log('[postique] notify tap: draft ' + r.draftId + ' is gone, Home');
      return toast(sRef.current.toastNudgeGone);
    }
    await openDraft(r.draftId);
  };
  const tapRef = useRef(onTap);
  tapRef.current = onTap;
  useEffect(() => onNotifyTap((r) => void tapRef.current(r)), []);

  const capDelete = async (victim: string) => {
    try {
      await db.deleteDrafts([victim]);
      saver.forget(victim);
      draftsChanged();
      toast(sRef.current.toastCapOk);
      cap?.resolve('ok');
    } catch {
      cap?.resolve('skip');
    }
  };

  // The post this render shows: what is started from here stays tied to it.
  const here = shownPost;
  // Home stays mounted, hidden, under a page. After the editor it is not mounted again until Back reaches it: a slow phone froze on that.
  const homeGone = useRef(false);
  if (!pages.length) homeGone.current = false;
  else if (draft) homeGone.current = true;
  const view = draft ? (
    <>
      <Editor
        key={shown}
        d={draft}
        set={(fn) => edit(here, fn)}
        s={s}
        lang={lang}
        reviewKey={reviewKey}
        onBack={requestLeave}
        onExport={(mode) => {
          haptic();
          setExporting(mode);
        }}
        saveStatus={noSaveShown ? 'idle' : saveState.status}
        saveError={saveState.error}
        onFreeSpace={saveState.error === 'quota' ? () => openSettings('drafts', true) : undefined}
        onUi={(ui) => {
          uiRef.current = ui;
          if (draftRef.current) schedule(draftRef.current);
        }}
        initialUi={initialUi.current}
        fromPhotos={fromPhotos.current}
      />
      {noSaveShown && <span className="ns-chip">{s.notSavedChip}</span>}
      {confirm && (
        <DiscardDialog
          s={s}
          fail={confirm === 'fail' ? (saveState.error ?? 'unavailable') : undefined}
          onKeep={() => {
            setConfirm(null);
            if (confirm === 'fail') saver.retry();
          }}
          onFree={() => {
            setConfirm(null);
            openSettings('drafts', true);
          }}
          onDiscard={() => {
            post.current.dropped = true;
            leave();
          }}
        />
      )}
      {exporting && creatorR1() && draft.creator && <CreatorShare d={draft} lang={lang} onClose={() => setExporting(false)} onSaved={() => markExported(here, draft)} />}
      {exporting && !(creatorR1() && draft.creator) && (
        <ExportSheet
          d={draft}
          s={s}
          mode={exporting}
          onClose={() => setExporting(false)}
          onSaved={() => markExported(here, draft)}
          onReview={() => {
            setExporting(false);
            setReviewKey((k) => k + 1);
          }}
        />
      )}
    </>
  ) : (
    <>
      {!homeGone.current && (
        <Home
          s={s}
          lang={lang}
          onPick={(t: Template, el?: HTMLElement) => (templatePage() ? openPage(t.id, 0, el ?? document.querySelector<HTMLElement>(`.home .card[data-tid="${t.id}"]`)) : void open(t))}
          onOpenDraft={openDraft}
          onOpenNew={openNew}
          onSeeAll={() => openSettings('drafts')}
          onSettings={() => openSettings('main')}
          reveal={reveal}
          onRevealed={() => setReveal(null)}
          music={tabs}
          hidden={tab === 'music' || !!arranging || !!pages.length}
          onPhotos={() => {
            if (opening.current || draftRef.current) return;
            haptic();
            picker.pick();
          }}
          onMusic={() => onTab('music')}
        />
      )}
      {topTpl && (
        <TemplatePage
          key={pages.length + ':' + topTpl.id}
          id={topTpl.id}
          side={readSide()}
          depth={pages.length}
          from={top.from}
          y={pageScroll.current[pages.length - 1] ?? 0}
          onUse={(el) => onPage(() => void openNew(newDraft(topTpl), true, el))}
          onOpen={openPage}
          onBack={() => onPage(() => void requestLeave())}
          onAll={() => onPage(() => stepBack(pagesRef.current.length))}
        />
      )}
      {tab === 'music' && <MusicTab s={s} lang={lang} onSettings={() => openSettings('main')} onUse={onUseSong} hidden={!!songRoute} />}
      {tab === 'music' && songRoute && <SongTemplates lang={lang} route={songRoute} onBack={() => void requestLeave()} onOpen={(t) => void openNew(newDraft(t))} onGone={() => history.back()} />}
      {tabs && !songRoute && !pages.length && <TabBar s={s} tab={tab} onTab={onTab} covered={!!sview || !!arranging} />}
      {arranging && <StartPhotos s={s} a={arranging} onStop={requestLeave} onRetry={() => startJob.current?.retry()} />}
    </>
  );

  return (
    <>
      {view}
      {picker.input}
      {sview && (
        <Settings
          s={s}
          lang={lang}
          setLang={setLang}
          view={sview}
          free={freeMode}
          currentId={idRef.current}
          onNav={navSettings}
          onClose={() => history.back()}
          onOpenDraft={openDraft}
        />
      )}
      {soft.open && <NotifySheet s={s} onYes={soft.accept} onNo={soft.later} />}
      {cap && <CapHost s={s} lang={lang} kind={cap.kind} onDelete={capDelete} onSkip={() => cap.resolve('skip')} />}
      {restoring && !cap && <RestoreOverlay s={s} name={templateName(restoring.tplId, lang === 'hi', restoring.plain)} done={restoring.done} total={restoring.total} slow={restoring.slow} />}
      {/* Creator R1 mount points (owner A: first run + setup; owner D: Share → Postique intake). Both render nothing while the flag is off. */}
      {creatorR1() && <CreatorFirstRun lang={lang} onOpenDraft={openDraft} />}
      {creatorR1() && <ShareIntake lang={lang} onOpenDraft={openDraft} idle={!draft && !arranging && !sview && !restoring} />}
    </>
  );
}
