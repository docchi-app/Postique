package app.postique;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONObject;

/** The alarm went off: show the notification that was waiting under this id, and remember whether it was really shown. */
public class NotifyReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String id = intent == null ? null : intent.getStringExtra("id");
        if (id == null) return;
        JSONObject item = NotifyCore.take(context, id);
        if (item == null) return;
        boolean posted = false;
        try {
            posted = NotifyCore.post(context, item);
        } catch (RuntimeException e) {
            // A notification that cannot be shown must never crash the app's process.
        }
        NotifyCore.recordDelivered(context, id, item.optLong("at"), posted);
    }
}
