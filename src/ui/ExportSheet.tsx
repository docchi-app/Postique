import { withCrop, zoomedSide } from '../engine/crop';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { recordSave } from '../usage/queue';
import { settleFaces } from '../engine/focus';
import { fontsForSave } from '../engine/fonts';
import { CancelledError, cleanOldExports, downloadAll, exportImages, exportSwipeVideo, exportVideo, OUT_H, OUT_W, shareOrDownload, videoFormat, type Exported } from '../engine/export';
import { useBack } from '../platform/back';
import { isNative } from '../platform';
import { toast } from '../platform/toast';
import { groundAt } from '../engine/seq';
import { applyFilter, exportSide, exportSideMany, forExport, IMAGE_SIDE, PhotoGone, VIDEO_SIDE } from '../engine/photo';
import { placeholderImg } from '../engine/placeholder';
import { inputPages } from '../engine/render';
import { softVerdicts } from '../engine/softphotos';
import { ensurePack } from '../engine/typestyle';
import type { Img } from '../engine/types';
import { isCarousel, isPuzzle } from '../engine/types';
import { layoutOf } from '../engine/layout';
import type { Strings } from '../i18n';
import { BrandLoader, SHUT_MS, useWait } from '../brand/loaders';
import { Still } from '../brand/stills';
import { slideView, STILL_TIME } from '../engine/render';
import { SLIDE_H, TILE_H, TILE_W } from '../engine/types';
import { picker, visibleSlots, type Draft } from './Editor';
import { countedSpots, savedDraft } from './seqEdit';
import { fillEmptySpots } from './savedPhotos';
import { haptic, useEased } from './motion';
import { useScrollLock } from './useScrollLock';
import { draftInput } from './draftInput';
import { recordTake } from '../platform/measure';
import { reelOf } from './reels/reel';
import { musicBytes, useReelMusic } from './reels/useMusic';
import { isCached } from '../music/library';
import { useCanSaveWithMusic } from '../music/ui/hooks';
import { mr } from '../music/strings-reel';
import { showGetApp } from '../music/appMusic';

type Props = { d: Draft;
  /** Which button of the preview was pressed: the sheet starts that job by itself. */
  mode: ExportMode; s: Strings; onClose: () => void; onReview: () => void;
  /** The person saved or shared the files (not just made them). */
  onSaved: () => void;
};

/** A plain stand-in for a spot with no photo, used only to measure (never drawn or saved). */
const blank = (i: number) => ({ ...placeholderImg(i), ph: undefined });
type Kind = 'video' | 'image';
export type ExportMode = 'save' | 'share';
const isVideo = (o: Exported) => o.type.startsWith('video');

/** Where a toast goes while the sheet is open: at the top, over none of its buttons. */
const AT_TOP = { top: 'calc(12px + env(safe-area-inset-top))' };

/** A label, a percentage and a bar, for making the files and for saving them. */
function Progress({ label, value }: { label: string; value: number }) {
  return (
    <div className="making">
      <div className="making-row">
        <p>{label}</p>
        <span className="num">{Math.round(value * 100)}%</span>
      </div>
      <div className="bar-track">
        <div className="bar-fill" style={{ transform: `scaleX(${value})` }} />
      </div>
    </div>
  );
}

/**
 * What the file really holds. It is only "Saved" once Download has worked (the website saves nothing before that, and a share is not a save);
 * until then it is "Made". "With music" only when the file has an AAC track (music R1, W3b).
 */
function SoundStatus({ out, title, saved, onAgain }: { out: Exported; title: string; saved: boolean; onAgain: () => void }) {
  const ms = mr();
  const withSound = !!out.audio && out.audio !== 'none';
  const why = out.audioWhy === 'no-h264' ? ms.whyNoH264 : out.audioWhy === 'encoder' ? ms.whyEncoder : out.audioWhy === 'offline' ? ms.whyOffline(title) : '';
  const head = withSound ? (saved ? ms.savedWith : ms.madeWith) : saved ? ms.savedWithout : ms.madeWithout;
  return (
    <div className={'sound-status' + (withSound ? ' ok' : '')} role="status">
      <span className="ss-ic" aria-hidden>
        {withSound ? '✓' : '♪'}
      </span>
      <span className="ss-t">
        <b>{head}</b>
        {withSound ? <small>{saved ? ms.savedWithSub(title) : ms.madeWithSub(title)}</small> : why && <small>{why}</small>}
        {/* B-042a AC6b (D-055): Android browsers on the website only, and only once the app can do it (appMusic.ts). Plain text: no Play listing constant exists yet. */}
        {!withSound && out.audioWhy === 'no-h264' && showGetApp(isNative) && <small>{ms.getAppForMusic}</small>}
      </span>
      {!withSound && (out.audioWhy === 'encoder' || out.audioWhy === 'offline') && (
        <button className="mu-btn" onClick={onAgain}>
          {ms.tryAgain}
        </button>
      )}
    </div>
  );
}

