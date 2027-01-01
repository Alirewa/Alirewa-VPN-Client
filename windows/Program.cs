using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Pipes;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

namespace Alirewa
{
    /// <summary>An error with a short code the screen has words for.</summary>
    sealed class Failed : Exception { public Failed(string code) : base(code) { } }

    static class Json
    {
        static JavaScriptSerializer New() => new JavaScriptSerializer { MaxJsonLength = int.MaxValue, RecursionLimit = 64 };
        public static Dictionary<string, object> Read(string s) => New().Deserialize<Dictionary<string, object>>(s);
        public static string Write(object o) => New().Serialize(o);
    }

    static class Program
    {
        public static readonly string Here = AppDomain.CurrentDomain.BaseDirectory;
        public static readonly string Data = File.Exists(Path.Combine(Here, "portable.txt")) ? Path.Combine(Here, "data") : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AlirewaVPN");
        const string Pipe = "AlirewaVPN";

        [STAThread]
        static void Main(string[] args)
        {
            ServicePointManager.SecurityProtocol = SecurityProtocolType.SystemDefault;
            ThreadPool.SetMinThreads(64, 64);
            Directory.CreateDirectory(Data);
            var name = Pipe + WindowsIdentity.GetCurrent().User;
            using (var only = new Mutex(false, name))
            {
                bool mine;
                try { mine = only.WaitOne(args.Contains("--resume") ? 10000 : 0); } catch (AbandonedMutexException) { mine = true; }
                if (!mine) { Hand(name, string.Join(" ", args)); return; }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                using (var w = new Window(args))
                {
                    new Thread(() => Listen(name, w)) { IsBackground = true }.Start();
                    Application.Run(w);
                }
                only.ReleaseMutex();
            }
        }

        static void Hand(string name, string text) // to the window that is already open
        {
            try { using (var p = new NamedPipeClientStream(".", name, PipeDirection.Out)) { p.Connect(2000); var b = Encoding.UTF8.GetBytes(text); p.Write(b, 0, b.Length); } } catch (Exception e) when (e is IOException || e is TimeoutException || e is UnauthorizedAccessException) { }
        }

        static void Listen(string name, Window w)
        {
            while (true)
                try
                {
                    using (var p = new NamedPipeServerStream(name, PipeDirection.In, 1))
                    {
                        p.WaitForConnection();
                        var text = new StreamReader(p, Encoding.UTF8).ReadToEnd();
                        w.BeginInvoke((Action)(() => w.Link(text)));
                    }
                }
                catch (IOException) { Thread.Sleep(500); }
                catch (InvalidOperationException) { return; }
        }
    }

    sealed class Window : Form
    {
        const string Home = "https://alirewa.example/", Boot = @"Software\Microsoft\Windows\CurrentVersion\Run";
        static readonly string Store = Path.Combine(Program.Data, "store.dat");
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(21, 22, 23) };
        readonly NotifyIcon tray = new NotifyIcon { Text = "Alirewa VPN" };
        readonly Engine engine = new Engine();
        readonly bool hidden, resume;
        string link = "";
        bool quit;
        CoreWebView2Environment environment;

        public Window(string[] args)
        {
            hidden = args.Contains("--boot"); resume = args.Contains("--resume");
            link = args.FirstOrDefault(a => a.StartsWith("alirewa:", StringComparison.OrdinalIgnoreCase)) ?? "";
            Text = "Alirewa VPN";
            Icon = tray.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            AutoScaleMode = AutoScaleMode.None; // the sizes below follow the zoom of the screen, and the page does its own
            float zoom; using (var g = Graphics.FromHwnd(IntPtr.Zero)) zoom = g.DpiX / 96;
            var room = Screen.PrimaryScreen.WorkingArea;
            MinimumSize = new Size(Math.Min((int)(380 * zoom), room.Width), Math.Min((int)(560 * zoom), room.Height));
            Size = new Size(Math.Min((int)(1000 * zoom), room.Width), Math.Min((int)(720 * zoom), room.Height));
            StartPosition = FormStartPosition.CenterScreen; BackColor = web.DefaultBackgroundColor;
            if (hidden) { WindowState = FormWindowState.Minimized; ShowInTaskbar = false; }
            Controls.Add(web);
            var menu = new ContextMenuStrip();
            menu.Items.Add("Open", null, (s, e) => Front());
            menu.Items.Add("Exit", null, (s, e) => { quit = true; Close(); });
            tray.ContextMenuStrip = menu; tray.Visible = true;
            tray.MouseClick += (s, e) => { if (e.Button == MouseButtons.Left) Front(); };
            engine.Changed += () => BeginInvoke((Action)(() => Event("status", null)));
            NetworkChange.NetworkAddressChanged += (s, e) => { if (IsHandleCreated) BeginInvoke((Action)(() => Event("status", null))); };
        }

