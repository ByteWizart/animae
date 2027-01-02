package br.com.animae;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;

import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/** O que as páginas do app podem pedir ao celular (window.AnimaeNative). Só páginas do servidor local são carregadas. */
public class Bridge {
    private final MainActivity activity;
    private final Map<String, Uri> uris = new HashMap<>();
    private final Map<String, OutputStream> streams = new HashMap<>();

    Bridge(MainActivity activity) {
        this.activity = activity;
    }

    /** Tema escolhido nas páginas: pinta as abas e as barras do Android. */
    @JavascriptInterface
    public void colors(String csv, boolean light) {
        activity.applyColors(csv, light);
    }

    /** Vídeos vão para Filmes/Animae (aparecem na galeria); o resto para Downloads/Animae. */
    @JavascriptInterface
    public synchronized String beginFile(String name, String mime) {
        try {
            String type = mime.split(";")[0].trim().toLowerCase(Locale.ROOT);
            boolean video = type.startsWith("video/");
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name.replaceAll("[\\\\/:*?\"<>|]", "-"));
            v.put(MediaStore.MediaColumns.MIME_TYPE, type);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, (video ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_DOWNLOADS) + "/Animae");
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            Uri base = video ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI;
            Uri uri = activity.getContentResolver().insert(base, v);
            OutputStream out = activity.getContentResolver().openOutputStream(uri);
            String id = UUID.randomUUID().toString();
            uris.put(id, uri);
            streams.put(id, out);
            return id;
        } catch (Exception e) {
            return "";
        }
    }

    @JavascriptInterface
    public synchronized boolean writeChunk(String id, String base64) {
        try {
            streams.get(id).write(Base64.decode(base64, Base64.DEFAULT));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Fecha o arquivo e devolve o endereço dele, ou "" se falhou (o arquivo incompleto é apagado). */
    @JavascriptInterface
    public synchronized String endFile(String id, boolean ok) {
        Uri uri = uris.remove(id);
        OutputStream out = streams.remove(id);
        if (uri == null || out == null) return "";
        try {
            out.close();
            if (ok) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                activity.getContentResolver().update(uri, v, null, null);
                return uri.toString();
            }
        } catch (Exception e) {
            // cai na limpeza abaixo
        }
        delete(uri);
        return "";
    }

    /** Lê um pedaço de um vídeo salvo pelo app, em base64: "" no fim do arquivo, null se não deu para ler. */
    @JavascriptInterface
    public String readChunk(String uri, double offset, int length) {
        try (InputStream in = activity.getContentResolver().openInputStream(Uri.parse(uri))) {
            long left = (long) offset;
            while (left > 0) {
                long n = in.skip(left);
                if (n <= 0) return "";
                left -= n;
            }
            byte[] buf = new byte[length];
            int total = 0;
            for (int n; total < length && (n = in.read(buf, total, length - total)) > 0; ) total += n;
            return Base64.encodeToString(buf, 0, total, Base64.NO_WRAP);
        } catch (Exception e) {
            return null;
        }
    }

    @JavascriptInterface
    public void copy(String text) {
        activity.runOnUiThread(() -> ((ClipboardManager) activity.getSystemService(Context.CLIPBOARD_SERVICE))
                .setPrimaryClip(ClipData.newPlainText("Animaê", text)));
    }

    @JavascriptInterface
    public boolean share(String uri, String text) {
        Intent send = new Intent(Intent.ACTION_SEND)
                .setType("video/*")
                .putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
                .putExtra(Intent.EXTRA_TEXT, text)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(ClipData.newRawUri("video", Uri.parse(uri)));
        return start(Intent.createChooser(send, "Compartilhar vídeo"));
    }

    @JavascriptInterface
    public boolean open(String uri) {
        try {
            activity.getContentResolver().openAssetFileDescriptor(Uri.parse(uri), "r").close();
        } catch (Exception e) {
            return false;
        }
        return start(new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(uri), "video/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }

    @JavascriptInterface
    public void deleteFile(String uri) {
        delete(Uri.parse(uri));
    }

    @JavascriptInterface
    public void openCreate() {
        activity.runOnUiThread(activity::openCreate);
    }

    @JavascriptInterface
    public void setBusy(boolean busy) {
        activity.runOnUiThread(() -> activity.setBusy(busy));
    }

    private void delete(Uri uri) {
        try {
            activity.getContentResolver().delete(uri, null, null);
        } catch (Exception ignored) {
            // arquivo já apagado, ou criado por uma instalação anterior do app
        }
    }

    private boolean start(Intent intent) {
        try {
            activity.startActivity(intent);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
