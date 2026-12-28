// El camino de los guardias: si hay un mueble entre ellos y el pollito, lo rodean en vez de empujarlo.
// Trabaja por casillas de la sala; el motor le dice qué casilla está ocupada y si un cuerpo cabe en un punto.
import { ROOM_HEIGHT as ALTO, ROOM_WIDTH as ANCHO, TILE_SIZE as T } from '../game/constants';

/** Pasos que faltan hasta el pollito desde cada casilla. -1 = no se puede llegar. */
export type Campo = Int16Array;
type Ocupada = (x: number, y: number) => boolean;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const casilla = (v: number, tope: number) => Math.max(1, Math.min(tope - 2, Math.floor(v / T)));

/** Mide los pasos desde el pollito hacia toda la sala. Cuesta lo mismo que mirar cada casilla una vez. */
export function mideCampo(ocupada: Ocupada, x: number, y: number): Campo {
  const campo = new Int16Array(ANCHO * ALTO).fill(-1), cola = [casilla(y, ALTO) * ANCHO + casilla(x, ANCHO)]; campo[cola[0]] = 0;
  for (let i = 0; i < cola.length; i++) {
    const n = cola[i], cx = n % ANCHO, cy = (n - cx) / ANCHO;
    for (let k = 0; k < 4; k++) {
      const nx = cx + LADOS[k][0], ny = cy + LADOS[k][1], m = ny * ANCHO + nx;
      if (nx < 1 || ny < 1 || nx > ANCHO - 2 || ny > ALTO - 2 || campo[m] >= 0 || ocupada(nx, ny)) continue;
      campo[m] = campo[n] + 1; cola.push(m);
    }
  }
  return campo;
}

/** Hacia dónde caminar desde (x, y) para llegar por el camino corto: el punto más lejano del camino al que se va derecho. */
export function siguiente(campo: Campo, ocupada: Ocupada, x: number, y: number, derecho: (x: number, y: number) => boolean): { x: number; y: number } | null {
  let cx = casilla(x, ANCHO), cy = casilla(y, ALTO), meta: { x: number; y: number } | null = null;
  for (let paso = 0; paso < 8; paso++) {
    // Detrás de un mueble se puede estar parado aunque su casilla cuente como ocupada: de ahí se sale por donde quepa.
    const aqui = campo[cy * ANCHO + cx], tope = aqui < 0 ? Infinity : aqui, salidas: { v: number; x: number; y: number }[] = [];
    for (const [dx, dy] of LADOS) {
      const nx = cx + dx, ny = cy + dy, v = nx < 1 || ny < 1 || nx > ANCHO - 2 || ny > ALTO - 2 ? -1 : campo[ny * ANCHO + nx];
      // En diagonal solo si las dos esquinas están libres: si no, el cuerpo se atora con el mueble.
      if (v >= 0 && v < tope && !(dx && dy && (ocupada(nx, cy) || ocupada(cx, ny)))) salidas.push({ v, x: nx, y: ny });
    }
    salidas.sort((a, b) => a.v - b.v);
    const va = salidas.find(s => derecho((s.x + .5) * T, (s.y + .5) * T));
    if (!va) {
      // Pegado a una esquina: primero al centro de su casilla y de ahí sigue.
      const m = { x: (cx + .5) * T, y: (cy + .5) * T }; return meta ?? (aqui > 0 && Math.hypot(m.x - x, m.y - y) > 2 ? m : null);
    }
    meta = { x: (va.x + .5) * T, y: (va.y + .5) * T }; cx = va.x; cy = va.y; if (!va.v) break;
  }
  return meta;
}
