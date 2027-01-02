// Taller de los guardias: lo que comparten los cinco estilos. Se dibujan con las mismas piezas que los jefes, en una hoja de 72 por 72 con
// los pies en (36, 62), y siempre miran a la izquierda. Cada parte va en su capa para que camine, respire, apunte y dispare.
import { halo, Pieza, R, type Color, type Fin, type Hoja, type Rampa } from '../jefes/taller';
import { alCompas, brazoLibre, cabecea, cuerpo, paso, tronco, type Cuerpo, type Zancada } from './paso';

export { halo, R, type Color, type Pieza, type Rampa };
export { atirones, brazoLibre, brinco, cabecea, cuerpo, paso, tronco } from './paso';
export const C = 36, G = 62, S = Math.sin;
export interface Andar {
  /** Segundos. */ t: number; /** Qué tanto camina, del 0 al 1. */ anda: number; /** Acaba de tirar o de pegar: de 1 a 0. */ tiro: number; /** Avisa que va a atacar, del 0 al 1. */ apunta: number;
  /** Hacia dónde apunta: -1 arriba, 1 abajo. */ baja: number; /** Lo que lleva recorrido, para lo que rueda. */ lejos: number; /** En qué parte de la zancada va, en radianes: una vuelta son dos pasos. */ fase: number; /** Hacia dónde va según para dónde mira: 1 de frente, -1 de reversa, 0 para arriba o para abajo. */ rumbo: number; /** Qué tanto se menea al andar: 0 con «Menos movimiento», que solo mueve las patas. */ brio: number; /** Su otro momento: la caja abierta, el farol rojo, el sartén arriba, el que duerme. */ abre: number;
  /** Para dónde tiene el escudo: 1 al frente, 0 de lado a cámara. */ frente: number; /** Con el escudo caído. */ caido: number;
}
export type Mueve = (t: number, a: Andar) => readonly number[];
/** Un trozo del dibujo. Se pinta la primera vez que se ocupa. */
export interface Trozo { haz: (p: Pieza) => void; fin: Fin; h?: Hoja | null }
/** Trozo, su eje y cómo se mueve: [x, y, giro, ancho, alto]. El `escudo` se acomoda hacia donde cubre; lo demás puede salir solo en su momento. */
export type Capa = [Trozo, number, number, Mueve?, ('escudo' | ((a: Andar) => boolean))?];
export type Encima = (c: CanvasRenderingContext2D, t: number, a: Andar) => void;
export interface Dibujo { sombra: number; /** Qué tan grande va. */ z?: number; capas: Capa[]; encima?: Encima; /** Todo el cuerpo a la vez: [x, y, giro, ancho, alto]. */ todo?: Mueve }
export type Cuadro = Record<string, Dibujo>;

export const LUZ: Fin = { canto: '#8fb4ff' };
export const H = (haz: Trozo['haz'], fin: Fin = LUZ): Trozo => ({ haz, fin });
/** Deja dibujado un trozo y lo devuelve ya recortado, contando desde los pies. */
export function saca(q: Trozo, z: number) { if (q.h === undefined) { const p = new Pieza(54, -80, 14, z, C, G); q.haz(p); q.h = p.fin(q.fin); } return q.h; }

// ---- Movimientos
export const sube = (v = 6, a = .8, d = 0): Mueve => (t, q) => [0, Math.round(S(t * v + d) * a * (.5 + q.anda * .9))];
/** El brazo del arma: apunta hacia arriba o hacia abajo y patea al tirar. */
export const patea = (v = 6, f = 4): Mueve => (t, q) => [q.tiro * f + alCompas(q, 1.4), S(t * v) * .8 * (1 - q.anda) + Math.abs(alCompas(q, 1.5)), q.tiro * .06 + alCompas(q) + S(t * v * .5) * .025 - q.baja * (.2 + q.apunta * .34) - (1 - Math.max(q.apunta, q.tiro)) * .1];
/** Un brazo suelto que corre. `s` dice cuál de los dos. */
export const corre = (s: number, a = .95): Mueve => (t, q) => [0, 0, s * S(q.fase) * a * q.anda * (.5 + .5 * q.brio) + S(t * 3) * .05];
/** Levanta la porra al avisar y la baja de golpe. */
export const garrote = (arriba = 1.15, abajo = .95): Mueve => (t, q) => [q.tiro * -3, Math.abs(alCompas(q, 1.6)), q.apunta * arriba - q.tiro * abajo + S(t * 6) * .07 * (1 - q.anda) + alCompas(q, .24)];
/** Aletea. */
export const aletea = (s: number, v = 11, a = .5, y: (t: number) => number = () => 0): Mueve => (t, q) => [0, y(t), s * (S(t * v) * a * (1 + q.anda * .3) - .1)];
export const flota = (v = 3, a = 2, d = -5) => (t: number) => S(t * v) * a + d;

