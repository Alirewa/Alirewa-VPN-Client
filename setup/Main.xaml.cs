using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;
using Microsoft.Win32;

namespace Alirewa
{
    static class Program
    {
        /// <summary>The installer that copies the files and can remove them again. Unpacked only for as long as it runs.</summary>
        public static int Inner(string args)
        {
            var at = Path.Combine(Path.GetTempPath(), "AlirewaVPN-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(at);
            try
            {
                var exe = Path.Combine(at, "AlirewaVPN-setup.exe");
                using (var from = Assembly.GetExecutingAssembly().GetManifestResourceStream("inner.exe")) using (var to = File.Create(exe)) from.CopyTo(to);
                using (var p = Process.Start(new ProcessStartInfo(exe, args) { UseShellExecute = false })) { p.WaitForExit(); return p.ExitCode; }
            }
            finally { try { Directory.Delete(at, true); } catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { } }
        }

        [STAThread]
        static int Main(string[] args)
        {
            if (args.Any(a => a.Equals("/VERYSILENT", StringComparison.OrdinalIgnoreCase) || a.Equals("/SILENT", StringComparison.OrdinalIgnoreCase)))
                return Inner(string.Join(" ", args.Select(a => a.Contains(" ") ? '"' + a + '"' : a)));
            var main = new Main();
            if (args.Length == 2 && args[0] == "--pictures") { main.Pictures(args[1]); return 0; }
            return new Application().Run(main);
        }
    }

    public partial class Main : Window
    {
        const string Id = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\{6E0B7C0E-5B2E-4C43-9D0B-A1E2E7A0B6C1}_is1";
        enum Step { Ask, Work, Done }
        Step step; bool fa; string folder, had; Exception wrong;
        readonly string version = Assembly.GetExecutingAssembly().GetName().Version.ToString(3);
        string L(string f, string e) => fa ? f : e;
        string Num(string s) => fa ? string.Concat(s.Select(c => c >= '0' && c <= '9' ? (char)('۰' + c - '0') : c)) : s;

        public Main()
        {
            InitializeComponent();
            using (var k = Registry.CurrentUser.OpenSubKey(Id)) { folder = (k?.GetValue("InstallLocation") as string)?.TrimEnd('\\'); had = k?.GetValue("DisplayVersion") as string; }
            if (had == null || !File.Exists(Path.Combine(folder ?? "", "AlirewaVPN.exe"))) { had = null; folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "AlirewaVPN"); }
            Version.Text = version;
            (CultureInfo.CurrentUICulture.Name.StartsWith("fa") || TimeZoneInfo.Local.Id == "Iran Standard Time" ? Fa : En).IsChecked = true;
            Closing += (s, e) => e.Cancel = step == Step.Work;
        }

