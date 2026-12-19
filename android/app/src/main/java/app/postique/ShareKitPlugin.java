package app.postique;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Parcelable;
import android.webkit.MimeTypeMap;
import androidx.core.content.FileProvider;
import androidx.core.content.IntentCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONException;

/**
 * ShareKit: everything native that Creator R1 needs for sharing, in one plugin (NATIVE_API 4, docs/team/features/creator-r1.md "N").
 *
 * IN: "Share -> Postique" from another app. The entry is `<activity-alias android:enabled="false">` in the manifest (the share sheet lists Postique only
 * while the web layer has switched it on with setShareIn, i.e. while the Creator flag is on). The intent is handled in load() (cold start) and
 * handleOnNewIntent() (app already running), as NotifyPlugin does; the photos are copied at once (ShareInCore). The web layer reads the list with
 * getPending() and acknowledges with ack(); the `shared` event ({ id, state }) is only a nudge to look.
 *
 * OUT: installed() says which of WhatsApp, WhatsApp Business and Instagram are on the phone; shareTo() sends files straight to one of them, or to the
 * system chooser when that app is missing or the send fails.
 */
@CapacitorPlugin(name = "ShareKit")
public class ShareKitPlugin extends Plugin {
    static final String PKG_WA = "com.whatsapp";
    static final String PKG_WAB = "com.whatsapp.w4b";
    static final String PKG_IG = "com.instagram.android";
    /** More URIs than this in one share are not even looked at (the copy keeps 10 and counts the rest). */
    private static final int MAX_URIS = 50;
    /** The manifest's alias for the share sheet (android/app/src/main/AndroidManifest.xml). */
    private static final String ALIAS = "app.postique.ShareInAlias";

    // ------------------------------------------------------------------ in

    @Override
    public void load() {
        ShareInCore.sweep(getContext());
        if (getActivity() == null) return;
        // After a process death or an activity re-creation the system hands the activity the intent it was first started with. That share was
        // already taken (or lost with the process): taking it again would make a second intake.
        handleIntent(getActivity().getIntent(), !MainActivity.restored);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        handleIntent(intent, true);
    }

