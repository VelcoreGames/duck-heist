# Trono Vacío

Fantasía oscura en primera persona y en pixel art. Caminas solo hacia un castillo, bloqueas justo cuando se cierra el aro, te pones o vendes lo que sueltan los monstruos y derribas a un rey caído. Son cinco caminos de 16 pasos. Si caes, pierdes el equipo y te quedas con el oro, que en la hoguera compra fuerza.

Se juega en [velcoregames.com/trono-vacio](https://velcoregames.com/trono-vacio/), en PC y celular, y en la app de Android.

## Carpetas

```
app.json          La versión: la misma en la PC y en la app
construir.mjs     Compila src/ y lo deja en dist/trono-vacio/
src/              El juego. No usa imágenes: todo se dibuja con código en un canvas
  js/reglas.js    Números y azar: monstruos, cartas, dones y mejoras. No toca la pantalla
  js/juego.js     El viaje, las peleas, las cartas y los menús
  js/pixel.js     El pincel: figuras con volumen, textura y orilla
  js/bichos.js    Los diez monstruos y los cinco reyes
  js/cosas.js     Armas, escudos, manos e iconos
  js/mundo.js, paisaje.js   Los cinco lugares
  js/marcos.js    Ventanas, botones y el nombre del juego
  js/aparato.js   Instalar, actualizar y el botón Atrás de Android
  js/nube.js      El avance en la cuenta de Velcore Games
  js/sonido.js    Sonidos hechos con código
publico/          Lo que se copia tal cual: iconos, manifiesto, sw.js y el APK en descargas/
android/          La app: abre la página a pantalla completa
herramientas/     Versión, iconos, cartel, videos y la letra
pruebas/          Reglas, aparatos, robots y pantallas
```

## Verlo y probarlo

```
node juegos/trono-vacio/construir.mjs
node --test juegos/trono-vacio/pruebas/reglas.test.mjs
export NODE_PATH=$(npm root -g)                          # con Playwright
node juegos/trono-vacio/pruebas/aparato.mjs              # cuenta, sin internet, versión, instalar y Atrás
node juegos/trono-vacio/pruebas/robot.mjs camino         # también: rey, trono
node juegos/trono-vacio/pruebas/pantallas.mjs <carpeta> 390 844 cel
node juegos/trono-vacio/pruebas/ritmo.mjs 4 4            # cuadros por segundo con el procesador 4 veces más lento, en el mundo 4
```

Si cambias un número en `reglas.js`, corre `pruebas/curva.mjs`: dice cuántos viajes tarda en caer cada rey.

## Sacar una versión

La PC y la app llevan siempre el mismo número. Con el SDK de Android y la llave de la app, que no está en el repositorio:

```
TRONO_LLAVE=/ruta/llave.properties node juegos/trono-vacio/herramientas/version.mjs 0.4.1
```

Sube el número, compila y firma la app, la deja en `publico/descargas/` y revisa que todo coincida. Después agrega lo nuevo a `novedades` en `sitio/juegos.mjs` y sube todo junto. Sin esa llave nadie que ya tenga la app podría actualizarla.

`llave.properties` lleva `archivo` (el .jks, junto a él), `alias` y `clave`.
