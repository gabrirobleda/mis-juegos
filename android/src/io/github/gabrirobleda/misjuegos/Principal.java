package io.github.gabrirobleda.misjuegos;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.hardware.display.DisplayManager;
import android.net.Uri;
import android.net.VpnService;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.MotionEvent;
import android.view.Surface;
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

    private static final int PERMISO = 1, INSTALAR = 2;
    static Principal viva;

    private WebView web;
    private final Handler reloj = new Handler(Looper.getMainLooper());
    private final Runnable dejarApagar = () -> getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    private final Runnable reintentar = () -> { if (web != null) web.loadUrl(WEB); };

    @Override protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        viva = this;
        crearWeb();
        escucharTeclas();
        ((DisplayManager) getSystemService(DISPLAY_SERVICE)).registerDisplayListener(giro, reloj);
    }

    /**
     * La app va siempre al revés, para que los botones de la tablet queden arriba. Se pide en el manifiesto, pero Android
     * no hace caso si el giro automático está quitado: entonces se le da la vuelta aquí.
     */
    @SuppressWarnings("deprecation")
    private void darLaVuelta() {
        if (web != null) web.setRotation(getWindowManager().getDefaultDisplay().getRotation() == Surface.ROTATION_0 ? 180 : 0);
    }
    private final DisplayManager.DisplayListener giro = new DisplayManager.DisplayListener() {
        @Override public void onDisplayAdded(int id) { }
        @Override public void onDisplayRemoved(int id) { }
        @Override public void onDisplayChanged(int id) { darLaVuelta(); }
    };

    /** Lo que la página puede pedir a la tablet. Solo lo ve nuestra web, porque la app no abre ninguna otra. */
    private final class Tablet {
        @JavascriptInterface public boolean soloEsta() { return Bloqueo.querido(Principal.this) && Bloqueo.permitido(Principal.this); }
        @JavascriptInterface public void ponerSoloEsta(boolean si) { runOnUiThread(() -> bloquear(si)); }
        @JavascriptInterface public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return ""; }
        }
        @JavascriptInterface public void actualizar() { runOnUiThread(Principal.this::actualizar); }
    }

    private boolean puedeInstalar() { return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }
    private void actualizar() {
        if (puedeInstalar()) { Actualizar.empezar(this); return; }
        // Android pide este permiso una sola vez
        startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())), INSTALAR);
    }
    /** Lo que se lee en el botón de actualizar; vacío, el texto de siempre. */
    void contar(String estado) {
        if (web != null) web.evaluateJavascript("window.alActualizar&&alActualizar(" + org.json.JSONObject.quote(estado) + ")", null);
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
        if (que == INSTALAR && puedeInstalar()) Actualizar.empezar(this);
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
        darLaVuelta();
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
        reloj.removeCallbacks(cerrarBarra);
        if (!foco) cerrarBarra.run();
        if (foco) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /**
     * La barra de notificaciones no se puede quitar, pero al abrirse tapa la app sin pararla: mientras pase eso, se cierra.
     * Solo cierra la barra; el menú de apagar la tablet sigue funcionando.
     */
    private final Runnable cerrarBarra = new Runnable() {
        @android.annotation.SuppressLint("WrongConstant")
        @Override public void run() {
            if (!delante || hasWindowFocus()) return;
            try {
                Object barra = getSystemService("statusbar");
                barra.getClass().getMethod("collapsePanels").invoke(barra);
            } catch (ReflectiveOperationException | RuntimeException e) { return; } // esta tablet no lo permite
            reloj.postDelayed(this, 100);
        }
    };

    /** Los botones táctiles de la tablet se tocan sin querer al sujetarla. «Atrás» no hace nada: para salir de un juego está «Salir». */
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { }

    /** «Recientes» no se puede anular, pero Android avisa de que se ha tocado: la app vuelve delante enseguida. El de inicio, que es de apretar, sí sale. */
    private boolean delante; private long tapada; private int intentos;
    private final BroadcastReceiver teclas = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            String que = i.getStringExtra("reason");
            if ("homekey".equals(que)) { intentos = 0; reloj.removeCallbacks(volver); }
            else if ("recentapps".equals(que) && (delante || SystemClock.elapsedRealtime() - tapada < 2000)) {
                intentos = 15; reloj.removeCallbacks(volver); reloj.post(volver);
            }
        }
    };
    /** Durante tres segundos, si no está delante, vuelve: la lista de recientes tarda en abrirse y a veces se abre después. */
    private final Runnable volver = new Runnable() {
        @Override public void run() {
            if (intentos-- <= 0) return;
            if (!delante) startActivity(new Intent(Principal.this, Principal.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION));
            if (!delante) ((ActivityManager) getSystemService(ACTIVITY_SERVICE)).moveTaskToFront(getTaskId(), 0);
            reloj.postDelayed(this, 200);
        }
    };
    @SuppressWarnings("deprecation")
    private void escucharTeclas() {
        IntentFilter f = new IntentFilter(Intent.ACTION_CLOSE_SYSTEM_DIALOGS);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(teclas, f, RECEIVER_NOT_EXPORTED); else registerReceiver(teclas, f);
    }

    @Override protected void onResume() { super.onResume(); delante = true; darLaVuelta(); if (web != null) web.onResume(); noApagar(); if (Bloqueo.querido(this)) Bloqueo.aplicar(this); }
    @Override protected void onPause() { delante = false; reloj.removeCallbacks(cerrarBarra); tapada = SystemClock.elapsedRealtime(); if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() {
        if (viva == this) viva = null;
        unregisterReceiver(teclas);
        ((DisplayManager) getSystemService(DISPLAY_SERVICE)).unregisterDisplayListener(giro);
        reloj.removeCallbacksAndMessages(null);
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
