# Menús (la guarida) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reemplazar los dos juegos de menús (lienzo en PC, HTML en celular) por uno solo en HTML con el aspecto de la trastienda de la panadería.

**Architecture:** Todo vive en `src/menus/`. `Menus.tsx` elige la pantalla a partir del estado del motor y la dibuja sobre el lienzo; las pantallas llaman a un objeto `Acciones` que envuelve las funciones que ya existen en el motor. Un lienzo lógico (1280×720 en amplio, 844×390 en compacto) se agranda con una sola escala `--u`.

**Tech Stack:** React 19, TypeScript, CSS propio, Canvas 2D (dibujos del juego), Python + Pillow (escenas), Playwright (recorridos).

**Spec:** `docs/superpowers/specs/2026-12-27-menus-guarida-design.md`

## Global Constraints

- Direcciones, claves de `localStorage`, nube, `GameState`, precios, premios y dificultad no cambian.
- Texto ≥16 px en amplio y ≥14 px en compacto; botones ≥44 px en compacto; contraste ≥4.5:1.
- Español de México, tuteo, sin mayúsculas sostenidas, sin emojis, sin las palabras retiradas de la sección 5 del diseño.
- Escenas nuevas: ≤300 KB en total, generadas por `tools/menus_gen.py`.
- `public/duck-heist-gameplay.webp` no se toca; `dist/` no se edita a mano; nada va a `main` sin el visto bueno del dueño.
- `npx tsc --noEmit` ≤40 errores; `?auditoria=1` sin fallas y ≥634 en las dos rutas.
- Volver siempre arriba a la derecha, monedas a su izquierda. "Seguir" en el mapa y "No cambiar" en el cambio de arma ocupan ese lugar.

## Review Focus

1. Botón que ya venías apretando cuando salta el cambio de arma o la recompensa → no debe elegir nada (tarea 5).
2. Guardado viejo con atraco a medias, teclas cambiadas y aspectos comprados → abre igual (tarea 8).
3. Ventana de proporción rara (1024×768, 2560×1080, 667×375, celular con muesca) → nada cortado ni encimado (tareas 2 a 6).
4. Sin monedas, sin historial, sin récords, todo por descubrir → cada pantalla dice algo útil, nunca un hueco (tareas 3 y 4).
5. Escribir en el código del atraco letras que son atajos (F, M, Q, E, Esc, Enter) → se escriben y no disparan el atajo (tarea 3).

---

### Task 1: Base: escenas, letras, nombres, foco, acciones

**Files:**
- Create: `tools/menus_gen.py`, `src/menus/arte/*.png`, `src/menus/nombres.ts`, `src/menus/foco.ts`, `src/menus/acciones.ts`, `src/menus/estado.ts`, `src/menus/contexto.ts`, `src/menus/piezas.tsx`, `src/menus/dibujos.tsx`, `src/menus/menus.css`
- Modify: `src/game/controls.ts` (`keyLabel`), `src/game/gamepad.ts`, `package.json`
- Test: `src/menus/revision.tsx`

**Interfaces — Produces:**
- `estado.ts`: `type Pantalla`, `pantallaDe(e: GameEngine): Pantalla | null`, `esOpaca(e: GameEngine): boolean`
- `nombres.ts`: `nombre(texto: string): string`, `tecla(k: string): string`, `tiempo(frames: number): string`, `numero(n: number): string`
- `foco.ts`: `masCercano(desde: Caja, cajas: Caja[], dir: Dir): number`, `class Foco` con `mover(dir)`, `aceptar()`, `recordar()`, `restaurar()`, `olvidar(p)`
- `acciones.ts`: `crearAcciones(e, d: { pantallaCompleta(): void; refrescar(): void }): Acciones`
- `gamepad.ts`: `PadAction` suma `'previousTab' | 'nextTab'`; `live` exige también `!e.activeSwap`

- [ ] Pruebas en `revision.tsx`: `nombre('CASCO DE PAN')==='Casco de pan'`, `nombre('CAFÉ DEL OXXO')==='Café del OXXO'`, `nombre('REVÓLVER .357')==='Revólver .357'`, `nombre('PISTOLA 9 MM')==='Pistola 9 mm'`; `keyLabel('arrowup')==='↑'`, `keyLabel(' ')==='ESPACIO'`; `masCercano` en una cuadrícula de 3×3 llega al vecino correcto en las cuatro direcciones y devuelve −1 en el borde
- [ ] Implementar, generar escenas y comprobar que pesan ≤300 KB
- [ ] Commit

