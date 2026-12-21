package app.dermabridge.mobile;

import android.app.Activity;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "NativePrint")
public class NativePrintPlugin extends Plugin {

    @PluginMethod
    public void print(PluginCall call) {
        String title = call.getString("title", "DermaBridge");
        Activity activity = getActivity();
        WebView webView = getBridge().getWebView();
        if (activity == null || webView == null) {
            call.reject("WebView unavailable");
            return;
        }
        activity.runOnUiThread(() -> {
            PrintManager manager = (PrintManager) activity.getSystemService(Activity.PRINT_SERVICE);
            if (manager == null) {
                call.reject("Print service unavailable");
                return;
            }
            PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(title);
            manager.print(title, adapter, new PrintAttributes.Builder().build());
            call.resolve();
        });
    }
}
