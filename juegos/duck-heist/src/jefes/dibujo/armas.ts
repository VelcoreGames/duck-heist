// Las armas. El cero es la mano que la agarra; con el brazo en reposo apunta hacia arriba.
import { R, type Pieza, type Rampa } from '../taller';
import type { Arma } from '../estilos';
import { estrella, NEGRO, ORO, ROJO } from './cabezas';

const MADERA = R('#a86a3c'), OSCURA = R('#5b3526'), ACERO = R('#aab4d8'), ME = { m: 'metal' } as const, BR = { m: 'brillo' } as const;
type P2 = [number, number];
export function arma(p: Pieza, x: number, y: number, e: number, cual: Arma, col: Rampa, quemada = false) {
  const X = (a: number) => x + a * e, Y = (b: number) => y + b * e, P = (l: P2[], r: Rampa, o: object = {}) => p.p(l.map(([a, b]) => [X(a), Y(b)] as P2), r, { bisel: 2 * e, ...o }), C = (a: number, b: number, r0: number, c: number, d: number, r1: number, r: Rampa, o: object = {}) => p.c(X(a), Y(b), r0 * e, X(c), Y(d), r1 * e, r, o), E = (a: number, b: number, u: number, v: number, r: Rampa, o: object = {}) => p.e(X(a), Y(b), u * e, v * e, r, o);
  const ac = quemada ? R('#aab4d8', '#1a0c30') : ACERO, palo = quemada ? R('#53283a', '#0c0418', '#e08a50') : MADERA;
  switch (cual) {
    case 'mazo': C(3, 20, 2.4, -3, -44, 2.4, palo); P([[-20, -68], [12, -71], [15, -46], [-17, -43]], ORO, { ...ME, bisel: 4 * e }); P([[-21, -65], [-15, -66], [-12, -44], [-18, -43]], col, ME); P([[7, -69], [13, -70], [16, -48], [10, -47]], col, ME); break;
    case 'hacha': C(2, 20, 2.2, -2, -60, 2.2, palo); P([[-1, -66], [-9, -70], [-21, -64], [-25, -50], [-21, -38], [-13, -44], [-1, -48]], ac, { ...ME, bisel: 4 * e }); P([[2, -62], [12, -58], [10, -50], [2, -50]], ac, ME); p.q(X(-4), Y(-64), 7 * e, 18 * e, col, ME); E(-1, -66, 2.6, 2.6, ORO, ME); break;
    case 'llave': C(0, 20, 2.8, 0, -50, 2.8, ORO, ME); p.e(X(0), Y(-62), 12 * e, 11.4 * e, ORO, ME).borra((a, b) => Math.hypot((a - X(0)) / (6.2 * e), (b - Y(-62)) / (5.8 * e)) < 1); E(0, -49, 5, 2.8, ORO, ME); E(0, -43, 4, 2.2, ORO, ME); P([[-2, 4], [-15, 4], [-15, 10], [-10, 10], [-10, 13.5], [-15, 13.5], [-15, 19], [-2, 19]], ORO, ME); break;
    case 'espada': P([[-4, -14], [4, -14], [4.6, -62], [0, -74], [-4.6, -62]], ac, { ...ME, bisel: 3.4 * e }); p.l(X(0), Y(-16), X(0), Y(-64), ac[1], e); P([[-13, -15], [13, -15], [10, -10], [-10, -10]], ORO, ME); C(0, -10, 2.2, 0, 7, 2.2, OSCURA); E(0, 9, 3.6, 3.6, col, BR); break;
    case 'lanza': C(1, 24, 2, -1, -64, 2, palo); P([[-1, -88], [6, -72], [3, -62], [-5, -62], [-8, -72]], ac, { ...ME, bisel: 3 * e }); p.q(X(-4), Y(-64), 7 * e, 4 * e, ORO, ME); P([[2, -60], [16, -56], [10, -50], [15, -44], [2, -48]], col, { bisel: 1 }); break;
    case 'rodillo': C(0, 16, 2.4, 0, -60, 2.4, OSCURA); C(0, -4 - 8, 6.4, 0, -46, 6.4, R('#e0b070'), BR); E(0, -62, 3.4, 3.4, col, BR); for (const b of [-18, -30, -40]) p.l(X(-5), Y(b), X(5), Y(b - 1), R('#e0b070')[2]); break;
    case 'tolete': C(0, 8, 2.6, -1, -40, 3.4, NEGRO, BR); C(0, -8, 2, 9, -8, 2, NEGRO, BR); p.q(X(-3.6), Y(-14), 7 * e, 3 * e, ORO, ME); break;
    case 'portafolio': C(0, 0, 1.4, 0, -4, 1.4, NEGRO); P([[-20, 4], [16, 4], [18, 28], [-22, 28]], OSCURA, { ...BR, bisel: 3 * e }); p.q(X(-21), Y(12), 38 * e, 2.4 * e, NEGRO); for (const a of [-12, 7]) p.q(X(a), Y(10), 5 * e, 6 * e, ORO, ME); p.q(X(-8), Y(0), 12 * e, 4 * e, NEGRO, BR); break;
    case 'baston': C(1, 26, 2, 0, -30, 2, palo, BR); E(0, -38, 8, 8, col, BR); p.p([[X(-10), Y(-30)], [X(10), Y(-30)], [X(6), Y(-25)], [X(-6), Y(-25)]], ORO, { ...ME, bisel: 1 }); for (const a of [-7, 0, 7]) P([[a - 2, -44], [a, -52], [a + 2, -44]], ORO, { ...ME, bisel: 1 }); break;
    case 'cadena': for (let i = 0; i < 6; i++) E(-1 - i * 2, 6 + i * 5, 2.8, 3.4, i % 2 ? ac : R('#6f7aa6'), ME); E(-15, 42, 12, 11.6, NEGRO, BR); for (let i = 0; i < 7; i++) { const a = i * .9; P([[-15 + Math.cos(a - .25) * 11, 42 + Math.sin(a - .25) * 11], [-15 + Math.cos(a) * 18, 42 + Math.sin(a) * 17], [-15 + Math.cos(a + .25) * 11, 42 + Math.sin(a + .25) * 11]], ac, { ...ME, bisel: .8 }); } break;
    case 'guadana': C(3, 30, 2.1, -4, -62, 2.1, palo); P([[-5, -66], [-18, -69], [-28, -60], [-31, -42], [-23, -52], [-15, -56], [-5, -55]], ac, { ...ME, bisel: 3 * e }); P([[-3, -66], [9, -69], [4, -58], [-3, -57]], ac, ME); if (quemada) { p.l(X(-14), Y(-56), X(-22), Y(-52), '#ffb02e', e); p.l(X(-23), Y(-51), X(-30), Y(-43), '#ff6a1e', e); } p.q(X(-8), Y(-64), 9 * e, 8 * e, ORO, ME); break;
    case 'sarten': C(0, 10, 2.6, 0, -24, 2.6, OSCURA, BR); E(0, -42, 19, 18, NEGRO, ME); E(0, -42, 14.6, 13.6, R('#4a4568'), ME); break;
    case 'campana': C(4, 20, 2.3, 0, -44, 2.3, palo); P([[-14, -44], [-17, -55], [-12, -66], [0, -71], [12, -66], [17, -55], [14, -44]], ORO, { ...ME, bisel: 5 * e, curva: .8 }); p.q(X(-19), Y(-46), 38 * e, 4.6 * e, R('#e09a2e'), ME); E(0, -39, 3.6, 3.6, NEGRO, BR); estrella(p, X(0), Y(-56), 7 * e, ROJO); break;
    case 'silla': for (const a of [-13, 11]) C(a, 16, 1.7, a - 2, -52, 1.7, ac, ME); C(-15, -52, 1.7, 9, -52, 1.7, ac, ME); P([[-14, -48], [10, -48], [10, -32], [-14, -32]], col, { ...BR, bisel: 2 * e }); P([[-15, -12], [13, -12], [14, -4], [-15, -4]], col, { ...BR, bisel: 2 * e }); C(-13, 6, 1.4, 11, 6, 1.4, ac, ME); break;
  }
}
