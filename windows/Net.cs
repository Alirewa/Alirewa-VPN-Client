using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Security;
using System.Net.Sockets;
using System.Security.Authentication;
using System.Text;
using System.Threading;

namespace Alirewa
{
    /// <summary>A small HTTP client that can connect to a given address while still checking the certificate of the name.</summary>
    static class Net
    {
        public class Answer { public int Status; public Dictionary<string, string> Headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase); public string Body = ""; }

        /// <summary>Opens a connection: straight, or through a SOCKS5 port of the local core when via is set.</summary>
        public static Socket Dial(string host, int port, int timeout, int via = 0)
        {
            if (via > 0)
            {
                var s = Open(IPAddress.Loopback, via, timeout);
                try
                {
                    var name = Encoding.ASCII.GetBytes(host);
                    s.Send(new byte[] { 5, 1, 0 });
                    if (Exactly(s, 2)[1] != 0) throw new IOException("socks");
                    s.Send(new byte[] { 5, 1, 0, 3, (byte)name.Length }.Concat(name).Concat(new[] { (byte)(port >> 8), (byte)port }).ToArray());
                    var head = Exactly(s, 4);
                    if (head[1] != 0) throw new IOException("socks " + head[1]);
                    Exactly(s, (head[3] == 1 ? 4 : head[3] == 4 ? 16 : Exactly(s, 1)[0]) + 2);
                    return s;
                }
                catch { s.Dispose(); throw; }
            }
            if (!IPAddress.TryParse(host, out var ip))
            {
                Exception last = new SocketException((int)SocketError.HostNotFound);
                foreach (var a in Dns.GetHostAddresses(host).OrderBy(a => a.AddressFamily == AddressFamily.InterNetworkV6).Take(4))
                    try { return Open(a, port, Math.Min(timeout, 5000)); } catch (Exception e) { last = e; }
                throw last;
            }
            return Open(ip, port, timeout);
        }

        static Socket Open(IPAddress ip, int port, int timeout)
        {
            var s = new Socket(ip.AddressFamily, SocketType.Stream, ProtocolType.Tcp) { NoDelay = true, SendTimeout = timeout, ReceiveTimeout = timeout };
            try
            {
                var wait = s.BeginConnect(ip, port, null, null);
                if (!wait.AsyncWaitHandle.WaitOne(timeout)) throw new SocketException((int)SocketError.TimedOut);
                s.EndConnect(wait);
                return s;
            }
            catch { s.Dispose(); throw; }
        }

        static byte[] Exactly(Socket s, int n)
        {
            var b = new byte[n];
            for (int i = 0; i < n;) { int k = s.Receive(b, i, n - i, SocketFlags.None); if (k == 0) throw new EndOfStreamException(); i += k; }
            return b;
        }

        public static Stream Tls(Socket s, string host)
        {
            var t = new SslStream(new NetworkStream(s, true), false);
            t.AuthenticateAsClient(host, null, SslProtocols.None, false);
            return t;
        }

        /// <summary>Reads up to the empty line that ends the head of a request or an answer.</summary>
        public static string Head(Stream s)
        {
            var b = new StringBuilder();
            while (b.Length < 65536)
            {
                int c = s.ReadByte();
                if (c < 0) throw new EndOfStreamException();
                b.Append((char)c);
                if (c == '\n' && b.Length > 3 && b[b.Length - 2] == '\r' && b[b.Length - 3] == '\n') return b.ToString();
            }
            throw new InvalidDataException();
        }

