package com.velcoregames.medebesuna;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.content.ComponentName;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.Intent;
import android.net.Uri;
import com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class InicioTest {
    private static final String JUEGO = "https://velcoregames.com/zafo/", ANTES = "https://velcoregames.com/me-debes-una/", APP = "app=" + BuildConfig.VERSION_CODE;

    private static String abre(String enlace) {
        Intent intent = enlace == null ? new Intent(Intent.ACTION_MAIN) : new Intent(Intent.ACTION_VIEW, Uri.parse(enlace));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); // como lo hace el lanzador de Android
        return Robolectric.buildActivity(Inicio.class, intent).create().get().getLaunchingUrl().toString();
    }

    /** Si Android ofrece esta app para abrir un enlace, según el manifiesto. */
    private static boolean laOfrece(String enlace) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(enlace)).addCategory(Intent.CATEGORY_BROWSABLE).addCategory(Intent.CATEGORY_DEFAULT);
        return !RuntimeEnvironment.getApplication().getPackageManager().queryIntentActivities(intent, 0).isEmpty();
    }

    @Test public void desdeElIconoAbreElJuegoYDiceSuVersion() { assertEquals(JUEGO + "?" + APP, abre(null)); }
    @Test public void unaInvitacionConservaLaSala() { assertEquals(JUEGO + "?sala=TACO7&" + APP, abre(JUEGO + "?sala=TACO7")); }
    @Test public void unaInvitacionSinDiagonalTambien() { assertEquals(JUEGO + "?sala=TACO7&" + APP, abre("https://velcoregames.com/zafo?sala=TACO7")); }
    @Test public void unaInvitacionDeAntesAbreLaMismaSala() {
        assertEquals(JUEGO + "?sala=TACO7&" + APP, abre(ANTES + "?sala=TACO7"));
        assertEquals(JUEGO + "?sala=TACO7&" + APP, abre("https://velcoregames.com/me-debes-una?sala=TACO7"));
    }
    @Test public void lasInvitacionesAbrenLaAppYLoDemasDelSitioNo() {
        for (String si : new String[] { JUEGO + "?sala=TACO7", "https://velcoregames.com/zafo?sala=TACO7", ANTES + "?sala=TACO7" }) assertTrue(si, laOfrece(si));
        for (String no : new String[] { "https://velcoregames.com/", "https://velcoregames.com/duck-heist", "https://malo.example/zafo/" }) assertFalse(no, laOfrece(no));
    }
    /** Al abrir, la biblioteca prende o apaga esta pantalla. Si la app no la declara, Android 7.1 y más nuevos la cierran. */
    @Test public void declaraLaPantallaQueLaBibliotecaPrendeAlAbrir() throws Exception {
        PackageManager paquetes = RuntimeEnvironment.getApplication().getPackageManager();
        ComponentName pantalla = new ComponentName(RuntimeEnvironment.getApplication(), ManageDataLauncherActivity.class);
        ActivityInfo info = paquetes.getActivityInfo(pantalla, PackageManager.GET_META_DATA | PackageManager.MATCH_DISABLED_COMPONENTS);
        assertEquals(JUEGO, info.metaData.getString("android.support.customtabs.trusted.MANAGE_SPACE_URL"));
    }
    @Test public void seLlamaZafo() {
        assertEquals("Zafo", RuntimeEnvironment.getApplication().getApplicationInfo().loadLabel(RuntimeEnvironment.getApplication().getPackageManager()).toString());
    }
    @Test public void noSeDejaEnganarConLaVersion() { assertEquals(JUEGO + "?sala=TACO7&" + APP, abre(JUEGO + "?app=999&sala=TACO7")); }
    @Test public void unaDireccionAjenaAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://malo.example/zafo/?sala=TACO7")); }
    @Test public void otraPaginaDelSitioAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/duck-heist/")); }
    @Test public void unaCarpetaParecidaAbreElJuego() {
        assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/zafo-falso/?sala=TACO7"));
        assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/me-debes-una-falsa/?sala=TACO7"));
    }
}
