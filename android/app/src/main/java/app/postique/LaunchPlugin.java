package app.postique;

import android.annotation.SuppressLint;
import android.content.Intent;
import android.graphics.drawable.Drawable;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * The launch frame, and the hand-over to the web page's opening (docs/team/features/brand-build.md, "Contract").
 *
 * The same picture as the system's launch screen (ink, the mark in the middle of the whole screen) lies over the WebView until the page says it has
 * drawn its own first frame; then it goes in one cut. An overlay, not a held-back first draw: the WebView keeps drawing underneath, so the page can
 * tell when its frame is really there.
 *
 * The page sees window.PQLaunch: mode(), dy() and painted(). The window event "pq-launch-gone" follows painted() (or the time limit).
 * No plugin methods: this is a plugin only because load() runs after the WebView exists and before it loads the page.
 */
@CapacitorPlugin(name = "Launch")
public class LaunchPlugin extends Plugin {
    private static final String TAG = "PQLaunch"; // read by android/ci/launch.sh
    /**
     * For a page that never says it has drawn. Not shorter: when the frame goes before the page is there, the WebView under it is empty, so the mark
     * would vanish and come back. A slow phone needs over 3 s from here to the page's first frame (an API 34 emulator did). index.html gives up after 10 s too.
     */
    private static final long LIMIT_MS = 10000;

    /** True once a page of this app process has asked for its mode. Its own flag: NativeInfo's coldStart is used up by whoever asks first. */
    private static final AtomicBoolean asked = new AtomicBoolean();

    private final Handler main = new Handler(Looper.getMainLooper());
    private final CountDownLatch laidOut = new CountDownLatch(1);
    private volatile float dy;
    /** This activity was started plainly: not restored, not from a notification, not by a share. */
    private volatile boolean plain;

    // Main thread only.
    private Drawable frame;

    /**
     * Emulator test only: `adb shell settings put global pq_hold splash|frame|page` stops the launch at the system's launch screen, at the launch frame,
     * or at the page's first frame, so that each can be photographed. Only adb can write that setting.
     */
    static boolean held(android.content.Context c, String at) {
        return BuildConfig.DEBUG && at.equals(Settings.Global.getString(c.getContentResolver(), "pq_hold"));
    }

    /**
     * The test's hold at the system's launch screen: the activity is slow to start, as on a slow phone. It has no window yet, so what is on screen is the
     * system's own. (Holding back the window's first draw instead left API 30 with a black screen that no real start shows.)
     */
    static void holdSplash(android.content.Context c) {
        if (!held(c, "splash")) return;
        Log.i(TAG, "held at the system's launch screen");
        for (int i = 0; i < 120 && held(c, "splash"); i++) SystemClock.sleep(100);
        Log.i(TAG, "hold over");
    }

    @Override
    @SuppressLint("ClickableViewAccessibility")
    public void load() {
        Intent intent = getActivity().getIntent();
        String action = intent == null ? null : intent.getAction();
        plain = !MainActivity.restored
            && !(intent != null && intent.hasExtra("pq_id"))
            && !Intent.ACTION_SEND.equals(action)
            && !Intent.ACTION_SEND_MULTIPLE.equals(action);

        WebView web = bridge.getWebView();
        View screen = getActivity().getWindow().getDecorView();
        // Drawn over the window, not added to it as a view: Capacitor's SystemBars pads the decor view by the system bars, so a child would be centred
        // between the bars and not on the screen, where the system's launch screen has the mark.
        frame = ContextCompat.getDrawable(getContext(), R.drawable.launch_frame);
        screen.getOverlay().add(frame);
        web.setOnTouchListener((v, e) -> true); // a tap on the launch frame must not reach the page under it
        main.postDelayed(() -> remove("time limit"), LIMIT_MS);

        web.getViewTreeObserver().addOnGlobalLayoutListener(() -> {
            if (frame != null) frame.setBounds(0, 0, screen.getWidth(), screen.getHeight());
            if (web.getHeight() == 0) return;
            int[] at = new int[2];
            web.getLocationInWindow(at);
            float px = screen.getHeight() / 2f - (at[1] + web.getHeight() / 2f);
            dy = px / web.getResources().getDisplayMetrics().density;
            laidOut.countDown();
        });
        web.addJavascriptInterface(new Launch(), "PQLaunch");
    }

    /** Called by the page, on the WebView's own thread. */
    private final class Launch {
        /** "play" = this page may play the opening: the first page of a new process, started plainly. "skip" for every other page. Answers at once. */
        @JavascriptInterface
        public String mode() {
            String mode = !asked.getAndSet(true) && plain ? "play" : "skip";
            Log.i(TAG, "mode " + mode);
            return mode;
        }

        /** CSS px from the page's middle down to the screen's middle (negative = above). Waits for the first layout, so it is right before the first paint. */
        @JavascriptInterface
        public float dy() {
            try {
                laidOut.await(500, TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            Log.i(TAG, "dy " + dy);
            return dy;
        }

        /** The page has drawn its first frame. */
        @JavascriptInterface
        public void painted() {
            Log.i(TAG, "painted");
            main.post(LaunchPlugin.this::onPainted);
        }
    }

    private void onPainted() {
        if (frame == null) {
            gone(); // already off (time limit, or a reloaded page): tell the page at once
            return;
        }
        WebView web = bridge.getWebView();
        // The page starts the opening by itself 300 ms after painted(): held at its first frame, it must not.
        if (held(getContext(), "page")) web.evaluateJavascript("for (var n = setTimeout(function () {}); n; n--) clearTimeout(n)", null);
        // Fires when what the page has drawn is ready for the screen. Asked again for every page: a reload may lose the first one.
        web.postVisualStateCallback(0, new WebView.VisualStateCallback() {
            @Override
            public void onComplete(long requestId) {
                main.post(() -> remove("page painted"));
            }
        });
    }

    @SuppressLint("ClickableViewAccessibility")
    private void remove(String why) {
        if (frame == null) return;
        if (held(getContext(), "frame")) {
            Log.i(TAG, "held at the launch frame: " + why);
            return;
        }
        Log.i(TAG, "launch frame off: " + why + ", dy " + dy);
        getActivity().getWindow().getDecorView().getOverlay().remove(frame);
        frame = null;
        WebView web = bridge.getWebView();
        web.setOnTouchListener(null);
        if (held(getContext(), "page")) return;
        // Two frames later the page is what is on screen: the opening may move.
        web.postOnAnimation(() -> web.postOnAnimation(this::gone));
    }

    private void gone() {
        bridge.getWebView().evaluateJavascript("window.dispatchEvent(new Event('pq-launch-gone'))", null);
    }
}
