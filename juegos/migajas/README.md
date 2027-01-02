# Migajas

Supervivencia y construcción vista desde arriba: alguien que hace pan, traicionado por Don Rancio, despierta en una isla, levanta su casa, conoce a la gente de los pueblos, se enamora, cruza el mar y va por lo suyo. De una a cuatro personas, en PC y celular. Vive en [/migajas](https://velcoregames.com/migajas/).

El diseño, con cada regla y cada número, está en [`docs/diseno.md`](docs/diseno.md).

```
src/motor/      Las reglas: el mar y sus islas, climas, pueblos, hambre, noche, recetas, changos, amores, jabalíes y Don Rancio. No sabe de pantalla ni de red
src/pinta/      El dibujo. Todo sale de código, punto por punto: no se descarga ninguna imagen
src/red/        Mapas entre amigos: quien abre el mapa manda y los demás lo siguen
src/nube/       Partidas en el aparato, con la cuenta de Velcore y con nombre y clave
src/partida/    Una partida en marcha: controles, indicadores y cuadros (mochila, construir, horno, trueque, cofre, carta)
src/menus/      Inicio, panaderos, mapas, amigos y ajustes
src/sonido/     Música y efectos
publico/        Lo que se publica tal cual: íconos, sonidos, sw.js y la app en descargas/
herramientas/   Hacen los íconos, los sonidos y las fotos y videos de la página
android/        La app, que abre el juego a pantalla completa
```

Desde la carpeta del juego:

```
../../node_modules/.bin/vite --port 5210                       # jugar mientras se programa: http://localhost:5210/migajas/
../../node_modules/.bin/tsc -p . --noEmit                      # revisa los tipos
node --test pruebas/*.test.ts                                  # reglas, historia, red y música
NODE_PATH=$(npm root -g) node pruebas/navegador.cjs http://localhost:5210/migajas/ [escena…]   # el juego de verdad, en PC y celular
```

Las escenas del navegador son `empieza`, `pan`, `muere`, `isla`, `viaje`, `mar_cel`, `mar_chico`, `semilla`, `enlace`, `iguales`, `celular`, `chico`, `depie`, `amigos`, `pueblo`, `pueblo_cel` y `nube`. La última guarda en la nube de verdad, siempre encima de la misma partida, «prueba mydjlu1v»: no la borres ni crees otras.

## Publicar una versión

La PC y la app llevan siempre el mismo número, de tres partes, y la app pide actualizarse.

1. Sube el número y compila la app de una vez: `MIGAJAS_LLAVE=/ruta/llave.properties node juegos/migajas/herramientas/version.mjs 0.3.4`. Cambia `app.json` y deja el APK firmado en `publico/descargas/`. **La llave no va en el repositorio.** Sin ella no se puede actualizar la app que la gente ya tiene.
2. Agrega la novedad en la ficha de `sitio/juegos.mjs`.

Si cambia el dibujo, corre `herramientas/iconos.mjs` y `herramientas/pagina.mjs` para que los íconos, las fotos y los videos enseñen el juego de hoy, y súbeles el número (`-v6`). Las de la página salen del mar de la semilla 1808, menos tres pueblos de otras semillas. Su carta y la gente de «otra partida» las saca el código del juego: `sitio/codigo/migajas-mar.js` y `migajas-gente.js` importan `src/motor/` y `src/pinta/`, así que si cambia el juego, cambian solas.
