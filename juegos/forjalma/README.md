# Forjalma: Crónicas del Acero Vivo

RPG 2D de pixel art en el que lo que capturas, entrenas y evolucionas no son criaturas, sino **armas vivientes**. Combates por turnos de guerrero contra guerrero, con una arma o con una en cada mano, un mundo que se abre poco a poco y diez orbes que recuperar. Está en `velcoregames.com/forjalma`.

![Título del juego](publico/enlace-v2.jpg)

- 12 familias de armas × 10 elementos, con 3 etapas de evolución y 5 ramas que dan doble elemento.
- **Combate:** cada guerrero tiene una vida y un turno; las armas que empuña dan sus técnicas y sus debilidades. A ti se te ve de espaldas, atacando al frente.
  - *Una arma:* golpes +20%, defensa +12%, mejor guardia y las debilidades de un solo elemento. A cambio, solo cuatro técnicas.
  - *Dos armas:* ocho técnicas y estilo según las familias, pero se suman las debilidades y los barridos pegan +25%. Del mismo elemento hacen **resonancia** (+20% en ese elemento); distintas hacen **sinergia** (+25% al alternar manos).
  - *Arma de Dos Almas:* la cuarta forma. Dos armas del mismo tipo, en su forma final y de distinto elemento, se funden en una con **Zaahita** (se descubre al vencer a Dos Caras, en la Costa; después la venden y cae como botín desde el nivel 20). Tiene los dos elementos, mejores números y su combinado usa ambos, pero siempre se empuña sola. Reglas en `03-armas.js` (`fusiona`, `empunadas`), números en `ALMAS` y pantallas en `22-fusion.js`.
  - *Ímpetu:* se junta al golpear o cubrirse. Con tres se desata el ataque combinado: 55 nombres, uno por cada pareja de elementos, y un golpe maestro por familia para quien pelea con una.
  - Los números están en `04-combate-motor.js` (`UNA`, `DOS`, `FUSION`, `HUELLA`); `pruebas/motor.js` falla si una manera de pelear gana mucho más que las otras.
  - *A tiempo:* en cada golpe un aro se cierra. Presionar justo al cerrarse pega hasta 15% más y, al recibir, quita hasta 25% menos (`TINO`, `ARO`). Fallar no castiga, y en Opciones se puede hacer más fácil o automático.
  - *Reacciones:* seis, una por estado. Cierto elemento revienta el estado, pega 35% más y lo gasta (`REACCION`). Están en el Códice y el botón del ataque parpadea. Las del rival pegan 15% más.
  - *Auto:* contra Errantes, el botón Auto pelea solo y se detiene con poca vida, sin usos, ante un arma nueva o un Errante mayor. En duelos siempre juega la persona.
