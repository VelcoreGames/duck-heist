# Atraco juntos: plan

Diseño: `docs/superpowers/specs/2026-12-30-atraco-juntos-design.md`. Todo va en PC y en celular.

1. **Conexión para cuatro.** `cable.ts` (un hilo por invitado, canal propio, versión, lugar guardado) y `red.ts` (pedazos).
   Prueba: tres navegadores contra uno, directo y por el servidor, con red mala; recargar conserva el lugar.
2. **El Atraco compartido.** Enganches en `engine.ts`, `alerta.ts`, `guardias.ts`, `render.ts`; `partida.ts` nuevo.
   Prueba: puertas, llaves, cerraduras, bóveda secreta, cofres, tienda, celda, evento, piso siguiente; las dos salas quedan iguales.
3. **Jefes, pan y fuga.** Prueba: fases y piezas del jefe iguales en todos; el pan cambia de manos; salir y perder.
4. **Pantallas.** Sala de espera, panel de amigos, avisos, menú sin pausa, cambio de arma, resultado, entrada desde la guarida.
5. **Dureza.** Jugadores automáticos de 1, 2, 3 y 4.
6. **Comprobar todo.** Lo nuevo con navegadores de verdad y el juego de siempre idéntico: `igual`, huella, tsc 27, motor, Atraco y menús.
