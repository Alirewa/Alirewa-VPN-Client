package ir.alirewa.vpn;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.Closeable;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SNIHostName;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLPeerUnverifiedException;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/** A small HTTP client that can connect to a given address while still checking the certificate of the name. */
final class Net {
    static final class Answer {
        int status;
        final Map<String, String> headers = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        String body = "";
    }

    private static final ScheduledExecutorService CLOCK = Executors.newSingleThreadScheduledExecutor(r -> { Thread t = new Thread(r, "clock"); t.setDaemon(true); return t; });
    private static final int MOST = 16 << 20;

    /** Straight, or through a SOCKS5 port of the local core when via is set. */
    static Socket dial(String host, int port, int timeout, int via) throws IOException {
        if (via > 0) {
            Socket s = open(InetAddress.getByAddress(new byte[] {127, 0, 0, 1}), via, timeout);
            try {
                InputStream in = s.getInputStream();
                byte[] name = host.getBytes(StandardCharsets.US_ASCII);
                s.getOutputStream().write(new byte[] {5, 1, 0});
                if (exactly(in, 2)[1] != 0) throw new IOException("socks");
                ByteArrayOutputStream q = new ByteArrayOutputStream();
                q.write(new byte[] {5, 1, 0, 3, (byte) name.length});
                q.write(name);
                q.write(port >> 8);
                q.write(port);
                s.getOutputStream().write(q.toByteArray());
                byte[] head = exactly(in, 4);
                if (head[1] != 0) throw new IOException("socks " + head[1]);
                exactly(in, (head[3] == 1 ? 4 : head[3] == 4 ? 16 : exactly(in, 1)[0] & 255) + 2);
                return s;
            } catch (IOException e) {
                s.close();
                throw e;
            }
        }
        IOException last = new UnknownHostException(host);
        InetAddress[] all = InetAddress.getAllByName(host);
        for (int six = 0; six < 2; six++)
            for (InetAddress a : all)
                if (a instanceof Inet6Address == (six == 1)) try { return open(a, port, all.length > 1 ? Math.min(timeout, 5000) : timeout); } catch (IOException e) { last = e; }
        throw last;
    }

    private static Socket open(InetAddress a, int port, int timeout) throws IOException {
        Socket s = new Socket();
        try {
            s.setTcpNoDelay(true);
            s.setSoTimeout(timeout);
            s.connect(new InetSocketAddress(a, port), timeout);
            return s;
        } catch (IOException e) {
            s.close();
            throw e;
        }
    }

    static SSLSocket tls(Socket s, String host, int port) throws IOException {
        SSLSocket t = (SSLSocket) ((SSLSocketFactory) SSLSocketFactory.getDefault()).createSocket(s, host, port, true);
        SSLParameters p = t.getSSLParameters();
        p.setServerNames(Collections.singletonList(new SNIHostName(host)));
        p.setEndpointIdentificationAlgorithm("HTTPS");
        t.setSSLParameters(p);
        t.startHandshake();
        if (!HttpsURLConnection.getDefaultHostnameVerifier().verify(host, t.getSession())) throw new SSLPeerUnverifiedException(host);
        return t;
    }

    private static byte[] exactly(InputStream in, int n) throws IOException {
        byte[] b = new byte[n];
        for (int i = 0; i < n; ) { int k = in.read(b, i, n - i); if (k < 0) throw new EOFException(); i += k; }
        return b;
    }

    /** Reads up to the empty line that ends the head of a request or an answer. */
    static String head(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder();
        while (b.length() < 65536) {
            int c = in.read();
            if (c < 0) throw new EOFException();
            b.append((char) c);
            int n = b.length();
            if (c == '\n' && n > 3 && b.charAt(n - 2) == '\r' && b.charAt(n - 3) == '\n') return b.toString();
        }
        throw new IOException("head");
    }

    static void shut(Closeable c) { try { if (c != null) c.close(); } catch (IOException ignored) { } }

    static Answer http(String url, String method, Map<String, String> headers, String body, String ip, int timeout, int via) throws IOException { return http(url, method, headers, body, ip, timeout, via, 3); }

