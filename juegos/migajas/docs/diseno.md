# Migajas: cómo está pensado

Supervivencia y construcción vista desde arriba. Eres un maestro panadero; tu socio Don Rancio te robó la receta de masa madre y te dejó en una isla.

## De dónde parte
- **Duck Heist** pone la forma de trabajar: motor sin pantalla (misma semilla y mismas órdenes, mismo juego), dibujo que solo lee, menús de verdad en la página, cada aparato habla solo de sus controles, pruebas que juegan.
- **Minecraft visto desde arriba**: todo lo que ves se tala, se pica o se recoge, y tu base se arma casilla por casilla. Lo que pones se puede quitar y regresa entero.
- **The Survivalists**: los changos te ven trabajar y te imitan.
- **Terraria**: tu panadero va por un lado y tus mapas por otro. Lo que traes encima viaja contigo, también al mapa de un amigo.

## Panaderos y mapas
| | Panadero | Mapa |
|---|---|---|
| Guarda | nombre, aspecto, vida, hambre, mochila, herramientas | las cuatro islas, lo construido, cofres, changos, pistas, planos, día y clima |
| Se usa | en cualquier mapa | con cualquier panadero |

Una partida con nombre es un mapa. Hasta cuatro personas en el mismo mapa: quien lo abre lo mueve (`red/`), los demás entran con un código.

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

## Queda para después, a propósito
Oficios y niveles de los changos, habilidades del panadero, mejoras del barco, más muebles y armas, cuevas y más islas.
