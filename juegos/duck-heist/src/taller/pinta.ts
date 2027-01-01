// La mesa del taller: madera con su prensa, su esmeril y su lámpara. La lámpara se prende cuando ya te alcanza para mejorar algo.
import { disco, r as caja, TINTA, type Pincel } from '../game/sala/pincel';

const ACERO = '#9fb2c2', CLARO = '#dbe6ee', OSCURO = '#5c6f80';
/** `prendida`: te alcanza. `hace`: cuadros desde que mejoraste algo; con eso saca chispas. */
export function pintaMesa(c: Pincel, m: { x: number; y: number }, f: number, prendida: boolean, hace: number, quieto: boolean) {
  const x = Math.round(m.x), y = Math.round(m.y), p = (q: string, a: number, b: number, w: number, h: number) => caja(c, x + a, y + b, w, h, q);
  c.save(); c.globalAlpha = .3; p('#1d1026', -28, 24, 56, 4); c.restore();
  // Patas, cajón y tabla de arriba.
  p(TINTA, -27, 6, 54, 19); p('#8a4f28', -26, 11, 52, 12); p('#6b3b1e', -26, 21, 52, 2); p(TINTA, -18, 23, 36, 2); p('#a9683a', -24, 13, 22, 8); p('#a9683a', 2, 13, 22, 8); p('#7d4523', -24, 20, 22, 1); p('#7d4523', 2, 20, 22, 1);
  p('#ffd45e', -15, 16, 4, 2); p('#ffd45e', 11, 16, 4, 2); p('#b9743c', -26, 7, 52, 4); p('#e0a25c', -26, 7, 52, 1); p('#8a4f28', -7, 8, 9, 1); p('#8a4f28', 13, 9, 7, 1);
  // La prensa, con un pan de acero adentro.
  p(TINTA, -25, -4, 17, 12); p(ACERO, -24, 3, 15, 4); p(OSCURO, -24, 6, 15, 1); p(ACERO, -24, -3, 5, 6); p(CLARO, -24, -3, 1, 6); p(ACERO, -14, -3, 5, 6); p(CLARO, -14, -3, 1, 6); p('#f2b765', -19, -2, 5, 3); p('#ffe2a8', -19, -2, 5, 1); p(TINTA, -29, 0, 5, 4); p('#e0475c', -28, 1, 4, 2);
  // El esmeril: gira cuando hay con qué.
  const gira = !quieto && (prendida || hace < 50) ? f * .25 : .6; c.fillStyle = TINTA; disco(c, x + 2, y, 8, TINTA); disco(c, x + 2, y, 7, '#8b93a3'); disco(c, x + 2, y, 5, '#b7c0cc');
  for (let i = 0; i < 4; i++) { const a = gira + i * Math.PI / 2; p('#6f7889', 2 + Math.round(Math.cos(a) * 4) - 1, Math.round(Math.sin(a) * 4) - 1, 2, 2); } p(TINTA, 1, -1, 3, 3); p('#ffd45e', 2, 0, 1, 1); p(TINTA, -2, 6, 9, 2); p(OSCURO, -1, 6, 7, 1);
  // El martillo recargado.
  p(TINTA, 14, -2, 4, 10); p('#c98548', 15, -1, 2, 8); p(TINTA, 11, -7, 11, 6); p(ACERO, 12, -6, 9, 4); p(CLARO, 12, -6, 9, 1);
  // La lámpara de brazo.
  p(TINTA, 23, -16, 3, 24); p(OSCURO, 24, -15, 1, 22); p(TINTA, 12, -19, 14, 4); p(OSCURO, 13, -18, 12, 2); p(TINTA, 7, -19, 9, 7); p('#e0475c', 8, -18, 7, 5); p('#ff7a8a', 8, -18, 7, 1);
  if (prendida) { p('#fff6c8', 9, -13, 5, 2); c.save(); c.globalAlpha = .2 + (quieto ? 0 : .05 * Math.sin(f * .08)); c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(x + 8, y - 11); c.lineTo(x + 15, y - 11); c.lineTo(x + 24, y + 11); c.lineTo(x - 14, y + 11); c.fill(); c.restore(); } else p('#6b5560', 9, -13, 5, 1);
  if (hace < 50 && !quieto) for (let i = 0; i < 7; i++) { const t = (hace + i * 7) % 24, a = -2.4 + i * .28; c.globalAlpha = 1 - t / 24; p(i % 2 ? '#ffe27a' : '#ff9f43', 2 + Math.round(Math.cos(a) * (7 + t)), Math.round(Math.sin(a) * (7 + t) + t * t * .03), 2, 2); } c.globalAlpha = 1;
}
