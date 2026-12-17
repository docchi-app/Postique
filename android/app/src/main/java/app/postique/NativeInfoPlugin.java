package app.postique;

import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * What the installed APK is, for the web layer's over-the-air update check (src/platform/ota.ts):
 * the native API number (native-api.json, compiled in as BuildConfig.NATIVE_API), the address web updates come from, and whether
 * that address is the emulator test's (set only by a debug build made with -PotaBase=..., see android/app/build.gradle).
 * B-042b adds getTranscodeInfo: the transcode plugin's version and the phone's H.264 / AAC encoders (names, sizes), for the page's feature check
 * and the measure panel. The page relies on the transcode plugin only when transcodeVersion is at least 1.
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

    /** What the slow path needs (B-042b). A separate call: asking must not use up the cold-start flag above. */
    @PluginMethod
    public void getTranscodeInfo(PluginCall call) {
        JSObject r = new JSObject();
        r.put("transcodeVersion", VideoTranscodePlugin.VERSION);
        r.put("encoders", encoders());
        call.resolve(r);
    }

    /** The platform's H.264 and AAC encoders, one line each: name, hardware or software, and for video the largest picture and whether 1080x1920 portrait is fine. */
    private static JSArray encoders() {
        JSArray out = new JSArray();
        try {
            for (MediaCodecInfo info : new MediaCodecList(MediaCodecList.ALL_CODECS).getCodecInfos()) {
                if (!info.isEncoder()) continue;
                for (String type : info.getSupportedTypes()) {
                    boolean video = type.equalsIgnoreCase("video/avc");
                    if (!video && !type.equalsIgnoreCase("audio/mp4a-latm")) continue;
                    JSObject o = new JSObject();
                    o.put("name", info.getName());
                    o.put("type", type);
                    o.put("hardware", android.os.Build.VERSION.SDK_INT >= 29 ? info.isHardwareAccelerated() : !info.getName().startsWith("OMX.google.") && !info.getName().startsWith("c2.android."));
                    if (video) {
                        MediaCodecInfo.VideoCapabilities v = info.getCapabilitiesForType(type).getVideoCapabilities();
                        o.put("maxWidth", v.getSupportedWidths().getUpper());
                        o.put("maxHeight", v.getSupportedHeights().getUpper());
                        o.put("portrait1080x1920", v.isSizeSupported(1080, 1920));
                    }
                    out.put(o);
                }
            }
        } catch (RuntimeException e) {
            // The list is only for telemetry: a phone that cannot be asked reports none.
        }
        return out;
    }
}