### Task 2: Guarida y conexión con App

**Files:** Create `src/menus/Menus.tsx`, `src/menus/pantallas/Guarida.tsx`; Modify `src/App.tsx`, `src/game/render.ts` (`renderUI`), `src/cloud/AccountGate.tsx`; Create `src/cloud/cuenta.ts` (contexto)

**Interfaces — Consumes:** Task 1. **Produces:** `<Menus e acciones medida? movil />`; `CuentaContexto` con `{estado, nombre, correo, mensaje, ocupado, sincronizar, cerrarSesion, crearCuenta, entrar}`

- [ ] Prueba: en los seis tamaños la guarida muestra sus 9 destinos, ninguno se sale ni se encima, ≥44 px en compacto
- [ ] El teclado, el control y el ratón en estados de menú pasan por `Menus`; el lienzo no se dibuja si `esOpaca(e)`
- [ ] Commit

### Task 3: Plan, atraco guardado, diario y confirmar

**Files:** Create `pantallas/Plan.tsx`, `pantallas/Guardado.tsx`, `pantallas/Diario.tsx`, `pantallas/Confirmar.tsx`

- [ ] Prueba: escribir `FMQE-1` en el código deja `engine.seedInput==='FMQE-1'` y el estado sigue en `DIFFICULTY`; Loco por el pan cerrado no inicia; confirmar abre con el foco en cancelar; cancelar regresa al estado anterior
- [ ] Commit

### Task 4: Mejoras, armario, colección, carrera, ajustes, controles y cómo jugar

**Files:** Create `pantallas/Mejoras.tsx`, `Armario.tsx`, `Coleccion.tsx`, `Carrera.tsx`, `Ajustes.tsx`, `ComoJugar.tsx`

- [ ] Prueba: con 0 monedas ningún botón de compra resta monedas; con 40 "Hornear por 20" deja 20 y sube un nivel; las seis pestañas de Colección suman `CATALOG.length`; Carrera vacía muestra "Todavía no hay atracos"; reasignar una tecla usada intercambia y avisa
- [ ] Commit

### Task 5: Pausa, lo que llevo, mapa, cambios y recompensa

**Files:** Create `pantallas/Pausa.tsx`, `LoQueLlevo.tsx`, `Mapa.tsx`, `Cambio.tsx`, `Recompensa.tsx`; Modify `src/game/render.ts` (`renderPrompts`)

- [ ] Prueba: durante los primeros 250 ms `aceptar()` no cambia nada en cambio de arma ni en recompensa, después sí; el mapa muestra exactamente `visibleRoomKeys(e)` salas; el orden de la pausa deja al fondo Empezar de nuevo y Abandonar
- [ ] Commit

### Task 6: Ticket en sus cuatro versiones

**Files:** Create `pantallas/Ticket.tsx`; Modify `src/game/career.ts` (textos y lista de encargos cobrados en el atraco)

- [ ] Prueba: atraco perdido, ganado, sin fin y diario muestran sus renglones; un encargo cobrado sale impreso con su premio
- [ ] Commit

### Task 7: Entrada, cuenta y avisos de celular

**Files:** Modify `src/cloud/AccountFrame.tsx`, `AccountGate.tsx`, `src/TouchNotice.tsx`, `src/TouchControls.tsx`, `src/index.css`

El dueño publicó un rediseño del acceso el mismo día. Se respeta su composición y solo se alinean letra, colores, botones y textos.

- [ ] Commit

### Task 8: Retirar lo viejo y comprobar todo

**Files:** Delete `src/MobileMenus.tsx`, `src/game/mobileMenuStates.ts`, `careerUI.ts`, lo no usado de `collectionUI.ts`, `controlsUI.ts`, `dailyChallengeUI.ts`, `render.ts`, `layout.ts`, `floorMap.ts`; Modify `src/game/selftest.ts`, `README.md`; Create `tools/menus_prueba.cjs`

- [ ] Las comprobaciones de `selftest.ts` que miden rectángulos del menú viejo se sustituyen por las de `revision.tsx`
- [ ] `tools/menus_prueba.cjs`: recorrido solo con flechas, solo con control simulado, solo con ratón y solo con toques; guardado viejo; capturas de todas las pantallas
- [ ] Las nueve pruebas de la sección 10 del diseño, con su resultado escrito en el README
- [ ] Commit y push