        protected override async void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            if (hidden) Hide();
            Dark(true);
            try
            {
                environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Data, "web"));
                await web.EnsureCoreWebView2Async(environment);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                MessageBox.Show("Alirewa VPN needs Microsoft Edge WebView2. The download page opens now.\n\nبرای اجرا به Microsoft Edge WebView2 نیاز دارید. صفحهٔ دانلود آن باز می‌شود.", Text);
                Process.Start("https://developer.microsoft.com/microsoft-edge/webview2/#download-section");
                quit = true; Close(); return;
            }
            var c = web.CoreWebView2;
            c.Settings.AreDefaultContextMenusEnabled = c.Settings.IsStatusBarEnabled = c.Settings.IsZoomControlEnabled = c.Settings.AreDevToolsEnabled = c.Settings.AreBrowserAcceleratorKeysEnabled = false;
            c.SetVirtualHostNameToFolderMapping("alirewa.example", Path.Combine(Program.Here, "ui"), CoreWebView2HostResourceAccessKind.DenyCors);
            c.NavigationStarting += (s, a) => { if (!a.Uri.StartsWith(Home)) a.Cancel = true; };
            c.NewWindowRequested += (s, a) => a.Handled = true;
            c.WebMessageReceived += async (s, a) => { if (a.Source.StartsWith(Home)) await Answer(Json.Read(a.WebMessageAsJson)); };
            c.Navigate(Home + "index.html");
        }

        public void Link(string text) { Front(); if (text.Contains("alirewa:")) Event("link", text); }
        void Front() { ShowInTaskbar = true; Show(); if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); }
        void Event(string name, object value) => web.CoreWebView2?.PostWebMessageAsJson(Json.Write(new Dictionary<string, object> { ["event"] = name, ["value"] = value }));
        void Dark(bool on) { int v = on ? 1 : 0; DwmSetWindowAttribute(Handle, 20, ref v, 4); }
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int what, ref int value, int size);

        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (!quit && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Hide(); return; } // stays next to the clock while connected
            tray.Visible = false;
            engine.Dispose();
            base.OnFormClosing(e);
        }

        async Task Answer(Dictionary<string, object> m)
        {
            var args = m["args"] as Dictionary<string, object> ?? new Dictionary<string, object>();
            var reply = new Dictionary<string, object> { ["id"] = m["id"], ["ok"] = true };
            try { reply["value"] = await Do((string)m["method"], args); }
            catch (Exception e) { Debug.WriteLine(e); if (Environment.GetEnvironmentVariable("ALIREWA_DEBUG") != null) File.AppendAllText(Path.Combine(Program.Data, "debug.log"), m["method"] + " " + e + "\n"); reply["ok"] = false; reply["value"] = (e.InnerException as Failed ?? e as Failed)?.Message ?? "failed"; }
            if (!IsDisposed) web.CoreWebView2.PostWebMessageAsJson(Json.Write(reply));
        }

        static string Text_(Dictionary<string, object> a, string k) => a.TryGetValue(k, out var v) ? v as string ?? "" : "";
        static int Int(Dictionary<string, object> a, string k, int or) => a.TryGetValue(k, out var v) && v != null ? Convert.ToInt32(v) : or;
        static bool Admin => new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator);

        async Task<object> Do(string method, Dictionary<string, object> a)
        {
            switch (method)
            {
                case "info":
                    if (a.ContainsKey("theme")) { var dark = Text_(a, "theme") != "light"; Dark(dark); web.DefaultBackgroundColor = BackColor = dark ? Color.FromArgb(21, 22, 23) : Color.FromArgb(244, 245, 245); return null; }
                    var to = link; link = ""; string first = null, chosen = Path.Combine(Program.Data, "first.json"); // what was chosen while installing, read once
                    if (File.Exists(chosen)) { first = File.ReadAllText(chosen); File.Delete(chosen); }
                    using (var run = Registry.CurrentUser.OpenSubKey(Boot))
                        return new Dictionary<string, object> { ["platform"] = "windows", ["version"] = Application.ProductVersion, ["core"] = "Xray " + File.ReadAllText(Path.Combine(Program.Here, "core", "version.txt")).Trim(), ["admin"] = Admin, ["resume"] = resume, ["link"] = to, ["first"] = first,
                            ["logFile"] = Engine.LogFile, ["dns"] = Servers(), ["lang"] = System.Globalization.CultureInfo.CurrentUICulture.Name, ["boot"] = run?.GetValue("AlirewaVPN") != null };
                case "load": return File.Exists(Store) ? await Task.Run(() => { try { return Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(Store), null, DataProtectionScope.CurrentUser)); } catch (CryptographicException) { return ""; } }) : "";
                case "save":
                    var all = ProtectedData.Protect(Encoding.UTF8.GetBytes(Text_(a, "text")), null, DataProtectionScope.CurrentUser);
                    File.WriteAllBytes(Store + ".new", all);
                    if (File.Exists(Store)) File.Replace(Store + ".new", Store, null); else File.Move(Store + ".new", Store);
                    return null;
                case "http":
                    var headers = (a.TryGetValue("headers", out var h) ? h as Dictionary<string, object> : null)?.ToDictionary(x => x.Key, x => Convert.ToString(x.Value));
                    var body = a.ContainsKey("body") ? Text_(a, "body") : null;
                    var r = await Task.Run(() => Net.Http(Text_(a, "url"), a.ContainsKey("method") ? Text_(a, "method") : "GET", headers, body, Text_(a, "ip"), Int(a, "timeout", 10000)));
                    return new Dictionary<string, object> { ["status"] = r.Status, ["headers"] = r.Headers, ["body"] = r.Body };
                case "resolve": return await Task.Run(() => { try { return Dns.GetHostAddresses(Text_(a, "name")).Select(x => x.ToString()).ToArray(); } catch (SocketException) { return new string[0]; } });
                case "free": return Net.Free(Int(a, "n", 1));
                case "start": await Task.Run(() => engine.Start(a)); return null;
                case "stop": await Task.Run(() => engine.Stop()); return null;
                case "status": return new Dictionary<string, object> { ["running"] = engine.Running, ["since"] = engine.Since, ["error"] = engine.Error };
                case "probe": return await Task.Run(() => engine.Probe(Text_(a, "config"), ((System.Collections.IEnumerable)a["ports"]).Cast<object>().Select(Convert.ToInt32).ToArray(), Text_(a, "url"), Int(a, "timeout", 8000)));
                case "open": { var u = new Uri(Text_(a, "url")); if (u.Scheme == "https") Process.Start(u.AbsoluteUri); return null; }
                case "copy": Clipboard.SetText(Text_(a, "text")); return null;
                case "paste": return Clipboard.ContainsText() ? Clipboard.GetText() : "";
                case "saveFile":
                    using (var d = new SaveFileDialog { FileName = Text_(a, "name"), Filter = "JSON|*.json" }) { if (d.ShowDialog(this) != DialogResult.OK) return false; File.WriteAllText(d.FileName, Text_(a, "text")); return true; }
                case "openFile":
                    using (var d = new OpenFileDialog { Filter = "JSON|*.json" }) return d.ShowDialog(this) == DialogResult.OK && new FileInfo(d.FileName).Length < 16 << 20 ? File.ReadAllText(d.FileName) : "";
                case "log": return Log();
                case "boot":
                    using (var run = Registry.CurrentUser.CreateSubKey(Boot))
                    {
                        bool on = (bool)a["on"];
                        if (on) run.SetValue("AlirewaVPN", $"\"{Application.ExecutablePath}\" --boot"); else run.DeleteValue("AlirewaVPN", false);
                        return on;
                    }
                case "elevate":
                    try { Process.Start(new ProcessStartInfo(Application.ExecutablePath, "--resume") { Verb = "runas", UseShellExecute = true }); } catch (System.ComponentModel.Win32Exception) { throw new Failed("admin"); }
                    quit = true; Close(); return null;
                case "signin": using (var s = new SignIn(environment, Text_(a, "url"), Icon)) { s.ShowDialog(this); return s.Result; }
                case "apps": return new object[0];
            }
            throw new Failed("method");
        }

        static string Log()
        {
            if (!File.Exists(Engine.LogFile)) return "";
            using (var f = new FileStream(Engine.LogFile, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
            {
                f.Seek(-Math.Min(f.Length, 30000), SeekOrigin.End);
                return new StreamReader(f).ReadToEnd();
            }
        }

        static string[] Servers() => NetworkInterface.GetAllNetworkInterfaces()
            .Where(n => n.OperationalStatus == OperationalStatus.Up && n.NetworkInterfaceType != NetworkInterfaceType.Loopback && n.Name != "AlirewaVPN")
            .Select(n => n.GetIPProperties()).Where(p => p.GatewayAddresses.Any())
            .SelectMany(p => p.DnsAddresses).Where(d => d.AddressFamily == AddressFamily.InterNetwork).Select(d => d.ToString()).Distinct().ToArray();
    }

    /// <summary>Mozilla's own sign-in page. This program sees only the one-time code the page hands to its browser at the end, never the password.</summary>
    sealed class SignIn : Form
    {
        // The page talks to Firefox with events. This passes the events on and answers its first question.
        public const string Script = @"(() => { if (location.origin !== 'https://accounts.firefox.com' || window.__alirewa) return; window.__alirewa = 1;
            const tell = o => window.chrome && chrome.webview ? chrome.webview.postMessage(o) : window.AlirewaSignIn.tell(JSON.stringify(o));
            window.addEventListener('WebChannelMessageToChrome', e => { let d = e.detail; try { if (typeof d === 'string') d = JSON.parse(d); } catch (x) { return; }
              const m = d && d.message; if (!m) return;
              const answer = { 'fxaccounts:fxa_status': { capabilities: {}, signedInUser: null }, 'fxaccounts:can_link_account': { ok: true } }[m.command];
              if (answer) window.dispatchEvent(new CustomEvent('WebChannelMessageToContent', { detail: { id: d.id, message: { command: m.command, messageId: m.messageId, data: answer } } }));
              if (m.command === 'fxaccounts:oauth_login' && m.data && m.data.code) tell({ code: m.data.code, state: m.data.state }); }); })();";
        public Dictionary<string, object> Result;
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill };

        public SignIn(CoreWebView2Environment environment, string url, Icon icon)
        {
            Text = "accounts.firefox.com"; Icon = icon; ClientSize = new Size(480, 720); StartPosition = FormStartPosition.CenterParent; ShowInTaskbar = false; MinimizeBox = false;
            Controls.Add(web);
            Load += async (s, e) =>
            {
                await web.EnsureCoreWebView2Async(environment);
                var c = web.CoreWebView2;
                c.Settings.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:145.0) Gecko/20100101 Firefox/145.0";
                c.SourceChanged += (x, y) => Text = Uri.TryCreate(c.Source, UriKind.Absolute, out var at) ? at.Host : "";
                c.NewWindowRequested += (x, y) => { y.Handled = true; if (y.Uri.StartsWith("https://")) Process.Start(y.Uri); };
                c.WebMessageReceived += (x, y) => { if (y.Source.StartsWith("https://accounts.firefox.com/")) { Result = Json.Read(y.WebMessageAsJson); Close(); } };
                await c.AddScriptToExecuteOnDocumentCreatedAsync(Script);
                c.Navigate(url);
            };
        }
    }
}