    private void handleIntent(Intent intent, boolean take) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action) && !Intent.ACTION_SEND_MULTIPLE.equals(action)) return;
        // Opened again from the recents list: the old share intent comes back with this flag.
        boolean fresh = take && (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0;
        List<Uri> uris = fresh ? streams(intent) : new ArrayList<>();
        uris.removeIf(u -> !readable(u));
        if (uris.size() > MAX_URIS) uris.subList(MAX_URIS, uris.size()).clear();
        // Consumed either way: a later task restore must not deliver it again.
        intent.setAction(Intent.ACTION_MAIN);
        intent.setClipData(null);
        intent.removeExtra(Intent.EXTRA_STREAM);
        if (!uris.isEmpty()) ShareInCore.accept(getContext(), uris, this::nudge);
    }

    /**
     * The alias is exported, so any app can name any URI. Postique reads it with its own rights, which is fine for a content:// URI (the provider decides what
     * the sender may share) but not for a file: path into Postique's private storage. The one file: exception is cache/fix/, the CI fixtures folder.
     */
    private boolean readable(Uri u) {
        if ("content".equals(u.getScheme())) return true;
        if (!"file".equals(u.getScheme()) || u.getPath() == null) return false;
        try {
            File fix = new File(getContext().getCacheDir(), "fix").getCanonicalFile();
            return new File(u.getPath()).getCanonicalPath().startsWith(fix.getPath() + File.separator);
        } catch (IOException e) {
            return false;
        }
    }

    /** The shared URIs: ClipData first (the read grants of SEND_MULTIPLE are attached there), EXTRA_STREAM as the fallback. */
    private static List<Uri> streams(Intent intent) {
        List<Uri> out = new ArrayList<>();
        ClipData clip = intent.getClipData();
        if (clip != null) {
            for (int i = 0; i < clip.getItemCount(); i++) {
                Uri u = clip.getItemAt(i).getUri();
                if (u != null) out.add(u);
            }
        }
        if (!out.isEmpty()) return out;
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            Uri u = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (u != null) out.add(u);
        } else {
            ArrayList<Uri> list = IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri.class);
            if (list != null) for (Uri u : list) if (u != null) out.add(u);
        }
        return out;
    }

    private void nudge(String id, String state) {
        JSObject data = new JSObject();
        data.put("id", id);
        data.put("state", state);
        // On the main thread: the event list and its listeners are not thread-safe. Held until the page listens (a cold start has no page yet).
        getBridge().executeOnMainThread(() -> notifyListeners("shared", data, true));
    }

    /** Every share waiting for the web layer: { items: [{ id, at, state, videos, over, failed, files: [{ name, path, w, h, bytes }] }] }. */
    @PluginMethod
    public void getPending(PluginCall call) {
        JSObject r = new JSObject();
        r.put("items", ShareInCore.pending(getContext()));
        call.resolve(r);
    }

    /** { ids }: the web layer took these shares (a draft exists, or it gave up); their photos go. */
    @PluginMethod
    public void ack(PluginCall call) {
        JSArray ids = call.getArray("ids");
        for (int i = 0; ids != null && i < ids.length(); i++) ShareInCore.ack(getContext(), ids.optString(i));
        call.resolve();
    }

    /** Puts Postique in the share sheet (true) or takes it out (false). Sent by the web layer to match the Creator flag; flag off = never listed. */
    @PluginMethod
    public void setShareIn(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        PackageManager pm = getContext().getPackageManager();
        ComponentName alias = new ComponentName(getContext(), ALIAS);
        // Only touch the system when the state differs: a change makes the launcher refresh.
        if (aliasOn(pm, alias) != on) {
            pm.setComponentEnabledSetting(alias, on ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        }
        call.resolve();
    }

    /** The manifest says disabled, so DEFAULT means off. */
    private static boolean aliasOn(PackageManager pm, ComponentName alias) {
        return pm.getComponentEnabledSetting(alias) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
    }

    // ------------------------------------------------------------------ out

    /** { wa, wab, ig }: which apps can be sent to. Needs the manifest's <queries> (Android 11+ hides other apps otherwise). */
    @PluginMethod
    public void installed(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        JSObject r = new JSObject();
        r.put("wa", has(pm, PKG_WA));
        r.put("wab", has(pm, PKG_WAB));
        r.put("ig", has(pm, PKG_IG));
        call.resolve(r);
    }

    private static boolean has(PackageManager pm, String pkg) {
        try {
            pm.getPackageInfo(pkg, 0);
            return true;
        } catch (PackageManager.NameNotFoundException | RuntimeException e) {
            return false;
        }
    }

    /**
     * { files: [file:// URI or path under cache/out/], pkg?: string, text?: string, story?: boolean } -> { via: "package" | "story" | "chooser" }.
     * `pkg` sends straight to that app (WhatsApp shows its own contact picker, with "My status" on top: there is no public intent that posts to a
     * status, so nobody may call this "posted"). `story` + the Instagram package + one image opens Instagram's Story composer. Anything that is
     * missing or throws falls back to the system chooser. The call resolves when the other screen is started, not when the person finishes there.
     */
    @PluginMethod
    public void shareTo(PluginCall call) {
        JSArray files = call.getArray("files");
        String pkg = call.getString("pkg");
        String text = call.getString("text");
        boolean story = Boolean.TRUE.equals(call.getBoolean("story", false));
        if (files == null || files.length() == 0) {
            call.reject("No files");
            return;
        }
        Context c = getContext();
        ArrayList<Uri> uris = new ArrayList<>();
        List<String> mimes = new ArrayList<>();
        try {
            File root = new File(c.getCacheDir(), "out").getCanonicalFile();
            for (int i = 0; i < files.length(); i++) {
                File f = fileOf(files.getString(i));
                // Only what the share staging wrote (cache/out/): the same folder the FileProvider is limited to.
                if (f == null || !f.getCanonicalPath().startsWith(root.getPath() + File.separator) || !f.isFile()) {
                    call.reject("Not a staged file");
                    return;
                }
                uris.add(FileProvider.getUriForFile(c, c.getPackageName() + ".fileprovider", f));
                mimes.add(mimeOf(f.getName()));
            }
        } catch (IOException | JSONException | IllegalArgumentException e) {
            call.reject("Could not read the files");
            return;
        }
        String type = commonType(mimes);
        Intent send = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE).setType(type);
        if (uris.size() == 1) send.putExtra(Intent.EXTRA_STREAM, (Parcelable) uris.get(0));
        else send.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
        if (text != null && !text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
        ClipData clip = ClipData.newRawUri("", uris.get(0));
        for (int i = 1; i < uris.size(); i++) clip.addItem(new ClipData.Item(uris.get(i)));
        send.setClipData(clip);
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

        String via = direct(c, pkg, story, send, uris, type);
        if (via == null) {
            if (!start(Intent.createChooser(send, null))) {
                call.reject("No app could open the files");
                return;
            }
            via = "chooser";
        }
        JSObject r = new JSObject();
        r.put("via", via);
        call.resolve(r);
    }

    /** Straight to the app: "story" (Instagram's Story composer) or "package"; null when the app is missing or would not take it (the chooser is next). */
    private String direct(Context c, String pkg, boolean story, Intent send, List<Uri> uris, String type) {
        if (pkg == null || pkg.isEmpty() || !has(c.getPackageManager(), pkg)) return null;
        for (Uri u : uris) c.grantUriPermission(pkg, u, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        if (story && PKG_IG.equals(pkg) && uris.size() == 1 && type.startsWith("image/") && start(storyIntent(pkg, uris.get(0), type))) return "story";
        return start(new Intent(send).setPackage(pkg)) ? "package" : null;
    }

    private static Intent storyIntent(String pkg, Uri image, String type) {
        Intent i = new Intent("com.instagram.share.ADD_TO_STORY");
        i.setPackage(pkg);
        i.setDataAndType(image, type);
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return i;
    }

    /** Starts the other app's screen; false when nothing could take the intent (the caller then tries the next way). */
    private boolean start(Intent intent) {
        if (getActivity() == null) return false;
        try {
            getActivity().startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            return false;
        }
    }

    private static File fileOf(String s) {
        if (s == null || s.isEmpty()) return null;
        if (s.startsWith("file://")) return new File(Uri.parse(s).getPath());
        return s.startsWith("/") ? new File(s) : null;
    }

    private static String mimeOf(String name) {
        int dot = name.lastIndexOf('.');
        String ext = dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
        String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return m != null ? m : "*/*";
    }

    /** One type for the whole send: the shared one, else its family (image, video), else any. */
    private static String commonType(List<String> mimes) {
        String first = mimes.get(0);
        boolean same = true, family = true;
        String fam = first.substring(0, first.indexOf('/') + 1);
        for (String m : mimes) {
            if (!m.equals(first)) same = false;
            if (!m.startsWith(fam)) family = false;
        }
        if (same) return first;
        return family && !fam.equals("*/") ? fam + "*" : "*/*";
    }
}
