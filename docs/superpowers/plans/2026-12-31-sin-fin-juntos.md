# Atraco sin fin juntos: plan

Diseño: `docs/superpowers/specs/2026-12-31-sin-fin-juntos-design.md`. Todo va en PC y en celular. Primero la prueba que falla.

1. **Motor.** `engine.ts`: el director con `engine.juntos`, guardar y seguir una partida entre varios, nada que escriba en lo de
   quien juega solo. `types.ts`: lo que el motor pregunta.
2. **Rondas compartidas.** `partida.ts`, `fotos.ts`. Situaciones en `tools/juntos/prueba.cjs`: `sinfin` (empezar, escoger, ronda
   siguiente, jefe, mercado), `cajas` (el tiempo para escoger), `caen` (caer, levantarse al cerrar la ronda, perder), `vuelve`
   (recargar los dos, llegar tarde).
3. **Pantallas.** Escoger el modo, aviso de a quién se espera, tiempo que queda, cuenta final. PC y celular, 2 a 4.
4. **Dureza.** `robots.cjs` y `dureza.cjs` con Sin fin, de 1 a 4.
5. **Comprobar todo.** El Atraco entre varios y el juego de siempre iguales, tsc 27, README, versión.
