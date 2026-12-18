package com.jarvis.assistant;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Register before the Capacitor bridge is created so the native plugin
        // and its JavaScript method headers are available to the web app.
        registerPlugin(JarvisVoicePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