- **Retos (`32-retos.js`):** tres dificultades que se cambian en Opciones a media partida (`DIF`) y doce Hazañas de tres grados con premio, dentro de Portador.
- Cuatro formas de conseguir armas: domarlas con Sellos de Ánima, forjarlas, encontrarlas en santuarios y cofres, y comprar los materiales en la tienda.
- Rocas, maleza, agua, lava y monolitos que se abren según las armas que lleves.
- **Historia, completa desde la 1.9.** Vhorr, el Primer Herrero, controla a la gente con sus armas: son los **Corrompidos**. Los diez más fuertes guardan un orbe, uno por elemento, y con los diez se abre su fortaleza. La 1.3 trae la parte 1 (Viento, Natura y Agua) la 1.7 la parte 2 (Fuego, Tierra y Hielo) la 1.8 la parte 3 (Rayo y Luz) y la 1.9 la parte 4 (Sombra, Forja y el final). Completa:
  - Orbes, en orden y con el nivel del jefe: Viento/Vera 10, Natura/Silvana 18, Agua/Nerea 26, Fuego/Ignar 34, Tierra/Tarek 42, Hielo/Eira 50, Rayo/Zenón 58, Luz/Aurelio 66, Sombra 74, Forja/Brasa 82. Al final Vhorr, 85 a 90, el único con diez armas: empieza como hombre y cambia en pleno combate. Las armas llegan al nivel 100.
  - Un jefe con orbe solo usa armas de su elemento. Al perder, un Corrompido cae en **sueño eterno** hasta que caiga Vhorr. Los **Juramentados** lo siguen por gusto y no duermen. De ambos puedes quedarte un arma.
  - Kael, el rival, quiere vencer a Vhorr antes que nadie; al llegar lo encontrarás en el suelo.
  - Vhorr le quita a Kael su katana en el Cañón Roto; Kael sigue con armas prestadas y en el Bastión dice por fin su nombre, Antares. Vhorr la usa. Falta que la recupere.
  - Vhorr habla por la boca de algunos Corrompidos (`voz`), cada vez con menos paciencia. Al cerrar la parte 2, Brasa dice una frase que no es suya: prepara su caída.
  - Cada orbe da un poder en el mapa (`orbe` en `FIELD`): Fuego quema raíces, Tierra rompe peñas y Hielo congela agua honda. Rayo despierta bobinas y Luz deshace velos. Diez secretos en zonas viejas solo se abren así (`SECRETOS`, `SECRETOS2`).
  - Aurelio fue el Portador anterior: escondió los cofres, llegó con cinco orbes ante Vhorr y se arrodilló cuando este se llevó a Jimena. Ella falta por aparecer.
  - Acertijos de la parte 3 (`28-zonas3.js`): `inter`/`arco` (dos corrientes, una bandera por mapa) y `foco`/`espejo`/`prisma` (`traza` sigue la luz). Un prisma encendido ya no se apaga.
  - Parte 4 (`30-zonas4.js`): `cirio`/`farol` (la llama dura `LLAMA` pasos), `fuelle`, bandas (`cintas`, las voltea `cir_bandas`) y `pedestal`. Sombra y Forja también abren secretos (`SECRETOS3`).
  - Vhorr: `evol` (qué forma toma en cada fase, siempre de una en una) y `suelta` (el arma que lo abandona). Con una sola arma aguanta menos. Perdonar Juramentados le quita curas (`quienes`) y llegan a ayudarte (`AYUDA`). El final es `ending`, y después hay revancha con cada dueño de orbe.
  - Al cerrar la parte 3, Brasa ya no está en la herrería; Lumbre la cuida (`parte3`).
  - A los Juramentados con `perdon` se les puede dejar ir. Queda la marca `perdon_<id>`, viven en la aldea y tienen que ayudar en el final.
  - La parte 1 está en `25-cronica.js` la 2 en `27-cronica2.js` la 3 en `29-cronica3.js` y la 4 en `31-cronica4.js`: rivales (`lado`, `orbe`), misiones principales (`PRINCIPAL`), encargos, mejoras y `renueva`, que pasa las partidas de la historia anterior a esta sin quitarles armas ni objetos.
- **Fraguas:** una por región. Reparan, mejoran (+2% por mejora; el tope sube con cada orbe), forjan y guardan en su **Cofre** las armas que no caben en el cinturón de cinco.
- **Encargos:** hay treinta y cinco; quien tiene uno lleva un «!» sobre la cabeza. Piden ayuda y pagan con premios. Se siguen en Menú → Misiones, junto con la misión principal.
- **Nombres:** cualquier arma puede tener nombre propio, desde el Arsenal, el Cofre o su ficha, y al domarla o forjarla.
- Zaah vive en penumbra: cada zona tiene su sombra (`NOCHE`, en `src/14-mundo.js`) y la abren faroles, ventanas, yunques y lava.
- Todo el arte, la música y los efectos se generan con código. No hay imágenes ni audios de otros.

## Controles

| | PC | Celular | Control |
|---|---|---|---|
| Caminar | Flechas o WASD, o clic en el suelo | Cruceta, o tocar el suelo | Palanca o cruceta |
| Hablar y aceptar | Z, Enter o Espacio | A | A |
| Volver | X o Esc | B, o Atrás en Android | B |
| Menú | X o Esc | MENÚ, o Atrás en Android | Start, X o Y |
| Correr | Shift | Mantener B | Mantener B o un gatillo |
| Pelea automática | Q o el botón Auto | Botón Auto | Start |
| Silenciar | M o el botón de la bocina | Botón de la bocina | Opciones |
| Pantalla completa | F, u Opciones | Opciones, si el navegador deja | Opciones |

## La partida

