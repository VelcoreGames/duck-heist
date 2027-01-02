# Zafo

Juego de cartas para el celular: pides favores, planes y retos en la vida real, en pareja o con amigos (de 2 a 10). Se entra con el código de la sala y un nombre, sin correo.

**Todos juntos, ahorita** (cada quien con su celular; se puede cambiar entre ellos sin salir de la sala):

| Modo | Personas | Cómo va |
| --- | --- | --- |
| El Impostor | 3 a 10 | 5 cartas. Todos ven la palabra menos uno. Votar por el impostor da 1; si se escapa gana 3; si lo atrapan y adivina, 2; si falla, 1 más a los demás. |
| Más probable | 3 a 10 | 12 cartas. Voto secreto; suma quien coincide con la mayoría. |
| Yo nunca | 2 a 10 | 15 cartas. Contestan a la vez; suma quien dice "Yo sí". |
| ¿Me conoces? | 2 a 10 | 10 cartas o más, para que a todos les toque igual. Suma quien adivina lo que contestó la persona en turno. |
| La mejor respuesta | 3 a 10 | 8 cartas. Completan la frase con una de sus 5 cartas; cada voto es un punto. |
| Pregunta o reto | 2 a 10 | Por turnos: la carta le sale a todos. Contestar da 1 punto y cumplir un reto da 2. |

Son 45 en total. La lista completa, con cuántas personas pide cada uno, está en `src/textos.ts` (`MODOS` y `GRUPOS`), y las reglas que lee quien juega, en `src/textos.ts`, `src/textosBaraja.ts`, `src/textosNuevos.ts` y `src/textosMesas.ts`.

**Con ayuda.** Otro interruptor de la sala, y empieza apagado: el juego no dice qué carta se puede jugar ni avisa si alguien ya tiene lotería o conquián, y si te equivocas solo te dice por qué. Cantar lotería en falso sí cuesta: se esperan tres cartas. Prendido, se marcan las cartas que sirven en Última carta, Sin piedad, Burro castigado, Presidente, Conquián, Rummy 500, Lotería y Póker (`CON_AYUDA`, en `src/textosAjustes.ts`). Un juego nuevo no debe dar pistas sin ese ajuste.

**Con el dedo.** En los juegos de tener cartas en la mano (`CON_MANO`) las cartas se tocan o se llevan: se levantan, siguen el dedo, se prenden los lugares donde caben y ahí caen; si no se vale, el juego dice por qué y regresan. Cada mesa declara qué se levanta y dónde se suelta con `useArrastre` (`src/arrastra.ts`) y usa las mismas funciones que al tocar. `src/sueltas.ts` apunta dónde quedó cada carta, para que la mesa la reciba desde ahí.

**Tu color.** Cada quien escoge uno de 12 en los ajustes, se guarda en su celular y viaja a cada sala (`mdu_color`, en `20270113_me_debes_una_color.sql`). La base guarda el favorito de cada persona aunque se repita; quién se queda con cuál lo decide `repartirColores` (`src/colores.ts`), igual en todos los celulares: gana quien entró primero y a la otra persona le toca el más parecido que esté libre. Para pintar a alguien se usa `useColores()` o `Cara`, nunca la lista directo.

**Modo tragos.** Un interruptor de la sala que sirve en todos los juegos menos los calientes. Antes de jugar le pregunta a cada quien si es mayor de edad, y si alguien dice que no, se apaga para todos. Quien no toma lo marca y le salen retos. `src/tragos.ts` dice a quién le toca según cómo quedó cada juego.

**Los calientes** (Calientes, Preguntas calientes y Antojos) son para dos personas mayores de edad. Cada quien escoge en secreto su nivel (Coqueto, Caliente o Sin censura) y se juega con el más bajo de los dos; en `cartas.json` y `mazos.json` cada carta dice su `nivel`. Pasar nunca quita puntos, nunca se dice quién no quiso, y ahí no hay modo tragos. Son puro texto: sus dibujos son símbolos neutrales, y ni los avisos ni la página dicen cómo se llaman las cartas.

