package app.postique;

import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Local notifications for the Notify plugin (docs/team/features/drafts.md, R2). Everything is on the phone: an inexact alarm per notification
 * (AlarmManager.setAndAllowWhileIdle, never an exact alarm), a receiver that posts it, and a small store of what is waiting, so a reboot can
 * arm the alarms again. The web layer (src/notify) decides what to send and when; this file only keeps and shows what it is told.
 *
 * An item: { id, kind: "draft" | "new", at (ms), title, body, publicTitle, publicBody, draftId?, ids?: [] }.
 */
final class NotifyCore {
    private NotifyCore() {}

    static final String PREFS = "pq_notify";
    static final String ACTION_FIRE = "app.postique.NOTIFY_FIRE";
    static final String ACTION_TAP = "app.postique.NOTIFY_TAP";
    static final String CH_DRAFT = "draft_reminders";
    static final String CH_NEW = "new_designs";
    /** The brand lime (#D7FF3D): tints the small icon and the app name of every notification (the icon itself is white on transparent). */
    static final int BRAND = 0xFFD7FF3D;
    /** After a reboot, a notification more than this far past its time is dropped (it would arrive hours late and out of place). */
    static final long BOOT_GRACE_MS = 2L * 60 * 60 * 1000;
    private static final int KEEP_DELIVERED = 60;
    private static final int KEEP_TAPPED = 30;

