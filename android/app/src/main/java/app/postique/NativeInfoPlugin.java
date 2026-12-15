package app.postique;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * What the installed APK is, for the web layer's over-the-air update check (src/platform/ota.ts):
 * the native API number (native-api.json, compiled in as BuildConfig.NATIVE_API), the address web updates come from, and whether
 * that address is the emulator test's (set only by a debug build made with -PotaBase=..., see android/app/build.gradle).
 */
@CapacitorPlugin(name = "NativeInfo")
public class NativeInfoPlugin extends Plugin {

    /** False until the first page of this app process has asked: web updates are switched on only at a cold start (new process), never when the app returns from the background. */
    private static boolean asked = false;

    @PluginMethod
    public void getInfo(PluginCall call) {
        JSObject r = new JSObject();
        r.put("nativeApi", BuildConfig.NATIVE_API);
        r.put("otaBase", BuildConfig.OTA_BASE);
        r.put("otaTest", BuildConfig.OTA_TEST);
        synchronized (NativeInfoPlugin.class) {
            r.put("coldStart", !asked);
            asked = true;
        }
        call.resolve(r);
    }
}
