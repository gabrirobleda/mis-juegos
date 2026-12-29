package io.github.gabrirobleda.misjuegos;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Baja la última versión publicada y se la da a Android para que la instale encima; Android pide confirmarlo.
 * Solo puede instalarse una con la misma firma que esta: si el archivo fuera otro, Android lo rechaza.
 */
public class Actualizar extends BroadcastReceiver {
    private static final String APK = "https://github.com/gabrirobleda/mis-juegos/releases/latest/download/mis-juegos.apk";
    private static final String REABRIR = "reabrir";
    private static boolean bajando;

    /** Se llama siempre desde el hilo de la pantalla. */
    static void empezar(Principal p) {
        if (bajando) return;
        bajando = true;
        p.contar("Descargando…");
        new Thread(() -> {
            boolean bien = false;
            try { bajar(p); bien = true; } catch (IOException | RuntimeException e) { android.util.Log.w("MisJuegos", "actualizar", e); }
            final boolean listo = bien;
            p.runOnUiThread(() -> { bajando = false; p.contar(listo ? "" : "No se ha podido. Repetir"); });
        }).start();
    }

    private static void bajar(Context c) throws IOException {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo s : pi.getMySessions()) try { pi.abandonSession(s.getSessionId()); } catch (RuntimeException e) { /* ya no estaba */ }
        HttpURLConnection h = (HttpURLConnection) new URL(APK).openConnection();
        h.setConnectTimeout(20000); h.setReadTimeout(20000); h.setUseCaches(false);
        try {
            if (h.getResponseCode() != 200) throw new IOException("respuesta " + h.getResponseCode());
            long largo = h.getContentLength(), van = 0;
            PackageInstaller.SessionParams q = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            q.setAppPackageName(c.getPackageName());
            int id = pi.createSession(q);
            try (PackageInstaller.Session s = pi.openSession(id)) {
                try (InputStream de = h.getInputStream(); OutputStream a = s.openWrite("app", 0, largo)) {
                    byte[] b = new byte[16384];
                    for (int n; (n = de.read(b)) > 0; van += n) a.write(b, 0, n);
                    s.fsync(a);
                }
                if (largo > 0 && van != largo) throw new IOException("descarga cortada");
                int marcas = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0); // Android añade ahí el resultado
                s.commit(PendingIntent.getBroadcast(c, id, new Intent(c, Actualizar.class), marcas).getIntentSender());
            } catch (IOException | RuntimeException e) {
                try { pi.abandonSession(id); } catch (RuntimeException f) { /* ya no estaba */ }
                throw e;
            }
        } finally { h.disconnect(); }
    }

    /** Lo que responde Android: que hay que confirmar, o que no se ha instalado. Si se instala, esta app se cierra. */
    @SuppressWarnings("deprecation")
    @Override public void onReceive(Context c, Intent i) {
        int r = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (r == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirmar = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirmar == null) return;
            Bloqueo.ajustes(c).edit().putBoolean(REABRIR, true).commit();
            c.startActivity(confirmar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } else if (r != PackageInstaller.STATUS_SUCCESS) {
            Bloqueo.ajustes(c).edit().remove(REABRIR).apply();
            if (Principal.viva != null) Principal.viva.contar(r == PackageInstaller.STATUS_FAILURE_ABORTED ? "" : "No se ha podido. Repetir");
        }
    }

    /** Recién actualizada, se vuelve a abrir sola (en Android 10 o más nuevo el sistema no lo permite y hay que abrirla). */
    static void reabrir(Context c) {
        if (!Bloqueo.ajustes(c).getBoolean(REABRIR, false)) return;
        Bloqueo.ajustes(c).edit().remove(REABRIR).apply();
        c.startActivity(new Intent(c, Principal.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
}
