package com.velcoregames.chiripa;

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
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class InicioTest {
    private static final String JUEGO = "https://velcoregames.com/chiripa/", APP = "app=" + BuildConfig.VERSION_CODE;

    private static String abre(String enlace) {
        Intent intent = enlace == null ? new Intent(Intent.ACTION_MAIN) : new Intent(Intent.ACTION_VIEW, Uri.parse(enlace));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); // como lo hace el lanzador de Android
        // Hay que cerrarla: con otra viva, la biblioteca cierra sin abrir nada la que llega sin enlace.
        ActivityController<Inicio> c = Robolectric.buildActivity(Inicio.class, intent).create();
        try { return c.get().getLaunchingUrl().toString(); } finally { c.destroy(); }
    }

    /** Si Android ofrece esta app para abrir un enlace, según el manifiesto. */
    private static boolean laOfrece(String enlace) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(enlace)).addCategory(Intent.CATEGORY_BROWSABLE).addCategory(Intent.CATEGORY_DEFAULT);
        return !RuntimeEnvironment.getApplication().getPackageManager().queryIntentActivities(intent, 0).isEmpty();
    }

    @Test public void desdeElIconoAbreElJuegoYDiceSuVersion() { assertEquals(JUEGO + "?" + APP, abre(null)); }
    @Test public void unEnlaceConservaElJuego() { assertEquals(JUEGO + "?juego=ajedrez&" + APP, abre(JUEGO + "?juego=ajedrez")); }
    @Test public void unEnlaceSinDiagonalTambien() { assertEquals(JUEGO + "?juego=ajedrez&" + APP, abre("https://velcoregames.com/chiripa?juego=ajedrez")); }
    @Test public void susEnlacesAbrenLaAppYLoDemasDelSitioNo() {
        for (String si : new String[] { JUEGO + "?juego=ajedrez", "https://velcoregames.com/chiripa?juego=ajedrez" }) assertTrue(si, laOfrece(si));
        for (String no : new String[] { "https://velcoregames.com/", "https://velcoregames.com/duck-heist", "https://malo.example/chiripa/" }) assertFalse(no, laOfrece(no));
    }
    /** Al abrir, la biblioteca prende o apaga esta pantalla. Si la app no la declara, Android 7.1 y más nuevos la cierran. */
    @Test public void declaraLaPantallaQueLaBibliotecaPrendeAlAbrir() throws Exception {
        PackageManager paquetes = RuntimeEnvironment.getApplication().getPackageManager();
        ComponentName pantalla = new ComponentName(RuntimeEnvironment.getApplication(), ManageDataLauncherActivity.class);
        ActivityInfo info = paquetes.getActivityInfo(pantalla, PackageManager.GET_META_DATA | PackageManager.MATCH_DISABLED_COMPONENTS);
        assertEquals(JUEGO, info.metaData.getString("android.support.customtabs.trusted.MANAGE_SPACE_URL"));
    }
    @Test public void seLlamaChiripa() {
        assertEquals("Chiripa", RuntimeEnvironment.getApplication().getApplicationInfo().loadLabel(RuntimeEnvironment.getApplication().getPackageManager()).toString());
    }
    @Test public void noSeDejaEnganarConLaVersion() { assertEquals(JUEGO + "?juego=ajedrez&" + APP, abre(JUEGO + "?app=999&juego=ajedrez")); }
    @Test public void unaDireccionAjenaAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://malo.example/chiripa/?juego=ajedrez")); }
    @Test public void otraPaginaDelSitioAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/duck-heist/")); }
    @Test public void unaCarpetaParecidaAbreElJuego() {
        assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/chiripa-falso/?juego=ajedrez"));
    }
}
