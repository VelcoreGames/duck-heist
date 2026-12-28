package com.velcoregames.duckheist;

import android.net.Uri;
import android.view.WindowManager.LayoutParams;
import androidx.browser.trusted.TrustedWebActivityDisplayMode;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Abre Duck Heist Móvil, el que está publicado en velcoregames.com, a pantalla completa y le dice qué versión de la app es. */
public class Inicio extends LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        Uri juego = Uri.parse(getString(R.string.direccion)), pedida = super.getLaunchingUrl();
        // El juego compara este número con el del APK publicado para saber si debe pedir la actualización.
        return (esDelJuego(pedida, juego) ? pedida : juego).buildUpon().clearQuery().appendQueryParameter("app", String.valueOf(BuildConfig.VERSION_CODE)).build();
    }

    /** Sin barras del celular y usando también la orilla de la cámara; el juego ya deja libre esa parte. */
    @Override
    protected TrustedWebActivityDisplayMode getDisplayMode() {
        return new TrustedWebActivityDisplayMode.ImmersiveMode(true, LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES);
    }

    private static boolean esDelJuego(Uri u, Uri juego) {
        return "https".equals(u.getScheme()) && juego.getAuthority().equals(u.getAuthority()) && u.getPath() != null && (u.getPath() + "/").startsWith(juego.getPath());
    }
}
