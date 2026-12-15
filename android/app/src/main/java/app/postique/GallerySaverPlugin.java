package app.postique;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Copies a file the web layer wrote into the app cache (cache/out/...) into the public gallery, album DCIM/Postique.
 *
 * Android 10 and newer: a MediaStore insert (IS_PENDING while the bytes are copied), which needs no permission.
 * Android 7 to 9: a plain file in DCIM/Postique plus a media scan; needs WRITE_EXTERNAL_STORAGE (declared for maxSdk 28 only), asked at the first save.
 * The cache file is deleted once the copy is complete.
 */
@CapacitorPlugin(
    name = "GallerySaver",
    permissions = { @Permission(alias = "storage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE }) }
)
public class GallerySaverPlugin extends Plugin {

    private static final String ALBUM = "Postique";

    @PluginMethod
    public void save(PluginCall call) {
        if (call.getString("path") == null || call.getString("mime") == null || call.getString("name") == null) {
            call.reject("path, mime and name are required", "BAD_ARGS");
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q && getPermissionState("storage") != PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "storagePermission");
            return;
        }
        run(call);
    }

    @PermissionCallback
    private void storagePermission(PluginCall call) {
        if (getPermissionState("storage") == PermissionState.GRANTED) run(call);
        else call.reject("Storage permission denied", "PERMISSION_DENIED");
    }

    /**
     * Removes a file this plugin saved (the uri it returned), so a save that fails partway can leave nothing behind.
     * Only DCIM/Postique entries can be removed.
     */
    @PluginMethod
    public void delete(PluginCall call) {
        String uri = call.getString("uri");
        if (uri == null) {
            call.reject("uri is required", "BAD_ARGS");
            return;
        }
        getBridge().execute(() -> {
            try {
                Uri u = Uri.parse(uri);
                if ("file".equals(u.getScheme())) {
                    File f = new File(u.getPath()).getCanonicalFile();
                    File album = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DCIM), ALBUM).getCanonicalFile();
                    if (!f.getPath().startsWith(album.getPath() + File.separator)) throw new IOException("Not a Postique gallery file");
                    f.delete();
                    MediaScannerConnection.scanFile(getContext(), new String[] { f.getAbsolutePath() }, null, null);
                } else if (u.getAuthority() != null && u.getAuthority().equals(MediaStore.AUTHORITY)) {
                    getContext().getContentResolver().delete(u, null, null);
                } else {
                    throw new IOException("Not a gallery uri");
                }
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage() == null ? e.toString() : e.getMessage(), "DELETE_FAILED", e);
            }
        });
    }

    /** The copy can take a while for a video: never on the main thread. */
    private void run(PluginCall call) {
        getBridge().execute(() -> {
            try {
                call.resolve(copy(call.getString("path"), call.getString("mime"), call.getString("name"), takenAt(call)));
            } catch (SecurityException e) {
                call.reject(e.getMessage(), "PERMISSION_DENIED", e);
            } catch (Exception e) {
                call.reject(e.getMessage() == null ? e.toString() : e.getMessage(), "SAVE_FAILED", e);
            }
        });
    }

    /** Galleries list newest first; the caller gives each slide a time so slide 1 shows first. Default: now. */
    private static long takenAt(PluginCall call) {
        Double t = call.getDouble("takenAt");
        return t == null ? System.currentTimeMillis() : t.longValue();
    }

    private JSObject copy(String path, String mime, String name, long takenAt) throws IOException {
        // Only files this app staged itself (cache/out) may be copied out.
        File src = new File(Uri.parse(path).getPath()).getCanonicalFile();
        String root = new File(getContext().getCacheDir(), "out").getCanonicalPath() + File.separator;
        if (!src.getPath().startsWith(root)) throw new IOException("Not an export file");
        // The name is only a file name, never a path.
        name = new File(name).getName();
        JSObject out = new JSObject();
        out.put("size", src.length());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) out.put("uri", insertMediaStore(src, mime, name, takenAt).toString());
        else out.put("uri", Uri.fromFile(writePublicFile(src, mime, name, takenAt)).toString());
        // Best effort: a leftover is removed by the hourly cleanup.
        src.delete();
        return out;
    }

    private Uri insertMediaStore(File src, String mime, String name, long takenAt) throws IOException {
        ContentResolver cr = getContext().getContentResolver();
        Uri collection;
        if (mime.startsWith("video/")) collection = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        else if (mime.startsWith("image/")) collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        else throw new IOException("Unsupported type " + mime);

        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DCIM + "/" + ALBUM);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri item = cr.insert(collection, v);
        if (item == null) throw new IOException("MediaStore refused the file");
        try {
            try (InputStream in = new FileInputStream(src); OutputStream os = cr.openOutputStream(item)) {
                if (os == null) throw new IOException("Could not open the gallery file");
                pipe(in, os);
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            done.put(MediaStore.MediaColumns.DATE_TAKEN, takenAt);
            if (cr.update(item, done, null, null) != 1) throw new IOException("MediaStore did not publish the file");
        } catch (IOException | RuntimeException e) {
            // Do not leave a half-written, hidden entry behind.
            try {
                cr.delete(item, null, null);
            } catch (RuntimeException ignored) {
                /* nothing more to do */
            }
            throw e;
        }
        return item;
    }

    /** Android 7 to 9. */
    private File writePublicFile(File src, String mime, String name, long takenAt) throws IOException {
        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DCIM), ALBUM);
        // Permission is checked before this runs, so a failure here is a plain I/O problem, not "allow storage".
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cannot create " + dir);
        File dst = new File(dir, name);
        for (int n = 1; dst.exists(); n++) {
            int dot = name.lastIndexOf('.');
            dst = new File(dir, dot > 0 ? name.substring(0, dot) + " (" + n + ")" + name.substring(dot) : name + " (" + n + ")");
        }
        try (InputStream in = new FileInputStream(src); OutputStream os = new FileOutputStream(dst)) {
            pipe(in, os);
        } catch (IOException e) {
            dst.delete();
            throw e;
        }
        dst.setLastModified(takenAt);
        MediaScannerConnection.scanFile(getContext(), new String[] { dst.getAbsolutePath() }, new String[] { mime }, null);
        return dst;
    }

    private static void pipe(InputStream in, OutputStream out) throws IOException {
        byte[] buf = new byte[64 * 1024];
        for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
        out.flush();
    }
}
