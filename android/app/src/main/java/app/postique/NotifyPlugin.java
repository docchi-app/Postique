package app.postique;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Local notifications, written for this app (no @capacitor/local-notifications): the web layer (src/notify) plans, this plugin keeps the
 * plan, rings the alarms and shows the notifications (NotifyCore). Two channels ("Draft reminders", "New designs"), private on the lock screen,
 * inexact alarms only. A tap reaches the page as a `tap` event ({ v: 1, id, kind, draftId, ids }); one that started the app is held until the page listens.
 */
@CapacitorPlugin(
    name = "Notify",
    permissions = { @Permission(alias = "notifications", strings = { "android.permission.POST_NOTIFICATIONS" }) }
)
public class NotifyPlugin extends Plugin {

    @Override
    public void load() {
        // The app was started by a tap on a notification.
        if (getActivity() != null) handleIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        // The app was already running (warm) when the notification was tapped.
        handleIntent(intent);
    }

    private void handleIntent(Intent intent) {
        if (intent == null || !NotifyCore.ACTION_TAP.equals(intent.getAction())) return;
        String id = intent.getStringExtra("pq_id");
        // The launch intent can be delivered again later (task restore): a tap counts once.
        if (id == null || !NotifyCore.markTapped(getContext(), id)) return;
        JSObject data = new JSObject();
        data.put("v", intent.getIntExtra("pq_v", 0));
        data.put("id", id);
        data.put("kind", intent.getStringExtra("pq_kind"));
        data.put("draftId", intent.getStringExtra("pq_draft"));
        JSArray ids = new JSArray();
        String joined = intent.getStringExtra("pq_ids");
        if (joined != null && !joined.isEmpty()) for (String s : joined.split(",")) ids.put(s);
        data.put("ids", ids);
        notifyListeners("tap", data, true);
        intent.setAction(Intent.ACTION_MAIN);
    }

    /** Which native API this APK has (the same number as NativeInfo.nativeApi, from native-api.json): the web layer uses notifications only from 2 on. */
    @PluginMethod
    public void getInfo(PluginCall call) {
        JSObject r = new JSObject();
        r.put("nativeApi", BuildConfig.NATIVE_API);
        r.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(r);
    }

    /** Are notifications allowed for this app right now (the system switch, and the permission on Android 13+)? */
    @PluginMethod
    public void areEnabled(PluginCall call) {
        JSObject r = new JSObject();
        r.put("enabled", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        // Android 13+ has a permission prompt to show; before that the switch is only in the system settings.
        r.put("canPrompt", Build.VERSION.SDK_INT >= 33);
        call.resolve(r);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        boolean on = NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
        if (on || Build.VERSION.SDK_INT < 33) {
            JSObject r = new JSObject();
            r.put("granted", on);
            r.put("prompted", false);
            call.resolve(r);
            return;
        }
        requestPermissionForAlias("notifications", call, "permissionResult");
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", getPermissionState("notifications") == PermissionState.GRANTED && NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        r.put("prompted", true);
        call.resolve(r);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        Context c = getContext();
        Intent i;
        if (Build.VERSION.SDK_INT >= 26) {
            i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName());
        } else {
            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + c.getPackageName()));
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            c.startActivity(i);
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Could not open the settings");
        }
    }

    /** Replaces everything waiting with these items ({ id, kind, at, title, body, publicTitle, publicBody, draftId?, ids? }). */
    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray items = call.getArray("items");
        JSArray safe = items == null ? new JSArray() : items;
        int n = NotifyCore.replaceAll(getContext(), safe);
        JSObject r = new JSObject();
        r.put("scheduled", n);
        call.resolve(r);
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids != null) NotifyCore.cancel(getContext(), ids);
        call.resolve();
    }

    /** A draft was deleted, finished or opened: its waiting notification goes (one already showing is taken down by cancelAll on resume). */
    @PluginMethod
    public void cancelForDrafts(PluginCall call) {
        JSArray ids = call.getArray("draftIds");
        if (ids != null) NotifyCore.cancelForDrafts(getContext(), ids);
        call.resolve();
    }

    /** `showing: true` also takes down notifications still in the shade (the person is back in the app). */
    @PluginMethod
    public void cancelAll(PluginCall call) {
        NotifyCore.cancelAll(getContext(), Boolean.TRUE.equals(call.getBoolean("showing", false)));
        call.resolve();
    }

    /** { pending: [{ id, at }], delivered: [{ id, at, posted }] }: what is still waiting, and what the alarms have done since the web layer last acknowledged. */
    @PluginMethod
    public void getPending(PluginCall call) {
        JSArray pending = new JSArray();
        JSONArray p = NotifyCore.pending(getContext());
        for (int i = 0; i < p.length(); i++) {
            JSONObject o = p.optJSONObject(i);
            if (o == null) continue;
            JSObject e = new JSObject();
            e.put("id", o.optString("id"));
            e.put("at", o.optLong("at"));
            pending.put(e);
        }
        JSArray delivered = new JSArray();
        JSONArray d = NotifyCore.delivered(getContext());
        for (int i = 0; i < d.length(); i++) {
            JSONObject o = d.optJSONObject(i);
            if (o == null) continue;
            JSObject e = new JSObject();
            e.put("id", o.optString("id"));
            e.put("at", o.optLong("at"));
            e.put("posted", o.optBoolean("posted"));
            delivered.put(e);
        }
        JSObject r = new JSObject();
        r.put("pending", pending);
        r.put("delivered", delivered);
        call.resolve(r);
    }

    @PluginMethod
    public void ackDelivered(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids != null) NotifyCore.ackDelivered(getContext(), ids);
        call.resolve();
    }
}
