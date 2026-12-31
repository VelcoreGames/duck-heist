package com.velcoregames.medebesuna;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import com.google.androidbrowserhelper.trusted.DelegationService;
import com.google.androidbrowserhelper.trusted.NotificationPermissionRequestActivity;
import java.util.Arrays;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;

/** Lo que Chrome busca en la app para entregarle los avisos. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class AvisosTest {
    private final Context app = RuntimeEnvironment.getApplication();
    private final PackageManager paquetes = app.getPackageManager();

    @Test public void chromeEncuentraElServicio() {
        Intent buscado = new Intent("android.support.customtabs.trusted.TRUSTED_WEB_ACTIVITY_SERVICE").setPackage(app.getPackageName());
        ResolveInfo r = paquetes.resolveService(buscado, 0);
        assertNotNull(r);
        assertEquals(DelegationService.class.getName(), r.serviceInfo.name);
        assertTrue(r.serviceInfo.exported);
    }
    @Test public void elAvisoLlevaElIconoDelJuego() throws Exception {
        int icono = paquetes.getServiceInfo(new ComponentName(app, DelegationService.class), PackageManager.GET_META_DATA).metaData.getInt("android.support.customtabs.trusted.SMALL_ICON");
        assertEquals(R.drawable.ic_aviso, icono);
        assertEquals(icono, Robolectric.buildService(DelegationService.class).create().get().onGetSmallIconId());
    }
    @Test public void puedePedirPermiso() throws Exception {
        assertTrue(Arrays.asList(paquetes.getPackageInfo(app.getPackageName(), PackageManager.GET_PERMISSIONS).requestedPermissions).contains(Manifest.permission.POST_NOTIFICATIONS));
        assertFalse(paquetes.getActivityInfo(new ComponentName(app, NotificationPermissionRequestActivity.class), 0).exported);
    }
}
