package app.postique;

import android.os.Bundle;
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
        // Plugins written in this app are registered before the bridge starts.
        registerPlugin(GallerySaverPlugin.class);
        registerPlugin(NativeInfoPlugin.class);
        registerPlugin(NotifyPlugin.class);
        registerPlugin(ShareKitPlugin.class);
        registerPlugin(VideoTranscodePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