export function ExportSheet({ d, mode, s, onClose, onReview, onSaved }: Props) {
  const puzzle = isPuzzle(d.tpl);
  const swipe = isCarousel(d.tpl);
  // Carousels and puzzles save several images. A carousel can also make a swipe video.
  const carousel = swipe || puzzle;
  /** What the files are made from: the draft itself, or (templates with `seq.own`) without its empty slides and with the person's photos repeated. */
  const sv = useMemo(() => savedDraft(d), [d]);
  const pages = inputPages({ template: d.tpl, grid: d.grid, seq: sv.seq, text: sv.text });
  // Whether frame-by-frame encoding works is only known after the browser answers (one probe, shared with the Music screens); the file type shown follows it.
  const h264 = useCanSaveWithMusic();
  const fmt = useMemo(videoFormat, [h264 !== null]);
  // Music (music R1, W3b): the Reel's song and whether this phone can put it into the video. Said BEFORE encoding, never "with music" unless the file has it.
  const mctx = useReelMusic(d);
  const mus = mr();
  const hasSong = !!d.tpl.beat && !!mctx.m;
  const wantMusic = hasSong && mctx.state === 'ready' && (mctx.m?.vol ?? 0) > 0;
  /** What the Save sheet says it will make. */
  const musicLine = !hasSong || mctx.state === 'none' ? '' : !wantMusic ? mus.saveWithout : h264 === false ? mus.saveWithoutNoH264 : mus.saveWith;
  const [askNet, setAskNet] = useState(false);
  /** "Also save a silent copy" (My songs only): progress 0..1 while it is made and saved, else null. */
  const [silent, setSilent] = useState<number | null>(null);
  const shownSilent = useEased(silent ?? 0, 8);
  const [noMusicOnce, setNoMusicOnce] = useState(false);
  // What is being made now. Pictures, unless the post is a Reel (it is a video) or the person asks for a video afterwards.
  const [job, setJob] = useState<Kind>(!carousel && d.tpl.beat && fmt ? 'video' : 'image');
  // An empty ground is no gap: the design draws its own.
  const spots = Array.from({ length: d.seq ? countedSpots(d) : visibleSlots(d) }, (_, i) => i);
  const emptySpots = spots.filter((i) => !d.raw[i]).length;
  // With no photo of their own in any visible spot there is nothing to make a file from.
  const noPhotos = emptySpots === spots.length;
  const [state, setState] = useState<'idle' | 'making' | 'ready' | 'error'>(noPhotos ? 'idle' : 'making');
  const [target, setTarget] = useState(0);
  /** The slow path (B-042b, this phone has no H.264 of its own): when it started (ms), for the "takes a little longer" line; Cancel stops it. */
  const [slowAt, setSlowAt] = useState<number | null>(null);
  /** Where the estimate of the time left starts from: the moment and progress of the first reading, restarted when progress goes back (the size retry). */
  const seen = useRef<{ t: number; p: number } | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const [, tick] = useState(0);
  if (slowAt === null) seen.current = null;
  else if (!seen.current || target < seen.current.p) seen.current = { t: performance.now(), p: target };
  useEffect(() => {
    if (slowAt === null) return;
    const id = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [slowAt]);
  const shown = useEased(target, state === 'making' && job === 'image' && !carousel ? 3 : 8);
  const [outs, setOuts] = useState<Exported[]>([]);
  /** The name of a picked photo that stopped the save: its file is gone and there is no copy. */
  const [gone, setGone] = useState<string | null>(null);
  /** The files made and not yet saved. The result says "Saved" only when there are none, and Download saves only these. */
  const [pending, setPending] = useState<Exported[]>([]);
  const didSave = outs.length > 0 && !pending.length;
  /** Only what really left the sheet stops waiting: other files still waiting stay, in their order. */
  const wrote = (files: Exported[]) => setPending((p) => p.filter((o) => !files.includes(o)));
  /** Today's words for a save (shown with Try again) or a share that did not work. */
  const [failed, setFailed] = useState<string | null>(null);
  /** A video that failed with an earlier result on the sheet: the result stays, with the line about the failure. */
  const [videoFailed, setVideoFailed] = useState(false);
  /** The Share button, which stands in one row with "Try again". */
  const shareEl = useRef<HTMLButtonElement>(null);
  /** A save or share is running: a second tap does nothing (the state behind the buttons is a render late). */
  const working = useRef(false);
  const started = useRef(false);
  /** The sheet is still there: files made after it has gone are never saved or shared. */
  const alive = useRef(true);
  const [closing, setClosing] = useState(false);
  // Saving to the gallery or preparing a share takes a moment for a video: the buttons give way to a progress bar.
  const [busy, setBusy] = useState<{ kind: 'save' | 'share'; p: number } | null>(null);
  const busyKind = useRef<'save' | 'share'>('save');
  if (busy) busyKind.current = busy.kind;
  const [busyFailed, setBusyFailed] = useState(false);
  // The loaders (brand kit): nothing before 0.4 s, at least 0.3 s once shown, gone at once on a failure or Cancel.
  const making = useWait(state === 'making', state === 'error' || state === 'idle');
  const saving = useWait(!!busy, busyFailed, SHUT_MS);
  // On a short phone the buttons, and the line that says why, can be below the fold: a failure brings them into view, once the loader is gone.
  useEffect(() => {
    if ((failed || videoFailed) && !saving.shown && state === 'ready') shareEl.current?.scrollIntoView({ block: 'nearest' });
  }, [failed, videoFailed, saving.shown, making.shown, state]);
  /** The file is ready but the loader has not had its 0.3 s yet. */
  const held = state === 'ready' && making.shown;
  const urls = useMemo(() => outs.map((o) => URL.createObjectURL(o.blob)), [outs]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const close = () => {
    if (state === 'making' || busy) return;
    setClosing(true);
  };
  // Phone back closes the sheet (and does nothing while a file is being made).
  useBack(true, close);
  useScrollLock();

  /**
   * Rebuilds every photo the layout uses from its original file, one at a time to keep memory low. A spot with no
   * photo never gets a sample: it is filled with a soft blur of the nearest photo the person added (see neutral.ts).
   * Cancel stops it after the photo being made; the copies made so far are freed.
   */
  async function prepare(base: number, report: (p: number) => void, signal: AbortSignal): Promise<Img[]> {
    const used = visibleSlots(sv);
    const back = sv.seq ? groundAt(sv.tpl, sv.seq) : -1;
    const side = sideOf(base, back < 0 ? used : back);
    // A photo repeated by `savedDraft` is prepared once: both spots draw the same copy.
    const made = new Map<string, Img>();
    const ids = new Map<Img, number>();
    const photos: Img[] = new Array(used);
    let done = 0;
    let full = false;
    try {
      for (let k = 0; k < used; k++) {
        if (signal.aborted) throw new CancelledError();
        const i = sv.raw[k];
        if (!i) continue;
        if (!ids.has(i)) ids.set(i, ids.size);
        const key = `${ids.get(i)}|${JSON.stringify(sv.crop?.[k] ?? 'auto')}`;
        const again = sv !== d ? made.get(key) : undefined;
        if (again) {
          photos[k] = again;
          report(++done / used);
          continue;
        }
        // The person's crop pick travels with the photo, so the file is cropped like the preview.
        const pick = withCrop(i, sv.crop?.[k]);
        // The photo behind the whole post is stretched over all slides: it keeps every pixel this kind of file can hold.
        const best = await forExport(pick, k === back ? base : zoomedSide(pick, side));
        let out = best;
        try {
          out = applyFilter(best, d.filter, d.strength);
          // The unfiltered copy is no longer needed: release its memory now.
          if (out !== best) release([best]);
        } catch (e) {
          release([best]);
          throw e;
        }
        photos[k] = out;
        made.set(key, out);
        report(++done / used);
      }
      const all = fillEmptySpots(sv, photos);
      full = true;
      return all;
    } finally {
      if (!full) release(photos.filter(Boolean));
    }
  }

  /** Frees the big copies once a file set is made, so the next one has room (phones are tight). */
  function release(photos: Img[]) {
    const originals = new Set(d.raw.map((i) => i?.el));
    for (const p of photos) {
      if (originals.has(p.el)) continue;
      if (p.el instanceof HTMLCanvasElement) p.el.width = 0;
      else if (p.el instanceof ImageBitmap) p.el.close();
    }
  }

  /** Save: in the app the files go to the gallery (DCIM/Postique); on the website they download. A draft counts as saved only when it worked. */
  async function save(files: Exported[] = pending) {
    if (working.current || !files.length) return;
    working.current = true;
    const ac = new AbortController();
    abort.current = ac;
    let n = 0;
    setCancelling(false);
    setFailed(null);
    setVideoFailed(false);
    setBusyFailed(false);
    setBusy({ kind: 'save', p: 0 });
    let r: Awaited<ReturnType<typeof downloadAll>>;
    try {
      r = await downloadAll(files, (p) => isNative && setBusy({ kind: 'save', p }), {
        signal: ac.signal,
        onWritten: () => {
          n++;
          if (!isNative) setBusy({ kind: 'save', p: n / files.length });
        },
      });
    } catch (e) {
      console.error(e);
      r = 'failed';
    } finally {
      working.current = false;
      abort.current = null;
      setBusy(null);
    }
    if (r === 'cancelled') {
      setBusyFailed(true);
      // The gallery is written from the last file backwards (slide 1 gets the newest time); downloads go from the first.
      wrote(isNative ? files.slice(files.length - n) : files.slice(0, n));
      // These words are nowhere on the sheet, so they stay a toast, at the top where no button is.
      if (n) toast(s.someSaved(n), 4000, AT_TOP);
      return;
    }
    if (r !== 'saved') {
      // Website: what already downloaded is not downloaded again by "Try again".
      if (!isNative) wrote(files.slice(0, n));
      setBusyFailed(true);
      const why = r === 'denied' ? s.saveDenied : s.saveFailed;
      setFailed(why);
      // The sheet says why (and reads it out); a toast would only lie over its buttons. It is for when the sheet has gone.
      if (!alive.current) toast(why);
      return;
    }
    if (isNative) {
      haptic();
      // The sheet's title says the same words (and reads them out); the toast is for when the sheet has gone.
      if (!alive.current) toast(s.savedToGallery);
    }
    wrote(files);
    saved();
  }

  /** A save worked: one anonymous count for Trending (which template, nothing else; hidden templates are not on Home, so not counted), then the parent's follow-up. */
  function saved() {
    try {
      if (!d.tpl.hidden) recordSave(d.tpl.id);
    } catch {
      // Counting must never get in the way of a finished save.
    }
    onSaved();
  }

  /** A copy of the Reel with no sound, for when Instagram mutes a well-known song (SHOULD of music R1 W3b). Made and saved in one go, with its own progress. */
  async function silentCopy() {
    if (silent !== null || busy) return;
    setSilent(0);
    setCancelling(false);
    const ac = new AbortController();
    abort.current = ac;
    try {
      await Promise.all([fontsForSave(Object.values(draftInput(sv).text).join(''), ac.signal), ensurePack(d.type.pack)]);
      if (ac.signal.aborted) throw new CancelledError();
      await sv.tpl.ready?.(draftInput(sv).text);
      await settleFaces(sv.raw);
      const photos = await prepare(VIDEO_SIDE, (p) => setSilent(0.15 * p), ac.signal);
      let o: Exported;
      try {
        if (ac.signal.aborted) throw new CancelledError();
        o = await exportVideo({ ...draftInput(sv), watermark: d.watermark, reel: reelOf(d, mctx.beat), photos }, (p) => setSilent(0.15 + 0.7 * p), undefined, { signal: ac.signal });
      } finally {
        release(photos);
      }
      // Cancel pressed while the last bit of the video was being finished: it is still a cancel, no copy is saved.
      if (ac.signal.aborted) throw new CancelledError();
      const r = await downloadAll([{ ...o, name: o.name.replace(/(\.\w+)$/, '-silent$1') }], (p) => setSilent(0.85 + 0.15 * p));
      if (r === 'saved' || !ac.signal.aborted) toast(r === 'saved' ? mus.silentDone : r === 'denied' ? s.saveDenied : s.saveFailed, 4000, AT_TOP);
    } catch (e) {
      // Cancelled by the person: nothing to say, also when something else failed after Cancel.
      if (!(ac.signal.aborted || e instanceof CancelledError)) {
        console.error(e);
        toast(e instanceof PhotoGone ? s.photoGone(e.file) : s.saveFailed, 4000, AT_TOP);
      }
    } finally {
      abort.current = null;
      setSilent(null);
    }
  }

  /** `auto`: straight after making, with no fresh tap. A browser may refuse then: the sheet stays with its Share button. */
  async function share(files: Exported[] = outs, auto = false) {
    if (working.current) return;
    working.current = true;
    const track = (p: number) => isNative && setBusy({ kind: 'share', p });
    setFailed(null);
    setVideoFailed(false);
    setBusyFailed(false);
    track(0);
    let r: Awaited<ReturnType<typeof shareOrDownload>>;
    try {
      r = await shareOrDownload(files, track, { noDownload: auto });
    } catch (e) {
      setBusyFailed(true);
      throw e;
    } finally {
      working.current = false;
      setBusy(null);
    }
    if (r === 'failed' || r === 'cancelled') setBusyFailed(true);
    if (r === 'failed') {
      // As for a failed save: the sheet's line says it; the toast is for when the sheet has gone.
      setFailed(s.shareFailed);
      if (!alive.current) toast(s.shareFailed);
      return;
    }
    if (r === 'downloaded') wrote(files);
    // A dismissed share sheet is not a save: the discard prompt stays.
    if (r === 'shared' || r === 'downloaded') saved();
  }

  // A variable-slide post (or a template with more than 10 photo slots) can hold many photos: they are decoded a little smaller (see exportSideMany).
  const sideOf = d.seq || d.tpl.slots > 10 ? exportSideMany : exportSide;

  /** Counts the Cancels: one pressed while `start` is still asking about the song stops it too. */
  const cancels = useRef(0);

  /** An own track that is not on the phone and no internet asks first; everything else goes straight to making the file. */
  async function start(kind: Kind) {
    setJob(kind);
    const at = cancels.current;
    const ask = kind === 'video' && wantMusic && mctx.m!.src === 'own' && !noMusicOnce && !(await isCached(mctx.m!.id).catch(() => false)) && navigator.onLine === false;
    if (cancels.current !== at) return;
    if (ask) {
      setState('idle');
      return setAskNet(true);
    }
    void make(kind);
  }

  // Starts by itself, once (also when React runs the effect twice). A Reel first waits for its song.
  const songComing = !!d.tpl.beat && (mctx.state === 'loading' || mctx.state === 'finding');
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);
  useEffect(() => {
    if (started.current || noPhotos || songComing) return;
    started.current = true;
    void start(job);
  }, [noPhotos, songComing]); // eslint-disable-line react-hooks/exhaustive-deps

  function cancel() {
    cancels.current++;
    setCancelling(true);
    if (abort.current) return abort.current.abort();
    // Still waiting for the song.
    started.current = true;
    setState(outs.length ? 'ready' : 'idle');
  }

  async function make(kind: Kind, withoutMusic = false) {
    setJob(kind);
    // A video made after the pictures is added to them.
    const keep = kind === 'video' ? outs.filter((o) => !isVideo(o)) : [];
    haptic();
    setAskNet(false);
    setState('making');
    setTarget(0);
    setCancelling(false);
    setGone(null);
    setFailed(null);
    setVideoFailed(false);
    void cleanOldExports();
    const ac = new AbortController();
    abort.current = ac;
    const slow = { signal: ac.signal, onSlow: () => setSlowAt((s) => s ?? performance.now()) };
    try {
      const used = visibleSlots(sv);
      // The app's fonts and the chosen type style's must be in before anything is drawn for the file.
      await Promise.all([fontsForSave(Object.values(draftInput(sv).text).join(''), ac.signal), ensurePack(d.type.pack)]);
      if (ac.signal.aborted) throw new CancelledError();
      await sv.tpl.ready?.(draftInput(sv).text);
      await settleFaces(sv.raw);
      const base = { ...draftInput(sv), watermark: d.watermark, reel: reelOf(d, mctx.beat) };
      let res: Exported[] = [];
      // Time from preparing the photos to the finished files, for the measurement panel (only the app shows it).
      let t0 = performance.now();
      const took = (k: 'image' | 'video', what: string) => {
        recordTake(k, performance.now() - t0, `${d.tpl.id}, ${what}`);
        t0 = performance.now();
      };
      if (swipe && kind === 'image') {
        const photos = await prepare(IMAGE_SIDE, (p) => setTarget(0.3 * p), ac.signal);
        try {
          await new Promise((r) => setTimeout(r, 60));
          res = await exportImages({ ...base, photos }, (p) => setTarget(0.3 + 0.7 * p), ac.signal);
        } finally {
          release(photos);
        }
        took('image', `${pages} slides`);
      } else if (swipe) {
        const photos = await prepare(VIDEO_SIDE, (p) => setTarget(0.08 * p), ac.signal);
        try {
          if (ac.signal.aborted) throw new CancelledError();
          res = [await exportSwipeVideo({ ...base, photos }, (p) => setTarget(0.08 + 0.92 * p), slow)];
        } finally {
          // Also when the person cancels: the big canvases must not wait for the next GC.
          release(photos);
        }
        took('video', 'swipe video');
      } else {
        const side = kind === 'video' ? VIDEO_SIDE : IMAGE_SIDE;
        const photos = await prepare(side, (p) => kind === 'image' && setTarget(0.3 * p), ac.signal);
        const input = { ...base, photos };
        try {
          if (kind === 'video') {
            // The song: its bytes from the library or from My songs; a song that is gone saves the Reel silent (and the result says so).
            const bytes = wantMusic && !withoutMusic && !noMusicOnce ? await musicBytes(mctx.m!) : null;
            // Cancel is there from the first moment of a video save: it may be pressed while the photos or the song were being prepared.
            if (ac.signal.aborted) throw new CancelledError();
            res = [await exportVideo(input, setTarget, bytes ? { src: bytes, start: mctx.start, vol: mctx.m!.vol } : undefined, slow)];
            if (wantMusic && !bytes && !withoutMusic && !noMusicOnce) res = res.map((o) => ({ ...o, audio: 'none' as const, audioWhy: 'offline' as const }));
            took('video', `${used} photos`);
          } else {
            // A single image is quick, so the bar glides most of the way while it works.
            if (!carousel) setTarget(0.92);
            await new Promise((r) => setTimeout(r, 60));
            res = await exportImages(input, carousel ? (p) => setTarget(0.3 + 0.7 * p) : undefined, ac.signal);
            took('image', `${res.length} ${res.length === 1 ? 'file' : 'files'}`);
          }
        } finally {
          release(photos);
        }
      }
      setTarget(1);
      // Let the bar finish before showing the result.
      await new Promise((r) => setTimeout(r, 380));
      // Cancel pressed while the last file was being finished: it is still a cancel, not a result.
      if (ac.signal.aborted) throw new CancelledError();
      const all = [...keep, ...res];
      setOuts(all);
      setPending((p) => [...p.filter((o) => keep.includes(o)), ...res]);
      setState('ready');
      haptic();
      if (!alive.current) return;
      abort.current = null;
      if (mode === 'save') void save(res);
      else if (!keep.length) void share(all, true);
    } catch (e) {
      // Cancel: no error; the files made so far in this run are already deleted. An earlier result stays.
      if (ac.signal.aborted || e instanceof CancelledError) setState(outs.length ? 'ready' : 'idle');
      else {
        console.error(e);
        if (e instanceof PhotoGone) setGone(e.file);
        setState(outs.length ? 'ready' : 'error');
        setVideoFailed(outs.length > 0);
      }
    } finally {
      // A save that has started by now has its own controller.
      if (abort.current === ac) abort.current = null;
      setSlowAt(null);
    }
  }

  // Spots the person has not filled yet. They are saved as before (sample pictures), never as grey boxes.
  // Photos that may look soft in the biggest file saved. A gentle note, never a block.
  const softCount = useMemo(
    () =>
      softVerdicts(
        { ...draftInput(sv), photos: sv.raw.map((r, i) => r ?? blank(i)), watermark: false },
        sv.raw,
      )
        // A repeated photo counts once.
        .filter((v, i, all) => v.soft && i < visibleSlots(sv) && (sv === d || all.findIndex((w, j) => w.soft && sv.raw[j] === sv.raw[i]) === i)).length,
    [d, sv],
  );
  // A design with its own pages leaves the empty ones out and fills any other empty spot with a photo again (savedDraft).
  const spotsOut = d.raw.length - sv.raw.length;
  const pagesOut = d.seq && sv.seq ? d.seq.length - sv.seq.length : 0;

  const makeError = gone === null ? s.error : s.photoGone(gone);

  const label = job === 'video' ? (swipe ? s.makingSwipe : s.making) : puzzle ? s.makingTiles : carousel && pages > 1 ? s.makingSlides : s.makingImg;

  // The shape of a saved picture, as `exportImages` makes it: a single result's room is there before its file has been read.
  const shape = puzzle ? TILE_W / TILE_H : swipe ? (1080 * SLIDE_H) / (1350 * (d.tpl.seq?.slideH ?? SLIDE_H)) : OUT_W / OUT_H;

  // What the loaders show: the slides (or puzzle tiles) being made, else the one picture.
  const stillInput = () => {
    return { ...draftInput(sv), watermark: d.watermark, photos: fillEmptySpots(sv, sv.raw) };
  };
  /** Pictures are being made now (not a video). */
  const onSlides = job === 'image';
  const slideCount = onSlides && carousel ? pages : 1;
  const stills = () => {
    if (puzzle) {
      const cols = d.tpl.puzzle?.cols ?? 3;
      const total = cols * (layoutOf(d.tpl, d.grid?.layout)?.rows ?? 3);
      return Array.from({ length: total }, (_, i) => {
        const pos = total - i - 1;
        return <Still key={i} input={stillInput} t={STILL_TIME} view={{ x: (pos % cols) * TILE_W, y: Math.floor(pos / cols) * TILE_H, w: TILE_W, h: TILE_H }} ratio={TILE_H / TILE_W} delay={i * 30} />;
      });
    }
    const ratio = ((d.tpl.seq?.slideH ?? SLIDE_H) / SLIDE_H) * 1.25;
    const many = onSlides && slideCount > 1;
    return Array.from({ length: many ? slideCount : 1 }, (_, i) => <Still key={many ? i : 'one'} input={stillInput} t={STILL_TIME} view={carousel ? slideView(d.tpl, i) : undefined} ratio={ratio} delay={i * 30} />);
  };
  const makingSlidesList = making.shown ? stills() : [];
  const slideAt = Math.max(0, Math.min(makingSlidesList.length - 1, Math.floor(((target - 0.3) / 0.7) * makingSlidesList.length)));
  const finished = () => outs.map((o, i) => (o.type.startsWith('image') ? <img key={i} src={urls[i]} alt="" /> : <Still key={i} input={stillInput} t={STILL_TIME} view={carousel ? slideView(d.tpl, 0) : undefined} ratio={1.25} delay={0} />));

  const notes = (
    <>
      {softCount > 0 && (
        <p className="soft-note">
          <span className="soft-dot" aria-hidden>
            !
          </span>
          <span>
            <strong>{s.exportSoft(softCount)}</strong> {s.exportSoftSub}{' '}
            <button className="link" onClick={onReview}>
              {s.checkPhotos}
            </button>
          </span>
        </p>
      )}
      {emptySpots > 0 && (
        <p className="empty-note">
          {s.emptySpots(emptySpots)} · {d.tpl.seq?.own ? s.repeatNote(pagesOut, emptySpots > spotsOut) : s.filledNote}{' '}
          <button className="link" onClick={close}>
            {s.addPhotosLink}
          </button>
        </p>
      )}
    </>
  );
  const shareBtn = (
    <button ref={shareEl} className="primary wide" onClick={() => void share()}>
      {s.share}
    </button>
  );

  return (
    <div className={'sheet-wrap' + (closing ? ' out' : '')} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet" role="dialog" aria-label={s.exportTitle} onAnimationEnd={(e) => closing && e.target === e.currentTarget && onClose()}>
        <div className="grabber" />
        <div className="sheet-head">
          {/* While the files are being written (and while the loader still says so) the title says that too, not "Ready". */}
          <h2 aria-live="polite">{state !== 'ready' || held ? s.exportTitle : busy || saving.shown ? (busyKind.current === 'save' ? s.saving : s.preparing) : didSave ? (isNative ? s.savedToGallery : s.downloaded) : s.ready}</h2>
          {/* While the files are being written, ✕ is that moment's Cancel. */}
          {state !== 'making' && !held && (
            <button className="ghost" onClick={() => (busy?.kind !== 'save' ? close() : !cancelling && cancel())} aria-label={s.close}>
              ✕
            </button>
          )}
        </div>

        <div className="sheet-body" key={state === 'error' ? 'idle' : held ? 'making' : state}>
          {noPhotos ? (
            <div className="need-photos">
              <p className="need-title">{s.addFirst}</p>
              <p className="hint">{s.addFirstSub}</p>
              <button
                className="primary wide"
                onClick={() => {
                  // Straight from the tap, so the browser lets the picker open.
                  picker.open?.();
                  close();
                }}
              >
                {s.addPhotosLink}
              </button>
            </div>
          ) : state === 'idle' || state === 'error' ? (
            /* Only after Cancel, a failure, or the question about an own song: one button to start again. */
            <>
              {notes}
              {state === 'error' && <p className="warn">{makeError}</p>}
              {askNet ? (
                <div className="mu-banner" role="alertdialog" aria-label={mus.needNet(mctx.song?.title ?? '')}>
                  <span>{mus.needNet(mctx.song?.title ?? '')}</span>
                  <button className="secondary" onClick={() => (setNoMusicOnce(true), void make('video', true))}>
                    {mus.saveWithoutBtn}
                  </button>
                  <button className="ghost" onClick={() => setAskNet(false)}>
                    {mus.cancel}
                  </button>
                </div>
              ) : (
                <button className="primary wide" onClick={() => void start(job)}>
                  {state === 'error' ? mus.tryAgain : mode === 'share' ? s.share : s.saveToPhone}
                </button>
              )}
            </>
          ) : state === 'making' || held ? (
            <>
              <div className="bl-mk making">
                {making.shown && (
                  <BrandLoader state="export" label={label} since={making.since} slides={makingSlidesList} current={slideAt} line2={!onSlides ? `${Math.round(shown * 100)}%` : makingSlidesList.length > 1 ? s.slideNo(slideAt + 1, makingSlidesList.length) : ''} />
                )}
              </div>
              {job === 'video' && musicLine && <p className="hint">{musicLine}</p>}
              <div className="slow-path">
                {/* The time LEFT, a guess from the speed so far: shown after 2 s of the slow path, and only once there is progress to judge by. Rounded to 5 s, so it does not flicker. */}
                {slowAt !== null && seen.current && performance.now() - slowAt > 2000 && target - seen.current.p > 0.02 && (
                  <p className="hint">{mus.slowPhone(((performance.now() - seen.current.t) / 1000 / (target - seen.current.p)) * (1 - target))}</p>
                )}
                <button className="link center" disabled={cancelling} onClick={cancel}>
                  {mus.cancel}
                </button>
              </div>
            </>
          ) : (
            <>
              {puzzle && <p className="post-hint">{s.puzzleHint}</p>}
              {hasSong && outs[0]?.type.startsWith('video') && <SoundStatus out={outs[0]} title={mctx.song?.title ?? ''} saved={didSave} onAgain={() => void make('video')} />}
              <div className={'result' + (outs.length > 1 ? ' many' : '') + (puzzle ? ' tiles' : '')}>
                {outs.map((o, i) =>
                  o.type.startsWith('video') ? (
                    <span className="res-vid" key={i}>
                      <video src={urls[i]} autoPlay loop muted playsInline controls />
                      {hasSong && <span className={'sound-badge' + (o.audio && o.audio !== 'none' ? ' on' : '')}>{o.audio && o.audio !== 'none' ? mus.badgeWith : '🔇 ' + mus.badgeWithout}</span>}
                    </span>
                  ) : puzzle ? (
                    <span className="res-item" key={i}>
                      <img src={urls[i]} alt={s.postNo(i + 1, outs.length)} style={{ animationDelay: `${i * 60}ms` }} />
                      <span>{i + 1}</span>
                    </span>
                  ) : (
                    <img key={i} src={urls[i]} alt="" style={{ animationDelay: `${i * 60}ms`, '--ar': shape } as CSSProperties} />
                  ),
                )}
              </div>
              {busy || saving.shown ? (
                /* The buttons go at once, as in the mockup; the loader itself comes 0.4 s later. */
                <>
                  <div className="bl-mk making">
                    {saving.shown && <BrandLoader state="save" label={busyKind.current === 'save' ? s.saving : s.preparing} since={saving.since} slides={finished()} shut={saving.closing} />}
                  </div>
                  {busy?.kind === 'save' && (
                    <button className="link center" disabled={cancelling} onClick={cancel}>
                      {mus.cancel}
                    </button>
                  )}
                </>
              ) : (
                <>
                  {outs.some(isVideo) && fmt?.ext === 'webm' && <p className="warn">{s.webmNote}</p>}
                  {notes}
                  {videoFailed && (
                    <p className="warn" role="alert">
                      {makeError}
                    </p>
                  )}
                  {failed && (
                    <p className="warn" role="alert">
                      {failed}
                    </p>
                  )}
                  {mode === 'save' && pending.length > 0 ? (
                    <div className="row">
                      {shareBtn}
                      <button className="secondary wide" onClick={() => void save()}>
                        {/* A share that failed changes nothing about what is left to save. */}
                        {failed && failed !== s.shareFailed ? mus.tryAgain : s.download}
                      </button>
                    </div>
                  ) : (
                    shareBtn
                  )}
                  {fmt && !puzzle && !outs.some(isVideo) && (
                    <button className="secondary wide video-too" onClick={() => void start('video')}>
                      {s.videoToo}
                    </button>
                  )}
                  <button className="link center done" onClick={close}>
                    {s.done}
                  </button>
                  <p className="hint">{s.shareNote}</p>
                  {silent !== null ? (
                    <>
                      <Progress label={mus.silentMaking} value={shownSilent} />
                      <button className="link center" disabled={cancelling} onClick={() => (setCancelling(true), abort.current?.abort())}>
                        {mus.cancel}
                      </button>
                    </>
                  ) : (
                    hasSong &&
                    mctx.m?.src === 'mine' &&
                    outs[0]?.audio &&
                    outs[0].audio !== 'none' && (
                      <div className="silent-copy">
                        <button className="link center" onClick={() => void silentCopy()}>
                          {mus.silentCopy}
                        </button>
                        <p className="hint">{mus.silentCopyFine}</p>
                      </div>
                    )
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
