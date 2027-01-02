# Migajas: cómo está pensado

Supervivencia y construcción vista desde arriba. Eres maestro o maestra de panadería; tu socio Don Rancio te durmió con una copa, se llevó la masa madre de tu familia y te dejó en una isla. El tono es adulto: gente con pasado, humor seco, amor de verdad. Nada explícito.

## De dónde parte
- **Duck Heist** pone la forma de trabajar: motor sin pantalla (misma semilla y mismas órdenes, mismo juego), dibujo que solo lee, menús de verdad en la página, cada aparato habla solo de sus controles, pruebas que juegan.
- **Minecraft visto desde arriba**: todo lo que ves se tala, se pica o se recoge, y tu base se arma casilla por casilla. Lo que pones se puede quitar y regresa entero.
- **The Survivalists**: los changos te ven trabajar y te imitan.
- **Terraria**: tu panadero va por un lado y tus mapas por otro. Lo que traes encima viaja contigo, también al mapa de un amigo.

## Panaderos y mapas
| | Panadero | Mapa |
|---|---|---|
| Guarda | nombre, aspecto, vida, hambre, mochila, herramientas | las cuatro islas, lo construido, cofres, changos, pistas, planos, día y clima, y cómo va cada quien con la gente del pueblo (`lazos`) |
| Se usa | en cualquier mapa | con cualquier panadero |

Una partida con nombre es un mapa. Hasta cuatro personas en el mismo mapa: quien lo abre lo mueve (`red/`), los demás entran con un código.

## Siempre en horizontal
Se juega en horizontal, en la computadora y en el celular. La app de Android abre de lado; en el navegador de un celular de pie sale «Gira tu celular», tapa todo y la partida espera (`piezas/Gira.tsx`). Todo lo del celular se diseña y se prueba a 844×390 y a 740×320.

## Tu personaje
Hombre o mujer, piel, complexión, peinado, color de pelo, ojos, barba, ropa, color, gorro y mandil (`motor/aspecto.ts`). Se elige al crear al panadero y se cambia en la pausa. Los panaderos de la 1.0 solo traían piel, pelo y ropa: lo demás se completa solo, y nadie pierde el suyo.

## Los pueblos
Hay uno en cada isla que no es el puerto: Caleta Vieja (pescadores), Santa Veta (mineros) y El Yunque (herreros). Salen de un plano fijo en letras (`motor/pueblo.ts`) que se acomoda donde quepa según la semilla; ahí no se construye ni se quita nada, y los jabalíes no entran. En los mapas de la 1.0 aparecen solos, sin tocar lo que ya se construyó.

Once personas (`motor/vecinos.ts`) con casa, oficio y horario: salen, trabajan, van a la plaza, a la cantina y a dormir. Lo que dicen está en `motor/charlas.ts`. Dónde está cada quien sale de la hora y de la semilla, así que con amigos no hay que mandarlo por la red.

### Ligar
Ocho están solteros: Inés, Tomás, Renata, Julián, Lucía, Bruno, Alma y Elías. Todos son adultos y aceptan a hombres y mujeres.

| Paso | Qué pide | Qué da |
|---|---|---|
| Platicar | Una vez al día | Depende de lo que contestes |
| Darle algo | Una vez al día | Le encanta, le gusta, le da igual o lo odia |
| Coquetear | 2 corazones, una vez al día | Con sinceridad, atrevimiento o humor; a cada quien le llega uno y le cae mal otro |
| Andar | 5 corazones y un ramo | Besos, y saludos de pareja |
| Comprometerse | 8 corazones y un anillo de perla | |
| Casarse | Una cama bajo techo, de día | Se muda contigo, te ayuda cada mañana y sale en el final |

Si andas con alguien y le coqueteas a otra persona, se entera: hay que dar la cara, y puede perdonar o terminar. Las reglas están en `motor/amores.ts`.

## Reglas que el encargo no fijaba
- Si mueres con cofre despiertas a su lado: pierdes la mochila, tus herramientas se quedan. Sin cofre se acaba la partida: el mapa se pierde y el panadero empieza de cero.
- Con amigos y sin cofre, mientras quede alguien de pie regresas a la playa sin mochila. Si caen todos, se acaba la partida.
- Un cuarto cerrado con pared, puerta y piso se techa solo. Eso es "bajo techo".
- Las puertas se abren solas para los panaderos y sus changos, no para los jabalíes.
- Los planos y las pistas son del mapa: los aprovecha todo el que esté ahí.
- El barco se queda en las dos orillas: nadie se queda varado.
- Ya con la receta recuperada, cada horneada da dos.
- Don Rancio tiene 80 de vida; con amigos, 48 más por cada uno.

## Partes
| Carpeta | Qué hace |
|---|---|
| `src/motor/` | El juego entero sin pantalla: mundo, tiempo, criaturas, órdenes. Nada de aquí toca la página |
| `src/pinta/` | Todo el arte, hecho por código |
| `src/partida/` | Una partida en pantalla: cámara, controles, indicadores y paneles |
| `src/menus/` | Inicio, mapas, panaderos, amigos, ajustes |
| `src/red/` | Jugar con amigos |
| `src/nube/` | Cuenta de Velcore Games y guardado con nombre |
| `src/sonido/` | Efectos y música |
| `pruebas/` | Motor, y el juego en un navegador de verdad |

## El dibujo
Una casilla mide 48 puntos (en la 1.0 eran 24). Todo sale de código: `pinta/lienzo.ts` dibuja manchas, tubos y rayas con luz de arriba a la izquierda y una rampa de color por material; `materiales.ts` hace tablas, sillares y tejas; `gente.ts` dibuja a cualquier persona desde su aspecto, y `retrato.ts` la misma persona de cerca, con gestos. Las pláticas suben la cámara para que se vea a los dos.

## Queda para después, a propósito
Oficios y niveles de los changos, habilidades del panadero, mejoras del barco, más muebles y armas, cuevas y más islas.