**La noche de juegos.** La sala suma lo que se gana en cada juego: 3 puntos el primer lugar, 2 el segundo y 1 el tercero, y en un empate todos se llevan lo del lugar más alto. No cuentan los juegos sin puntos ni los calientes. Se puede armar una lista de hasta 12 juegos (pasan solos de uno al otro, y cualquiera puede pausarla) y pedir campeón cuando quieran. Lo decide la base (`20270108_me_debes_una_noche.sql`); en el celular está en `src/noche.ts` y `src/piezas/Noche.tsx`.

**¿Qué jugamos?** `src/sugerir.ts` propone según cuántos son y el ambiente, sin repetir lo último que jugaron. Los favoritos y los últimos se guardan en el celular (`src/gustos.ts`).

**Presumir.** `src/presumir.ts` dibuja la imagen del podio en el celular y abre el menú de compartir. Los calientes no llevan ese botón.

**Preguntas del grupo.** Cada quien escribe las suyas (hasta 80) para Yo nunca, Más probable, Paranoia, Más a fondo y Pregunta o reto. Salen revueltas con las de siempre, sin decir de quién son, y una no se repite con quien ya la vio.

**Caras y reacciones.** 20 caras dibujadas en `src/dibujos/caras.ts`; una reacción sale en todos los celulares y no interrumpe el turno.

**Un solo celular.** Yo nunca, Pregunta o reto y El Impostor sin sala: las reglas están en `src/celular.ts` y la pantalla en `src/pantallas/UnCelular.tsx`. Todo se queda en ese celular y funciona sin internet.

**Cada juego se explica solo.** `src/pantallas/Guias.tsx` tiene los tres pasos con dibujo de cada juego. Salen la primera vez que alguien juega (`src/vistas.ts` recuerda cuáles ya vio) y se pueden ver cuando sea en «Cómo se juega». `node juegos/zafo/herramientas/hoja-guias.mjs salida.png [ancho] [alto] [juego,…]` los junta en una imagen y avisa si algo no cabe.

**Abre sin internet.** `publico/sw.js` guarda el juego completo, con sonidos y letras, la primera vez que se abre con internet; la lista de archivos sale de la compilación (`version.json`). Cada pantalla se baja cuando se usa (`src/perezosa.tsx`, `src/pantallas.tsx`).

**Historial, gente e invitaciones.** `20270109_me_debes_una_gente.sql`. Una partida terminada se guarda aparte de la sala, y por eso queda aunque la borren; los calientes nunca se guardan. Solo se puede invitar a alguien con quien ya se jugó, y quien recibe la invitación puede callar a quien la mandó sin que se entere.

**Cartas de temporada.** Llevan `temporada` en `cartas.json` y `mazos.json`. Las fechas están en `src/temporada.ts` y en `private.mdu_temporada()`: si cambian, se cambian en los dos lados. La base las prende y las apaga sola, a diario.

**Iconos y dorsos.** `src/dibujos/iconos.ts` tiene el icono a color de cada juego; `node juegos/zafo/herramientas/iconos-pagina.mjs` los copia a la página. El dorso que escoge cada quien solo cambia en su celular (`src/gustos.ts`, `src/piezas/Dorsos.tsx`).

**Para deberse cartas:**

| Modo | Cómo va |
| --- | --- |
| Clásico | Una noche, una semana o un mes. |
| Turbo | Cartas rápidas, una nueva cada 5 minutos. Se acaba cuando alguien llega a 20 puntos, o a las 4 horas. |
| Infinito | Sin final: una carta al día, hasta que alguien termina la partida. |
| Calientes | Solo pareja, y solo si los dos escogen nivel. Decir que no nunca quita puntos. |