    private static Answer http(String url, String method, Map<String, String> headers, String body, String ip, int timeout, int via, int hops) throws IOException {
        URL u = new URL(url);
        boolean tls = u.getProtocol().equals("https");
        if (!tls && !u.getProtocol().equals("http")) throw new IOException("scheme");
        int port = u.getPort() < 0 ? u.getDefaultPort() : u.getPort();
        String host = u.getHost().replaceAll("[\\[\\]]", ""), path = u.getFile().isEmpty() ? "/" : u.getFile();
        Socket s = dial(ip == null || ip.isEmpty() ? host : ip, port, timeout, via);
        boolean[] late = {false};
        ScheduledFuture<?> end = CLOCK.schedule(() -> { late[0] = true; shut(s); }, timeout, TimeUnit.MILLISECONDS); // the whole call, not only each read
        try (Socket io = tls ? tls(s, host, port) : s) {
            byte[] data = body == null ? null : body.getBytes(StandardCharsets.UTF_8);
            StringBuilder q = new StringBuilder(method + " " + path.replace(" ", "%20") + " HTTP/1.1\r\nHost: " + u.getHost() + (u.getPort() < 0 ? "" : ":" + port) + "\r\nConnection: close\r\nAccept-Encoding: identity\r\n");
            if (data != null) q.append("Content-Length: ").append(data.length).append("\r\n");
            for (Map.Entry<String, String> h : headers.entrySet()) q.append(h.getKey()).append(": ").append(h.getValue().replaceAll("[\r\n]", "")).append("\r\n");
            ByteArrayOutputStream all = new ByteArrayOutputStream();
            all.write(q.append("\r\n").toString().getBytes(StandardCharsets.UTF_8));
            if (data != null) all.write(data);
            io.getOutputStream().write(all.toByteArray());
            io.getOutputStream().flush();
            InputStream in = new BufferedInputStream(io.getInputStream());
            String[] lines = head(in).split("\r\n");
            Answer a = new Answer();
            a.status = Integer.parseInt(lines[0].split(" ")[1]);
            for (int i = 1; i < lines.length; i++) { int c = lines[i].indexOf(':'); if (c > 0) a.headers.put(lines[i].substring(0, c), lines[i].substring(c + 1).trim()); }
            String to = a.headers.get("Location");
            if (hops > 0 && method.equals("GET") && to != null && a.status >= 301 && a.status <= 308 && a.status != 304) return http(new URL(u, to).toString(), method, headers, null, "", timeout, via, hops - 1);
            a.body = new String(body(in, a), StandardCharsets.UTF_8);
            return a;
        } catch (IOException e) {
            throw late[0] ? new SocketTimeoutException() : e;
        } finally {
            end.cancel(false);
            shut(s);
        }
    }

    private static byte[] body(InputStream in, Answer a) throws IOException {
        ByteArrayOutputStream all = new ByteArrayOutputStream();
        if (a.status == 204 || a.status == 304) return new byte[0];
        String te = a.headers.get("Transfer-Encoding"), len = a.headers.get("Content-Length");
        if (te != null && te.toLowerCase(Locale.ROOT).contains("chunked")) {
            while (true) {
                int n = Integer.parseInt(line(in).split(";")[0].trim(), 16);
                if (n == 0) return all.toByteArray();
                if (n < 0 || all.size() + n > MOST) throw new IOException("size");
                all.write(exactly(in, n));
                line(in);
            }
        }
        if (len != null) { int n = Integer.parseInt(len); if (n < 0 || n > MOST) throw new IOException("size"); return exactly(in, n); }
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) { all.write(b, 0, n); if (all.size() > MOST) throw new IOException("size"); }
        return all.toByteArray();
    }

    private static String line(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder();
        for (int c; (c = in.read()) != '\n'; ) { if (c < 0 || b.length() > 1024) throw new EOFException(); if (c != '\r') b.append((char) c); }
        return b.toString();
    }

    /** Milliseconds of one request through a local port of the core, or -1. */
    static int time(int port, String url, int timeout) {
        Socket s = null;
        ScheduledFuture<?> end = null;
        try {
            URL u = new URL(url);
            Socket raw = s = dial(u.getHost(), 443, timeout, port);
            end = CLOCK.schedule(() -> shut(raw), timeout, TimeUnit.MILLISECONDS);
            long took = 1;
            try (SSLSocket io = tls(raw, u.getHost(), 443)) {
                InputStream in = new BufferedInputStream(io.getInputStream());
                for (int i = 0; i < 2; i++) { // the second round shows the delay without the handshakes
                    long at = System.nanoTime();
                    io.getOutputStream().write(("GET " + u.getFile() + " HTTP/1.1\r\nHost: " + u.getHost() + "\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
                    if (!head(in).contains(" 204")) return -1;
                    took = (System.nanoTime() - at) / 1_000_000;
                }
            }
            return (int) Math.max(1, took);
        } catch (IOException e) {
            return -1;
        } finally {
            if (end != null) end.cancel(false);
            shut(s);
        }
    }

    static int[] free(int n) throws IOException {
        ServerSocket[] all = new ServerSocket[n];
        int[] ports = new int[n];
        try { for (int i = 0; i < n; i++) { all[i] = new ServerSocket(0, 1, InetAddress.getByAddress(new byte[] {127, 0, 0, 1})); ports[i] = all[i].getLocalPort(); } } finally { for (ServerSocket s : all) shut(s); }
        return ports;
    }

    private Net() { }
}
