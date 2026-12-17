package app.postique;

import android.content.Context;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.StatFs;
import androidx.annotation.Nullable;
import androidx.media3.common.MediaItem;
import androidx.media3.common.Format;
import androidx.media3.common.Metadata;
import androidx.media3.common.MimeTypes;
import androidx.media3.muxer.BufferInfo;
import androidx.media3.muxer.Muxer;
import androidx.media3.muxer.MuxerException;
import androidx.media3.transformer.AudioEncoderSettings;
import androidx.media3.transformer.Composition;
import androidx.media3.transformer.DefaultEncoderFactory;
import androidx.media3.transformer.EditedMediaItem;
import androidx.media3.transformer.EditedMediaItemSequence;
import androidx.media3.transformer.InAppMp4Muxer;
import androidx.media3.transformer.ExportException;
import androidx.media3.transformer.ExportResult;
import androidx.media3.transformer.ProgressHolder;
import androidx.media3.transformer.TransformationRequest;
import androidx.media3.transformer.Transformer;
import androidx.media3.transformer.VideoEncoderSettings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import com.google.common.collect.ImmutableList;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.Collections;

/**
 * B-042b, the slow path for phones whose browser engine cannot encode H.264 (D-051): the page draws the Reel frame by frame, encodes it with
 * WebCodecs VP8 (always there where WebCodecs is) into a WebM, and hands it to this plugin together with the song as a WAV. Media3 Transformer
 * decodes the WebM and writes an MP4 with H.264 (video) and AAC (audio) using the phone's own platform encoders. Frames never cross the bridge:
 * only paths in the app cache (cache/out/...) do, and only paths in there are accepted.
 *
 * transcode({ webmPath, wavPath | null, bitrate, outPath }) resolves { uri, width, height, rotation, encoderName, audioEncoderName, frames, ms, fallbacks }.
 * Progress arrives as the "progress" event { p: 0..1 }. cancel() ends the running transcode (its transcode() call rejects with code "cancelled").
 * A rejection carries a code: unsupported (no codec for this), io, disk, cancelled, internal.
 * What the Transformer had to change (a smaller picture, a turned picture) is in the result, never silent.
 *
 * Debug builds only: transcode() takes a "fault" ("throw": the plugin throws; "disk": reports a full disk; "audio": refuses a job that has a song, so the page
 * must finish the picture without it) that the CI test uses to prove the page copes; a release build ignores it.
 */
@CapacitorPlugin(name = "VideoTranscode")
public class VideoTranscodePlugin extends Plugin {

    /** What this build can do; NativeInfo reports it, and the page asks for it before it relies on the plugin. */
    public static final int VERSION = 1;
    /** Free space the transcode wants in the cache before it starts: the output (at most ~15 MB) with room to spare. */
    private static final long MIN_FREE_BYTES = 40L * 1024 * 1024;
    private static final long PROGRESS_EVERY_MS = 250;
    /** The Reels' frame rate (src/engine/beat/types.ts FPS): every video sample time is a whole number of 1/30 s. */
    private static final int FPS = 30;

    private final Handler main = new Handler(Looper.getMainLooper());
    /** The running transcode; only touched on the main thread. */
    @Nullable
    private Job job;

    /** Everything about one transcode, so cancel() and the progress ticker act on that one. */
    private static final class Job {
        final PluginCall call;
        final Transformer transformer;
        final File out;
        final long started = System.currentTimeMillis();
        final StringBuilder fallbacks = new StringBuilder();
        boolean finished;
        Runnable ticker;

        Job(PluginCall call, Transformer transformer, File out) {
            this.call = call;
            this.transformer = transformer;
            this.out = out;
        }
    }

    @PluginMethod
    public void transcode(PluginCall call) {
        // An exception that leaves a plugin method kills the whole app (Capacitor rethrows it on its plugin thread): whatever goes wrong here becomes a rejection.
        try {
            prepare(call);
        } catch (Throwable t) {
            call.reject(String.valueOf(t), "internal");
        }
    }

