using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace Alirewa
{
    /// <summary>A local proxy in front of Mozilla's servers. They want a pass that lives about ten minutes; this keeps it fresh while connected.</summary>
    sealed class Mozilla : IDisposable
    {
        const string Guardian = "https://vpn.mozilla.org/api/v1/fpn/token", Oauth = "https://oauth.accounts.firefox.com/v1/token";
        readonly TcpListener door;
        readonly int via;
        readonly List<KeyValuePair<string, int>> servers;
        readonly string refresh, client, scope;
        readonly object one = new object();
        string access, pass = "";
        DateTime accessUntil, passUntil = DateTime.MinValue;
        int next;
        volatile bool over;

        public Mozilla(Dictionary<string, object> m)
        {
            via = Convert.ToInt32(m["out"]);
            servers = ((System.Collections.IEnumerable)m["servers"]).Cast<Dictionary<string, object>>().Select(s => new KeyValuePair<string, int>((string)s["host"], Convert.ToInt32(s["port"]))).ToList();
            refresh = (string)m["refresh"]; access = (string)m["access"]; client = (string)m["client"]; scope = (string)m["scope"];
            accessUntil = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc).AddMilliseconds(Convert.ToDouble(m["until"]));
            door = new TcpListener(IPAddress.Loopback, Convert.ToInt32(m["listen"]));
            door.Start();
            new Thread(() => { while (!over) try { var c = door.AcceptSocket(); new Thread(() => Serve(c)) { IsBackground = true }.Start(); } catch { if (!over) Thread.Sleep(50); } }) { IsBackground = true }.Start();
        }

        public void Dispose() { over = true; door.Stop(); }

        string Pass(string bad)
        {
            lock (one)
            {
                if (pass != bad && passUntil > DateTime.UtcNow) return pass;
                if (accessUntil < DateTime.UtcNow.AddMinutes(1)) Renew();
                var a = Ask();
                if (a.Status == 401) { Renew(); a = Ask(); }
                if (a.Status != 200) throw new IOException("pass " + a.Status);
                pass = (string)Json.Read(a.Body)["token"];
                passUntil = DateTime.UtcNow.AddMinutes(4);
                try
                {
                    var mid = pass.Split('.')[1].Replace('-', '+').Replace('_', '/');
                    var exp = Convert.ToDouble(Json.Read(Encoding.UTF8.GetString(Convert.FromBase64String(mid.PadRight(mid.Length + (4 - mid.Length % 4) % 4, '='))))["exp"]);
                    passUntil = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc).AddSeconds(exp - 60);
                }
                catch { /* not readable: the short time above */ }
                return pass;
            }
        }

        Net.Answer Ask() => Net.Http(Guardian, headers: new Dictionary<string, string> { ["Authorization"] = "Bearer " + access }, timeout: 15000, via: via);

        void Renew()
        {
            var a = Net.Http(Oauth, "POST", new Dictionary<string, string> { ["Content-Type"] = "application/json" }, Json.Write(new Dictionary<string, object> { ["client_id"] = client, ["grant_type"] = "refresh_token", ["refresh_token"] = refresh, ["scope"] = scope }), timeout: 15000, via: via);
            if (a.Status != 200) throw new IOException("sign-in " + a.Status);
            var d = Json.Read(a.Body);
            access = (string)d["access_token"];
            accessUntil = DateTime.UtcNow.AddSeconds(Convert.ToDouble(d["expires_in"]));
        }

        void Serve(Socket c)
        {
            try
            {
                using (var near = new NetworkStream(c, true))
                {
                    c.NoDelay = true;
                    var first = Net.Head(near).Split(' ');
                    if (first[0] != "CONNECT") return;
                    string bad = null;
                    for (int i = 0; i < 2; i++)
                    {
                        var key = Pass(bad);
                        var at = servers[(Interlocked.Increment(ref next) & 0x7fffffff) % servers.Count];
                        using (var far = Net.Tls(Net.Dial(at.Key, at.Value, 10000, via), at.Key))
                        {
                            var q = Encoding.ASCII.GetBytes($"CONNECT {first[1]} HTTP/1.1\r\nHost: {first[1]}\r\nProxy-Authorization: Bearer {key}\r\n\r\n");
                            far.Write(q, 0, q.Length);
                            var status = Net.Head(far).Split(' ')[1];
                            if (status == "401" || status == "407") { bad = key; continue; }
                            var say = Encoding.ASCII.GetBytes(status == "200" ? "HTTP/1.1 200 OK\r\n\r\n" : "HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\n\r\n");
                            near.Write(say, 0, say.Length);
                            if (status != "200") return;
                            near.ReadTimeout = Timeout.Infinite; far.ReadTimeout = Timeout.Infinite;
                            Task.WaitAny(near.CopyToAsync(far, 16384), far.CopyToAsync(near, 16384));
                            return;
                        }
                    }
                }
            }
            catch { /* the core tries again */ }
        }
    }
}
