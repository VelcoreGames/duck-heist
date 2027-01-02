// Puros jefes en el plan y en lo guardado: los jefes forman fila al fondo y quien entra se les planta enfrente.
import { FINAL_BOSS_ID } from '../../game/bossExpansion';
import { disco, r } from '../../game/sala/pincel';
import { pintaEntero } from '../../jefes/pinta/retrato';
import { pato, salon } from './banco';

type Pincel = CanvasRenderingContext2D;
/** Uno de cada estilo, para que se vea que ninguno pelea igual. El de en medio es el que sigue. */
const FILA: string[][] = [['general_deposito', 'robot_cobrador', 'maestre_antidisturbios'], ['regente_bagel', 'director_omega', 'canciller_honk'], ['soberano_tostada', 'ministro_de_hierro', 'monarca_boveda'], [FINAL_BOSS_ID, 'zar_del_capital', 'madre_de_la_boveda']];

export function pintaFila(c: Pincel, w: number, h: number, t: number, o: { nivel: number; aspecto: string; /** Cuánto tapan el letrero y el botón de abajo, en puntos del dibujo. */ tapa?: number }) {
  const n = Math.max(0, Math.min(3, o.nivel - 1)), fila = FILA[n]; salon(c, w, h, [1, 2, 4, 5][n]);
  const libre = h - (o.tapa ?? 0), cx = Math.round(w / 2), alto = Math.min(104, libre * .58, w * .52), piso = Math.round(libre * .7);
  // La luz cae sobre ellos y lo demás queda a oscuras.
  c.fillStyle = '#12081caa'; c.fillRect(0, 0, w, h); for (const [k, a] of [[1.1, '26'], [.8, '2e'], [.5, '34']] as const) disco(c, cx, piso, alto * k, `#ff7a66${a}`, .42);
  const pinta = (id: string, x: number, y: number, a: number, i: number, voltea = false) => pintaEntero(c, id, x, y, a, { t: t + i * 1.7, voltea });
  pinta(fila[1], cx - alto * .68, piso - alto * .1, alto * .76, 1, true); pinta(fila[2], cx + alto * .68, piso - alto * .1, alto * .76, 2); pinta(fila[0], cx, piso, alto, 0);
  // Quien entra, chiquito y de frente a ustedes: se nota de qué tamaño es el problema.
  const y = Math.min(h - 4, piso + Math.round(alto * .34)), lado = Math.round(Math.max(24, alto * .36)); disco(c, cx, y - 1, lado * .5, '#0b061488', .35); pato(c, o.aspecto, cx - lado / 2, y + 1, lado, t); r(c, 0, 0, w, 1, '#12081c');
}
