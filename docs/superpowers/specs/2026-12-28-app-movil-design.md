# Duck Heist para celular: app instalable

Fecha: 28 de diciembre de 2026
Estado: pedido por el dueño ("apóyame realizando lo de APK, que tengamos opción de instalarlo en celular, la versión de móvil con el de las cartas"). Lo que no dijo cómo hacer lo decide quien construye y queda en la sección 6.

## 1. Qué se quiere

Me Debes Una ya se instala en el celular desde velcoregames.com. Duck Heist Móvil no. Se quiere lo mismo para los dos: un botón "Instalar en el celular" en la página y dentro del juego, con su APK para Android y su manera en iPhone.

No es meta: subirla a Play Store ni a App Store, ni cambiar el juego.

Sería un fracaso si alguien pierde su partida al instalarla, si se queda pegado en una versión vieja o si pide permisos que no usa.

## 2. Caminos

| Camino | Qué es | Costo |
|---|---|---|
| **Una app que abre el juego publicado** | Lo mismo que Me Debes Una: pesa menos de 1 MB y usa el Chrome del celular a pantalla completa | Necesita Chrome (u otro navegador compatible) |
| El juego completo dentro del APK | Sirve sin navegador | La partida queda aparte de la del navegador y cada cambio del juego pide descargar otro APK |
| Solo "Agregar a inicio" | No hay APK | Es lo que se pidió no tener |

**Elegido: la app que abre el juego publicado.** Comparte partida y cuenta con Chrome, siempre está al día y las dos apps se mantienen igual. Para que no dependa de la señal, el juego se guarda en el celular la primera vez y abre sin internet.

## 3. Cómo se usa

- **Página de Velcore Games:** en el celular, junto a "Jugar Duck Heist Móvil" sale "Instalar en el celular". Lleva a `/duck-heist-movil/?instalar`.
- **Pantalla para instalar.** Android: "Instalar" (la instalación del navegador, si la ofrece) y "Descargar el APK". iPhone: los tres pasos de Safari. Siempre hay "Jugar en el navegador".
- **En el juego:** Ajustes → Pantalla, renglón "Instalar en mi celular". Solo en Duck Heist Móvil, en un celular y si no está instalada.
- **Ya instalada:** abre acostada y sin barras del celular. No sale nada de instalar ni el interruptor de pantalla completa. El botón Atrás de Android pausa la partida o regresa una pantalla; en la guarida, cierra.
- **Sin internet:** abre con lo que ya tenías. Quien tiene cuenta entra directo a su copia y se guarda en la nube cuando vuelve la señal.
- **Versión nueva del juego:** llega sola al abrir con internet. Solo si cambia la app misma (icono, nombre) sale "Actualiza la app", una vez por visita y con "Más tarde".

## 4. Cómo se construye

- `movil/`: `app.json` (versión del APK), `publico/` (manifiesto, iconos, `sw.js`, `descargas/`), `android/` y `herramientas/iconos.mjs`. Mismo acomodo que `juegos/me-debes-una/`.
- `src/movil/`: `instalar.ts` (plataforma, si ya está instalada, versión publicada) e `Instalar.tsx` (la pantalla).
- `scripts/build-routes.mjs` copia `movil/publico/` a `dist/duck-heist-movil/`, agrega el manifiesto **solo** a esa ruta, escribe `version.json` y le pone a `sw.js` la lista de archivos de esa compilación.
- `sw.js`: la página siempre se pide a la red y la copia guardada es para cuando no hay; los archivos con huella salen de la copia. Solo manda en `/duck-heist-movil/`.
- Paquete `com.velcoregames.duckheist`, con su propia llave, fuera del repositorio. La huella se agrega a `public/.well-known/assetlinks.json` junto a la de Me Debes Una.

## 5. Cómo se sabe que quedó

1. El APK está firmado, es para Android 7 o más, no pide permisos nuevos y su huella es la de `assetlinks.json`.
2. La app abre `/duck-heist-movil/`, acostada, y no deja que otra dirección se meta.
3. La pantalla para instalar es correcta en Android con y sin oferta del navegador, en iPhone, en computadora y ya instalada.
4. Con la página abierta una vez, sin red se puede recargar y empezar un atraco, como invitado y con cuenta.
5. Al publicar una versión nueva, la siguiente visita con internet ya es la nueva.
6. Atrás pausa, regresa y cierra donde debe.
7. `/duck-heist`, `/me-debes-una/` y el resto del sitio salen iguales.

Desde aquí no se puede probar en un celular de verdad. Eso lo dice quien la instale.

## 6. Decisiones que el dueño puede cambiar

1. Se llama "Duck Heist", sin "Móvil", porque así se ve bajo el icono.
2. El icono es el pollito con su pañuelo.
3. Me Debes Una se queda como está: ya se instala.
4. Atrás solo cambia dentro de la app. En el navegador se comporta como siempre.
