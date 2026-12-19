package app.postique;

import android.content.ContentResolver;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.webkit.MimeTypeMap;
import androidx.annotation.RequiresApi;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Share-in (Share -> Postique from another app), the part with no Capacitor in it: a persisted list of shared batches and the photo pipeline.
 *
 * A batch is one share. It lives in cache/in/ as `<batchId>.json` (the record) plus `<uuid>.jpg` per photo, until the web layer acknowledges it:
 * the list is the source of truth (the `shared` event is only a nudge), so a web bundle swap, a reload or a process death never loses a share
 * and never makes it twice. The URI grants end with the activity, so the bytes are copied at once, on a background thread, while the phone
 * shows "Getting your photo...": HEIC/HEIF decoded, EXIF turned upright, at most 2048 px on the long side, JPEG q90, at most 10 photos.
 * Not under cache/out/, so the FileProvider (res/xml/file_paths.xml) never hands these to another app.
 *
 * Record: { id, at, state: copying | ready | failed, key, videos, over, failed, files: [{ name, w, h, bytes }] }.
 */
final class ShareInCore {
    static final int MAX_FILES = 10;
    static final int MAX_SIDE = 2048;
    static final int QUALITY = 90;
    /** One photo may take this long (Google Photos streams a cloud original); then it counts as failed. */
    static final long FILE_TIMEOUT_MS = 45_000;
    /** The whole batch gets this long (10 slow photos must not hold "Getting your photo..." for 7 minutes); what is still waiting then counts as failed. */
    static final long BATCH_TIMEOUT_MS = 90_000;
    /** Shares waiting for the web layer: a sixth pushes the oldest one out (it becomes `failed`, photos deleted). */
    static final int MAX_PENDING = 5;
    /** A share nobody picked up (never acknowledged) is dropped after this. */
    static final long STALE_MS = 7L * 24 * 60 * 60 * 1000;
    private static final long ORPHAN_MS = 24L * 60 * 60 * 1000;

    interface Listener {
        void changed(String id, String state);
    }

    /** Guards every read and write of cache/in/*.json (the worker threads and the plugin calls both touch it). */
    private static final Object LOCK = new Object();
    /** Batches a worker is copying right now. A `copying` record that is not here belongs to a process that died. */
    private static final Set<String> ACTIVE = new HashSet<>();
    private static final ExecutorService POOL = Executors.newCachedThreadPool(r -> {
        Thread t = new Thread(r, "pq-sharein");
        t.setDaemon(true);
        return t;
    });

    private ShareInCore() {}

    static File dir(Context c) {
        File d = new File(c.getCacheDir(), "in");
        if (!d.isDirectory()) d.mkdirs();
        return d;
    }

    // ------------------------------------------------------------------ batches

    /**
     * Starts a batch for these URIs. Everything that touches the disk runs on a worker (the caller is the UI thread, at app start): it writes the
     * `copying` record first (so JS can show "Getting your photo..." and a process death leaves a trace), then copies. The listener hears `copying`
     * and then the end state. `dropped` = URIs the caller did not even pass on (counted in `over`). A share already in the list (delivered twice) is dropped without a word.
     */
    static void accept(Context c, List<Uri> uris, int dropped, Listener listener) {
        final Context app = c.getApplicationContext();
        List<String> strs = new ArrayList<>();
        for (Uri u : uris) strs.add(u.toString());
        Collections.sort(strs);
        final String key = Integer.toHexString(strs.hashCode()) + ":" + strs.size();
        POOL.execute(() -> {
            final String id = UUID.randomUUID().toString();
            synchronized (LOCK) {
                // The same share still waiting (delivered twice) is dropped; a failed one does not count, so a retry makes a new batch.
                for (JSONObject r : readAll(app)) if (key.equals(r.optString("key")) && !"failed".equals(r.optString("state"))) return;
                JSONObject rec = new JSONObject();
                try {
                    rec.put("id", id).put("at", System.currentTimeMillis()).put("state", "copying").put("key", key);
                    rec.put("videos", 0).put("over", 0).put("failed", 0).put("files", new JSONArray());
                } catch (JSONException e) {
                    return;
                }
                // At most MAX_PENDING shares wait for the web layer: the oldest unacknowledged ones beyond that are given up (failed, no photos).
                List<JSONObject> waiting = new ArrayList<>();
                for (JSONObject r : readAll(app)) if (!"failed".equals(r.optString("state"))) waiting.add(r);
                Collections.sort(waiting, (x, y) -> Long.compare(x.optLong("at"), y.optLong("at")));
                for (int i = 0; i < waiting.size() - (MAX_PENDING - 1); i++) giveUp(app, waiting.get(i));
                write(app, id, rec);
                ACTIVE.add(id);
            }
            String state = "failed";
            try {
                listener.changed(id, "copying");
                state = copyAll(app, id, uris, dropped);
            } catch (RuntimeException | Error e) {
                // Whatever went wrong, the batch ends as failed rather than staying "copying" for ever.
                update(app, id, rec -> rec.put("state", "failed"));
            } finally {
                synchronized (LOCK) {
                    ACTIVE.remove(id);
                }
                try {
                    listener.changed(id, state);
                } catch (RuntimeException ignored) {
                    // Only a nudge: getPending() has the truth.
                }
            }
        });
    }

