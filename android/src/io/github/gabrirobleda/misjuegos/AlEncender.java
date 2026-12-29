package io.github.gabrirobleda.misjuegos;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Al encender la tablet, o al actualizar la app, vuelve a poner el bloqueo si estaba elegido. */
public class AlEncender extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (Bloqueo.querido(c)) Bloqueo.aplicar(c);
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) Actualizar.reabrir(c);
    }
}
