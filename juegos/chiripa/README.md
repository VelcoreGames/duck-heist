# Chiripa

46 juegos para uno, en [velcoregames.com/chiripa](https://velcoregames.com/chiripa/) y en app de Android: tableros y cartas contra la IA, solitarios, acertijos, palabras, y vista y maña. Todos llevan tres niveles. Está en español.

## Cómo está acomodado

```
juego.json     Nombre, dirección, lema e id de Android: de aquí los toman el juego, sus iconos y su manifiesto
app.json       La versión, una sola para la PC, el celular y la app de Android
src/reglas/    Las reglas y la IA de cada juego, sin pantalla: se prueban solas
src/juegos/    Lo que se ve y se toca de cada juego
src/pantallas/ El menú, la entrada de cada juego y el perfil, el reto del día y los logros
src/dibujos/   Los iconos de los juegos y la marca
src/datos/     Palabras y repartos que sí tienen salida
src/textos.ts  Nombre, reglas y opciones de cada juego, y los grupos del menú
publico/       Iconos, el archivo que guarda el juego para jugar sin internet y el APK
android/       La app de Android, que abre la página a pantalla completa
herramientas/  Iconos, fotos y mosaicos de la página, y la versión
pruebas/       Reglas, repartos, niveles y recorridos con navegador
```

- **Los niveles cambian el juego.** La IA de cada nivel le gana a la anterior (`pruebas/niveles.test.ts`), y en los solitarios y acertijos cambian las reglas. Si cambias una regla de un solitario, vuelve a buscar sus repartos: `pruebas/repartos.test.ts` falla si alguno se queda sin salida.
- **Las marcas van por juego y nivel** (`src/marcas.ts`). Con Google se guardan en la cuenta de Velcore Games, con `/cuenta.js`.
- **El reto del día** (`src/reto.ts`) sale de la fecha: tres juegos con el mismo azar para todos. Si cambias sus listas, cambian los retos de todos los días, así que quien no haya actualizado ve otros. La tabla de mejores usa `supabase/migrations/20270108_chiripa_retos.sql`; mientras no exista, no se enseña.
- **Los logros** (`src/logros.ts`) se calculan de las marcas y abren los estilos (`src/gustos.ts`, colores en `src/extras.css`). Las partidas guiadas están en `src/guia.ts`.
- **En cada aparato, solo lo suyo.** Las teclas salen en la PC; lo del celular y lo de la app, ahí (`src/lugar.ts`).
- **Nombres genéricos**, sin marcas registradas. Los sonidos se hacen en el código.

## Probar

```bash
npx vite --config juegos/chiripa/vite.config.ts            # verlo mientras se cambia
npx tsc -p juegos/chiripa --noEmit
node --test juegos/chiripa/pruebas/*.test.ts               # reglas, repartos y niveles (tarda unos minutos)
npx vite build --config juegos/chiripa/vite.config.ts
NODE_PATH=$(npm root -g) node juegos/chiripa/pruebas/cuenta.e2e.mjs
NODE_PATH=$(npm root -g) node juegos/chiripa/pruebas/todos.e2e.mjs
NODE_PATH=$(npm root -g) node juegos/chiripa/pruebas/extras.e2e.mjs
```

## Sacar una versión

1. Termina los cambios y sube la versión, con el SDK de Android y Gradle 8.14. Cambia `app.json`, compila la app, la prueba y deja solo el APK nuevo en `publico/descargas/`:

   ```bash
   CHIRIPA_LLAVE=/ruta/fuera/del/repo/llave.properties node juegos/chiripa/herramientas/version.mjs 1.1
   ```

2. Agrega la novedad en `sitio/juegos.mjs` y publica todo en el mismo commit.

Quien tenga la app anterior ve que hay que actualizar al abrirla, y quien tenga abierta la página ve que hay una versión nueva. `CHIRIPA_GRADLE` sirve para pasarle algo a Gradle.

La llave (`chiripa.jks` y `llave.properties`) **nunca va en este repositorio**, que es público. Sin ella nadie podría actualizar la app. Su huella está en `public/.well-known/assetlinks.json`.

Si cambian los juegos o sus dibujos, corre `herramientas/pagina.mjs`; si cambia la marca, `herramientas/iconos.mjs`; y para los videos de la página, `herramientas/videos.mjs`.