        void Draw()
        {
            FlowDirection = fa ? FlowDirection.RightToLeft : FlowDirection.LeftToRight;
            Side.CornerRadius = new CornerRadius(15, 0, 0, 15); // WPF turns it round by itself
            FolderName.Text = L("پوشهٔ نصب", "Folder"); Folder.Text = folder; Folder.ToolTip = folder; Change.Content = L("تغییر", "Change");
            IranName.Text = L("سایت‌های ایرانی مستقیم باز شوند", "Open Iranian sites directly"); IranNote.Text = L("بانک و سایت‌های داخلی بدون VPN", "Banks and local sites, without the VPN");
            DesktopName.Text = L("میان‌بر روی دسکتاپ", "Desktop shortcut"); BootName.Text = L("باز شدن با ویندوز", "Start with Windows");
            Options.Visibility = step == Step.Ask && had == null ? Visibility.Visible : Visibility.Collapsed;
            Top1.Margin = new Thickness(0, Options.Visibility == Visibility.Visible ? 0 : 132, 0, 0);
            Head.Text = step == Step.Done ? L("نصب انجام شد", "Installed") : step == Step.Work ? L("در حال نصب", "Installing") : had == null ? L("نصب Alirewa VPN", "Install Alirewa VPN") : L("به‌روزرسانی Alirewa VPN", "Update Alirewa VPN");
            Note.Text = step == Step.Done ? L("برنامه آماده است. شناسهٔ اشتراک را وارد کنید و وصل شوید.", "The app is ready. Enter your subscription ID and connect.")
                : step == Step.Work ? L("چند لحظه صبر کنید. این پنجره را نبندید.", "This takes a moment. Keep this window open.")
                : had == null ? L("این گزینه‌ها را بعداً در تنظیمات برنامه هم می‌توانید عوض کنید.", "You can change these later in the app’s settings.")
                : Num(L($"نسخهٔ {had} به {version} به‌روز می‌شود. اشتراک و تنظیمات شما باقی می‌ماند.", $"Version {had} becomes {version}. Your subscription and settings stay."));
            if (step == Step.Done && had != null) Note.Text = L("نسخهٔ تازه آماده است.", "The new version is ready.");
            Go.Content = step == Step.Done ? L("باز کردن برنامه", "Open the app") : wrong != null ? L("تلاش دوباره", "Try again") : had == null ? L("نصب", "Install") : L("به‌روزرسانی", "Update");
            Go.Visibility = step == Step.Work ? Visibility.Collapsed : Visibility.Visible;
            Shut.IsEnabled = step != Step.Work; Langs.Visibility = step == Step.Ask ? Visibility.Visible : Visibility.Hidden;
            Wrong.Visibility = wrong == null ? Visibility.Collapsed : Visibility.Visible;
            Wrong.Text = wrong is UnauthorizedAccessException ? L("در این پوشه نمی‌توان نوشت. پوشهٔ دیگری انتخاب کنید.", "This folder cannot be written to. Choose another one.") : L("نصب انجام نشد. برنامه را ببندید و دوباره تلاش کنید.", "The installation did not finish. Close the app and try again.");
            Arrow.Visibility = step == Step.Ask ? Visibility.Visible : Visibility.Collapsed; Percent.Visibility = step == Step.Work ? Visibility.Visible : Visibility.Collapsed; Tick.Visibility = step == Step.Done ? Visibility.Visible : Visibility.Collapsed;
            Disc.SetResourceReference(Border.BackgroundProperty, step == Step.Done ? "Accent" : "Raised");
            AutomationName(Shut, L("بستن", "Close")); AutomationName(Low, L("کوچک کردن", "Minimize"));
        }
        static void AutomationName(DependencyObject o, string s) => System.Windows.Automation.AutomationProperties.SetName(o, s);

        void Show(double part) // the line is about 406 units long and 4 thick, and dashes count in thicknesses
        {
            const double all = 406 / 4.0;
            Way.StrokeDashArray = new DoubleCollection { Math.Max(0.001, all * part), all * 2 };
            Percent.Text = Num((int)(part * 100) + (fa ? "٪" : "%"));
        }

        void Speak(object s, RoutedEventArgs e) { fa = Fa.IsChecked == true; Show(step == Step.Done ? 1 : 0); Draw(); }
        void Minimize(object s, RoutedEventArgs e) => WindowState = WindowState.Minimized;
        void Leave(object s, RoutedEventArgs e) => Close();
        void Drag(object s, MouseButtonEventArgs e) { if (e.ButtonState == MouseButtonState.Pressed) DragMove(); }

        void Browse(object s, RoutedEventArgs e)
        {
            using (var d = new System.Windows.Forms.FolderBrowserDialog { Description = L("پوشهٔ نصب را انتخاب کنید", "Choose the folder"), SelectedPath = Directory.Exists(folder) ? folder : Path.GetDirectoryName(folder) })
                if (d.ShowDialog() == System.Windows.Forms.DialogResult.OK) { folder = Own(d.SelectedPath); wrong = null; Draw(); }
        }
        /// <summary>Always a folder of its own, so removing the app later never touches other files.</summary>
        static string Own(string at) => Path.GetFileName(at.TrimEnd('\\')).Equals("AlirewaVPN", StringComparison.OrdinalIgnoreCase) ? at.TrimEnd('\\') : Path.Combine(at, "AlirewaVPN");

