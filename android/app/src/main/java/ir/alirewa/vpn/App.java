package ir.alirewa.vpn;

import android.app.Application;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import libv2ray.Libv2ray;

/** Files and the one-time set-up of the core. */
public class App extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        for (String name : new String[] {"geoip.dat", "geosite.dat"}) copy(name);
        Libv2ray.initCoreEnv(getFilesDir().getPath(), "");
    }

    private void copy(String name) {
        try (InputStream in = getAssets().open(name)) {
            byte[] all = readAll(in);
            File to = new File(getFilesDir(), name);
            if (to.length() != all.length) try (FileOutputStream out = new FileOutputStream(to)) { out.write(all); }
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    static byte[] readAll(InputStream in) throws IOException {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
        return out.toByteArray();
    }

    static String read(File f) {
        if (!f.exists()) return "";
        try (InputStream in = new java.io.FileInputStream(f)) { return new String(readAll(in), StandardCharsets.UTF_8); } catch (IOException e) { return ""; }
    }

    /** Writes next to the old file first, so a full disk or a crash never leaves half a file. */
    static void write(File f, String text) throws IOException {
        File fresh = new File(f.getPath() + ".new");
        try (FileOutputStream out = new FileOutputStream(fresh)) { out.write(text.getBytes(StandardCharsets.UTF_8)); out.getFD().sync(); }
        if (!fresh.renameTo(f)) throw new IOException("rename");
    }
}
