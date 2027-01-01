package ir.alirewa.vpn;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;

/** Mozilla's own sign-in page. The app sees only the one-time code the page hands to its browser at the end, never the password. */
public class SignInActivity extends Activity {
    private static final String ORIGIN = "https://accounts.firefox.com";
    // The page talks to Firefox with events. This passes the events on and answers its first question.
    private static final String SCRIPT = "(() => { if (location.origin !== '" + ORIGIN + "' || window.__alirewa) return; window.__alirewa = 1;"
        + "window.addEventListener('WebChannelMessageToChrome', e => { let d = e.detail; try { if (typeof d === 'string') d = JSON.parse(d); } catch (x) { return; }"
        + "const m = d && d.message; if (!m) return;"
        + "const answer = { 'fxaccounts:fxa_status': { capabilities: {}, signedInUser: null }, 'fxaccounts:can_link_account': { ok: true } }[m.command];"
        + "if (answer) window.dispatchEvent(new CustomEvent('WebChannelMessageToContent', { detail: { id: d.id, message: { command: m.command, messageId: m.messageId, data: answer } } }));"
        + "if (m.command === 'fxaccounts:oauth_login' && m.data && m.data.code) AlirewaSignIn.tell(m.data.code, m.data.state); }); })();";
    private WebView web;

    @Override
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setTitle("accounts.firefox.com");
        web = new WebView(this);
        web.setFitsSystemWindows(true);
        setContentView(web);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setUserAgentString("Mozilla/5.0 (Android 15; Mobile; rv:145.0) Gecko/145.0 Firefox/145.0");
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void tell(String code, String state) { runOnUiThread(() -> { setResult(RESULT_OK, new Intent().putExtra("code", code).putExtra("state", state)); finish(); }); }
        }, "AlirewaSignIn");
        boolean early = WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT);
        if (early) WebViewCompat.addDocumentStartJavaScript(web, SCRIPT, Collections.singleton(ORIGIN));
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) { setTitle(Uri.parse(url).getHost()); if (!early) v.evaluateJavascript(SCRIPT, null); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !"https".equals(r.getUrl().getScheme()); }
        });
        web.loadUrl(getIntent().getStringExtra("url"));
    }

    @Override
    protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
