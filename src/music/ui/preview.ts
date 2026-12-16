import { toast } from '../../platform/toast';
import * as library from '../library';
import { mineBytes } from '../mine';
import * as player from '../player';
import { decodeRange } from '../section';
import { ms } from '../strings';
import type { Song } from '../types';

/** The preview of a song: [hook, hook + 30 s], inside the song. */
export function previewRange(song: Song): [number, number] {
  const from = Math.max(0, Math.min(song.hook, song.length - 1));
  return [from, Math.min(from + 30, song.length)];
}

/** ▶ on a row, in the sheet or in the mini player: start, pause, or resume this song's preview. Always called from a tap (it unlocks the audio). */
export async function togglePreview(song: Song): Promise<void> {
  player.unlock();
  const st = player.state();
  const [from, to] = previewRange(song);
  const mine = st.id === song.id && st.tag === 'prev';
  if (mine && st.playing) return player.pause();
  if (mine && st.loading) return player.stop();
  try {
    if (song.src === 'own') await player.play(song, { tag: 'prev', from, to, gain: 0.9 });
    else {
      const decoded = await decodeRange(await mineBytes(song.id), from, to - from);
      await player.play(song, { tag: 'prev', from, to, gain: 0.9, decoded });
    }
  } catch {
    // A newer play() replaced this one, or the song could not be loaded.
    if (player.state().id === null || player.state().id === song.id) toast(ms().tplFail);
  }
}

export const progressOf = (id: string) => library.downloadProgress(id);

/** The song's Reel section on loop (the Templates for this song bar's ▶): from `start`, `seconds` long, tagged 'reel'. */
export async function playReel(song: Song, start: number, seconds: number): Promise<void> {
  player.unlock();
  const to = Math.min(song.length, start + seconds);
  if (song.src === 'own') return player.play(song, { tag: 'reel', from: start, to, loop: true, gain: 0.8 });
  const decoded = await decodeRange(await mineBytes(song.id), start, to - start + 1);
  return player.play(song, { tag: 'reel', from: start, to, loop: true, gain: 0.8, decoded });
}