- Se guarda en el navegador al avanzar y al cerrar o cambiar de app, menos a media pelea o plática.
- **Copias:** hasta tres por partida y seis en total, en Opciones → Partida y copias. Ahí mismo se saca a un archivo o se trae de uno.
- **Cuenta de Velcore Games:** es opcional y es la misma de Duck Heist; se crea allá. Usa las funciones `vg_auth_*` que ya existen, con el nombre de juego `forjalma`. Si la partida cambió en dos aparatos, el título pregunta con cuál seguir y la otra queda en copias.
- **Sin internet:** después de abrirlo una vez, `sw.js` deja el juego guardado en el aparato. Cuando se publica otra versión, el título y el menú de pausa avisan; nunca se actualiza solo.
- **Duelo del día:** Nara, en Aldea Yunque, trae armas distintas cada fecha, iguales para todos y al nivel de tus tres mejores. Da un premio al día y una Drusa cada siete días seguidos.

## Cómo se publica

`npm run build` del repositorio corre `construir.js`, que une `src/` en una sola página y la deja en `dist/forjalma/` con lo de `publico/`. Al subir a `main` se publica solo, igual que Zafo.

En la PC se juega en la página; en Android, con la app (o en el navegador del celular), y en iPhone se agrega a la pantalla de inicio desde Safari. Cada lugar enseña solo lo suyo: `LUGAR` en `src/16-aparato.js` dice si es `pc`, `cel` o `app`.

El juego llena la pantalla de orilla a orilla (`View.resize` en `src/01-core.js`): lo ancho cambia con cada pantalla y el alto es de 172 unidades o más. En el celular se juega acostado; parado, pide girarlo. La cruceta y los botones van encima y solo salen al andar (`Mando`, en el mismo archivo): en menús y combates se toca directo, así que **todo lo que se pueda hacer con una tecla debe tener su zona para tocar**. `View.sl` y `View.sr` son lo que tapa la cámara a cada lado.

### Una sola versión para todo

El juego en la PC, en el navegador del celular y la app de Android llevan **el mismo número** y se publican juntos. El número vive en `app.json`: el juego lo enseña en el título y en Opciones, el APK lo trae por dentro y la página de Velcore Games lo pone en la ficha. (`construir.js` saca además una huella del contenido, que no se enseña: sirve para saber si la página abierta ya es vieja y qué copia guardar para jugar sin internet.)

Cada vez que cambie el juego:

1. Termina los cambios y sube la versión, con el SDK de Android y Gradle 8.14 instalados. Esto cambia `app.json`, compila la app, la prueba y deja solo el APK nuevo en `publico/descargas/` (el anterior se quita solo):

   ```bash
   FORJ_LLAVE=/ruta/fuera/del/repo/llave.properties node juegos/forjalma/herramientas/version.mjs 0.4.4
   ```

2. Agrega la novedad en `sitio/juegos.mjs` y publica todo en el mismo commit.
3. `node juegos/forjalma/herramientas/version.mjs`, sin número, revisa que todo cuadre.

Quien tenga la app anterior ve "Actualiza la app" cada vez que la abre, con el botón para descargarla; quien tenga el juego abierto en el navegador ve "Versión 1.1: actualizar".

### La app de Android

`android/` abre `https://velcoregames.com/forjalma/` a pantalla completa y acostado, y comparte la partida con el Chrome del mismo celular. Android la reconoce por la huella de su llave en `public/.well-known/assetlinks.json`.

**La llave de firma nunca se sube al repositorio.** La guarda el dueño del juego: `forjalma.jks` y `llave.properties` (con `archivo`, `alias` y `clave`). Sin ella no se puede actualizar la app ya instalada. Los dibujos del icono y la portada se generan con `herramientas/imagenes.js --app`.

### El código

JavaScript y Canvas 2D, sin librerías ni Vite: los archivos de `src/` se unen en orden por su número y comparten el mismo espacio de nombres.

