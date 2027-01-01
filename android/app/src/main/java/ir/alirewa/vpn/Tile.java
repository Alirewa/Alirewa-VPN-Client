package ir.alirewa.vpn;

import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.VpnService;
import android.os.Build;
import android.service.quicksettings.TileService;

/** The button in the quick settings. It repeats the last connection, or opens the app when there is none. */
public class Tile extends TileService {
    @Override
    public void onStartListening() {
        android.service.quicksettings.Tile t = getQsTile();
        if (t == null) return;
        t.setState(Vpn.running ? android.service.quicksettings.Tile.STATE_ACTIVE : android.service.quicksettings.Tile.STATE_INACTIVE);
        t.updateTile();
    }

    @Override
    @SuppressLint("StartActivityAndCollapseDeprecated")
    public void onClick() {
        if (Vpn.running) { Vpn.stop(this); return; }
        if (Vpn.last(this).exists() && VpnService.prepare(this) == null) { Vpn.start(this); return; }
        Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(PendingIntent.getActivity(this, 2, i, PendingIntent.FLAG_IMMUTABLE)); else startActivityAndCollapse(i);
    }
}
