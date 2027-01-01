# Duck Heist: dirección musical

Jazz de ladrones: una banda chica que entra de puntitas y termina corriendo. Las 27 canciones están en `src/sonido/canciones.ts`, son propias y la banda las toca en vivo mientras juegas. Cómo funciona por dentro está en [El sonido](../README.md#el-sonido-srcsonido).

## Reglas

- Cada lugar se reconoce de oído antes de ver la pantalla: cambian el pulso, la armonía y quién toca.
- Dos salas seguidas del mismo tipo siguen con la misma canción; no empieza otra vez.
- La banda crece con la sala. Tranquila: contrabajo, escobillas y una melodía baja. Con guardias entran batería y metales; la melodía de la calma se calla. Sala llena: se suma la capa de arriba (`desde: .68`).
- Al limpiar la sala, un remate corto y la banda se calma. No se corta.
- En pausa sigue la misma canción, sin batería y como desde el otro cuarto.
- Un jefe aprieta el paso y sube medio tono en cada parte.
- La melodía siempre se distingue sobre lo demás, y los disparos y los avisos sobre la música: ante un aviso importante la banda se agacha.

## Qué toca en cada lugar

| Lugar | Canción |
| --- | --- |
| Inicio y menús | El plan |
| Pisos 1 a 6 | Entrada con alfombra · Horas extra · Costales · El horno de abajo · Puerta de un metro · La cámara del Pan Dorado |
| Tren, tramos 1 y 2 | El de las once y diez |
| Tren, tramos 3 y 4 | A todo carbón |
| Tienda | Bajo la mesa |
| Camioneta | La cajuela |
| Café | Pan dulce |
| Evento | ¿Quién anda ahí? |
| Desafío | Contra reloj |
| Objeto y elección | La charola |
| Sala secreta | Detrás del muro |
| Tesoro | A partes iguales |
| La calle, ya con el Pan Dorado | Nos vamos con el pan |
| Fuga | ¡Córrele! |

## Familias de jefes

Mini, subjefe y jefe de la misma familia comparten canción; el jefe la toca más llena.

| Familia | Canción | Cómo suena |
| --- | --- | --- |
| command | El comandante | Marcha: tarola, tuba y trombón |
| finance | Números rojos | Tango cortado, con acordeón |
| tech | El sistema | Mecánica: bombo parejo y órgano |
| war | Artillería pesada | Guitarras eléctricas y metales |
| bakery | La masa se levanta | Banda de pueblo enojada: tuba, clarinete y acordeón |
| vault | Mil llaves | Tres, tres y dos, como las muescas de una cerradura: piano grave y celesta |
| riot | Muro de escudos | Pisotón, pisotón, palma; canta un coro |
| wealth | Alta sociedad | Salón de gala: el piano corre y las cuerdas contestan |
