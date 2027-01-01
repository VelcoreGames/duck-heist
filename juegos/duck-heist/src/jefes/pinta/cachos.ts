// Lo que se le va cayendo a un jefe: sale volando, rebota y se queda un rato tirado en el piso. También los truenos de cuando revienta.
import type { Enemy, RoomContent } from '../../game/types';
import { avisos } from '../caidas';
import { formaDe, medidaDe } from '../estilos';
import { seLeCae } from '../rig';
import { azar, type Pincel } from '../../tren/pinta/pluma';
import { pegaTruena } from './cosas';

interface Cacho { im: HTMLCanvasElement; x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; va: number; t: number; lado: number; abajo: number }
interface Humo { x: number; y: number; r: number; t: number; tarda: number; morado?: boolean }
let cachos: Cacho[] = [], humos: Humo[] = [], ultimo = 0, sala: RoomContent | null = null; const TIRADO = 54;
/** Avienta explosiones chicas por todo su cuerpo. */
export function revienta(q: Enemy, cuantas: number, morado = false) { const m = medidaDe(q.bossType, q.bossPhase), x = q.x + q.size / 2, y = q.y + q.size * .8; for (let i = 0; i < cuantas; i++) humos.push({ x: x + (azar(i, q.id) - .5) * m.ancho * .9, y: y - azar(i, q.id + 9) * m.alto * .85, r: (14 + azar(i, 5) * 16) * (cuantas > 10 ? 1.4 : 1), t: 0, tarda: i * 3, morado }); }
function recoge() {
  for (const { q, antes, rota } of avisos.splice(0)) {
    const s = q.voltea ? -1 : 1, x = q.x + q.size / 2, y = q.y + q.size * .8, otra = formaDe(q.bossType, antes), cambio = !rota && otra.cual !== formaDe(q.bossType, q.bossPhase).cual; let i = 0;
    // Las telas y los escudos grandes se van para un lado, para no taparlo.
    for (const k of seLeCae(q, antes, rota)) { const g = azar(i++, q.id, antes) - .5, d = Math.abs(k.x) > 12 ? Math.sign(k.x * s) : g > 0 ? 1 : -1, peso = k.im.width > 46 || k.im.height > 46 ? 2.6 : .9; cachos.push({ im: k.im, x: x + k.x * s, y: y - 4 + g * 12, z: -k.y, vx: d * (peso + azar(i, 7) * 1.3) * (cambio ? 1.25 : 1), vy: g * .8, vz: 2.4 + azar(i, 3) * 2 + (cambio ? 1.5 : 0), a: 0, va: d * (.05 + azar(i, 8) * .1), t: 0, lado: s, abajo: 0 }); }
    if (cambio) revienta({ ...q, bossPhase: antes }, 16, otra.f.estilo === 'maldicion'); else if (rota) humos.push({ x, y: y - 40, r: 26, t: 0, tarda: 0 });
  } if (cachos.length > 60) cachos.splice(0, cachos.length - 60);
}
/** Un cuadro de todas. Va antes de pintarlas. */
export function mueveCachos(c: RoomContent, f: number) {
  if (c !== sala) { sala = c; cachos = []; humos = []; } recoge(); const d = f - ultimo; ultimo = f; const pasos = d > 0 && d < 5 ? d : d ? 1 : 0;
  for (const k of cachos) for (let i = 0; i < pasos; i++) { k.t++; if (k.abajo) { k.abajo++; continue; } k.vz -= .26; k.z += k.vz; k.x += k.vx; k.y += k.vy; k.a += k.va; if (k.z < 4) { k.z = 4; if (k.vz < -1.4) { k.vz *= -.4; k.vx *= .62; k.va *= .5; } else k.abajo = 1; } }
  cachos = cachos.filter(k => k.abajo < TIRADO && k.t < 160); for (const h of humos) if (h.tarda > 0) h.tarda -= pasos; else h.t += pasos; humos = humos.filter(h => h.t < 26);
}
const una = (c: Pincel, k: Cacho, y: number, plano: number) => { c.translate(Math.round(k.x), Math.round(y)); c.scale(1, plano); c.rotate(k.a); c.scale(k.lado, 1); c.drawImage(k.im, -Math.round(k.im.width / 2), -Math.round(k.im.height / 2)); };
/** Las que ya cayeron, acostadas en el piso, abajo de todos. */
export function pintaTirados(c: Pincel) { for (const k of cachos) { if (!k.abajo) continue; const s = Math.min(1, k.abajo / 5); c.save(); c.globalAlpha = Math.min(1, (TIRADO - k.abajo) / 22) * .92; una(c, k, k.y, 1 - .5 * s); c.restore(); } }
export function pintaVolando(c: Pincel) {
  for (const k of cachos) { if (k.abajo) continue; c.save(); c.globalAlpha = .28; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(Math.round(k.x), Math.round(k.y), k.im.width * .34, 4, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; una(c, k, k.y - k.z, 1); c.restore(); }
  for (const h of humos) if (h.tarda <= 0) pegaTruena(c, h.x, h.y - h.t * .2, h.r, h.t / 26, h.morado ? 'morado' : 'fuego');
}