    private static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static JSONArray read(Context c, String key) {
        try {
            return new JSONArray(prefs(c).getString(key, "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    private static void write(Context c, String key, JSONArray a) {
        prefs(c).edit().putString(key, a.toString()).apply();
    }

    /* ----------------------------------------------------------- the store */

    static synchronized JSONArray pending(Context c) {
        return read(c, "pending");
    }

    static synchronized JSONArray delivered(Context c) {
        return read(c, "delivered");
    }

    static synchronized void ackDelivered(Context c, JSONArray ids) {
        JSONArray left = new JSONArray();
        JSONArray all = read(c, "delivered");
        for (int i = 0; i < all.length(); i++) {
            JSONObject o = all.optJSONObject(i);
            if (o != null && !contains(ids, o.optString("id"))) left.put(o);
        }
        write(c, "delivered", left);
    }

    /** Takes one waiting item out of the store (it is about to be shown). Null when it is not there (cancelled meanwhile). */
    static synchronized JSONObject take(Context c, String id) {
        JSONArray all = read(c, "pending");
        JSONArray left = new JSONArray();
        JSONObject found = null;
        for (int i = 0; i < all.length(); i++) {
            JSONObject o = all.optJSONObject(i);
            if (o == null) continue;
            if (id.equals(o.optString("id"))) found = o;
            else left.put(o);
        }
        if (found != null) write(c, "pending", left);
        return found;
    }

    static synchronized void recordDelivered(Context c, String id, long at, boolean posted) {
        JSONArray all = read(c, "delivered");
        try {
            all.put(new JSONObject().put("id", id).put("at", at).put("posted", posted));
        } catch (JSONException ignored) {
            return;
        }
        if (all.length() > KEEP_DELIVERED) {
            JSONArray cut = new JSONArray();
            for (int i = all.length() - KEEP_DELIVERED; i < all.length(); i++) cut.put(all.opt(i));
            all = cut;
        }
        write(c, "delivered", all);
    }

    /** True the first time a tap of this notification is seen: the activity's launch intent can come back (task restore) and must not open the draft twice. */
    static synchronized boolean markTapped(Context c, String id) {
        JSONArray all = read(c, "tapped");
        if (contains(all, id)) return false;
        all.put(id);
        if (all.length() > KEEP_TAPPED) {
            JSONArray cut = new JSONArray();
            for (int i = all.length() - KEEP_TAPPED; i < all.length(); i++) cut.put(all.opt(i));
            all = cut;
        }
        write(c, "tapped", all);
        return true;
    }

    static boolean contains(JSONArray a, String s) {
        if (a == null) return false;
        for (int i = 0; i < a.length(); i++) if (s.equals(a.optString(i))) return true;
        return false;
    }

    /* -------------------------------------------------------------- alarms */

    private static PendingIntent firePending(Context c, String id) {
        Intent i = new Intent(c, NotifyReceiver.class).setAction(ACTION_FIRE).setData(Uri.parse("pq-notify://" + Uri.encode(id))).putExtra("id", id);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** Inexact on purpose: no SCHEDULE_EXACT_ALARM / USE_EXACT_ALARM anywhere (CI checks the merged manifest). */
    static void arm(Context c, JSONObject item) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, item.optLong("at"), firePending(c, item.optString("id")));
    }

    static void disarm(Context c, String id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = firePending(c, id);
        if (am != null) am.cancel(pi);
        pi.cancel();
    }

    /** Replaces everything that is waiting with `items` (the web layer plans the whole picture each time). */
    static synchronized int replaceAll(Context c, JSONArray items) {
        JSONArray old = read(c, "pending");
        for (int i = 0; i < old.length(); i++) {
            JSONObject o = old.optJSONObject(i);
            if (o != null) disarm(c, o.optString("id"));
        }
        JSONArray kept = new JSONArray();
        long now = System.currentTimeMillis();
        for (int i = 0; i < items.length(); i++) {
            JSONObject o = items.optJSONObject(i);
            if (o == null || o.optString("id").isEmpty() || o.optLong("at") <= now) continue;
            kept.put(o);
            arm(c, o);
        }
        write(c, "pending", kept);
        return kept.length();
    }

    static synchronized void cancel(Context c, JSONArray ids) {
        JSONArray all = read(c, "pending");
        JSONArray left = new JSONArray();
        for (int i = 0; i < all.length(); i++) {
            JSONObject o = all.optJSONObject(i);
            if (o == null) continue;
            if (contains(ids, o.optString("id"))) disarm(c, o.optString("id"));
            else left.put(o);
        }
        write(c, "pending", left);
    }

    /**
     * A draft was deleted, finished or opened: disarms its waiting notification and takes down one already in the shade.
     * A shown one is found through the delivered log (its id is "d-" + draftId + "-" + time, as planned in src/notify/plan.ts); the log keeps
     * entries until the web layer acknowledges them, and at that point the shade has been cleared anyway.
     */
    static synchronized void cancelForDrafts(Context c, JSONArray draftIds) {
        JSONArray all = read(c, "pending");
        JSONArray left = new JSONArray();
        for (int i = 0; i < all.length(); i++) {
            JSONObject o = all.optJSONObject(i);
            if (o == null) continue;
            if (contains(draftIds, o.optString("draftId"))) disarm(c, o.optString("id"));
            else left.put(o);
        }
        write(c, "pending", left);

        JSONArray shown = read(c, "delivered");
        NotificationManagerCompat nmc = NotificationManagerCompat.from(c);
        for (int i = 0; i < shown.length(); i++) {
            JSONObject o = shown.optJSONObject(i);
            if (o == null || !o.optBoolean("posted")) continue;
            String id = o.optString("id");
            for (int j = 0; j < draftIds.length(); j++) {
                String d = draftIds.optString(j);
                if (!d.isEmpty() && id.startsWith("d-" + d + "-")) nmc.cancel(notificationId(id));
            }
        }
    }

    static synchronized void cancelAll(Context c, boolean alsoShowing) {
        JSONArray all = read(c, "pending");
        for (int i = 0; i < all.length(); i++) {
            JSONObject o = all.optJSONObject(i);
            if (o != null) disarm(c, o.optString("id"));
        }
        write(c, "pending", new JSONArray());
        if (alsoShowing) NotificationManagerCompat.from(c).cancelAll();
    }

    /** After a reboot (or an app update) the system has forgotten the alarms: arm the stored ones again, show the ones just missed, drop the stale. */
    static void rearm(Context c) {
        long now = System.currentTimeMillis();
        JSONArray all = pending(c);
        for (int i = 0; i < all.length(); i++) {
            JSONObject o = all.optJSONObject(i);
            if (o == null) continue;
            long at = o.optLong("at");
            if (at > now) {
                arm(c, o);
            } else {
                JSONObject taken = take(c, o.optString("id"));
                if (taken != null && now - at <= BOOT_GRACE_MS) recordDelivered(c, o.optString("id"), at, post(c, taken));
                else if (taken != null) recordDelivered(c, o.optString("id"), at, false);
            }
        }
    }

    /* ------------------------------------------------------- notifications */

    static void ensureChannels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        nm.createNotificationChannel(channel(CH_DRAFT, "Draft reminders", "A nudge to finish a post you left unfinished."));
        nm.createNotificationChannel(channel(CH_NEW, "New designs", "A heads-up when new designs arrive."));
    }

    @SuppressLint("NewApi")
    private static NotificationChannel channel(String id, String name, String desc) {
        NotificationChannel ch = new NotificationChannel(id, name, NotificationManager.IMPORTANCE_DEFAULT);
        ch.setDescription(desc);
        // Private on the lock screen: the shade shows the full text only when the phone is unlocked; the lock screen shows the public version.
        ch.setLockscreenVisibility(NotificationCompat.VISIBILITY_PRIVATE);
        return ch;
    }

    static int notificationId(String id) {
        return id.hashCode();
    }

    /** Shows one item. False when notifications are off (the whole app, or this channel): nothing is shown and the web layer is told it was not delivered. */
    @SuppressLint("MissingPermission")
    static boolean post(Context c, JSONObject item) {
        String id = item.optString("id");
        String kind = item.optString("kind");
        String channelId = "new".equals(kind) ? CH_NEW : CH_DRAFT;
        ensureChannels(c);
        NotificationManagerCompat nmc = NotificationManagerCompat.from(c);
        if (!nmc.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            NotificationChannel ch = nm == null ? null : nm.getNotificationChannel(channelId);
            if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }

        Intent tap = new Intent(c, MainActivity.class)
            .setAction(ACTION_TAP)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra("pq_v", 1)
            .putExtra("pq_id", id)
            .putExtra("pq_kind", kind)
            .putExtra("pq_draft", item.optString("draftId"))
            .putExtra("pq_ids", joinIds(item.optJSONArray("ids")));
        PendingIntent tapPi = PendingIntent.getActivity(c, notificationId(id), tap, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        // What the lock screen shows: nothing about the template, the count or the photos.
        android.app.Notification pub = new NotificationCompat.Builder(c, channelId)
            .setSmallIcon(R.drawable.ic_stat_postique)
            .setColor(BRAND)
            .setContentTitle(item.optString("publicTitle"))
            .setContentText(item.optString("publicBody"))
            .build();

        String body = item.optString("body");
        android.app.Notification n = new NotificationCompat.Builder(c, channelId)
            .setSmallIcon(R.drawable.ic_stat_postique)
            .setColor(BRAND)
            .setContentTitle(item.optString("title"))
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setPublicVersion(pub)
            .setContentIntent(tapPi)
            .setAutoCancel(true)
            .build();
        nmc.notify(notificationId(id), n);
        return true;
    }

    private static String joinIds(JSONArray a) {
        if (a == null) return "";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < a.length(); i++) {
            if (i > 0) sb.append(',');
            sb.append(a.optString(i));
        }
        return sb.toString();
    }
}
