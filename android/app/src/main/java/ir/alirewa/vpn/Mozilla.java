package ir.alirewa.vpn;

import android.util.Base64;
import java.io.BufferedInputStream;
import java.io.Closeable;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import javax.net.ssl.SSLSocket;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** A local proxy in front of Mozilla's servers. They want a pass that lives about ten minutes; this keeps it fresh while connected. */
final class Mozilla implements Closeable {
    private static final String GUARDIAN = "https://vpn.mozilla.org/api/v1/fpn/token", OAUTH = "https://oauth.accounts.firefox.com/v1/token";
    private final ServerSocket door;
    private final ExecutorService pool = Executors.newCachedThreadPool();
    private final AtomicInteger next = new AtomicInteger();
    private final int via;
    private final JSONArray servers;
    private final String refresh, client, scope;
    private String access, pass = "";
    private long accessUntil, passUntil;

    Mozilla(JSONObject m) throws JSONException, IOException {
        via = m.getInt("out");
        servers = m.getJSONArray("servers");
        refresh = m.getString("refresh");
        access = m.getString("access");
        client = m.getString("client");
        scope = m.getString("scope");
        accessUntil = m.getLong("until");
        door = new ServerSocket(m.getInt("listen"), 128, InetAddress.getByAddress(new byte[] {127, 0, 0, 1}));
        pool.execute(() -> {
            while (!door.isClosed()) try { Socket c = door.accept(); pool.execute(() -> serve(c)); } catch (IOException | java.util.concurrent.RejectedExecutionException ignored) { }
        });
    }

    @Override
    public void close() { Net.shut(door); pool.shutdownNow(); }

    private synchronized String pass(String bad) throws IOException, JSONException {
        long now = System.currentTimeMillis();
        if (!pass.isEmpty() && !pass.equals(bad) && passUntil > now) return pass;
        if (accessUntil < now + 60_000) renew();
        Net.Answer a = ask();
        if (a.status == 401) { renew(); a = ask(); }
        if (a.status != 200) throw new IOException("pass " + a.status);
        pass = new JSONObject(a.body).getString("token");
        passUntil = now + 240_000;
        try { passUntil = (new JSONObject(new String(Base64.decode(pass.split("\\.")[1], Base64.URL_SAFE), StandardCharsets.UTF_8)).getLong("exp") - 60) * 1000; } catch (RuntimeException | JSONException ignored) { /* not readable: the short time above */ }
        return pass;
    }

    private Net.Answer ask() throws IOException { return Net.http(GUARDIAN, "GET", Collections.singletonMap("Authorization", "Bearer " + access), null, "", 15000, via); }

    private void renew() throws IOException, JSONException {
        JSONObject q = new JSONObject().put("client_id", client).put("grant_type", "refresh_token").put("refresh_token", refresh).put("scope", scope);
        Net.Answer a = Net.http(OAUTH, "POST", Collections.singletonMap("Content-Type", "application/json"), q.toString(), "", 15000, via);
        if (a.status != 200) throw new IOException("sign-in " + a.status);
        JSONObject d = new JSONObject(a.body);
        access = d.getString("access_token");
        accessUntil = System.currentTimeMillis() + d.getLong("expires_in") * 1000;
    }

    private void serve(Socket near) {
        try (Socket c = near) {
            c.setTcpNoDelay(true);
            InputStream in = c.getInputStream();
            String[] first = Net.head(in).split(" ");
            if (!first[0].equals("CONNECT")) return;
            String bad = null;
            for (int i = 0; i < 2; i++) {
                String key = pass(bad);
                JSONObject at = servers.getJSONObject((next.incrementAndGet() & 0x7fffffff) % servers.length());
                try (SSLSocket far = Net.tls(Net.dial(at.getString("host"), at.getInt("port"), 10000, via), at.getString("host"), at.getInt("port"))) {
                    far.getOutputStream().write(("CONNECT " + first[1] + " HTTP/1.1\r\nHost: " + first[1] + "\r\nProxy-Authorization: Bearer " + key + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
                    InputStream back = new BufferedInputStream(far.getInputStream(), 16384);
                    String status = Net.head(back).split(" ")[1];
                    if (status.equals("401") || status.equals("407")) { bad = key; continue; }
                    boolean ok = status.equals("200");
                    c.getOutputStream().write((ok ? "HTTP/1.1 200 OK\r\n\r\n" : "HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
                    if (!ok) return;
                    far.setSoTimeout(0);
                    pool.execute(() -> { pump(in, far); Net.shut(far); Net.shut(c); });
                    pump(back, c);
                    return;
                }
            }
        } catch (IOException | JSONException | RuntimeException ignored) { /* the core tries again */ }
    }

    private static void pump(InputStream from, Socket to) {
        byte[] b = new byte[16384];
        try { OutputStream out = to.getOutputStream(); for (int n; (n = from.read(b)) > 0; ) out.write(b, 0, n); } catch (IOException ignored) { }
    }
}
