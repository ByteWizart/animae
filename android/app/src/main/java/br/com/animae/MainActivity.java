package br.com.animae;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import java.net.HttpURLConnection;

/** Três abas (Criar, Meus vídeos, ADM), cada uma com o seu WebView para não perder o que está na tela. */
public class MainActivity extends Activity {
    private static final int PICK_FILE = 1;
    private static final String[] NAMES = {"Criar", "Meus vídeos", "ADM"};
    private static final String[] PATHS = {"/gerar", "/videos", "/adm"};

    private final Handler main = new Handler(Looper.getMainLooper());
    private final WebView[] views = new WebView[3];
    private final TextView[] tabs = new TextView[3];
    private final ImageView[] icons = new ImageView[3];
    private static final int[] ICONS = {R.drawable.tab_create, R.drawable.tab_videos, R.drawable.tab_admin};
    private View splash;
    private LinearLayout bar;
    /* cores escolhidas no tema do app: fundo, painel, texto, apagado, destaque, pílula */
    private int[] palette;
    private boolean lightTheme;
    private final boolean[] loaded = new boolean[3];
    private TextView status;
    private ValueCallback<Uri[]> fileCallback;
    private int current;
    private boolean ready, busy, destroyed;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        NodeServer.start(this);
        readPalette(getSharedPreferences("tema", MODE_PRIVATE).getString("cores", ""), getSharedPreferences("tema", MODE_PRIVATE).getBoolean("claro", false));
        CookieManager.getInstance().setCookie(NodeServer.URL, "appk=" + NodeServer.token(this) + "; Path=/; HttpOnly; SameSite=Strict");

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        FrameLayout content = new FrameLayout(this);
        Bridge bridge = new Bridge(this);
        for (int i = 0; i < 3; i++) {
            views[i] = createWebView(bridge);
            views[i].setVisibility(i == 0 ? View.VISIBLE : View.GONE);
            content.addView(views[i]);
        }
        LinearLayout loading = new LinearLayout(this);
        loading.setOrientation(LinearLayout.VERTICAL);
        loading.setGravity(Gravity.CENTER);
        loading.setBackgroundColor(getColor(R.color.background));
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.icon);
        loading.addView(logo, new LinearLayout.LayoutParams(dp(96), dp(96)));
        status = new TextView(this);
        status.setText("Ligando o Animaê…");
        status.setGravity(Gravity.CENTER);
        status.setTextSize(16);
        status.setTextColor(getColor(R.color.muted));
        status.setPadding(dp(24), dp(20), dp(24), dp(12));
        loading.addView(status);
        loading.addView(new ProgressBar(this));
        splash = loading;
        content.addView(splash);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));

        bar = new LinearLayout(this);
        bar.setBackgroundColor(getColor(R.color.surface));
        bar.setPadding(0, dp(8), 0, dp(8));
        for (int i = 0; i < 3; i++) {
            final int index = i;
            LinearLayout item = new LinearLayout(this);
            item.setOrientation(LinearLayout.VERTICAL);
            item.setGravity(Gravity.CENTER_HORIZONTAL);
            item.setContentDescription(NAMES[i]);
            icons[i] = new ImageView(this);
            icons[i].setImageResource(ICONS[i]);
            icons[i].setPadding(dp(20), dp(4), dp(20), dp(4));
            item.addView(icons[i], new LinearLayout.LayoutParams(dp(64), dp(32)));
            tabs[i] = new TextView(this);
            tabs[i].setText(NAMES[i]);
            tabs[i].setTextSize(12);
            tabs[i].setGravity(Gravity.CENTER);
            tabs[i].setPadding(0, dp(4), 0, 0);
            item.addView(tabs[i]);
            item.setOnClickListener(v -> select(index));
            bar.addView(item, new LinearLayout.LayoutParams(0, -2, 1));
        }
        root.addView(bar);
        setContentView(root);
        paintTabs();
        paintWindow();
        waitForServer();
    }

    @SuppressLint("SetJavaScriptEnabled")
    private WebView createWebView(Bridge bridge) {
        WebView w = new WebView(this);
        w.setBackgroundColor(getColor(R.color.background));
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        w.addJavascriptInterface(bridge, "AnimaeNative");
        w.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("127.0.0.1".equals(u.getHost()) && u.getPort() == NodeServer.PORT) return false;
                // links externos (ex.: criar chave de IA) abrem no navegador, sem acesso à ponte do app
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) {
                    Toast.makeText(MainActivity.this, "Não consegui abrir o link.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
        });
        // o WebChromeClient também mostra as janelas de confirm() e prompt() das páginas
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try {
                    startActivityForResult(pick, PICK_FILE);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });
        return w;
    }

    private void waitForServer() {
        new Thread(() -> {
            for (int i = 0; i < 240 && !destroyed; i++) {
                try {
                    HttpURLConnection c = (HttpURLConnection) new java.net.URL(NodeServer.URL + "/api/session").openConnection();
                    c.setRequestProperty("Cookie", "appk=" + NodeServer.token(this));
                    c.setConnectTimeout(1000);
                    c.setReadTimeout(2000);
                    int code = c.getResponseCode();
                    c.disconnect();
                    if (code == 200) {
                        main.post(() -> {
                            ready = true;
                            splash.setVisibility(View.GONE);
                            show(current);
                        });
                        return;
                    }
                } catch (Exception ignored) {
                    // ainda ligando
                }
                try {
                    Thread.sleep(500);
                } catch (InterruptedException e) {
                    return;
                }
            }
            main.post(() -> status.setText("O servidor não ligou. Feche o app e abra de novo."));
        }).start();
    }

    private void select(int index) {
        if (busy && index != current) {
            Toast.makeText(this, "Aguarde o vídeo terminar de gravar.", Toast.LENGTH_SHORT).show();
            return;
        }
        current = index;
        paintTabs();
        if (ready) show(index);
    }

    private void show(int index) {
        for (int i = 0; i < 3; i++) views[i].setVisibility(i == index ? View.VISIBLE : View.GONE);
        if (!loaded[index]) {
            loaded[index] = true;
            views[index].loadUrl(NodeServer.URL + PATHS[index]);
        } else if (index == 1) {
            views[index].evaluateJavascript("window.reloadVideos && reloadVideos()", null);
        } else if (index == 0) {
            views[index].evaluateJavascript("window.reabrir && reabrir()", null);
        }
    }

    /* "Abrir de novo" em Meus vídeos volta para a aba Criar. */
    void openCreate() {
        select(0);
    }

    private boolean readPalette(String csv, boolean light) {
        try {
            String[] parts = csv.split(",");
            if (parts.length != 6) return false;
            int[] p = new int[6];
            for (int i = 0; i < 6; i++) p[i] = Color.parseColor(parts[i].trim());
            palette = p;
            lightTheme = light;
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private int color(int index, int fallback) {
        return palette != null ? palette[index] : getColor(fallback);
    }

    /* Chamado pela página quando o tema muda. */
    void applyColors(String csv, boolean light) {
        main.post(() -> {
            if (destroyed || !readPalette(csv, light)) return;
            getSharedPreferences("tema", MODE_PRIVATE).edit().putString("cores", csv).putBoolean("claro", light).apply();
            paintTabs();
            paintWindow();
        });
    }

    private void paintWindow() {
        if (palette == null) return;
        bar.setBackgroundColor(palette[1]);
        getWindow().getDecorView().setBackgroundColor(palette[0]);
        for (WebView w : views) w.setBackgroundColor(palette[0]);
        getWindow().setStatusBarColor(palette[0]);
        getWindow().setNavigationBarColor(palette[1]);
        int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(lightTheme ? decor.getSystemUiVisibility() | flags : decor.getSystemUiVisibility() & ~flags);
    }

    private void paintTabs() {
        for (int i = 0; i < 3; i++) {
            boolean on = i == current;
            tabs[i].setTextColor(on ? color(2, R.color.text) : color(3, R.color.muted));
            tabs[i].setTypeface(null, on ? Typeface.BOLD : Typeface.NORMAL);
            icons[i].setColorFilter(on ? color(4, R.color.accent) : color(3, R.color.muted));
            GradientDrawable pill = new GradientDrawable();
            pill.setCornerRadius(dp(16));
            pill.setColor(on ? color(5, R.color.pill) : Color.TRANSPARENT);
            icons[i].setBackground(pill);
        }
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density);
    }

    void setBusy(boolean value) {
        busy = value;
        if (value) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request != PICK_FILE || fileCallback == null) return;
        Uri[] uris = null;
        if (result == RESULT_OK && data != null) {
            android.content.ClipData many = data.getClipData();
            if (many != null && many.getItemCount() > 0) {
                uris = new Uri[many.getItemCount()];
                for (int i = 0; i < uris.length; i++) uris[i] = many.getItemAt(i).getUri();
            } else if (data.getData() != null) uris = new Uri[]{data.getData()};
        }
        fileCallback.onReceiveValue(uris);
        fileCallback = null;
    }

    @Override
    public void onBackPressed() {
        if (views[current].canGoBack()) views[current].goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onDestroy() {
        destroyed = true;
        for (WebView w : views) w.destroy();
        super.onDestroy();
    }
}