/** Fogonazo en la boca del arma. */
export const fuego = (x: number, y: number, r = 7, color = '#ffb52e'): Encima => (c, _t, a) => {
  const k = a.tiro; if (k < .35) return; halo(c, x, y, r * 2 * k, color, .5); c.fillStyle = color; c.fillRect(x - r, y - 1, r, 3); c.fillRect(Math.round(x - r * .6), y - 3, Math.round(r * .5), 7); c.fillStyle = '#fff8dc'; c.fillRect(Math.round(x - r * .7), y, Math.round(r * .7), 1);
};
const NEGRO = R('#241a36');
export type Arma = 'pistola' | 'escopeta' | 'rifle' | 'lanza';
export const ARMA: Record<Arma, (p: Pieza, x: number, y: number, m: Rampa, cacha: Rampa) => void> = {
  pistola: (p, x, y, m, cacha) => { p.q(x - 3, y - 2, 4, 7, cacha, { bisel: 1 }).q(x - 12, y - 5, 14, 4.4, m, { m: 'metal' }).l(x - 11, y - 4, x - 1, y - 4, m[4]); },
  escopeta: (p, x, y, m, cacha) => { p.p([[x, y - 4], [x + 13, y - 2], [x + 14, y + 4], [x + 1, y + 1]], cacha).q(x - 24, y - 6, 27, 3, m, { m: 'metal' }).q(x - 23, y - 3, 22, 2.6, m, { m: 'metal' }).q(x - 15, y - 3.4, 8, 5, cacha, { bisel: 1.4 }); },
  rifle: (p, x, y, m, cacha) => { p.p([[x - 2, y - 4], [x + 13, y - 3], [x + 14, y + 4], [x + 2, y + 1]], cacha).q(x - 33, y - 5, 36, 2.4, m, { m: 'metal' }).q(x - 34, y - 6, 4, 4, m, { m: 'metal' }).q(x - 13, y - 3, 14, 3.4, cacha, { bisel: 1 }).c(x - 10, y - 9, 2.2, x + 1, y - 9, 2.2, m, { m: 'metal' }).q(x - 6, y - 7, 2, 2, m); },
  lanza: (p, x, y, m, cacha) => { p.p([[x + 1, y - 5], [x + 12, y - 3], [x + 12, y + 3], [x + 1, y + 1]], cacha).c(x - 17, y - 3, 4.4, x - 4, y - 3, 4.2, m, { m: 'metal' }).e(x - 18, y - 3, 2.4, 4.6, NEGRO, { m: 'mate' }).e(x - 4, y - 1, 6, 6, cacha, { m: 'brillo' }).e(x - 4, y - 1, 2.4, 2.4, m, { m: 'metal' }); },
};
export interface DosPatas { luz?: Fin; z?: number; sombra?: number; v?: number; pateo?: number; pierna?: (p: Pieza, s: number) => void; atras?: Capa[]; lejos?: (p: Pieza) => void; torso: (p: Pieza) => void; encimaTorso?: Capa[]; cabeza: (p: Pieza) => void; brazo?: (p: Pieza) => void; /** Cómo mueve el brazo de enfrente, si no es el de tirar. */ mueve?: Mueve; eje?: [number, number]; frente?: Capa[]; encima?: Encima; /** Cómo abre las patas y cómo lleva el cuerpo al andar, si no es como todos. */ zancada?: Zancada; anda?: Cuerpo }
/** Un guardia de dos patas. */
export const guardiaDe = (o: DosPatas): Dibujo => ({
  sombra: o.sombra ?? 14, z: o.z, encima: o.encima, todo: cuerpo(o.anda), capas: [...(o.atras ?? []),
    ...(o.pierna ? [1, -1].map((s): Capa => [H(p => o.pierna!(p, s), o.luz), C + s * 3, 47, paso(s, o.zancada)]) : []),
    ...(o.lejos ? [[H(o.lejos, o.luz), C + 10, 34, brazoLibre(1, o.v)] as Capa] : []),
    [H(o.torso, o.luz), C, 48, tronco(o.v)], ...(o.encimaTorso ?? []), [H(o.cabeza, o.luz), C, 28, cabecea(o.v, .9, -.6)],
    ...(o.brazo ? [[H(o.brazo, o.luz), ...(o.eje ?? [C - 4, 36] as [number, number]), o.mueve ?? patea(o.v, o.pateo ?? 4)] as Capa] : []), ...(o.frente ?? [])],
});
/** Ojo oscuro con ceja enojada, para caras claras. `s`: -1 el izquierdo, 1 el derecho. */
export const mira = (p: Pieza, x: number, y: number, s: number, c: Color = '#1c1230') => { for (let i = 0; i < 5; i++) p.raya(s < 0 ? x - 2 + i : x + 2 - i, y - 2 + (i > 2 ? 1 : 0), c); for (let i = 0; i < 3; i++) p.raya(x, y + i, c).raya(x + 1, y + i, c); p.raya(x, y, '#ffffff'); };
/** Ojo encendido, en rebanada enojada. */
export const ojo = (p: Pieza, x: number, y: number, s: number, c: Color = '#ffffff', w = 4) => { for (let i = 0; i < w; i++) { const X = s < 0 ? x + i : x - i, b = i > w / 2 - 1 ? 1 : 0; p.raya(X, y + b, c).raya(X, y + 1 + b, c); } };
/** Ojo cerrado. */
export const duerme = (p: Pieza, x: number, y: number, c: Color = '#1c1230') => { p.raya(x - 2, y, c).raya(x - 1, y + 1, c).raya(x, y + 1, c).raya(x + 1, y + 1, c).raya(x + 2, y, c); };
export const junta = <T,>(...f: ((p: T) => void)[]) => (p: T) => f.forEach(g => g(p));
/** Una moneda de pan. */
export const ORO = R('#ffc648');
export const moneda = (p: Pieza, x: number, y: number, r = 3.4) => { p.e(x, y, r, r, ORO, { m: 'metal' }).l(x, y - r * .5, x, y + r * .4, '#a8641c'); };
/** Lo que se mueve hacia donde cubre el escudo. */
export const escudo: Mueve = (t, q) => [Math.round(S(t * 2) * 1.2) - q.caido * 3, Math.round(S(t * 4 + 1) * .8) + q.caido * 9, q.caido * -.5];
