package app.postique;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** After a reboot or an app update the system has forgotten the alarms: arm the stored ones again (NotifyCore.rearm drops the ones long past). */
public class NotifyBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String a = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) {
            try {
                NotifyCore.rearm(context);
            } catch (RuntimeException e) {
                // Nothing to show is better than a crash at boot.
            }
        }
    }
}