| Archivo de `src/` | Contenido |
|---|---|
| `01-core.js` | Bucle, pantalla, entrada, escenas y tiempo |
| `02-datos.js`, `03-armas.js` | Elementos, familias, técnicas y objetos; estadísticas, niveles y evolución |
| `04-combate-motor.js` | Reglas del combate, sin gráficos |
| `05-sprites-armas.js`, `07-personajes.js`, `08-tiles.js` | Pixel art de armas, personajes y escenarios |
| `06-texto-ui.js` | Letra, ventanas y barras |
| `09-mapas.js` | Mapas, rivales y armas salvajes por zona |
| `10-audio.js` | Música y efectos |
| `22-fusion.js` | Elegir dos armas, ver el resultado y la escena de la fusión |
| `23-magia.js` | La magia de cada elemento, cuadro por cuadro (`MAGIA`), y por dónde llega: suelo, cielo o volando |
| `20-guerrero.js`, `21-poses.js` | Dibujo del guerrero y, aparte, sus poses y los cuadros de cada ataque: `GOLPES` trae los ataques de cada familia (cortes, giros, saltos y grietas) y `GESTO` lo demás |
| `11-combate-ui.js`, `12-menus.js` | Pantallas de combate, arsenal, tienda, forja y cofre |
| `13-estado.js` | Partida, guardado y menú de pausa |
| `14-mundo.js`, `15-historia.js` | Exploración, título, introducción y final |
| `16-aparato.js` | Sin internet, instalar, versión nueva, pantalla completa, vibración, Atrás de Android y pantalla de copias |
| `17-cuenta.js` | Cuenta de Velcore Games y partida en la nube |
| `18-duelo.js` | Duelo del día |
| `19-misiones.js` | Encargos y Kael |
| `24-zonas.js`, `25-cronica.js` | Zonas y crónica de la parte 1 |
| `26-zonas2.js`, `27-cronica2.js` | Zonas y crónica de la parte 2 |
| `28-zonas3.js`, `29-cronica3.js` | Zonas y crónica de la parte 3 |
| `30-zonas4.js`, `31-cronica4.js` | Zonas y crónica de la parte 4, Vhorr y el final |
| `32-retos.js` | Dificultad y Hazañas |
| `36-guerra.js` | Zaah en guerra: defensas, ruinas, niebla, sonidos, vigías y los dos ataques a la aldea. Todo depende de `EN_GUERRA()` (sin el final visto); con `fin` vuelven la paleta (`PAL_PAZ`), la luz y las canciones `_paz` |
| `99-main.js`, `pagina.html` | Arranque y página |

Lo guardado usa las claves `forjalma.save.v1`, `forjalma.opts.v1` y `forjalma.copias.v1`. Si cambia el formato, las partidas anteriores tienen que seguir abriendo.

## Pruebas

Desde esta carpeta. Las que abren el juego usan Playwright.

| Comando | Qué comprueba |
|---|---|
| `NODE_PATH=$(npm root -g) npm test` | Reglas de combate, mundo alcanzable, forja, tienda, guardado y controles en PC y celular |
| `NODE_PATH=$(npm root -g) node pruebas/misiones.js` | Los encargos, las apariciones de Kael, los Corrompidos, las mejoras, los nombres de armas y las partidas viejas. También corre con `npm test` |
| `NODE_PATH=$(npm root -g) node pruebas/guerra.js` | Zaah en guerra: la ronda del portón, los dos ataques a la aldea, los textos y la paz del final. También corre con `npm test` |
| `NODE_PATH=$(npm root -g) node pruebas/campana.js espada fuego` | Juega sola la historia publicada, de principio a fin, y dice cuántas veces perdió. Acepta segundos, 1 o 2 armas y la parte donde empieza: `espada fuego 90 2 2` |
| `NODE_PATH=$(npm root -g) node pruebas/aparato.js` | Sin internet, versión nueva, copias, archivo, cuenta, control, Atrás y duelo del día. La nube es de mentira: no toca la verdadera. También corre con `npm test`; acepta una parte: `copias`, `internet`, `control` o `cuenta` |
| `NODE_PATH=$(npm root -g) node pruebas/opciones.js movil` | Que cada opción haga lo que dice, se pueda tocar y se recuerde al volver a abrir, en `pc`, `movil` o `apaisado`. También corre con `npm test` |
| `NODE_PATH=$(npm root -g) node pruebas/retos.js movil` | Aros, reacciones, automático, velocidad, derrota, dificultad y Hazañas, en `pc`, `movil` o `apaisado`. También corre con `npm test` |
| `node pruebas/dificultad.js` | Probabilidad de ganar a cada jefe según tu nivel |

Con `ENLACE=https://velcoregames.com/forjalma/` las mismas pruebas revisan lo publicado, menos `aparato.js`, que siempre usa lo compilado. Si cambia el título o el arte, `npm run imagenes` rehace los iconos y la imagen para compartir; súbeles el número (`v2`, `v3`) porque WhatsApp y los celulares guardan los anteriores.
