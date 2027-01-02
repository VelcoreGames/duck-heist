// Lo que se lleva en la mano, a cualquier ángulo.
import { hex, Lienzo, R, type Color } from './lienzo.ts';
import type { Traje } from './gente.ts';

/** Cuántos puntos de arte son uno de las medidas de abajo: con esto las armas y las herramientas le quedan a gente de 64 puntos. */
export const MANO = 1.6;
/** Dibuja algo inclinado: `q` dice el color en (u a lo largo, v de lado) y se gira punto por punto. */
function girado(lado: number, ang: number, e: number, q: (u: number, v: number) => Color | 0) { const L = Math.ceil(lado * e / 2) * 2, f = new Lienzo(L, L, L / 2, L / 2), co = Math.cos(ang), se = Math.sin(ang); for (let y = 1; y < L - 1; y++) for (let x = 1; x < L - 1; x++) { const a = (x + .5 - L / 2) / e, b = (y + .5 - L / 2) / e, c = q(a * co + b * se, -a * se + b * co); if (c) f.d[y * L + x] = c; } return f.orilla(); }
const METAL = [R.piedra, R.piedra, R.cobre, R.hierro];
export type Mano = 'hacha' | 'pico' | 'lanza' | 'espada' | 'pesca' | 'rodillo' | 'pala' | 'charola' | 'martillo';
/** `e`: a qué tamaño; los iconos lo piden más grande. */
export function enMano(que: Mano, nivel: number, ang: number, voltea = false, e = MANO): Lienzo {
  const M = METAL[nivel] ?? R.piedra, W = R.madera, k = voltea ? -1 : 1, palo = (u: number, v: number, a: number, b: number, g = 1.05) => u > a && u < b && Math.abs(v) < g ? W[v * k < -.35 ? 4 : v * k < .3 ? 3 : Math.sin(u * 2.3) > .6 ? 2 : 1] : 0, amarre = (u: number, v: number, a: number, b: number) => u > a && u < b && Math.abs(v) < 1.5 ? R.cuero[Math.floor(u * 1.6) % 2 ? 3 : 1] : 0;
  return girado(que === 'pesca' ? 64 : que === 'lanza' ? 60 : 48, ang, e, (u, v) => {
    const z = v * k; switch (que) {
      case 'hacha': if (u > 9 && u < 17 && z > -2.2 && z < 7.5 - Math.abs(u - 13) * .25 && z > (Math.abs(u - 13) - 3) * -1.2 - 2) return z > 6 ? M[4] : z > 4.4 ? M[3] : Math.abs(u - 12.4) < .4 ? M[4] : z > 1.6 ? M[2] : M[1]; return amarre(u, v, 8, 9.2) || amarre(u, v, -3.4, 1) || palo(u, v, -4, 18);
      case 'pico': { const c = u - 14 + z * z * .045; if (Math.abs(c) < 1.7 - Math.abs(z) * .06 && Math.abs(z) < 9.8 - Math.abs(c)) return Math.abs(z) > 7.4 ? M[4] : c > .7 ? M[4] : c > -.2 ? M[3] : c > -1 ? M[2] : M[1]; return amarre(u, v, 10.6, 12.4) || amarre(u, v, -3.4, 1) || palo(u, v, -4, 15.6); }
      case 'martillo': if (u > 11 && u < 18 && Math.abs(z) < 5) return u > 16.4 ? R.hierro[4] : Math.abs(z) > 4.3 ? R.hierro[2] : z < 0 ? R.hierro[3] : R.hierro[1]; return palo(u, v, -4, 12);
      case 'lanza': if (u > 17 && Math.abs(v) < (27 - u) * .4) return Math.abs(v) < .35 ? M[4] : z < 0 ? M[3] : M[1]; if (u > 14.6 && u <= 17.4 && Math.abs(v) < 1.7) return R.rojo[Math.floor(u * 2) % 2 ? 3 : 1]; return amarre(u, v, -2, 2.4) || palo(u, v, -11, 18);
      case 'espada': if (u > 3 && u < 22.6 && Math.abs(v) < Math.min(1.9, (22.6 - u) * .5)) return Math.abs(v) < .4 ? M[1] : z < -1.1 ? M[4] : z < 0 ? M[3] : z > 1.2 ? M[4] : M[2]; if (u > 1 && u <= 3.2 && Math.abs(v) < 4.6) return R.oro[z < -2.6 ? 4 : z < 1 ? 3 : 1]; if (u > -4 && u <= 1 && Math.abs(v) < 1.25) return R.cuero[Math.floor(u * 1.5 + 9) % 2 ? 2 : 1]; if (Math.hypot(u + 5, v) < 1.7) return R.oro[z < 0 ? 4 : 2]; return 0;
      case 'pesca': return u > -5 && u < 28 && Math.abs(v) < (u < 6 ? 1.3 : 1 - u * .018) ? (u > 1 && u < 5 ? R.cuero[Math.floor(u * 2) % 2 ? 3 : 1] : W[u < 1 ? 1 : z < -.1 ? 4 : 2]) : 0;
      case 'rodillo': if (u > 4 && u < 20 && Math.abs(v) < 3.4) return z < -2 ? R.tabla[4] : z < .8 ? R.tabla[3] : z > 2.3 ? R.tabla[1] : R.tabla[2]; return palo(u, v, -3, 24, 1.3);
      case 'pala': if (u > 15 && u < 25 && Math.abs(v) < 5.6 - Math.max(0, 17.5 - u)) return z < -3 ? R.tabla[4] : z > 3 ? R.tabla[2] : Math.abs(Math.sin(v * 2.2)) < .15 ? R.tabla[2] : R.tabla[3]; return palo(u, v, -6, 17);
      case 'charola': return Math.abs(u) < 2.4 && Math.abs(v) < 11 ? (u < -1.2 ? R.hierro[1] : Math.abs(v) > 9.6 ? R.hierro[4] : u > 1.4 ? R.hierro[4] : R.hierro[3]) : 0;
    }
  });
}
/** El brazo estirado hacia `ang`, desde el hombro (al centro) hasta la mano, que queda a `L` puntos. */
export function brazo(t: Traje, ang: number, L = 24): Lienzo {
  const f = new Lienzo(72, 72, 36, 36), g = t.cuerpo - 1, br = (t.sexo ? 2.9 : 3.7) + g * .5, co = Math.cos(ang), se = Math.sin(ang), codo = [36 + co * L * .5 - se * (co < 0 ? 1 : -1) * -3, 36 + se * L * .5 + Math.abs(co) * 3.4] as const, m = [36 + co * L, 36 + se * L] as const;
  f.tubo([[36, 36], [codo[0], codo[1]], [m[0], m[1]]], [br, br * .92, br * .74], t.piel); const k = t.estilo === 2 || t.estilo === 3 ? .92 : t.estilo === 4 ? .5 : .64, q: [number, number] = [codo[0] + (m[0] - codo[0]) * (k - .5) * 2, codo[1] + (m[1] - codo[1]) * (k - .5) * 2];
  f.tubo(k <= .5 ? [[36, 36], [codo[0], codo[1]]] : [[36, 36], [codo[0], codo[1]], q], [br + .8, br + .7, br * .74 + 1], t.ropa); f.bola(m[0], m[1], t.sexo ? 3.4 : 4, t.sexo ? 3.2 : 3.8, t.piel, { trama: 0, sube: .2 }); for (const d of [-1.4, .6, 2.4]) f.p(m[0] + d, m[1] + 1, t.piel[1]); return f.orilla(hex('#20100f'), .24);
}
/** La mano que agarra, con su pedazo de manga. */
export function puno(t: Traje) { const f = new Lienzo(16, 16, 8, 8); f.mancha([[4, 6], [9, 4], [13, 8], [11, 12], [6, 12]], t.piel, { b: 3.4 }); for (const x of [7, 9, 11]) f.linea(x, 6, x - .6, 10, t.piel[1]); return f.orilla(); }
export function bolillo() { const f = new Lienzo(26, 20, 13, 10); f.bola(13, 10, 9.6, 6.4, R.ceniza, { trama: .3 }); for (const [x, y] of [[8, 8], [15, 11], [18, 7], [10, 12]]) f.bola(x, y, 1.5, 1.1, R.hoja, { trama: 0 }); f.raya([[6, 9], [12, 7], [20, 9]], .9, R.ceniza[1]); return f.orilla(); }
