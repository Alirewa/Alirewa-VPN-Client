package ir.alirewa.vpn;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.net.VpnService;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.service.quicksettings.TileService;
import java.io.File;
import java.io.IOException;
import libv2ray.CoreCallbackHandler;
import libv2ray.CoreController;
import libv2ray.Libv2ray;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The VPN itself. The last connection is kept in a file, so the tile, always-on and a restart by Android work without the screen. */
public class Vpn extends VpnService {
    static final String STOP = "stop";
    static volatile boolean running;
    static volatile long since;
    static volatile String error = "";
    static Runnable changed = () -> { };
    private static final Object LOCK = new Object();

    private CoreController core;
    private ParcelFileDescriptor tun;
    private Mozilla mozilla;

    static File last(Context c) { return new File(c.getFilesDir(), "last.json"); }
    static File log(Context c) { return new File(c.getFilesDir(), "core.log"); }

    static void start(Context c) {
        Intent i = new Intent(c, Vpn.class);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    static void stop(Context c) { if (running) c.startService(new Intent(c, Vpn.class).setAction(STOP)); }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        if (intent != null && STOP.equals(intent.getAction())) { new Thread(() -> { end(""); stopSelf(); }).start(); return START_NOT_STICKY; }
        String label = "";
        try { label = new JSONObject(App.read(last(this))).optString("label"); } catch (JSONException ignored) { }
        show(label);
        new Thread(this::begin).start();
        return START_STICKY;
    }

    private void begin() {
        synchronized (LOCK) {
            end("");
            try {
                JSONObject a = new JSONObject(App.read(last(this)));
                //noinspection ResultOfMethodCallIgnored
                log(this).delete();
                Builder b = new Builder().setSession("Alirewa VPN").setMtu(a.optInt("mtu", 1400)).addAddress("172.19.0.1", 30).addRoute("0.0.0.0", 0).addDnsServer("172.19.0.2")
                    .setConfigureIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE));
                b.addAddress("fdfe:dcba:9876::1", 126).addRoute("::", 0); // also without IPv6 on the server: otherwise IPv6 traffic would leave outside the VPN
                if (Build.VERSION.SDK_INT >= 29) b.setMetered(false);
                JSONArray apps = a.optJSONArray("apps");
                String mode = a.optString("appsMode", "all");
                boolean only = mode.equals("only") && apps != null && apps.length() > 0;
                if (apps != null && !mode.equals("all"))
                    for (int i = 0; i < apps.length(); i++) try { if (only) { if (!apps.getString(i).equals(getPackageName())) b.addAllowedApplication(apps.getString(i)); } else b.addDisallowedApplication(apps.getString(i)); } catch (PackageManager.NameNotFoundException ignored) { }
                if (!only) b.addDisallowedApplication(getPackageName()); // the core's own connections must not come back in
                tun = b.establish();
                if (tun == null) throw new IOException("denied");
                if (!a.isNull("moz")) mozilla = new Mozilla(a.getJSONObject("moz"));
                core = Libv2ray.newCoreController(new CoreCallbackHandler() {
                    @Override public long onEmitStatus(long l, String s) { return 0; }
                    @Override public long shutdown() { return 0; }
                    @Override public long startup() { return 0; }
                });
                core.startLoop(a.getString("config"), tun.getFd());
                since = System.currentTimeMillis();
                running = true;
            } catch (Exception e) {
                end("denied".equals(e.getMessage()) ? "denied" : "core");
                try { App.write(log(this), App.read(log(this)) + e.getMessage()); } catch (IOException ignored) { }
                stopSelf();
            }
        }
        changed.run();
        tile();
    }

    private void end(String why) {
        synchronized (LOCK) {
            error = why;
            running = false;
            if (core != null) try { core.stopLoop(); } catch (Exception ignored) { }
            core = null;
            Net.shut(mozilla);
            mozilla = null;
            Net.shut(tun);
            tun = null;
        }
        changed.run();
        tile();
    }

    private void tile() { TileService.requestListeningState(this, new android.content.ComponentName(this, Tile.class)); }

    @Override
    public void onRevoke() { end(""); stopSelf(); }

    @Override
    public void onDestroy() { end(error); super.onDestroy(); }

    private void show(String label) {
        NotificationManager m = getSystemService(NotificationManager.class);
        Notification.Builder n;
        if (Build.VERSION.SDK_INT >= 26) { m.createNotificationChannel(new NotificationChannel("on", getString(R.string.channel), NotificationManager.IMPORTANCE_LOW)); n = new Notification.Builder(this, "on"); } else n = new Notification.Builder(this);
        n.setSmallIcon(R.drawable.mark).setContentTitle("Alirewa VPN").setContentText(label == null || label.isEmpty() ? getString(R.string.on) : label).setOngoing(true).setShowWhen(false)
            .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE))
            .addAction(new Notification.Action.Builder(null, getString(R.string.stop), PendingIntent.getService(this, 1, new Intent(this, Vpn.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE)).build());
        if (Build.VERSION.SDK_INT >= 34) startForeground(1, n.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE); else startForeground(1, n.build());
    }
}
