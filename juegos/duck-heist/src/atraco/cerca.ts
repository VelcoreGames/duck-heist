// Las armas de cerca: no avientan nada. El pollito suelta el golpe y, durante unos cuadros, le pega a todo lo que tenga enfrente.
// Qué tan lejos llega y qué hace cada una está en `cerca`, en su ficha (data.ts). Aquí están la cuenta de a quién alcanza y el ritmo;
// el motor pasa cada golpe por la misma puerta que las balas (pasoBala, con `corte`), así respeta escudos, cajas, piezas de los
// jefes y todo lo que traigas encima. El movimiento se dibuja en pintaCerca.ts.
import { WEAPONS, type WeaponDef } from '../game/data';
import type { Enemy, GameEngine, RoomContent } from '../game/types';
import { dormido } from '../tren/gente';

/** El golpe que trae el pollito en las manos. */
export interface Tajo {
  arma: string;
  /** Hacia dónde va, y qué número es de los seguidos: el primero es 0. */
  a: number; n: number;
  /** Cuadros que lleva; los que tarda en pegar, los que pasa pegando y los que dura todo. */
  t: number; tarda: number; dura: number; total: number;
  alcance: number; arco: number; golpe: number; quema: boolean;
  /** A quiénes ya les pegó este golpe. */
  ya: number[];
  /** El de un amigo: se ve, pero no pega. */
  deOtro?: boolean;
}
type Pollito = GameEngine['player'];
export const esDeCerca = (id: string | undefined) => !!id && !!WEAPONS[id]?.cerca;
/** Todavía cuenta como seguido si el siguiente sale antes de esto. */
const SEGUIDO = 22;
const VUELTA = Math.PI * 2;

/** Empieza un golpe. `cada` son los cuadros que faltan para el que sigue: con mejoras de rapidez, todo el movimiento se aprieta. */
export function nuevoTajo(p: Pollito, w: WeaponDef, a: number, cada: number, golpe: number, quema: boolean, abre = 1, lejos = 1): Tajo {
  const k = w.cerca!, j = p.tajo, n = j && j.arma === w.id && j.t <= j.total + SEGUIDO ? j.n + 1 : 0, tercero = !!k.vuelta && n % k.vuelta === k.vuelta - 1, tarda = Math.min(k.tarda, Math.floor(cada * .5));
  return { arma: w.id, a, n, t: 0, tarda, dura: k.dura, total: Math.max(cada, tarda + k.dura + 2), alcance: k.alcance * lejos + (tercero ? 4 : 0), arco: tercero ? VUELTA : Math.min(VUELTA, k.arco * abre), golpe: golpe * (tercero ? 1.5 : 1), quema, ya: [] };
}
export const esVuelta = (j: Tajo) => j.arco >= VUELTA - .01;
export const pegando = (j: Tajo) => j.t >= j.tarda && j.t < j.tarda + j.dura;
/** Cuánto se sale de la mira este ángulo. */
const aparte = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** ¿Alcanza a algo redondo que está ahí? Cuenta la orilla, no el centro. */
export function alcanza(j: Tajo, x: number, y: number, ex: number, ey: number, rx: number, ry: number): boolean {
  const dx = ex - x, dy = ey - y, d = Math.hypot(dx, dy); if (d < 1) return true;
  const c = dx / d, s = dy / d, r = rx * ry / Math.hypot(ry * c, rx * s); if (d - r > j.alcance) return false;
  return esVuelta(j) || d <= r || aparte(Math.atan2(dy, dx), j.a) <= j.arco / 2 + Math.asin(Math.min(1, r / d));
}
/** Los puntos del golpe, del más derecho al más abierto: con ellos se busca a qué parte de un jefe le da. */
export function* puntosDe(j: Tajo, x: number, y: number): Generator<[number, number]> {
  for (let g = 0; g <= j.arco / 2 + .01; g += .22) for (const s of g ? [1, -1] : [1]) for (let d = 0; d <= j.alcance + 3; d += 4) yield [x + Math.cos(j.a + g * s) * d, y + Math.sin(j.a + g * s) * d];
}

/** Los Cuchillos de mantequilla: cada golpe seguido al mismo guardia pega más, hasta el doble. */
const PICA = { cada: .1, max: 10, dura: 75 };
export function picadas(e: GameEngine, q: Enemy, max = PICA.max, de = 1): number {
  const n = q.picado && e.frame - q.picado.cuadro <= PICA.dura ? Math.min(max, q.picado.n + de) : 0; q.picado = { n, cuadro: e.frame }; return 1 + n * PICA.cada;
}
/** ¿Está para agarrarlo desprevenido? Dormido, mareado, o todavía no se dan cuenta de que entraste. */
export const distraido = (c: RoomContent, q: Enemy) => (c.seDanCuenta ?? 0) > 0 || dormido(q) || (q.stunned ?? 0) > 0;
