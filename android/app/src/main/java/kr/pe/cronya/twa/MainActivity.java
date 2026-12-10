package kr.pe.cronya.twa;

import android.content.ComponentCallbacks2;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);

        final boolean isHiddenOrBg = level >= ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN;
        final boolean isLowRunningMemory =
                level == ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW
                        || level == ComponentCallbacks2.TRIM_MEMORY_RUNNING_CRITICAL;

        if (!isHiddenOrBg && !isLowRunningMemory) {
            return;
        }

        runOnUiThread(() -> {
            Bridge currentBridge = getBridge();
            if (currentBridge == null) {
                return;
            }
            WebView webView = currentBridge.getWebView();
            if (webView != null) {
                // Trim non-essential in-memory WebView caches without deleting disk assets
                webView.clearCache(false);
            }
            currentBridge.triggerWindowJSEvent("cronyaTrimMemory");
        });
    }
}
