using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Win32;

namespace Alirewa
{
    /// <summary>Runs Xray, sets the system proxy, and puts everything back at the end.</summary>
    sealed class Engine : IDisposable
    {
        readonly string xray = Path.Combine(Program.Here, "core", "xray.exe");
        readonly IntPtr job;
        Process core;
        Mozilla mozilla;
        bool proxied, tun;
        public long Since { get; private set; }
        public string Error { get; private set; } = "";
        public bool Running => core != null && !core.HasExited;
        public event Action Changed = () => { };
        public static string LogFile => Path.Combine(Program.Data, "core.log");

        public Engine()
        {
            job = CreateJobObject(IntPtr.Zero, null);
            var limit = new JobLimit { Flags = 0x2000 }; // when this program ends in any way, the core ends too
            SetInformationJobObject(job, 9, ref limit, Marshal.SizeOf(limit));
            if (File.Exists(Mark)) { Proxy(null); } // the last run ended without putting the proxy back
        }

        Process Run(string config, string name)
        {
            var file = Path.Combine(Program.Data, name);
            File.WriteAllText(file, config);
            var p = new Process { EnableRaisingEvents = true, StartInfo = new ProcessStartInfo(xray, $"run -c \"{file}\"") { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = Path.GetDirectoryName(xray) } };
            p.StartInfo.EnvironmentVariables["XRAY_LOCATION_ASSET"] = Path.GetDirectoryName(xray);
            p.Start();
            AssignProcessToJobObject(job, p.Handle);
            return p;
        }

        static bool Listening(int port, int timeout, Process p)
        {
            for (var t = Stopwatch.StartNew(); t.ElapsedMilliseconds < timeout && !p.HasExited; Thread.Sleep(60))
                try { using (Net.Dial("127.0.0.1", port, 500)) return true; } catch (SocketException) { }
            return false;
        }

        public void Start(Dictionary<string, object> a)
        {
            lock (this)
            {
                End();
                Error = "";
                try { File.Delete(LogFile); } catch (IOException) { }
                if (a["moz"] is Dictionary<string, object> m) mozilla = new Mozilla(m);
                string config = (string)a["config"]; tun = (string)a["mode"] == "tun";
                var p = core = Run(config, "config.json");
                try
                {
                    if (!Listening(Convert.ToInt32(a["proxy"]), 15000, p)) throw new Failed("core");
                    if ((string)a["mode"] == "proxy") Proxy("127.0.0.1:" + a["proxy"]);
                }
                catch { End(); throw; }
                finally { try { File.Delete(Path.Combine(Program.Data, "config.json")); } catch (IOException) { } } // holds keys
                Since = Now();
                p.Exited += (s, e) => { if (core == p) { Error = "core"; lock (this) if (core == p) End(); Changed(); } };
                if (p.HasExited) { End(); throw new Failed("core"); }
            }
        }

        public void Stop() { lock (this) { End(); Error = ""; } }

        void End()
        {
            if (proxied) Proxy(null);
            mozilla?.Dispose(); mozilla = null;
            var p = core; core = null;
            if (p == null) return;
            if (!p.HasExited) { if (tun) Ask(p); if (!p.WaitForExit(tun ? 2000 : 0)) try { p.Kill(); p.WaitForExit(2000); } catch (InvalidOperationException) { } }
            p.Dispose();
        }

        static readonly object console = new object();
        static void Ask(Process p) // Ctrl+C, so the core removes its network card and rules itself
        {
            lock (console)
            {
                if (!AttachConsole(p.Id)) return;
                SetConsoleCtrlHandler(IntPtr.Zero, true);
                GenerateConsoleCtrlEvent(0, 0);
                FreeConsole();
            }
        }

        public int[] Probe(string config, int[] ports, string url, int timeout)
        {
            var p = Run(config, "probe-" + Guid.NewGuid().ToString("N") + ".json");
            try
            {
                if (!Listening(ports[0], 8000, p)) return ports.Select(_ => p.HasExited ? -2 : -1).ToArray(); // -2: the core refused one of them
                return Task.WhenAll(ports.Select(x => Task.Run(() => Net.Time(x, url, timeout)))).Result;
            }
            finally
            {
                try { if (!p.HasExited) p.Kill(); p.WaitForExit(2000); } catch (InvalidOperationException) { }
                foreach (var f in Directory.GetFiles(Program.Data, "probe-*.json")) try { File.Delete(f); } catch (IOException) { }
                p.Dispose();
            }
        }

        // ---- system proxy ----
        const string Key = @"Software\Microsoft\Windows\CurrentVersion\Internet Settings";
        static readonly string[] Names = { "ProxyEnable", "ProxyServer", "ProxyOverride", "AutoConfigURL" };
        static string Mark => Path.Combine(Program.Data, "proxy.json");

        void Proxy(string at)
        {
            using (var k = Registry.CurrentUser.CreateSubKey(Key))
            {
                if (at != null)
                {
                    if (!File.Exists(Mark)) File.WriteAllText(Mark, Json.Write(Names.ToDictionary(n => n, n => k.GetValue(n))));
                    k.SetValue("ProxyEnable", 1, RegistryValueKind.DWord);
                    k.SetValue("ProxyServer", at);
                    k.SetValue("ProxyOverride", "localhost;127.*;10.*;172.16.*;172.17.*;172.18.*;172.19.*;172.2*;172.30.*;172.31.*;192.168.*;<local>");
                    k.DeleteValue("AutoConfigURL", false);
                }
                else
                {
                    var old = File.Exists(Mark) ? Json.Read(File.ReadAllText(Mark)) : new Dictionary<string, object>();
                    foreach (var n in Names)
                        if (old.TryGetValue(n, out var v) && v != null) k.SetValue(n, v, v is int ? RegistryValueKind.DWord : RegistryValueKind.String);
                        else if (n == "ProxyEnable") k.SetValue(n, 0, RegistryValueKind.DWord);
                        else k.DeleteValue(n, false);
                    File.Delete(Mark);
                }
                proxied = at != null;
            }
            InternetSetOption(IntPtr.Zero, 39, IntPtr.Zero, 0);
            InternetSetOption(IntPtr.Zero, 37, IntPtr.Zero, 0);
        }

        public static long Now() => (long)(DateTime.UtcNow - new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc)).TotalMilliseconds;
        public void Dispose() => Stop();

        [StructLayout(LayoutKind.Sequential)]
        struct JobLimit { public long A, B; public uint Flags; public UIntPtr Min, Max; public uint Active; public UIntPtr Affinity; public uint Priority, Scheduling; public ulong R1, R2, R3, R4, R5, R6; public UIntPtr M1, M2, M3, M4; }
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateJobObject(IntPtr security, string name);
        [DllImport("kernel32.dll")] static extern bool SetInformationJobObject(IntPtr job, int kind, ref JobLimit limit, int size);
        [DllImport("kernel32.dll")] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
        [DllImport("kernel32.dll")] static extern bool AttachConsole(int pid);
        [DllImport("kernel32.dll")] static extern bool FreeConsole();
        [DllImport("kernel32.dll")] static extern bool SetConsoleCtrlHandler(IntPtr handler, bool add);
        [DllImport("kernel32.dll")] static extern bool GenerateConsoleCtrlEvent(uint kind, uint group);
        [DllImport("wininet.dll")] static extern bool InternetSetOption(IntPtr h, int option, IntPtr buffer, int size);
    }
}