- `src/`: las pantallas. `src/cartas.json` es el catálogo de cartas (`mazo` dice si sale en todos lados, `normal`; también en Turbo, `rapida`; o solo en Pregunta o reto, `turno`), `src/mazos.json` las de los juegos por rondas y `src/textos.ts` tiene todos los textos.
- `../../supabase/migrations/20261226_me_debes_una.sql` (y las `*_me_debes_una_*.sql` que siguen, en orden): las reglas. El celular solo pregunta y muestra; quién tiene qué carta, los tiempos y los puntos los decide la base de datos.
- Se compila junto con el sitio (`npm run build`) y queda en `dist/zafo/`.

## El nombre de antes

Hasta el 31 de diciembre de 2026 el juego se llamó Me Debes Una. Por dentro conserva ese nombre donde cambiarlo rompería algo o no se ve: esta carpeta, el paquete de Android (`com.velcoregames.medebesuna`), lo que empieza con `mdu` y las migraciones.

`velcoregames.com/me-debes-una/` **tiene que seguir abriendo siempre**: está en invitaciones ya mandadas, en la app 1.2 y en iconos de pantallas de inicio. Es la misma página, y la compilación la deja en `dist/me-debes-una/` (`vite.config.ts`).

- En el navegador lleva a `/zafo/` con todo y sala. La app 1.2 y los iconos de antes se quedan ahí, porque solo conocen esa dirección (`src/main.tsx`). Los enlaces que se comparten siempre son los nuevos (`src/casa.ts`).
- Lo guardado en el celular es del sitio y no de la dirección: sesión, salas y ajustes son los mismos en las dos.
- Los avisos sí son de cada dirección. Al abrir una sala se pasan a la que se está usando y se apagan los de la otra, para que no lleguen dobles (`src/avisos.ts`).

## Cambiar una carta

1. Edita `src/cartas.json` o `src/mazos.json`.
2. `node juegos/zafo/herramientas/cartas-a-sql.mjs` copia los dos catálogos a `20270101_me_debes_una_cartas.sql`.
3. Vuelve a correr en Supabase **solo** esa migración: se puede repetir sin borrar partidas. Las anteriores (sobre todo `20261228_me_debes_una_modos.sql`) regresarían reglas viejas.

Una carta que ya salió no se borra ni cambia de número: hay partidas que la recuerdan. Las cartas 1 a 150 son las únicas que reciben las salas creadas antes de los modos.

## Supabase

Necesita la migración aplicada y "Allow anonymous sign-ins" activado (Authentication → Sign In / Providers).

## Solo para celular

Zafo se juega en el navegador del celular y en la app de Android. `src/lugar.ts` reconoce en dónde se abrió: `pc`, `cel` (también las tablets) o `app`.

En una computadora no se juega: `src/pantallas/Computadora.tsx` enseña un QR que abre lo mismo en el celular, con la sala a la que invitaron. Si en esa computadora había salas, de cuando se podía jugar ahí, el QR lleva también un pase (`?pase=`) que las pasa al celular que lo escanee; se renueva solo antes de vencerse. El enlace que se copia va sin el pase, porque puede ser para otra persona. Y si ahí quedaron avisos prendidos, se apagan.

El navegador del celular y la app enseñan cada uno solo lo suyo: `segun({ cel, app })` escoge el texto. `pruebas/lugar.test.ts` lee todos los textos y falla si uno habla de computadoras, o si la app habla del navegador o de instalarse.

| | Navegador del celular | App de Android |
| --- | --- | --- |
| Avisos bloqueados | Icono junto a la dirección | Ajustes del celular |
| Instalar y descargar el APK | Sí | No sale |
| Actualizar la app | No sale | Sí |

## Avisos al celular

Le llega un aviso a quien le lanzan una carta, le contestan, le toca o se le acaba el tiempo, aunque tenga el juego cerrado.

