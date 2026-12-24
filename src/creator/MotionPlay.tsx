/*
 * Play motion (R1 fix-3 F5). The editor preview is a still; this plays the SAME motion the video export makes (engine/export.ts `motionPainter`:
 * every frame, 0.3 s dissolves, the template's signature move, the chosen level) once, on a canvas laid over the preview, then drops back to the still.
 * No second renderer: one clip of `motionPlan`, painted with `motionPainter`. The clock is wall time (rAF), so a slow phone skips frames, it never slows the motion.
 */
import type { WordStore } from '../ui/WordBox';
import { useEffect, useRef, useState } from "react";
import { motionPainter, motionPlan } from "../engine/export";
import { motionLevel, type MotionBeat } from "../engine/doc/motion";
import * as player from "../music/player";
import { decodeRange } from "../music/section";
import { getSong, songBytes } from "../music/songs";
import { reelClock } from "../ui/reels/useSound";
import { beatSourceFor, sectionStart } from "../ui/reels/reel";
import type { ReelChoice } from "../engine/beat/choice";
import type { Song } from "../music/types";
import type { RenderInput } from "../engine/render";
import { PEEK } from "../engine/strip";
import { reducedMotion } from "../ui/motion";

type Props = {
  /** The preview's input; its `creator` is replaced by `exportCreator` so the frames are the export's. */
  input: RenderInput;
  /** Which slide a 4:5 post plays (its clip); ignored for 9:16, whose one clip is every frame. */
  slide: number;
  /** Any change of this stops the clip (an edit). */
  editKey: unknown;
  /** Words/Look content: any change auto-plays the motion once, 400 ms after the last change (a newer change restarts the wait). */
  playKey: string;
  /** Bumped on every tap on the preview (text or graphic): plays from the start at once. */
  tapKey: number;
  /** Hidden (no button, nothing plays): whole-strip view, no motion, formats without a motion video. */
  hidden: boolean;
  label: string;
  stopLabel: string;
  /** The draft's `reel` (the song chosen in the editor). With a song the clip is timed on its beats and runs on the AUDIO clock (9:16 only). */
  reel?: ReelChoice;
  /** Given while words are selected: a finger reaches them through the clip, and the clip stops when it drags them. */
  fingers?: WordStore;
};

type Tune = { beat: MotionBeat; song: Song; start: number; vol: number };

