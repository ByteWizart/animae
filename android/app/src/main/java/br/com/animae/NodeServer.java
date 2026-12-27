package br.com.animae;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import android.system.Os;
import android.util.Log;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.SecureRandom;

/** Copia o projeto Node para o armazenamento do app e roda o servidor, uma única vez por processo. */
final class NodeServer {
    static final int PORT = 38917;
    static final String URL = "http://127.0.0.1:" + PORT;
    private static boolean started;

    static {
        System.loadLibrary("node");
        System.loadLibrary("animae");
    }

    private static native int startNode(String[] args);

    static String token(Context c) {
        SharedPreferences p = c.getSharedPreferences("animae", Context.MODE_PRIVATE);
        String t = p.getString("token", null);
        if (t == null) {
            byte[] b = new byte[24];
            new SecureRandom().nextBytes(b);
            StringBuilder s = new StringBuilder();
            for (byte x : b) s.append(String.format("%02x", x));
            t = s.toString();
            p.edit().putString("token", t).apply();
        }
        return t;
    }

    static synchronized void start(Context context) {
        if (started) return;
        started = true;
        final Context c = context.getApplicationContext();
        new Thread(null, () -> {
            try {
                File project = new File(c.getFilesDir(), "nodejs-project");
                // Recopia a cada abertura: é rápido e garante que uma atualização do app nunca rode arquivos velhos.
                delete(project);
                copy(c.getAssets(), "nodejs-project", project);
                Os.setenv("DATA_DIR", new File(c.getFilesDir(), "dados").getAbsolutePath(), true);
                Os.setenv("PORT", String.valueOf(PORT), true);
                Os.setenv("APP_TOKEN", token(c), true);
                Os.setenv("HOME", c.getFilesDir().getAbsolutePath(), true);
                Os.setenv("TMPDIR", c.getCacheDir().getAbsolutePath(), true);
                startNode(new String[]{"node", new File(project, "app/entry.js").getAbsolutePath()});
            } catch (Throwable e) {
                Log.e("Animae", "servidor parou", e);
            }
        }, "node", 8 * 1024 * 1024).start();
    }

    private static void delete(File f) {
        File[] children = f.listFiles();
        if (children != null) for (File x : children) delete(x);
        f.delete();
    }

    private static void copy(AssetManager assets, String from, File to) throws IOException {
        String[] children = assets.list(from);
        if (children != null && children.length > 0) {
            to.mkdirs();
            for (String name : children) copy(assets, from + "/" + name, new File(to, name));
            return;
        }
        try (InputStream in = assets.open(from); OutputStream out = new FileOutputStream(to)) {
            byte[] buf = new byte[65536];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
        }
    }
}