1. `20270102_me_debes_una_avisos.sql` decide qué se avisa y a quién con disparadores, sin tocar las reglas, y lo guarda en `mdu_avisos`. Si algo falla ahí, la jugada sigue.
2. La base le toca el timbre (`pg_net`) a la función `supabase/functions/mdu-avisos`, que toma lo pendiente, lo cifra y lo manda al servicio de cada navegador. `pg_cron` corre `private.mdu_recordar()` cada 5 minutos para los plazos vencidos y los recordatorios, que solo salen de 9 de la mañana a 10 de la noche.
3. `publico/sw.js` lo enseña, y al tocarlo abre la sala. Si esa sala ya está en pantalla, no sale (menos en iPhone, que obliga a enseñarlos todos).

- El nombre de una carta picante nunca va en el aviso.
- Las llaves con que se firman las crea la función la primera vez y viven en `private.mdu_buzon`. Si se cambian, todos los celulares tienen que volver a abrir el juego para recibir avisos.
- La función se publica con `verify_jwt` apagado: se identifica con la clave de esa misma tabla.
- En iPhone los avisos solo llegan con el juego en la pantalla de inicio, y ahí no aparecen las salas abiertas en Safari. Por eso existe el pase: 8 letras que pasan las salas de un lado al otro, una vez y por 30 minutos.

Si no llegan: `select * from net._http_response order by created desc limit 5` dice qué contestó la función, y sus registros en Supabase dicen qué contestó cada servicio.

## Pruebas

Necesitan PostgreSQL instalado y usan una base temporal; nunca tocan la real.

```bash
cd juegos/zafo/pruebas && npm install
npm test          # reglas
npm run partida   # partidas completas con celulares simulados (necesita Playwright)
```

## La app de Android

`android/` es una app pequeña que abre `velcoregames.com/zafo` a pantalla completa (Trusted Web Activity). El juego vive en el sitio y la app lo enseña.

### Una sola versión para todo

El juego en el navegador del celular y la app de Android llevan **el mismo número**, y se publican juntos. El número vive en `app.json` y de ahí lo toman todos: el juego lo enseña al final de la entrada y en el menú de la sala, el APK lo trae por dentro, y la página de Velcore Games lo pone en la ficha.

Cada vez que cambie el juego:

1. Termina los cambios y sube la versión, con el SDK de Android y Gradle 8.14 instalados. Esto cambia `app.json`, compila la app, la prueba y deja solo el APK nuevo en `publico/descargas/`:

   ```bash
   MDU_LLAVE=/ruta/fuera/del/repo/llave.properties node juegos/zafo/herramientas/version.mjs 1.7
   ```

2. Agrega la novedad en `sitio/juegos.mjs` y publica todo en el mismo commit.

Quien tenga la app anterior ve "Actualiza la app" cada vez que la abre, con el botón para descargarla; quien tenga el juego abierto en el navegador ve "Hay una versión nueva". Ambos avisos dicen el número.

`node juegos/zafo/herramientas/version.mjs`, sin número, revisa que todo cuadre, y `npm test` también: falla si el APK trae otra versión o si el juego cambió después de la última. Si una publicación salió incompleta, se corrige subiendo otra versión, no reusando el número.

La llave (`me-debes-una.jks` y `llave.properties`) **nunca va en este repositorio**, que es público. Sin ella, quienes ya instalaron la app no pueden actualizarla. Su huella está en `public/.well-known/assetlinks.json`: si no coincide con la del APK, la app se abre con la barra del navegador.

## El logo

Son cuatro cartas sobre la noche (`#241631`) y la última se zafa. El dibujo está en `src/logo.json` y `herramientas/logo.mjs`; de ahí salen el nombre en la entrada, el reverso de las cartas y su imagen en la página. `herramientas/iconos.mjs` saca los iconos del sitio y de la app, y `herramientas/imagen-enlace.mjs` la imagen que sale al compartir el enlace. Los nombres de esos archivos llevan número: súbelo si cambia el dibujo.