export function MotionPlay({
  input,
  slide,
  editKey,
  playKey,
  tapKey,
  hidden,
  label,
  stopLabel,
  reel,
  fingers,
}: Props) {
  const [playing, setPlaying] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const inRef = useRef(input);
  inRef.current = input;
  const slideRef = useRef(slide);
  slideRef.current = slide;
  // The chosen song, resolved once per choice: its beats time the clip, its audio is the clock. No song / not ready = the steady rhythm on wall time.
  const tune = useRef<Tune | null>(null);
  const m = reel?.music;
  useEffect(() => {
    tune.current = null;
    if (!m || !(m.vol > 0)) return;
    let live = true;
    void getSong(m.src, m.id)
      .then((song) => {
        const beat = beatSourceFor(song, m);
        if (!live || !song || !beat?.beats?.length) return;
        const downs = song.downbeats?.length ? beat.beats.flatMap((b, j) => (song.downbeats!.some((d) => Math.abs(d - b) < 0.06) ? [j] : [])) : undefined;
        tune.current = { beat: { bpm: beat.bpm, beats: beat.beats, ...(downs?.length ? { downs } : {}), ...(song.conf !== undefined ? { conf: song.conf } : {}) }, song, start: sectionStart(m, beat), vol: m.vol };
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [m?.src, m?.id, m?.start, m?.sync, m?.vol]); // eslint-disable-line react-hooks/exhaustive-deps
  const level = input.creator ? motionLevel(input.creator.look) : "none";
  const off = hidden || level === "none";

  // an edit stops the clip (declared before the level effect: when one change does both, the replay wins)
  const prevEdit = useRef(editKey);
  useEffect(() => {
    if (prevEdit.current === editKey) return;
    prevEdit.current = editKey;
    setPlaying(false);
  }, [editKey]);
  // Auto-play (same rule as Personal's queueReplay): one replay 400 ms after the last Words/Look change; none on Motion None or reduced motion.
  // The clip is a canvas overlay, never focusable, so it can't take the caret from the keyboard.
  const offRef = useRef(off);
  offRef.current = off;
  const prevPlay = useRef(playKey);
  const timer = useRef(0);
  useEffect(() => {
    if (prevPlay.current === playKey) return;
    prevPlay.current = playKey;
    clearTimeout(timer.current);
    if (offRef.current || reducedMotion()) return;
    timer.current = window.setTimeout(
      () => !offRef.current && !fingers?.get() && setPlaying(true),
      400,
    );
  }, [playKey]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => fingers?.on(() => fingers.get() && setPlaying(false)), [fingers]);
  // a tap on the preview plays it now, from the start
  const prevTap = useRef(tapKey);
  useEffect(() => {
    if (prevTap.current === tapKey) return;
    prevTap.current = tapKey;
    clearTimeout(timer.current);
    if (!offRef.current && !reducedMotion()) setPlaying(true);
  }, [tapKey]);
  useEffect(() => {
    if (off) (clearTimeout(timer.current), setPlaying(false));
  }, [off]);

  useEffect(() => {
    const c = cv.current;
    if (!playing || !c) return;
    const inp = inRef.current;
    const tn = inp.creator?.fmt === "feed45" ? null : tune.current;
    const plan = motionPlan(inp, tn?.beat);
    const k =
      plan.clips.length > 1
        ? Math.min(slideRef.current, plan.clips.length - 1)
        : 0;
    const secs = plan.seconds[k];
    // B2: lay the overlay on exactly the card the still preview draws. The strip view shows the slide centred with a peek of the neighbours
    // (view = STRIP_VIEW.w design units wide), so the card is 1/(1+2·PEEK) of the box wide and as tall as its own aspect makes it, centred.
    // Placed again on every tick: the box can still be resizing when play starts (sheet closing after a format switch).
    let last = "";
    const place = () => {
      const live = c.parentElement?.querySelector<HTMLElement>(".live");
      const par = c.offsetParent as HTMLElement | null;
      if (live && par) {
        const lr = live.getBoundingClientRect();
        const pr = par.getBoundingClientRect();
        const strip = live.classList.contains("strip-live");
        // contain-fit like the still card: a tall (9:16) card in a short box is limited by height, so its width follows from it
        let cw = strip ? lr.width / (1 + 2 * PEEK) : lr.width;
        let ch = (cw * plan.H) / 1080;
        if (ch > lr.height) ((ch = lr.height), (cw = (ch * 1080) / plan.H));
        const css = `inset:auto;left:${lr.left - pr.left + (lr.width - cw) / 2}px;top:${lr.top - pr.top + (lr.height - ch) / 2}px;width:${cw}px;height:${ch}px`;
        if (css !== last) c.style.cssText = last = css;
      }
    };
    place();
    const w = Math.max(
      2,
      Math.round(
        (c.clientWidth || 360) * Math.min(window.devicePixelRatio || 1, 1.5),
      ),
    );
    c.width = w;
    c.height = Math.round((w * plan.H) / 1080);
    const painter = motionPainter(inp, c, plan.clips[k], plan.sched[k]);
    let raf = 0;
    let t0 = 0;
    let gone = false;
    let sounding = false;
    const stop = () => setPlaying(false);
    const tick = (now: number) => {
      t0 ||= now;
      // the audio clock when the song plays (cuts stay on the beat whatever the frame rate), else wall time
      const ac = sounding ? reelClock() : null;
      const t = ac !== null && tn ? ac - tn.start : (now - t0) / 1000;
      if (t >= secs) return stop();
      // S2: a frame that throws must not leave the overlay over the still: stop and drop it
      try {
        place();
        painter.draw(t);
      } catch {
        return stop();
      }
      c.dataset.t = t.toFixed(2);
      c.dataset.n = String(Number(c.dataset.n || 0) + 1);
      raf = requestAnimationFrame(tick);
    };
    c.dataset.n = "0";
    const begin = () => !gone && (raf = requestAnimationFrame(tick));
    if (tn && plan.sched[k].music) {
      // the tap that started this is the gesture the sound needs; a start with no gesture (auto-play after an edit) plays silent on wall time
      player.unlock();
      void (async () => {
        try {
          const decoded = tn.song.src === "mine" ? await songBytes("mine", tn.song.id).then((b) => decodeRange(b, tn.start, secs)) : undefined;
          await player.play(tn.song, { tag: "reel", from: tn.start, to: tn.start + secs, loop: false, at: tn.start, gain: tn.vol, ...(decoded ? { decoded } : {}) });
          sounding = !gone;
        } catch {
          sounding = false;
        }
        begin();
      })();
    } else begin();
    document.addEventListener("visibilitychange", stop);
    return () => {
      gone = true;
      if (sounding && player.state().tag === "reel") player.stop();
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", stop);
      painter.free();
      c.width = 0;
    };
  }, [playing]);

  if (off) return null;
  return (
    <>
      {playing && (
        <canvas
          ref={cv}
          className="cr-mplay-cv"
          data-mplay="1"
          style={fingers && { pointerEvents: "none" }}
          onPointerDown={() => setPlaying(false)}
        />
      )}
      <button
        type="button"
        className={"cr-mplay" + (playing ? " on" : "")}
        aria-label={playing ? stopLabel : label}
        data-mplay-btn="1"
        onClick={() => setPlaying((p) => !p)}
      >
        <span aria-hidden>{playing ? "■" : "▶"}</span>
      </button>
    </>
  );
}