    private static String copyAll(Context c, String id, List<Uri> uris, int dropped) {
        ContentResolver cr = c.getContentResolver();
        JSONArray files = new JSONArray();
        int videos = 0, over = dropped, failed = 0;
        final long deadline = System.currentTimeMillis() + BATCH_TIMEOUT_MS;
        for (Uri u : uris) {
            String type = null;
            try {
                type = cr.getType(u);
            } catch (RuntimeException ignored) {
                // Unknown type: try it as an image.
            }
            if (type == null) type = guessFromName(u);
            if (type != null && type.startsWith("video/")) {
                videos++;
                continue;
            }
            if (files.length() >= MAX_FILES) {
                over++;
                continue;
            }
            File out = file(c, UUID.randomUUID() + ".jpg");
            // Given up on meanwhile (pushed out of the list, or acknowledged): stop copying.
            if (!isCopying(c, id)) {
                deleteFiles(c, files);
                return "failed";
            }
            long left = deadline - System.currentTimeMillis();
            // The batch deadline is up: what is still waiting is failed (the web layer says "couldn't get the photo").
            JSONObject f = left <= 0 ? null : convertWithTimeout(c, u, out, Math.min(FILE_TIMEOUT_MS, left));
            if (f == null) {
                out.delete();
                failed++;
            } else {
                files.put(f);
            }
        }
        final String state = files.length() > 0 ? "ready" : "failed";
        final int v = videos, o = over, f = failed;
        // One way: only a record that is still `copying` becomes ready/failed here. One given up meanwhile stays failed.
        boolean kept = update(c, id, rec -> {
            if (!"copying".equals(rec.optString("state"))) throw new JSONException("given up");
            rec.put("state", state).put("videos", v).put("over", o).put("failed", f).put("files", files);
        });
        if (!kept) {
            // Acknowledged or dropped while it was copying: nothing to keep.
            deleteFiles(c, files);
            return "failed";
        }
        return state;
    }

