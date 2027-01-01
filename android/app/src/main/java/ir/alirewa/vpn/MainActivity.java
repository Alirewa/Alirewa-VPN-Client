package ir.alirewa.vpn;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.VpnService;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.TimeUnit;
import libv2ray.CoreCallbackHandler;
import libv2ray.CoreController;
import libv2ray.Libv2ray;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** One web view with the app's own pages, and the answers to what those pages ask. */
public class MainActivity extends Activity {
    private static final String SITE = "https://alirewa.example/";
    private static final int ALLOW = 1, SIGN_IN = 2, SAVE = 3, OPEN = 4;
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private final SynchronousQueue<Object[]> results = new SynchronousQueue<>();
    private WebView web;
    private String link = "";

    @Override
    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        link = of(getIntent());
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(21, 22, 23));
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 30) web.setOnApplyWindowInsetsListener((v, i) -> {
            android.graphics.Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(s.left, s.top, s.right, s.bottom);
            return WindowInsets.CONSUMED;
        });
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setTextZoom(100);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void call(int id, String method, String args) { pool.execute(() -> answer(id, method, args)); }
        }, "AlirewaNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !r.getUrl().toString().startsWith(SITE); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r.getUrl()); }
        });
        web.loadUrl(SITE + "index.html");
        Vpn.changed = () -> event("status", JSONObject.NULL);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 0);
    }

    /** The pages come from the app itself; nothing else is ever loaded into this view. */
    private WebResourceResponse serve(Uri u) {
        String path = u.getPath() == null ? "" : u.getPath().substring(1);
        try {
            if (!u.toString().startsWith(SITE) || path.contains("..")) throw new IOException();
            String type = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : path.endsWith(".svg") ? "image/svg+xml" : path.endsWith(".woff2") ? "font/woff2" : "application/octet-stream";
            return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, getAssets().open("ui/" + path));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String of(Intent i) { return i != null && i.getData() != null && "alirewa".equals(i.getData().getScheme()) ? i.getData().toString() : ""; }

    @Override
    protected void onNewIntent(Intent i) { super.onNewIntent(i); String to = of(i); if (!to.isEmpty()) event("link", to); }

    /** Back closes a question or a settings page first, and leaves the app only from Home. */
    @Override
    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation")
    public void onBackPressed() { web.evaluateJavascript("window.__back ? __back() : false", went -> { if (!"true".equals(went)) moveTaskToBack(true); }); }

    @Override
    protected void onDestroy() { Vpn.changed = () -> { }; pool.shutdownNow(); web.destroy(); super.onDestroy(); }

    @Override
    protected void onActivityResult(int what, int code, Intent data) { super.onActivityResult(what, code, data); results.offer(new Object[] {what, code, data}); }

    /** Opens another screen and waits for its answer. Called from the pool, never from the screen's own thread. */
    private Intent ask(Intent i, int what) throws InterruptedException {
        runOnUiThread(() -> startActivityForResult(i, what));
        while (true) { Object[] r = results.take(); if ((int) r[0] == what) return (int) r[1] == RESULT_OK ? (r[2] == null ? new Intent() : (Intent) r[2]) : null; }
    }

    private void run(String js) { runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(js, null); }); }
    private void event(String name, Object value) { run("window.__event(" + quote(name) + "," + quote(value) + ")"); }
    private static String quote(Object o) {
        String s = o instanceof String ? JSONObject.quote((String) o) : String.valueOf(o);
        return s.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
    }

    private void answer(int id, String method, String args) {
        try { Object v = act(method, new JSONObject(args)); run("window.__reply(" + id + ",true," + quote(v == null ? JSONObject.NULL : v) + ")"); }
        catch (Exception e) { String m = e.getMessage(); run("window.__reply(" + id + ",false," + quote("denied".equals(m) || "core".equals(m) ? m : "failed") + ")"); }
    }

    private Object act(String method, JSONObject a) throws Exception {
        switch (method) {
            case "info":
                if (a.has("theme")) { bars(a.getString("theme").equals("light")); return null; }
                String to = link;
                link = "";
                return new JSONObject().put("platform", "android").put("version", getPackageManager().getPackageInfo(getPackageName(), 0).versionName).put("core", Libv2ray.checkVersionX().replaceFirst("^.*Xray-core v", "Xray ")).put("link", to)
                    .put("logFile", Vpn.log(this).getPath()).put("dns", dns()).put("lang", Locale.getDefault().getLanguage());
            case "load": return App.read(new File(getFilesDir(), "store.json"));
            case "save": synchronized (this) { App.write(new File(getFilesDir(), "store.json"), a.getString("text")); } return null;
            case "http": {
                Map<String, String> h = new HashMap<>();
                JSONObject given = a.optJSONObject("headers");
                if (given != null) for (Iterator<String> k = given.keys(); k.hasNext(); ) { String n = k.next(); h.put(n, given.getString(n)); }
                Net.Answer r = Net.http(a.getString("url"), a.optString("method", "GET"), h, a.has("body") ? a.getString("body") : null, a.optString("ip"), a.optInt("timeout", 10000), 0);
                return new JSONObject().put("status", r.status).put("headers", new JSONObject(r.headers)).put("body", r.body);
            }
            case "resolve": {
                JSONArray out = new JSONArray();
                try { for (InetAddress x : InetAddress.getAllByName(a.getString("name"))) out.put(x.getHostAddress()); } catch (UnknownHostException ignored) { }
                return out;
            }
            case "free": return new JSONArray(Net.free(a.optInt("n", 1)));
            case "start": return start(a);
            case "stop": Vpn.stop(this); for (int i = 0; i < 60 && Vpn.running; i++) Thread.sleep(50); return null;
            case "status": return new JSONObject().put("running", Vpn.running).put("since", Vpn.since).put("error", Vpn.error);
            case "probe": return probe(a);
            case "open": { Uri u = Uri.parse(a.getString("url")); if ("https".equals(u.getScheme())) startActivity(new Intent(Intent.ACTION_VIEW, u)); return null; }
            case "copy": runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("", a.optString("text")))); return null;
            case "paste": return paste();
            case "saveFile": {
                Intent r = ask(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, a.getString("name")), SAVE);
                if (r == null || r.getData() == null) return false;
                try (OutputStream out = getContentResolver().openOutputStream(r.getData(), "wt")) { if (out == null) throw new IOException(); out.write(a.getString("text").getBytes(StandardCharsets.UTF_8)); }
                return true;
            }
            case "openFile": {
                Intent r = ask(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), OPEN);
                if (r == null || r.getData() == null) return "";
                try (InputStream in = getContentResolver().openInputStream(r.getData())) { if (in == null) throw new IOException(); return new String(App.readAll(in), StandardCharsets.UTF_8); }
            }
            case "signin": {
                Intent r = ask(new Intent(this, SignInActivity.class).putExtra("url", a.getString("url")), SIGN_IN);
                return r == null || !r.hasExtra("code") ? null : new JSONObject().put("code", r.getStringExtra("code")).put("state", r.getStringExtra("state"));
            }
            case "log": { String all = App.read(Vpn.log(this)); return all.substring(Math.max(0, all.length() - 30000)); }
            case "apps": {
                PackageManager m = getPackageManager();
                JSONArray out = new JSONArray();
                for (ApplicationInfo x : m.getInstalledApplications(0))
                    if (!x.packageName.equals(getPackageName()) && m.checkPermission(Manifest.permission.INTERNET, x.packageName) == PackageManager.PERMISSION_GRANTED && ((x.flags & ApplicationInfo.FLAG_SYSTEM) == 0 || m.getLaunchIntentForPackage(x.packageName) != null))
                        out.put(new JSONObject().put("id", x.packageName).put("name", m.getApplicationLabel(x).toString()));
                return out;
            }
            default: throw new IOException("method");
        }
    }

    private Object start(JSONObject a) throws Exception {
        Intent allow = VpnService.prepare(this);
        if (allow != null && ask(allow, ALLOW) == null) throw new IOException("denied");
        App.write(Vpn.last(this), a.toString());
        long before = Vpn.since;
        Vpn.error = "";
        Vpn.start(this);
        for (int i = 0; i < 300; i++) {
            Thread.sleep(50);
            if (Vpn.running && Vpn.since != before) return null;
            if (!Vpn.error.isEmpty()) throw new IOException(Vpn.error);
        }
        throw new IOException("core");
    }

    private JSONArray probe(JSONObject a) throws Exception {
        CoreController c = Libv2ray.newCoreController(new CoreCallbackHandler() {
            @Override public long onEmitStatus(long l, String s) { return 0; }
            @Override public long shutdown() { return 0; }
            @Override public long startup() { return 0; }
        });
        JSONArray ports = a.getJSONArray("ports"), out = new JSONArray();
        try {
            c.startLoop(a.getString("config"), 0);
            if (!c.getIsRunning()) throw new IllegalStateException();
        } catch (Exception e) { // the core refused one of them
            for (int i = 0; i < ports.length(); i++) out.put(-2);
            return out;
        }
        try {
            List<Future<Integer>> all = new java.util.ArrayList<>();
            for (int i = 0; i < ports.length(); i++) { int p = ports.getInt(i); all.add(pool.submit(() -> Net.time(p, a.getString("url"), a.optInt("timeout", 8000)))); }
            for (Future<Integer> f : all) out.put(f.get(30, TimeUnit.SECONDS));
            return out;
        } finally {
            c.stopLoop();
        }
    }

    private String paste() throws InterruptedException {
        java.util.concurrent.LinkedBlockingQueue<String> q = new java.util.concurrent.LinkedBlockingQueue<>();
        runOnUiThread(() -> { ClipData d = getSystemService(ClipboardManager.class).getPrimaryClip(); q.add(d == null || d.getItemCount() == 0 ? "" : String.valueOf(d.getItemAt(0).coerceToText(this))); });
        return q.take();
    }

    /** The DNS servers of the real network, for sites that go direct. */
    private JSONArray dns() {
        ConnectivityManager m = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        JSONArray out = new JSONArray();
        for (Network n : m.getAllNetworks()) {
            NetworkCapabilities c = m.getNetworkCapabilities(n);
            LinkProperties p = m.getLinkProperties(n);
            if (c == null || p == null || !c.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN) || !c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) continue;
            for (InetAddress x : p.getDnsServers()) if (x instanceof Inet4Address) out.put(x.getHostAddress());
        }
        return out;
    }

    private void bars(boolean light) {
        runOnUiThread(() -> {
            web.setBackgroundColor(light ? Color.rgb(244, 245, 245) : Color.rgb(21, 22, 23));
            if (Build.VERSION.SDK_INT >= 30) { int both = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; WindowInsetsController c = getWindow().getInsetsController(); if (c != null) c.setSystemBarsAppearance(light ? both : 0, both); }
            else getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0);
        });
    }
}