    private void prepare(PluginCall call) {
        final String fault = BuildConfig.DEBUG ? call.getString("fault") : null;
        if ("throw".equals(fault)) throw new IllegalStateException("injected fault: the plugin threw");
        final String webm = call.getString("webmPath");
        final String wav = call.getString("wavPath");
        final String outPath = call.getString("outPath");
        final Integer bitrate = call.getInt("bitrate");
        if (webm == null || outPath == null || bitrate == null || bitrate < 100_000) {
            call.reject("webmPath, outPath and bitrate are required", "internal");
            return;
        }
        final File webmFile;
        final File wavFile;
        final File outFile;
        try {
            webmFile = inCache(webm);
            wavFile = wav == null ? null : inCache(wav);
            outFile = inCache(outPath);
        } catch (IOException e) {
            call.reject(e.getMessage(), "io");
            return;
        }
        if ("audio".equals(fault) && wav != null) {
            call.reject("injected fault: the song cannot be transcoded", "internal", audioFault());
            return;
        }
        if ("disk".equals(fault)) {
            call.reject("injected fault: no space left on the device", "disk");
            return;
        }
        if (!webmFile.isFile() || (wavFile != null && !wavFile.isFile())) {
            call.reject("An input file is missing", "io");
            return;
        }
        if (freeBytes() < MIN_FREE_BYTES) {
            call.reject("Not enough free space to make the video", "disk");
            return;
        }
        main.post(() -> start(call, webmFile, wavFile, outFile, bitrate));
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        main.post(() -> {
            Job j = job;
            if (j != null && !j.finished) {
                j.transformer.cancel();
                finish(j, "cancelled", "Cancelled");
            }
            call.resolve();
        });
    }

    /** Main thread: Transformer must be started, polled and cancelled from one thread with a Looper. */
    private void start(PluginCall call, File webm, @Nullable File wav, File out, int bitrate) {
        if (job != null && !job.finished) {
            call.reject("A transcode is already running", "internal");
            return;
        }
        try {
            Context ctx = getContext();
            // Frame-exact: the WebM has one frame per 1/30 s and every one of them is encoded, none dropped or repeated. Only the codec changes.
            EditedMediaItem video = new EditedMediaItem.Builder(MediaItem.fromUri(Uri.fromFile(webm))).setRemoveAudio(true).build();
            EditedMediaItemSequence videoSeq = EditedMediaItemSequence.withVideoFrom(Collections.singletonList(video));
            Composition.Builder comp;
            if (wav != null) {
                EditedMediaItem audio = new EditedMediaItem.Builder(MediaItem.fromUri(Uri.fromFile(wav))).setRemoveVideo(true).build();
                comp = new Composition.Builder(videoSeq, EditedMediaItemSequence.withAudioFrom(Collections.singletonList(audio)));
            } else {
                comp = new Composition.Builder(videoSeq);
            }
            DefaultEncoderFactory encoders = new DefaultEncoderFactory.Builder(ctx)
                .setRequestedVideoEncoderSettings(new VideoEncoderSettings.Builder().setBitrate(bitrate).build())
                .setRequestedAudioEncoderSettings(new AudioEncoderSettings.Builder().setBitrate(128_000).build())
                // The picture size may change if the encoder cannot do 1080x1920; the result reports it.
                .setEnableFallback(true)
                .build();
            Transformer transformer = new Transformer.Builder(ctx)
                .setVideoMimeType(MimeTypes.VIDEO_H264)
                .setAudioMimeType(MimeTypes.AUDIO_AAC)
                // Portrait stays portrait (Transformer's default is a landscape picture with a rotation flag).
                .setPortraitEncodingEnabled(true)
                .setEncoderFactory(encoders)
                // WebM keeps time in whole milliseconds, so the 30 fps frames reach this point up to 0.5 ms off their i/30 s. The muxer puts each one back on the grid.
                .setMuxerFactory(new GridMuxerFactory(new InAppMp4Muxer.Factory()))
                .addListener(
                    new Transformer.Listener() {
                        @Override
                        public void onCompleted(Composition composition, ExportResult result) {
                            done(job, result);
                        }

                        @Override
                        public void onError(Composition composition, ExportResult result, ExportException e) {
                            finish(job, codeOf(e), describe(e), isAudioFailure(e) ? audioFault() : null);
                        }

                        @Override
                        public void onFallbackApplied(Composition composition, TransformationRequest original, TransformationRequest applied) {
                            if (job != null) job.fallbacks.append(original).append(" -> ").append(applied).append("; ");
                        }
                    }
                )
                .build();
            Job j = new Job(call, transformer, out);
            job = j;
            //noinspection ResultOfMethodCallIgnored
            out.delete();
            transformer.start(comp.build(), out.getAbsolutePath());
            tick(j);
        } catch (Exception e) {
            // Whatever went wrong while setting up: the page gets a rejection, never a silence.
            Job j = job;
            if (j != null && j.call == call && !j.finished) finish(j, "internal", String.valueOf(e));
            else call.reject(String.valueOf(e), "internal");
        }
    }

