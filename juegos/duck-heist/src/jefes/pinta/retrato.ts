// El jefe de cerca, para los menús: la Colección, Cómo jugar y la página.
import { fichaDe, MEDIDA } from '../estilos';
import { adelanta, figuraDe, pintaCuerpo } from '../rig';

/** El cuadro en el que cabe de cuerpo entero, punto por punto. */
export const ladoEntero = (id: string) => Math.round(MEDIDA[fichaDe(id).nivel].alto * 1.36);
/** Su retrato en un cuadro de ese tamaño: de cuerpo entero si cabe, y si no, de la cabeza a donde alcance. */
export function pintaRetrato(c: CanvasRenderingContext2D, id: string, x: number, y: number, lado: number, con: { sinLuz?: boolean; fase?: number; t?: number } = {}) {
  const fase = con.fase ?? 0, m = MEDIDA[figuraDe(id, fase).f.nivel], cabe = m.alto * 1.25 < lado; adelanta([id], 999, fase);
  c.save(); c.beginPath(); c.rect(x, y, lado, lado); c.clip(); pintaCuerpo(c, { bossType: id, bossPhase: fase } as never, x + lado / 2, y + (cabe ? lado * .5 + m.alto * .6 : m.alto * 1.17), con.t ?? 1.2, { sinLuz: con.sinLuz }); c.restore();
}
/** De cuerpo entero, a ese alto y con los pies en (x, y). Para cuando el jefe es uno más en la escena. */
export function pintaEntero(c: CanvasRenderingContext2D, id: string, x: number, y: number, alto: number, con: { t?: number; gesto?: string; k?: number; golpe?: number; fase?: number; voltea?: boolean } = {}) {
  const fase = con.fase ?? 0, m = MEDIDA[figuraDe(id, fase).f.nivel], z = alto / m.alto; adelanta([id], 999, fase); c.save(); c.translate(x, y); c.scale(z, z); c.imageSmoothingEnabled = true; pintaCuerpo(c, { bossType: id, bossPhase: fase, gesto: con.gesto, gestoK: con.k ?? 0 } as never, 0, 0, con.t ?? 0, { golpe: con.golpe, voltea: con.voltea }); c.restore();
}
/** Los retratos salen de a pocos por cuadro: cada quien espera su turno. */
const fila: (() => void)[] = []; let anda = false;
function sigue() { const hasta = performance.now() + 7; do fila.shift()?.(); while (fila.length && performance.now() < hasta); if (fila.length) requestAnimationFrame(sigue); else anda = false; }
export function enTurno(f: () => void) { let va = true; fila.push(() => { if (va) f(); }); if (!anda) { anda = true; requestAnimationFrame(sigue); } return () => { va = false; }; }
