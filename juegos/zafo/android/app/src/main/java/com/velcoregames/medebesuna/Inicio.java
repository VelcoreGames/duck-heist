package com.velcoregames.medebesuna;

import android.net.Uri;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Abre el juego publicado en velcoregames.com a pantalla completa y le dice qué versión de la app es. */
public class Inicio extends LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        Uri juego = Uri.parse(getString(R.string.direccion)), pedida = super.getLaunchingUrl();
        Uri.Builder direccion = juego.buildUpon();
        if (esDelJuego(pedida, juego) || esDelJuego(pedida, Uri.parse(getString(R.string.direccion_de_antes)))) {
            for (String dato : pedida.getQueryParameterNames()) {
                if (!dato.equals("app")) direccion.appendQueryParameter(dato, pedida.getQueryParameter(dato));
            }
        }
        // El juego compara este número con el del APK publicado para saber si debe pedir la actualización.
        return direccion.appendQueryParameter("app", String.valueOf(BuildConfig.VERSION_CODE)).build();
    }

    private static boolean esDelJuego(Uri u, Uri juego) {
        return "https".equals(u.getScheme()) && juego.getAuthority().equals(u.getAuthority()) && u.getPath() != null && (u.getPath() + "/").startsWith(juego.getPath());
    }
}
