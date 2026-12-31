package com.velcoregames.duckheist;

import static org.junit.Assert.assertEquals;

import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.view.WindowManager.LayoutParams;
import androidx.browser.trusted.TrustedWebActivityDisplayMode.ImmersiveMode;
import com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity;
import java.util.function.Function;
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
    private static final String JUEGO = "https://velcoregames.com/duck-heist-movil/", APP = "app=" + BuildConfig.VERSION_CODE;

    /** Abre la app como lo hace Android, le pregunta algo y la cierra: si queda abierta, la siguiente prueba solo la traería al frente. */
    private static <T> T enLaApp(String enlace, Function<Inicio, T> pregunta) {
        Intent intent = enlace == null ? new Intent(Intent.ACTION_MAIN) : new Intent(Intent.ACTION_VIEW, Uri.parse(enlace));
        ActivityController<Inicio> app = Robolectric.buildActivity(Inicio.class, intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)).create();
        T respuesta = pregunta.apply(app.get());
        app.destroy();
        return respuesta;
    }
    private static String abre(String enlace) { return enLaApp(enlace, a -> a.getLaunchingUrl().toString()); }

    @Test public void desdeElIconoAbreElJuegoYDiceSuVersion() { assertEquals(JUEGO + "?" + APP, abre(null)); }
    @Test public void unEnlaceDelJuegoTambien() { assertEquals("https://velcoregames.com/duck-heist-movil?" + APP, abre("https://velcoregames.com/duck-heist-movil")); }
    @Test public void elEnlaceDeInstalarAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre(JUEGO + "?instalar")); }
    @Test public void noSeDejaEnganarConLaVersion() { assertEquals(JUEGO + "?" + APP, abre(JUEGO + "?app=999")); }
    @Test public void unaDireccionAjenaAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://malo.example/duck-heist-movil/")); }
    @Test public void otraPaginaDelSitioAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/duck-heist/")); }
    @Test public void unaCarpetaParecidaAbreElJuego() { assertEquals(JUEGO + "?" + APP, abre("https://velcoregames.com/duck-heist-movil-falsa/")); }
    /** Al abrir, la biblioteca prende o apaga esta pantalla. Si la app no la declara, Android 7.1 y más nuevos la cierran. */
    @Test public void declaraLaPantallaQueLaBibliotecaPrendeAlAbrir() throws Exception {
        PackageManager paquetes = RuntimeEnvironment.getApplication().getPackageManager();
        ComponentName pantalla = new ComponentName(RuntimeEnvironment.getApplication(), ManageDataLauncherActivity.class);
        ActivityInfo info = paquetes.getActivityInfo(pantalla, PackageManager.GET_META_DATA | PackageManager.MATCH_DISABLED_COMPONENTS);
        assertEquals(JUEGO, info.metaData.getString("android.support.customtabs.trusted.MANAGE_SPACE_URL"));
    }
    @Test public void ocupaTodaLaPantallaTambienJuntoALaCamara() {
        ImmersiveMode modo = (ImmersiveMode) enLaApp(null, Inicio::getDisplayMode);
        assertEquals(LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES, modo.layoutInDisplayCutoutMode());
    }
}
