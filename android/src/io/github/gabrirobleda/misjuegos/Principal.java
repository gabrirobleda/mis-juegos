package io.github.gabrirobleda.misjuegos;

import android.app.Activity;
import android.content.Intent;
import android.net.VpnService;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Muestra la web de los juegos a pantalla completa. La web se guarda sola para funcionar sin internet y se actualiza sola. */
public class Principal extends Activity {
    private static final String WEB = "https://gabrirobleda.github.io/mis-juegos/";
    private static final long APAGAR_TRAS = 10 * 60 * 1000;

    private static final int PERMISO = 1;

    private WebView web;
    private final Handler reloj = new Handler(Looper.getMainLooper());
    private final Runnable dejarApagar = () -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    private final Runnable reintentar = () -> { if (web != null) web.loadUrl(WEB); };

    @Override protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        crearWeb();
    }

    /** Lo que la página puede pedir a la tablet. Solo lo ve nuestra web, porque la app no abre ninguna otra. */
    private final class Tablet {
        @JavascriptInterface public boolean soloEsta() { return Bloqueo.querido(Principal.this) && Bloqueo.permitido(Principal.this); }
        @JavascriptInterface public void ponerSoloEsta(boolean si) { runOnUiThread(() -> bloquear(si)); }
    }

    private void bloquear(boolean si) {
        Intent permiso = si ? VpnService.prepare(this) : null;
        if (permiso != null) { startActivityForResult(permiso, PERMISO); return; } // Android pregunta una sola vez
        Bloqueo.ajustes(this).edit().putBoolean("solo_esta", si).apply();
        Bloqueo.aplicar(this);
        if (web != null) web.evaluateJavascript("window.alCambiarTablet&&alCambiarTablet()", null);
    }

    @Override protected void onActivityResult(int que, int resultado, Intent datos) {
        if (que == PERMISO && resultado == RESULT_OK) bloquear(true);
    }

    private void crearWeb() {
        web = new WebView(this);
        web.setBackgroundColor(0xFFFBF4E4);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        // Sin pulsación larga: evita menús, vibraciones y un bloqueo conocido de WebView al arrastrar imágenes en Android 8.1
        web.setOnLongClickListener(v -> true);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100); // que el tamaño de letra del sistema no descoloque la cuadrícula
        web.addJavascriptInterface(new Tablet(), "Tablet");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith(WEB); // no sale nunca de los juegos
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                // Solo puede pasar la primera vez, antes de haberse guardado
                String t = "<meta name=viewport content='width=device-width'><body style='background:#FBF4E4;color:#1F2430;font:700 34px sans-serif;"
                    + "text-align:center;margin:25vh 8vw'>Conecta el wifi un momento.<br><br>Connectez le wifi un instant.</body>";
                v.loadDataWithBaseURL(null, t, "text/html", "utf-8", null);
                reloj.removeCallbacks(reintentar);
                reloj.postDelayed(reintentar, 5000);
            }
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // falta de memoria: se rehace en vez de cerrarse
                if (v == web) { web = null; v.destroy(); crearWeb(); }
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(WEB);
    }

    @Override public boolean dispatchTouchEvent(MotionEvent e) {
        if (e.getActionMasked() == MotionEvent.ACTION_DOWN) noApagar();
        return super.dispatchTouchEvent(e);
    }

    private void noApagar() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        reloj.removeCallbacks(dejarApagar);
        reloj.postDelayed(dejarApagar, APAGAR_TRAS);
    }

    @SuppressWarnings("deprecation")
    @Override public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /** «Atrás» vuelve al inicio de los juegos; en el inicio no hace nada, para que no se cierre sin querer. */
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
    }

    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); noApagar(); if (Bloqueo.querido(this)) Bloqueo.aplicar(this); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() {
        reloj.removeCallbacksAndMessages(null);
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
