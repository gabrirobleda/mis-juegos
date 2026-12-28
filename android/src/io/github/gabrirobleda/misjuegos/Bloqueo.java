package io.github.gabrirobleda.misjuegos;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.VpnService;
import android.os.Build;
import android.os.ParcelFileDescriptor;

/**
 * «Internet solo para esta app». Android manda a una VPN el tráfico de todas las apps menos las que se excluyan: aquí se excluye
 * esta y lo de las demás cae en un túnel que nadie lee, así que se quedan sin conexión. No sale nada hacia ningún servidor.
 */
public class Bloqueo extends VpnService {
    private static final String QUITAR = "quitar";
    private ParcelFileDescriptor tunel;

    static SharedPreferences ajustes(Context c) { return c.getSharedPreferences("ajustes", MODE_PRIVATE); }
    static boolean querido(Context c) { return ajustes(c).getBoolean("solo_esta", false); }
    static boolean permitido(Context c) { return prepare(c) == null; }

    /** Pone o quita el bloqueo según lo elegido. Si falta el permiso de Android no hace nada: nunca deja a medias. */
    static void aplicar(Context c) {
        Intent i = new Intent(c, Bloqueo.class);
        if (!querido(c)) { i.setAction(QUITAR); try { c.startService(i); } catch (IllegalStateException e) { /* en segundo plano y ya parado */ } return; }
        if (!permitido(c)) return;
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    @Override public int onStartCommand(Intent i, int marcas, int id) {
        if (i != null && QUITAR.equals(i.getAction())) { cerrar(); stopSelf(); return START_NOT_STICKY; }
        if (Build.VERSION.SDK_INT >= 26) { // al encender la tablet Android exige un aviso; se quita en cuanto está puesto
            NotificationManager n = getSystemService(NotificationManager.class);
            n.createNotificationChannel(new NotificationChannel("bloqueo", "Internet solo para esta app", NotificationManager.IMPORTANCE_MIN));
            startForeground(1, new Notification.Builder(this, "bloqueo").setSmallIcon(R.mipmap.icono).setContentTitle("Internet solo para Mis juegos").build());
        }
        if (querido(this)) abrir();
        if (Build.VERSION.SDK_INT >= 26) stopForeground(true); // desde aquí lo mantiene vivo el propio sistema, que está unido a la VPN
        if (tunel == null) { stopSelf(); return START_NOT_STICKY; }
        return START_STICKY;
    }

    private void abrir() {
        if (tunel != null) return;
        try {
            tunel = new Builder().setSession("Internet solo para Mis juegos")
                .addAddress("10.111.222.1", 32).addRoute("0.0.0.0", 0)
                .addAddress("fd00:6d6a::1", 128).addRoute("::", 0)
                .addDisallowedApplication(getPackageName()).establish();
        } catch (Exception e) { tunel = null; }
    }

    private void cerrar() {
        if (tunel == null) return;
        try { tunel.close(); } catch (java.io.IOException e) { /* ya estaba cerrado */ }
        tunel = null;
    }

    /** Alguien lo ha quitado desde los ajustes de Android: se respeta. */
    @Override public void onRevoke() { ajustes(this).edit().putBoolean("solo_esta", false).apply(); cerrar(); super.onRevoke(); }
    @Override public void onDestroy() { cerrar(); super.onDestroy(); }
}
