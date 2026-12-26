package com.velcoregames.medebesuna;

import static org.junit.Assert.assertEquals;

import android.content.Intent;
import android.net.Uri;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class InicioTest {
    private static final String JUEGO = "https://velcoregames.com/me-debes-una/", APP = "app=" + BuildConfig.VERSION_CODE;

    private static String abre(String enlace) {
        Intent intent = enlace == null ? new Intent(Intent.ACTION_MAIN) : new Intent(Intent.ACTION_VIEW, Uri.parse(enlace));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); // como lo hace el lanzador de Android
        return Robolectric.buildActivity(Inicio.class, intent).create().get().getLaunchingUrl().toString();
    }

    @Test public void desdeElIconoAbreElJuegoYDiceSuVersion() { assertEquals(JUEGO + "?" + APP, abre(null)); }
    @Test public void unaInvitacionConservaLaSala() { assertEquals(JUEGO + "?sala=TACO7&" + APP, abre(JUEGO + "?sala=TACO7")); }
    @Test public void unaInvitacionSinDiagonalTambien() { assertEquals("https://velcoregames.com/me-debes-una?sala=TACO7&" + APP, abre("https://velcoregames.com/me-debes-una?sala=TACO7")); }
    @Test public void noSeDejaEnganarConLaVersion() { assertEquals(JUEGO + "?sala=TACO7&" + APP, abre(JUEGO + "?app=999&sala=TACO7")); }
    @Test public void unaDireccionAjenaAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://malo.example/me-debes-una/?sala=TACO7")); }
    @Test public void otraPaginaDelSitioAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/duck-heist/")); }
    @Test public void unaCarpetaParecidaAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/me-debes-una-falsa/")); }
}