    /** Sends the progress event while the transcode runs (Transformer has no callback for it). */
    private void tick(Job j) {
        j.ticker = () -> {
            if (j.finished) return;
            ProgressHolder p = new ProgressHolder();
            if (j.transformer.getProgress(p) == Transformer.PROGRESS_STATE_AVAILABLE) {
                JSObject o = new JSObject();
                o.put("p", Math.min(1.0, p.progress / 100.0));
                notifyListeners("progress", o);
            }
            main.postDelayed(j.ticker, PROGRESS_EVERY_MS);
        };
        main.postDelayed(j.ticker, PROGRESS_EVERY_MS);
    }

    /** The file is complete: read back what it really is (size, turn) and answer. Off the main thread: the retriever reads the file. */
    private void done(Job j, ExportResult r) {
        if (j == null || j.finished) return;
        j.finished = true;
        stopTicker(j);
        getBridge().execute(() -> {
            try {
                int w = r.width;
                int h = r.height;
                int rotation = 0;
                MediaMetadataRetriever mmr = new MediaMetadataRetriever();
                try {
                    mmr.setDataSource(j.out.getAbsolutePath());
                    w = intOf(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH), w);
                    h = intOf(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT), h);
                    rotation = intOf(mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION), 0);
                } finally {
                    mmr.release();
                }
                JSObject o = new JSObject();
                o.put("uri", Uri.fromFile(j.out).toString());
                o.put("width", w);
                o.put("height", h);
                o.put("rotation", rotation);
                o.put("encoderName", String.valueOf(r.videoEncoderName));
                o.put("audioEncoderName", r.audioEncoderName == null ? "" : r.audioEncoderName);
                o.put("frames", r.videoFrameCount);
                o.put("size", j.out.length());
                o.put("ms", System.currentTimeMillis() - j.started);
                o.put("fallbacks", j.fallbacks.toString());
                j.call.resolve(o);
            } catch (Exception e) {
                //noinspection ResultOfMethodCallIgnored
                j.out.delete();
                j.call.reject(String.valueOf(e), "internal");
            }
        });
    }

    /** Ends a job with a rejection. A failed or cancelled transcode leaves no partial file behind. */
    private void finish(@Nullable Job j, String code, String message) {
        finish(j, code, message, null);
    }

    /** `data` {audio: true} says the failure is the song's (its decoder, its processing, its AAC encoder), so the page may finish the picture without it. */
    private void finish(@Nullable Job j, String code, String message, @Nullable JSObject data) {
        if (j == null || j.finished) return;
        j.finished = true;
        stopTicker(j);
        //noinspection ResultOfMethodCallIgnored
        j.out.delete();
        if (data == null) j.call.reject(message, code);
        else j.call.reject(message, code, data);
    }

    private static JSObject audioFault() {
        JSObject o = new JSObject();
        o.put("audio", true);
        return o;
    }

    private static boolean isAudioFailure(ExportException e) {
        return e.errorCode == ExportException.ERROR_CODE_AUDIO_PROCESSING_FAILED || (e.codecInfo != null && !e.codecInfo.isVideo);
    }

    private void stopTicker(Job j) {
        if (j.ticker != null) main.removeCallbacks(j.ticker);
    }

    private static int intOf(@Nullable String s, int fallback) {
        try {
            return s == null ? fallback : Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    /** unsupported: this phone has no codec for it. io: a file could not be read or written. disk: full. internal: anything else. */
    private static String codeOf(ExportException e) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            String m = t.getMessage();
            if (m != null && (m.contains("ENOSPC") || m.contains("No space left"))) return "disk";
        }
        switch (e.errorCode) {
            case ExportException.ERROR_CODE_DECODER_INIT_FAILED:
            case ExportException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED:
            case ExportException.ERROR_CODE_ENCODER_INIT_FAILED:
            case ExportException.ERROR_CODE_ENCODING_FORMAT_UNSUPPORTED:
                return "unsupported";
            case ExportException.ERROR_CODE_IO_UNSPECIFIED:
            case ExportException.ERROR_CODE_IO_FILE_NOT_FOUND:
            case ExportException.ERROR_CODE_IO_NO_PERMISSION:
            case ExportException.ERROR_CODE_IO_READ_POSITION_OUT_OF_RANGE:
                return "io";
            default:
                return "internal";
        }
    }

    private static String describe(ExportException e) {
        Throwable c = e.getCause();
        return e.getErrorCodeName() + (c == null ? "" : ": " + c);
    }

    /** Only files this app staged itself (cache/out) may be read or written. */
    private File inCache(String path) throws IOException {
        File f = new File(Uri.parse(path).getPath()).getCanonicalFile();
        String root = new File(getContext().getCacheDir(), "out").getCanonicalPath() + File.separator;
        if (!f.getPath().startsWith(root)) throw new IOException("Not an export file");
        return f;
    }

    private long freeBytes() {
        try {
            return new StatFs(getContext().getCacheDir().getAbsolutePath()).getAvailableBytes();
        } catch (RuntimeException e) {
            return Long.MAX_VALUE;
        }
    }

    /**
     * Writes video samples at the exact time of their frame (round(k / fps) for the nearest frame number k) and passes everything else through.
     * Only this: the order, the sizes and the bytes are untouched, so the result is the same file with a clean, constant frame step (33333 / 33334 us).
     * A sample time that is not near a frame time (the input was not 30 fps after all) is passed on unchanged.
     */
    private static final class GridMuxerFactory implements Muxer.Factory {
        private final Muxer.Factory inner;

        GridMuxerFactory(Muxer.Factory inner) {
            this.inner = inner;
        }

        @Override
        public Muxer create(String path) throws MuxerException {
            return new GridMuxer(inner.create(path));
        }

        @Override
        public ImmutableList<String> getSupportedSampleMimeTypes(int trackType) {
            return inner.getSupportedSampleMimeTypes(trackType);
        }

        @Override
        public boolean supportsWritingNegativeTimestampsInEditList() {
            return inner.supportsWritingNegativeTimestampsInEditList();
        }
    }

    private static final class GridMuxer implements Muxer {
        private final Muxer inner;
        private final java.util.Set<Integer> videoTracks = new java.util.HashSet<>();

        GridMuxer(Muxer inner) {
            this.inner = inner;
        }

        @Override
        public int addTrack(Format format) throws MuxerException {
            int id = inner.addTrack(format);
            if (MimeTypes.isVideo(format.sampleMimeType)) videoTracks.add(id);
            return id;
        }

        @Override
        public void writeSampleData(int track, ByteBuffer data, BufferInfo info) throws MuxerException {
            if (videoTracks.contains(track)) {
                double frame = info.presentationTimeUs * (double) FPS / 1_000_000d;
                long nearest = Math.round(frame);
                // Within a tenth of a frame of a grid time: that is the same frame, only with the WebM's rounding.
                if (Math.abs(frame - nearest) < 0.1) {
                    long us = Math.round(nearest * 1_000_000d / FPS);
                    if (us != info.presentationTimeUs) info = new BufferInfo(us, info.size, info.flags);
                }
            }
            inner.writeSampleData(track, data, info);
        }

        @Override
        public void addMetadataEntry(Metadata.Entry metadata) {
            inner.addMetadataEntry(metadata);
        }

        @Override
        public void close() throws MuxerException {
            inner.close();
        }
    }
}