        async void Press(object s, RoutedEventArgs e)
        {
            if (step == Step.Done) { Process.Start(new ProcessStartInfo(Path.Combine(folder, "AlirewaVPN.exe")) { UseShellExecute = true, WorkingDirectory = folder }); Close(); return; }
            wrong = null; step = Step.Work; Show(0); Draw();
            bool iran = Iran.IsChecked == true, desktop = Desktop.IsChecked == true, boot = Boot.IsChecked == true, fresh = had == null; var lang = fa ? "fa" : "en"; var clock = Stopwatch.StartNew();
            long all = Size(), old = fresh ? 0 : Filled();
            var look = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(120) };
            double shown = 0;
            look.Tick += (x, y) => // what is on the disk already; an update writes over old files, so there the time has to tell
            {
                var real = fresh && all > 0 ? Math.Min(0.97, (double)Filled() / all) : 0.95 * (1 - Math.Exp(-clock.Elapsed.TotalSeconds / 6));
                Show(shown = Math.Max(shown, shown + (real - shown) * 0.35));
            };
            look.Start();
            try
            {
                await Task.Run(() =>
                {
                    Directory.CreateDirectory(folder);
                    var test = Path.Combine(folder, "write.test"); File.WriteAllText(test, ""); File.Delete(test);
                    var code = Program.Inner($"/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /DIR=\"{folder}\"" + (fresh ? $" /TASKS=\"{(desktop ? "desktop" : "")}\"" : ""));
                    if (code != 0 || !File.Exists(Path.Combine(folder, "AlirewaVPN.exe"))) throw new InvalidOperationException("setup " + code);
                    if (!fresh) return;
                    var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AlirewaVPN"); Directory.CreateDirectory(data);
                    File.WriteAllText(Path.Combine(data, "first.json"), $"{{\"lang\":\"{lang}\",\"iran\":{(iran ? "true" : "false")}}}"); // the app reads this once
                    using (var run = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run"))
                        if (boot) run.SetValue("AlirewaVPN", $"\"{Path.Combine(folder, "AlirewaVPN.exe")}\" --boot"); else run.DeleteValue("AlirewaVPN", false);
                });
                look.Stop(); step = Step.Done; Show(1);
            }
            catch (Exception x) { look.Stop(); wrong = x; step = Step.Ask; Show(0); }
            Draw();
        }

        static long Size()
        {
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("size.txt")) return s == null ? 0 : long.Parse(new StreamReader(s).ReadToEnd().Trim());
        }
        long Filled() { try { return new DirectoryInfo(folder).EnumerateFiles("*", SearchOption.AllDirectories).Sum(f => f.Length); } catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { return 0; } }

        /// <summary>Every state as a picture, for the tests.</summary>
        public void Pictures(string to)
        {
            Directory.CreateDirectory(to);
            void Save(string name)
            {
                Draw(); var c = (FrameworkElement)Content; c.FlowDirection = FlowDirection; c.Measure(new Size(Width, Height)); c.Arrange(new Rect(0, 0, Width, Height)); c.UpdateLayout();
                Dispatcher.Invoke(() => { }, DispatcherPriority.ApplicationIdle);
                var b = new RenderTargetBitmap((int)Width, (int)Height, 96, 96, PixelFormats.Pbgra32); b.Render(c);
                var p = new PngBitmapEncoder(); p.Frames.Add(BitmapFrame.Create(b)); using (var f = File.Create(Path.Combine(to, name + ".png"))) p.Save(f);
            }
            var at = folder;
            foreach (var l in new[] { Fa, En })
            {
                l.IsChecked = true; var n = l == Fa ? "fa" : "en"; folder = @"C:\Users\Sara\AppData\Local\Programs\AlirewaVPN";
                had = null; step = Step.Ask; Show(0); Save("setup-" + n);
                wrong = new UnauthorizedAccessException(); Save("setup-wrong-" + n); wrong = null;
                step = Step.Work; Show(0.62); Save("setup-work-" + n);
                step = Step.Done; Show(1); Save("setup-done-" + n);
                had = "0.1.1"; step = Step.Ask; Show(0); Save("setup-update-" + n);
            }
            folder = at;
        }
    }
}
