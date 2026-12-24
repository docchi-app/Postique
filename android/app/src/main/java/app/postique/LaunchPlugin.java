package app.postique;

import android.graphics.Color;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.ImageView;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * The launch frame, and the hand-over to the web page's opening (docs/team/features/brand-build.md, "Contract").
 *
 * The same picture as the system's launch screen (ink, the mark in the middle of the whole screen) lies over the WebView until the page says it has
 * drawn its own first frame; then it goes in one cut. An overlay, not a held-back first draw: the WebView keeps drawing underneath, so the page can
 * tell when its frame is really there.
 *
 * The page sees window.PQLaunch: dy() and painted(). The window event "pq-launch-gone" follows painted() (or the time limit).
 * No plugin methods: this is a plugin only because load() runs after the WebView exists and before it loads the page.
 */
@CapacitorPlugin(name = "Launch")
public class LaunchPlugin extends Plugin {
    private static final long LIMIT_MS = 3000;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final CountDownLatch laidOut = new CountDownLatch(1);
    private volatile float dy;

    // Main thread only.
    private View frame;
    private boolean asked;
    private int statusColor;
    private int navigationColor;

    @Override
    @SuppressWarnings("deprecation") // bar colours: ignored from Android 15 (edge to edge), needed below it
    public void load() {
        WebView web = bridge.getWebView();
        Window window = getActivity().getWindow();
        View screen = window.getDecorView();

        ImageView mark = new ImageView(getContext());
        mark.setBackgroundColor(ContextCompat.getColor(getContext(), R.color.brand_ink0));
        mark.setImageResource(R.drawable.ic_launch_mark);
        mark.setScaleType(ImageView.ScaleType.CENTER);
        mark.setClickable(true); // a tap on the launch frame must not reach the page under it
        ((ViewGroup) screen).addView(mark, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        frame = mark;
        statusColor = window.getStatusBarColor();
        navigationColor = window.getNavigationBarColor();
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        main.postDelayed(() -> remove("time limit"), LIMIT_MS);

        web.getViewTreeObserver().addOnGlobalLayoutListener(() -> {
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
        /** CSS px from the page's middle down to the screen's middle (negative = above). Waits for the first layout, so it is right before the first paint. */
        @JavascriptInterface
        public float dy() {
            try {
                laidOut.await(500, TimeUnit.MILLISECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            return dy;
        }

        /** The page has drawn its first frame. */
        @JavascriptInterface
        public void painted() {
            main.post(LaunchPlugin.this::onPainted);
        }
    }

    private void onPainted() {
        if (frame == null) {
            gone(); // already off (time limit, or a reloaded page): tell the page at once
            return;
        }
        if (asked) return;
        asked = true;
        // Fires when what the page has drawn is ready for the screen.
        bridge.getWebView().postVisualStateCallback(0, new WebView.VisualStateCallback() {
            @Override
            public void onComplete(long requestId) {
                main.post(() -> remove("page painted"));
            }
        });
    }

    @SuppressWarnings("deprecation")
    private void remove(String why) {
        if (frame == null) return;
        Log.i("PQLaunch", "launch frame off: " + why); // read by android/ci/launch.sh
        ((ViewGroup) frame.getParent()).removeView(frame);
        frame = null;
        Window window = getActivity().getWindow();
        window.setStatusBarColor(statusColor);
        window.setNavigationBarColor(navigationColor);
        // Two frames later the page is what is on screen: the opening may move.
        WebView web = bridge.getWebView();
        web.postOnAnimation(() -> web.postOnAnimation(this::gone));
    }

    private void gone() {
        bridge.getWebView().evaluateJavascript("window.dispatchEvent(new Event('pq-launch-gone'))", null);
    }
}