    /** A provider that does not say what it holds (a file: URI, a thin provider): the file name's ending is the next best thing. */
    private static String guessFromName(Uri u) {
        String name = u.getLastPathSegment();
        int dot = name == null ? -1 : name.lastIndexOf('.');
        if (dot < 0) return null;
        return MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substring(dot + 1).toLowerCase(Locale.ROOT));
    }

    private static JSONObject convertWithTimeout(Context c, Uri u, File out, long timeoutMs) {
        // The decoders ignore interrupts, so a timed-out job is told to give up through this flag (checked before it writes its result).
        final AtomicBoolean cancelled = new AtomicBoolean();
        Future<JSONObject> job = POOL.submit(() -> convert(c, u, out, cancelled));
        try {
            return job.get(timeoutMs, TimeUnit.MILLISECONDS);
        } catch (TimeoutException | ExecutionException e) {
            cancelled.set(true);
            job.cancel(true);
            return null;
        } catch (InterruptedException e) {
            cancelled.set(true);
            job.cancel(true);
            Thread.currentThread().interrupt();
            return null;
        }
    }

    interface Edit {
        void apply(JSONObject rec) throws JSONException;
    }

    /** Read, change, write one record under the lock. False when the record is gone (acknowledged meanwhile). */
    private static boolean update(Context c, String id, Edit edit) {
        synchronized (LOCK) {
            JSONObject rec = read(c, id);
            if (rec == null) return false;
            try {
                edit.apply(rec);
            } catch (JSONException e) {
                return false;
            }
            write(c, id, rec);
            return true;
        }
    }

    private static boolean isCopying(Context c, String id) {
        synchronized (LOCK) {
            JSONObject rec = read(c, id);
            return rec != null && "copying".equals(rec.optString("state"));
        }
    }

    /** A share pushed out of the list unacknowledged: it becomes `failed` with no photos (the web layer then shows its notice and acknowledges it). */
    private static void giveUp(Context c, JSONObject rec) {
        deleteFiles(c, rec.optJSONArray("files"));
        try {
            rec.put("state", "failed").put("files", new JSONArray());
            write(c, rec.optString("id"), rec);
        } catch (JSONException ignored) {
            // Cannot happen for these keys.
        }
    }

    /** Every batch, oldest first, as the web layer sees it. Heals the list first: dead copies, vanished files, forgotten batches. */
    static JSONArray pending(Context c) {
        List<JSONObject> out = new ArrayList<>();
        long now = System.currentTimeMillis();
        synchronized (LOCK) {
            for (JSONObject rec : readAll(c)) {
                String id = rec.optString("id");
                String state = rec.optString("state");
                if (now - rec.optLong("at") > STALE_MS) {
                    remove(c, rec);
                    continue;
                }
                try {
                    if ("copying".equals(state) && !ACTIVE.contains(id)) {
                        // The process died while this was copying; the URI grants died with it. Say so (the web layer shows a short notice), keep nothing.
                        deleteFiles(c, rec.optJSONArray("files"));
                        rec.put("state", "failed").put("files", new JSONArray());
                        write(c, id, rec);
                        state = "failed";
                    }
                    if ("ready".equals(state)) {
                        // The system may empty the cache under storage pressure: hand out only what is still there. Each photo also gets its absolute
                        // path, so the web layer can fetch it through the WebView's own file route.
                        JSONArray have = new JSONArray();
                        JSONArray files = rec.optJSONArray("files");
                        for (int i = 0; files != null && i < files.length(); i++) {
                            JSONObject f = files.optJSONObject(i);
                            File photo = f == null ? null : file(c, f.optString("name"));
                            if (photo != null && photo.isFile()) have.put(f.put("path", photo.getAbsolutePath()));
                        }
                        if (have.length() == 0) {
                            remove(c, rec);
                            continue;
                        }
                        rec.put("files", have);
                    }
                } catch (JSONException ignored) {
                    // Cannot happen for these keys.
                }
                rec.remove("key");
                out.add(rec);
            }
        }
        Collections.sort(out, (a, b) -> Long.compare(a.optLong("at"), b.optLong("at")));
        JSONArray arr = new JSONArray();
        for (JSONObject o : out) arr.put(o);
        return arr;
    }

    /** The web layer has the photos (a draft was made, or it gave up): the record and its photos go. */
    static void ack(Context c, String id) {
        synchronized (LOCK) {
            JSONObject rec = read(c, id);
            if (rec != null) remove(c, rec);
            // An id nobody knows (acknowledged twice) is fine.
        }
    }

    /** Runs something on the worker pool: nothing in ShareKit that touches the disk, the lock or the system's services may run on the UI thread. */
    static void async(Runnable r) {
        POOL.execute(r);
    }

    /** Photos no record names (a crash between the two writes) and old ones. Called when the app starts; runs on a worker. */
    static void sweep(Context c) {
        final Context app = c.getApplicationContext();
        POOL.execute(() -> sweepNow(app));
    }

    private static void sweepNow(Context c) {
        synchronized (LOCK) {
            Set<String> named = new HashSet<>();
            for (JSONObject rec : readAll(c)) {
                JSONArray files = rec.optJSONArray("files");
                for (int i = 0; files != null && i < files.length(); i++) {
                    JSONObject f = files.optJSONObject(i);
                    if (f != null) named.add(f.optString("name"));
                }
            }
            File[] all = dir(c).listFiles();
            if (all == null) return;
            long now = System.currentTimeMillis();
            for (File f : all) {
                boolean isPhoto = f.getName().endsWith(".jpg") || f.getName().endsWith(".tmp");
                // A copy still running writes a photo no record names yet: leave those a day.
                if (isPhoto && !named.contains(f.getName()) && now - f.lastModified() > ORPHAN_MS) f.delete();
            }
        }
    }

    // ------------------------------------------------------------------ the record files

    private static File recordFile(Context c, String id) {
        return file(c, id + ".json");
    }

    private static JSONObject read(Context c, String id) {
        File f = recordFile(c, id);
        if (!f.isFile()) return null;
        try (InputStream in = new java.io.FileInputStream(f)) {
            byte[] b = new byte[(int) f.length()];
            int n = 0;
            while (n < b.length) {
                int r = in.read(b, n, b.length - n);
                if (r < 0) break;
                n += r;
            }
            return new JSONObject(new String(b, 0, n, "UTF-8"));
        } catch (JSONException e) {
            f.delete(); // corrupt: nothing can be made of it
            return null;
        } catch (IOException e) {
            return null; // maybe a passing read error: leave the record for the next look
        }
    }

    private static List<JSONObject> readAll(Context c) {
        List<JSONObject> all = new ArrayList<>();
        File[] fs = dir(c).listFiles((d, name) -> name.endsWith(".json"));
        if (fs == null) return all;
        for (File f : fs) {
            JSONObject r = read(c, f.getName().substring(0, f.getName().length() - 5));
            if (r != null) all.add(r);
        }
        return all;
    }

    /** Write to a temp file and rename, so a crash never leaves half a record. */
    private static void write(Context c, String id, JSONObject rec) {
        File tmp = file(c, id + ".json.tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(rec.toString().getBytes("UTF-8"));
        } catch (IOException e) {
            tmp.delete();
            return;
        }
        if (!tmp.renameTo(recordFile(c, id))) tmp.delete();
    }

    private static File file(Context c, String name) {
        return new File(dir(c), name);
    }

    private static void deleteFiles(Context c, JSONArray files) {
        for (int i = 0; files != null && i < files.length(); i++) {
            JSONObject f = files.optJSONObject(i);
            if (f != null) file(c, f.optString("name")).delete();
        }
    }

    private static void remove(Context c, JSONObject rec) {
        deleteFiles(c, rec.optJSONArray("files"));
        recordFile(c, rec.optString("id")).delete();
    }

    // ------------------------------------------------------------------ the photo pipeline

    /** One photo -> an upright JPEG (2048 px at most, q90) at `out`. Returns { name, w, h, bytes }; throws when the job was cancelled meanwhile. */
    private static JSONObject convert(Context c, Uri uri, File out, AtomicBoolean cancelled) throws IOException, JSONException {
        Bitmap bmp = Build.VERSION.SDK_INT >= 28 ? decodeModern(c.getContentResolver(), uri) : decodeLegacy(c.getContentResolver(), uri);
        File tmp = new File(out.getPath() + ".tmp");
        try {
            // A job the batch already gave up on stops here (its bitmap is released in the finally) rather than going on to scale and encode.
            if (cancelled.get()) throw new IOException("cancelled");
            bmp = fit(bmp);
            if (cancelled.get()) throw new IOException("cancelled");
            if (bmp.hasAlpha()) bmp = flatten(bmp);
            try (FileOutputStream fo = new FileOutputStream(tmp)) {
                if (!bmp.compress(Bitmap.CompressFormat.JPEG, QUALITY, fo)) throw new IOException("encode failed");
            }
            if (cancelled.get() || !tmp.renameTo(out)) throw new IOException("cancelled or rename failed");
            return new JSONObject().put("name", out.getName()).put("w", bmp.getWidth()).put("h", bmp.getHeight()).put("bytes", out.length());
        } finally {
            bmp.recycle();
            tmp.delete();
        }
    }

    /** API 28+: ImageDecoder reads HEIC/HEIF and turns the picture upright by itself. Large photos are decoded at 1/2, 1/4... size (never below 2048 px). */
    @RequiresApi(28)
    private static Bitmap decodeModern(ContentResolver cr, Uri uri) throws IOException {
        return ImageDecoder.decodeBitmap(ImageDecoder.createSource(cr, uri), (decoder, info, source) -> {
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            int sample = sampleFor(Math.max(info.getSize().getWidth(), info.getSize().getHeight()));
            if (sample > 1) decoder.setTargetSampleSize(sample);
        });
    }

    /** API 24-27: BitmapFactory (JPEG, PNG, WebP; no HEIC on these versions) plus the EXIF turn done by hand. */
    private static Bitmap decodeLegacy(ContentResolver cr, Uri uri) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = cr.openInputStream(uri)) {
            if (in == null) throw new IOException("no stream");
            BitmapFactory.decodeStream(in, null, o);
        }
        if (o.outWidth <= 0 || o.outHeight <= 0) throw new IOException("not an image");
        o.inJustDecodeBounds = false;
        o.inSampleSize = sampleFor(Math.max(o.outWidth, o.outHeight));
        Bitmap b;
        try (InputStream in = cr.openInputStream(uri)) {
            if (in == null) throw new IOException("no stream");
            b = BitmapFactory.decodeStream(in, null, o);
        }
        if (b == null) throw new IOException("decode failed");
        int orientation = ExifInterface.ORIENTATION_NORMAL;
        try (InputStream in = cr.openInputStream(uri)) {
            if (in != null) orientation = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
        } catch (IOException | RuntimeException ignored) {
            // No readable EXIF: take the picture as it is.
        }
        Matrix m = new Matrix();
        switch (orientation) {
            case ExifInterface.ORIENTATION_FLIP_HORIZONTAL: m.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_180: m.postRotate(180); break;
            case ExifInterface.ORIENTATION_FLIP_VERTICAL: m.postScale(1, -1); break;
            case ExifInterface.ORIENTATION_TRANSPOSE: m.postRotate(90); m.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_90: m.postRotate(90); break;
            case ExifInterface.ORIENTATION_TRANSVERSE: m.postRotate(-90); m.postScale(-1, 1); break;
            case ExifInterface.ORIENTATION_ROTATE_270: m.postRotate(270); break;
            default: return b;
        }
        Bitmap t = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        if (t != b) b.recycle();
        return t;
    }

    /** The biggest power of two that still leaves the long side at 2048 px or more. */
    static int sampleFor(int longSide) {
        int s = 1;
        while (longSide / (s * 2) >= MAX_SIDE) s *= 2;
        return s;
    }

    /** Long side down to 2048 px exactly (smoother than the power-of-two step above); smaller photos stay as they are. */
    private static Bitmap fit(Bitmap b) {
        int w = b.getWidth(), h = b.getHeight(), side = Math.max(w, h);
        if (side <= MAX_SIDE) return b;
        float k = MAX_SIDE / (float) side;
        Bitmap s = Bitmap.createScaledBitmap(b, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), true);
        if (s != b) b.recycle();
        return s;
    }

    /** JPEG has no transparency: a PNG with a see-through background goes on white, not black. */
    private static Bitmap flatten(Bitmap b) {
        Bitmap f = Bitmap.createBitmap(b.getWidth(), b.getHeight(), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(f);
        cv.drawColor(0xFFFFFFFF);
        cv.drawBitmap(b, 0, 0, null);
        b.recycle();
        return f;
    }
}
