// El paso: cómo camina un guardia. De lo que avanza de verdad sale en qué parte de la zancada va (`fase`), y de ahí salen las patas,
// los brazos, el cuerpo y la cabeza. Así el pie se queda donde pisó: quien va rápido da más pasos y quien se detiene, se detiene.
import type { Andar, Mueve } from './taller';

const S = Math.sin, K = Math.cos, PI = Math.PI, lado = (q: Andar) => Math.abs(q.rumbo);
export const VUELTA = PI * 2;
/** Lo que avanza en una vuelta, o sea dos pasos. Quien corre abre más la zancada. */
export const zancada = (vel: number, z = 1) => (19 + 14 * Math.min(vel, 3)) * z;
/** Los juguetes no doblan las rodillas: van de posición en posición, ocho por vuelta. */
export const atirones = (f: number) => Math.round(f / (PI / 4)) * (PI / 4);
type Ritmo = (f: number) => number;
const suave: Ritmo = f => f;
export interface Zancada { /** Cuánto abre la pata, en radianes. */ abre?: number; /** Cuánto se juntan las dos al ir de lado, para que se crucen y no parezca que va abierto. */ junta?: number; /** Cuánto levanta el pie. */ alza?: number; /** Cuánto dobla la rodilla. */ dobla?: number; ritmo?: Ritmo; /** Su lugar en la vuelta, para las de cuatro patas. */ va?: number }
/** Una pata. `s` dice cuál: cuando una va adelante, la otra va atrás. De lado da zancadas; para arriba y para abajo, levanta las rodillas. */
export const paso = (s: number, o: Zancada = {}): Mueve => {
  const { abre = .6, junta = 4.4, alza = 1.2, dobla = .16, ritmo = suave, va = s > 0 ? 0 : PI } = o;
  return (_t, q) => { if (q.anda < .02) return QUIETA; const f = ritmo(q.fase) + va, l = lado(q), sube = Math.max(0, K(f)), atras = Math.max(0, -S(f) * q.rumbo); return [-s * junta * l * q.anda, -(sube * (alza + 2.6 * (1 - l)) + atras * abre * 4) * q.anda, S(f) * abre * (.2 + .8 * l) * q.anda, 1, 1 - sube * (dobla + .2 * (1 - l)) * q.anda]; };
};
const QUIETA = [0, 0, 0] as const;
export interface Cuerpo { /** Cuánto baja al abrir las patas. */ baja?: number; /** Cuánto se ladea con cada paso. */ ladea?: number; /** Cuánto se echa hacia donde va. */ echa?: number; /** Cuánto brinca entre paso y paso. */ brinca?: number; ritmo?: Ritmo }
/** Todo el cuerpo: baja al abrir las patas, sube al juntarlas, se ladea con cada paso y se echa hacia donde va. */
export const cuerpo = (o: Cuerpo = {}): Mueve => {
  const { baja = .8, ladea = .045, echa = .055, brinca = 1.2, ritmo = suave } = o;
  return (_t, q) => { if (q.anda < .02) return QUIETA; const f = ritmo(q.fase), a = Math.abs(S(f)); return [0, (a * baja * lado(q) - (1 - a) * brinca) * q.anda, (S(f) * ladea * (1.5 - .5 * lado(q)) - q.rumbo * echa) * q.anda * q.brio]; };
};
/** La cabeza se adelanta y se atrasa con cada paso, como las aves. */
export const cabecea = (v = 6, a = .9, d = 0, largo = 1.2, ritmo: Ritmo = suave): Mueve => (t, q) => { const f = ritmo(q.fase), g = q.anda * q.brio; return [-S(f * 2 + .7) * largo * g, Math.round(S(t * v + d) * a * .5 * (1 - q.anda)) + Math.round(K(f * 2 - .5) * 1.1 * g), -S(f) * .06 * g]; };
/** El tronco respira quieto y gira los hombros al andar. */
export const tronco = (v = 6, a = .8, ritmo: Ritmo = suave): Mueve => (t, q) => [S(ritmo(q.fase)) * .7 * q.anda * q.brio, Math.round(S(t * v) * a * .5 * (1 - q.anda)), S(ritmo(q.fase)) * .035 * q.anda * q.brio];
/** Un brazo que cuelga y se balancea al revés que la pata de su lado. */
export const brazoLibre = (s: number, v = 6, a = .62, ritmo: Ritmo = suave): Mueve => (t, q) => { const f = S(ritmo(q.fase)), g = q.anda * (.55 + .45 * q.brio); return [-s * f * 1.2 * g, S(t * v + .5) * (1 - q.anda) * .8 - Math.abs(f) * .8 * g, -s * f * a * g - .05 * g + S(t * v * .5) * .06 * (1 - q.anda)]; };
/** Lo que se le suma al brazo del arma mientras camina: va al compás, y se queda firme en cuanto apunta. */
export const alCompas = (q: Andar, a = .11) => S(q.fase) * a * q.anda * (.5 + .5 * q.brio) * (1 - Math.max(q.apunta, q.tiro));
/** Brinco entero por vuelta: sube, y al caer se aplasta. */
export const brinco = (alto = 5, aplasta = .12, ritmo: Ritmo = suave): Mueve => (_t, q) => { const a = Math.abs(S(ritmo(q.fase))), g = q.anda * (.45 + .55 * q.brio), p = Math.max(0, 1 - a * 3) * aplasta * g; return [0, -a * alto * g, S(q.fase) * .05 * g, 1 + p, 1 - p]; };
