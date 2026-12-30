# Menús · El escenario

Pedido de quien es dueño del juego (2026-12-28): "Rediseña los menús, lo siento poco modernos y sin diseño, aparte prueba la función de todos ellos, que sí sirve y que se vea que sirve". Aplica a PC y a la app del celular. El diseño está delegado.

## Qué se sentía viejo
- Las mismas cajas crema con orilla café en todas las pantallas; una pestaña, un dato y un botón se ven igual.
- Pantallas de mucho color plano y tarjetas casi vacías; en la Colección, puros signos de interrogación.
- Para ir del Armario a Mejoras hay que regresar a la guarida.
- Brillo, contraste, temblor y números de daño solo se notan dentro de la partida: en el menú parece que no hacen nada. Un botón apagado solo suena; con el sonido apagado no pasa nada.

## La idea
**A un lado eliges, al otro lo ves pasar.** Cada pantalla es barra + panel + escenario:
- **Barra** (izquierda): Inicio, Banda, Armario, Mejoras, Colección, Carrera y Ajustes, siempre a la vista. Se cambia de sección sin regresar.
- **Panel** (centro): el título en un bloque del color de la sección y las opciones.
- **Escenario** (derecha): un lugar dibujado en pixel art que responde a lo que eliges, con la acción principal abajo, donde cae el pulgar derecho.

| Pantalla | Qué hace el escenario |
|---|---|
| Inicio | La banda de pie en la guarida; al lado, los tres modos con cómo vas en cada uno |
| Plan | El banco cortado a la mitad con sus seis pisos. La dificultad prende sirenas y suma guardias |
| Mejoras | El horno con lo que vas a hornear y "ahora → después" |
| Armario | El pollito en su tarima dando la vuelta |
| La banda | La muestra de su habilidad |
| Colección | La pieza grande con el color de su rareza; lo que falta, en silueta |
| Carrera | Lo más importante de cada hoja |
| Ajustes | Una sala de prueba: ahí se ven el brillo, el temblor, los números, el contraste y el movimiento. En sonido, un medidor que lee el audio de verdad. En controles, un teclado que prende la tecla que aprietas |
| Cómo jugar | Cada paso actuado |

## Reglas
- Colores: noche `#120a1a` / `#1d1026` / `#2b1939` / `#3b2450`, crema `#fff3d8`. El oro es solo para la acción principal. Cada sección tiene su color.
- Letras: Jersey 15 grande para títulos y números; Nunito Sans para leer. Mínimo 16 px en PC y 14 px en celular; botones de 44 px o más en celular; contraste de 4.5 a 1 o más.
- Movimiento corto (menos de 250 ms) y con sentido: el panel entra, la selección se desliza de un botón a otro, comprar enciende el horno. Con "Menos movimiento" todo queda quieto.
- **Todo lo que se toca contesta en pantalla.** Un botón que no se puede usar se sacude y dice por qué. Un ajuste cambia el escenario en ese momento.
- No cambian guardados, precios, premios, teclas ni rutas.

## Caminos que se pensaron
1. Cambiar solo colores y orillas: rápido, pero seguiría sin verse qué hace cada opción.
2. Mover más la escena de la guarida: bonito, pero encontrar cosas seguiría siendo buscar letreros.
3. **Barra + panel + escenario** (elegido): resuelve las dos quejas con la misma idea y funciona igual en PC y celular.

## Cómo se comprueba
- `src/menus/revision.tsx`: cada pantalla en seis tamaños (cabe, se toca, se lee, se llega con flechas, Volver regresa).
- `tools/menus_sirve.cjs` (nuevo): toca de verdad cada opción de cada menú, en PC y en celular, y exige dos cosas: que cambie el juego y que cambie lo que se ve.
