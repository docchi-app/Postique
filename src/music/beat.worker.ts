/**
 * Beat finding in a Worker (music R1, W3b §4.1): streams the file through Mediabunny's demuxer and the WebCodecs AudioDecoder in chunks, so a
 * 4 minute song never exists as one buffer. Messages in: { id, blob }. Out: { id, progress } ... then { id, result } or { id, error }.
 * `error` is 'fallback' (this phone cannot decode the file here: the main thread may try decodeAudioData) or 'unreadable'.
 */
import { AudioSampleSink, ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { feeder, NeedFallback, Unreadable, type Analysis } from './analyse';

/** Streaming analysis of a file: Mediabunny + AudioDecoder, in chunks. Progress 0..1 by song time. */
async function analyseStream(blob: Blob, onProgress: (p: number) => void): Promise<Analysis> {
  if (typeof AudioDecoder === 'undefined') throw new NeedFallback('no AudioDecoder');
  const input = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
  try {
    let track;
    try {
      track = await input.getPrimaryAudioTrack();
    } catch {
      throw new Unreadable('not audio');
    }
    if (!track) throw new Unreadable('no audio track');
    if (!(await track.canDecode())) throw new NeedFallback('cannot decode');
    const [rate, channels, duration] = await Promise.all([track.getSampleRate(), track.getNumberOfChannels(), input.computeDuration([track])]);
    if (!(duration > 0)) throw new Unreadable('empty');
    const f = feeder(rate, duration);
    const sink = new AudioSampleSink(track);
    let seen = 0;
    let lastP = 0;
    for await (const s of sink.samples()) {
      const frames = s.numberOfFrames;
      // The song's own timeline: a first sample that starts before 0 (codec priming) has those frames cut off.
      const skip = s.timestamp < 0 ? Math.min(frames, Math.round(-s.timestamp * s.sampleRate)) : 0;
      const take = frames - skip;
      if (take > 0) {
        const mono = new Float32Array(take);
        const plane = new Float32Array(frames);
        const use = Math.min(2, channels, s.numberOfChannels);
        for (let c = 0; c < use; c++) {
          s.copyTo(plane, { planeIndex: c, format: 'f32-planar' });
          for (let i = 0; i < take; i++) mono[i] += plane[skip + i] / use;
        }
        f.push(mono);
        seen += take;
      }
      s.close();
      const p = Math.min(0.99, seen / rate / duration);
      if (p - lastP >= 0.02) {
        lastP = p;
        onProgress(p);
      }
    }
    if (seen < rate) throw new Unreadable('no samples');
    onProgress(1);
    return f.done();
  } catch (e) {
    if (e instanceof NeedFallback || e instanceof Unreadable) throw e;
    // A decoder that errors half way (a codec this phone only half supports) is a case for the fallback, not a dead end.
    throw new NeedFallback(String((e as Error)?.message ?? e));
  } finally {
    input.dispose();
  }
}


self.onmessage = async (e: MessageEvent<{ id: number; blob: Blob }>) => {
  const { id, blob } = e.data;
  try {
    const result = await analyseStream(blob, (progress) => self.postMessage({ id, progress }));
    self.postMessage({ id, result }, { transfer: [result.peaks.buffer, result.energy.buffer] });
  } catch (err) {
    self.postMessage({ id, error: err instanceof Unreadable ? 'unreadable' : 'fallback', why: String((err as Error)?.message ?? err) });
  }
};
