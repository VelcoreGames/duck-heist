// La luz de la orilla: en los suelos oscuros cada guardia lleva un filo del color del foco de ese lugar, para que se le vea todo el cuerpo.
import { PALETAS } from '../game/sala/paletas';
import { TABLON } from '../tren/pinta/techo';

const luz = (h: string) => { const [a, b, c] = [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * a + .7152 * b + .0722 * c; };
const TINTA = luz('#1d1026'), oscuro = (l: string[]) => Math.min(...l.map(luz)) + .05 < (TINTA + .05) * 3;
const SUELO = PALETAS.map(p => oscuro([p.a, p.b, p.via]) ? p.foco : undefined), TECHO = PALETAS.map(p => oscuro([p.cara, p.caraS, TABLON]) ? p.foco : undefined);
/** El filo que toca en ese suelo, o nada si es claro y el contorno ya se distingue. `piso` es el de las paletas: 0 a 5 el banco, 6 a 9 el tren. */
export const filoDe = (piso: number, techo?: boolean) => (techo ? TECHO : SUELO)[piso];
