package app.postique;

import android.os.Build;
import android.os.Bundle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /**
     * True when the system re-created this activity from its saved state (after the process died, or the activity was destroyed in the background).
     * The intent it then carries is the one the task was first started with, not a new one: ShareKitPlugin must not take a share from it a second time.
     */
    static boolean restored = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        restored = savedInstanceState != null;
        SplashScreen splash = SplashScreen.installSplashScreen(this);
        // Android 12+ would animate its launch screen away. It goes in one cut: LaunchPlugin's copy of the same picture is already under it.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) splash.setOnExitAnimationListener((view) -> view.remove());
        if (LaunchPlugin.held(this, "splash")) splash.setKeepOnScreenCondition(() -> true);
        // Plugins written in this app are registered before the bridge starts.
        registerPlugin(GallerySaverPlugin.class);
        registerPlugin(LaunchPlugin.class);
        registerPlugin(NativeInfoPlugin.class);
        registerPlugin(NotifyPlugin.class);
        registerPlugin(ShareKitPlugin.class);
        registerPlugin(VideoTranscodePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