        public static Answer Http(string url, string method = "GET", IDictionary<string, string> headers = null, string body = null, string ip = "", int timeout = 10000, int via = 0, int hops = 3)
        {
            var u = new Uri(url);
            bool tls = u.Scheme == "https";
            if (!tls && u.Scheme != "http") throw new ArgumentException("scheme");
            using (var s = Dial(string.IsNullOrEmpty(ip) ? u.DnsSafeHost : ip, u.Port, timeout, via))
            using (new Timer(_ => s.Dispose(), null, timeout, Timeout.Infinite)) // the whole call, not only each read
            using (var io = tls ? Tls(s, u.DnsSafeHost) : new NetworkStream(s, true))
            {
                var data = body == null ? null : Encoding.UTF8.GetBytes(body);
                var head = new StringBuilder($"{method} {u.PathAndQuery} HTTP/1.1\r\nHost: {(u.IsDefaultPort ? u.Host : u.Authority)}\r\nConnection: close\r\nAccept-Encoding: identity\r\n");
                if (data != null) head.Append($"Content-Length: {data.Length}\r\n");
                foreach (var h in headers ?? new Dictionary<string, string>()) head.Append($"{h.Key}: {h.Value.Replace("\r", "").Replace("\n", "")}\r\n");
                var all = Encoding.ASCII.GetBytes(head + "\r\n").Concat(data ?? new byte[0]).ToArray();
                io.Write(all, 0, all.Length);
                io.Flush();
                var lines = Head(io).Split(new[] { "\r\n" }, StringSplitOptions.RemoveEmptyEntries);
                var a = new Answer { Status = int.Parse(lines[0].Split(' ')[1]) };
                foreach (var l in lines.Skip(1)) { int i = l.IndexOf(':'); if (i > 0) a.Headers[l.Substring(0, i)] = l.Substring(i + 1).Trim(); }
                if (hops > 0 && method == "GET" && new[] { 301, 302, 303, 307, 308 }.Contains(a.Status) && a.Headers.TryGetValue("Location", out var to))
                    return Http(new Uri(u, to).ToString(), method, headers, null, "", timeout, via, hops - 1);
                a.Body = Encoding.UTF8.GetString(Body(io, a));
                return a;
            }
        }

        static byte[] Body(Stream io, Answer a)
        {
            const int most = 16 << 20;
            var all = new MemoryStream();
            if (a.Status == 204 || a.Status == 304) return new byte[0];
            if (a.Headers.TryGetValue("Transfer-Encoding", out var te) && te.ToLowerInvariant().Contains("chunked"))
            {
                while (true)
                {
                    int n = Convert.ToInt32(Line(io).Split(';')[0].Trim(), 16);
                    if (n == 0) return all.ToArray();
                    if (all.Length + n > most) throw new InvalidDataException();
                    Copy(io, all, n);
                    Line(io);
                }
            }
            if (a.Headers.TryGetValue("Content-Length", out var len)) { int n = int.Parse(len); if (n > most) throw new InvalidDataException(); Copy(io, all, n); return all.ToArray(); }
            var buf = new byte[16384];
            for (int k; (k = io.Read(buf, 0, buf.Length)) > 0;) { all.Write(buf, 0, k); if (all.Length > most) throw new InvalidDataException(); }
            return all.ToArray();
        }

        static void Copy(Stream from, Stream to, int n)
        {
            var buf = new byte[16384];
            while (n > 0) { int k = from.Read(buf, 0, Math.Min(n, buf.Length)); if (k == 0) throw new EndOfStreamException(); to.Write(buf, 0, k); n -= k; }
        }

        static string Line(Stream s)
        {
            var b = new StringBuilder();
            for (int c; (c = s.ReadByte()) != '\n';) { if (c < 0 || b.Length > 1024) throw new EndOfStreamException(); if (c != '\r') b.Append((char)c); }
            return b.ToString();
        }

        /// <summary>Milliseconds of one request through a local HTTP proxy port, or -1.</summary>
        public static int Time(int port, string url, int timeout)
        {
            try
            {
                var u = new Uri(url);
                var clock = System.Diagnostics.Stopwatch.StartNew();
                int real = 0;
                using (var s = Dial(u.DnsSafeHost, u.Port, timeout, port))
                using (new Timer(_ => s.Dispose(), null, timeout, Timeout.Infinite))
                using (var io = Tls(s, u.DnsSafeHost))
                {
                    var q = Encoding.ASCII.GetBytes($"GET {u.PathAndQuery} HTTP/1.1\r\nHost: {u.Host}\r\n\r\n");
                    for (int i = 0; i < 2; i++) // the second round shows the delay without the handshakes
                    {
                        clock.Restart();
                        io.Write(q, 0, q.Length);
                        if (!Head(io).Contains(" 204")) return -1;
                        real = (int)clock.ElapsedMilliseconds;
                    }
                }
                return Math.Max(1, real);
            }
            catch { return -1; }
        }

        public static int[] Free(int n)
        {
            var all = Enumerable.Range(0, n).Select(_ => { var l = new TcpListener(IPAddress.Loopback, 0); l.Start(); return l; }).ToList();
            var ports = all.Select(l => ((IPEndPoint)l.LocalEndpoint).Port).ToArray();
            all.ForEach(l => l.Stop());
            return ports;
        }
    }
}
