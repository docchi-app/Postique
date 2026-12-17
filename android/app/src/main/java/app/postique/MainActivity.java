package app.postique;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugins written in this app are registered before the bridge starts.
        registerPlugin(GallerySaverPlugin.class);
        registerPlugin(NativeInfoPlugin.class);
        registerPlugin(NotifyPlugin.class);
        registerPlugin(VideoTranscodePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
