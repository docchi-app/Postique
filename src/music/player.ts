/*
 * The one player of the app (features/music-w3.md §3.3): a single AudioContext + gain, one sound at a time. Starting a sound stops the one before.
 * A song loops sample-accurately with AudioBufferSourceNode.loopStart/loopEnd (never <audio loop>). `clock()` is the song time you are hearing now,
 * on the audio clock minus the output latency: the editor and the preview draw from it, so cuts stay on the beat even over Bluetooth.
 */
import { songBytes } from './songs';
import type { Decoded, PlayerState, PlayTag, Song } from './types';

type PlayOpts = { tag: PlayTag; from: number; to: number; loop?: boolean; at?: number; gain?: number; decoded?: Decoded };

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let want = 0.9;

let id: string | null = null;
let tag: PlayTag | null = null;
let src: AudioBufferSourceNode | null = null;
let playing = false;
let loading = false;
let from = 0;
let to = 0;
let loop = false;
let t0 = 0;
let startOff = 0;
let paused = 0;
let token = 0;
const listeners = new Set<(s: PlayerState) => void>();

const emit = () => {
  const s = state();
  listeners.forEach((cb) => cb(s));
};
export const onPlayer = (cb: (s: PlayerState) => void): (() => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

function context(): AudioContext {
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new C();
    gain = ctx.createGain();
    gain.gain.value = want;
    gain.connect(ctx.destination);
  }
  return ctx;
}

/** Call inside the first tap that can lead to sound (a row's ▶, Use, the editor's play): the WebView needs a gesture to start audio. */
export function unlock(): void {
  try {
    void context().resume();
  } catch {
    // No Web Audio on this browser: nothing will play, and play() says so.
  }
}

export function setGain(v: number): void {
  want = Math.max(0, Math.min(1, v));
  if (ctx && gain) gain.gain.setTargetAtTime(want, ctx.currentTime, 0.015);
}

/* ------------------------------------------------------------------------------------------------- decoded Postique beats */
// Postique beats are decoded whole (about 23 MB of PCM for a 40 s track); the two most recent are kept. My songs never are: they come in as `decoded`.
const decodedOwn = new Map<string, AudioBuffer>();
const decoding = new Map<string, Promise<AudioBuffer>>();
async function ownBuffer(song: Song): Promise<AudioBuffer> {
  const key = song.id;
  const have = decodedOwn.get(key);
  if (have) {
    decodedOwn.delete(key);
    decodedOwn.set(key, have);
    return have;
  }
  let p = decoding.get(key);
  if (!p) {
    p = (async () => {
      const bytes = (await songBytes('own', song.id)) as ArrayBuffer;
      const buf = await context().decodeAudioData(bytes.slice(0));
      decodedOwn.set(key, buf);
      while (decodedOwn.size > 2) decodedOwn.delete(decodedOwn.keys().next().value!);
      return buf;
    })().finally(() => decoding.delete(key));
    decoding.set(key, p);
  }
  return p;
}

/* ------------------------------------------------------------------------------------------------------------ transport */
function endSource() {
  const n = src;
  src = null;
  if (n) {
    n.onended = null;
    try {
      n.stop();
    } catch {
      // never started
    }
    n.disconnect();
  }
}

export function clock(): number | null {
  if (!playing || !ctx) return null;
  const lat = ctx.outputLatency || ctx.baseLatency || 0;
  const span = to - from;
  const e = Math.max(ctx.currentTime - t0 - lat, startOff);
  return loop && span > 0 ? from + (e % span) : Math.min(to, from + e);
}

export function state(): PlayerState {
  return { id, tag, playing, loading, pos: playing ? (clock() ?? from) : paused, from, to };
}

export async function play(song: Song, o: PlayOpts): Promise<void> {
  const my = ++token;
  // The same sound, paused: continue where it stopped (unless the caller says where).
  const resume = id === song.id && tag === o.tag && !playing && o.at === undefined && from === o.from && to === o.to;
  const c = context();
  void c.resume().catch(() => undefined);
  endSource();
  id = song.id;
  tag = o.tag;
  from = o.from;
  to = o.to;
  loop = !!o.loop;
  playing = false;
  loading = true;
  emit();
  let buf: AudioBuffer;
  let bufFrom = 0;
  try {
    if (song.src === 'own') buf = await ownBuffer(song);
    else {
      if (!o.decoded) throw new Error('a My song plays from its decoded section');
      buf = o.decoded.buffer;
      bufFrom = o.decoded.from;
    }
  } catch (e) {
    if (my === token) {
      id = tag = null;
      loading = false;
      emit();
    }
    throw e;
  }
  if (my !== token) return; // another sound was asked for meanwhile
  const span = to - from;
  let at = o.at ?? (resume ? paused : from);
  if (!(at >= from && at < to - 0.02)) at = from;
  const node = c.createBufferSource();
  node.buffer = buf;
  node.connect(gain!);
  gain!.gain.value = o.gain ?? want;
  const off = Math.max(0, at - bufFrom);
  // Scheduled a hair ahead: the start time is then exact, so `clock()` does not wobble with the render quantum.
  const when = c.currentTime + 0.02;
  if (loop) {
    node.loop = true;
    node.loopStart = Math.max(0, from - bufFrom);
    node.loopEnd = Math.min(buf.duration, to - bufFrom);
    node.start(when, off);
  } else node.start(when, off, Math.min(to - at, Math.max(0, buf.duration - off)));
  node.onended = () => {
    if (src !== node) return;
    src = null;
    playing = false;
    paused = from;
    emit();
  };
  src = node;
  startOff = at - from;
  t0 = when - startOff;
  playing = true;
  loading = false;
  paused = at;
  if (span <= 0) startOff = 0;
  emit();
}

export function pause(): void {
  if (!playing) return;
  paused = clock() ?? from;
  playing = false;
  endSource();
  emit();
}

export function stop(): void {
  token++;
  endSource();
  playing = false;
  loading = false;
  id = tag = null;
  paused = 0;
  emit();
}

// Android keeps no music going in the background.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && pause());

/* QA hook: with localStorage['postique.dev.hooks'] = '1' the checks can read the audio clock and the library. */
void (async () => {
  try {
    if (localStorage.getItem('postique.dev.hooks') !== '1') return;
  } catch {
    return;
  }
  const [library, handoff] = await Promise.all([import('./library'), import('./handoff')]);
  (window as unknown as { __pqMusic: unknown }).__pqMusic = { library, handoff, player: { play, pause, stop, state, clock, unlock, setGain }, ctx: () => ctx };
})();
