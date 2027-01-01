/* ============================================================
   MÓDULO 7 · PERSONAJES: sprite de mapa (16x20) y retrato grande
   aspecto = {skin, style, hair, tunic}
   ============================================================ */
const SKINS = [['#e6c2a0', '#b98a68'], ['#d9ab82', '#a5754f'], ['#b98860', '#83573a'], ['#8c5e40', '#5c3a28'], ['#5f4030', '#3c261f'], ['#a8a2a8', '#625a6e']], PIELES = 5;   // la sexta es la piel apagada de los Corrompidos
const HAIRS = [['#5a4030', '#33221c'], ['#33303a', '#18161d'], ['#b8975a', '#76582f'], ['#8e4229', '#4e1f18'], ['#c4c2c6', '#7e7c8c'], ['#41587e', '#222f4c'], ['#4f6a4a', '#293b2b'], ['#7e4660', '#48263a']];
const TUNICS = [['#a8483a', '#702626', '#3a1218'], ['#56719c', '#2f4468', '#17223c'], ['#66805a', '#3b5439', '#1c2c20'], ['#775a92', '#4a3464', '#251a38'], ['#b08c4c', '#775628', '#402a16'], ['#7c8492', '#4b525f', '#262a34'], ['#bdb29c', '#857a68', '#4a4238'], ['#4c4a55', '#2b2932', '#141319']];
const HSTYLES = ['Corto', 'Largo', 'Puntas', 'Coleta', 'Casco', 'Capucha', 'Cinta'];
/* Personas del mapa (40×56): las mismas esculturas del combate, con la cabeza más grande para que se lean de lejos.
   arm = va armado: hombreras, cuello de piel y capa. Perfil derecho = izquierdo volteado */
const _cs = new Map(), OJO_Y = 12;
function charSprite(look, dir, frame, arm = look.cape != null) {
  const key = lookKey(look) + dir + frame + (arm ? 1 : 0) + (look.dor ? 'd' : ''); let c = _cs.get(key); if (c) return c; const es = ESPEJO;
  if (dir === 'right') { ESPEJO = -1; const o = charSprite({ ...look }, 'left', frame, arm), f = mk(40, 56), q = f.getContext('2d'); ESPEJO = es; _cs.delete(lookKey(look) + 'left' + frame + (arm ? 1 : 0) + (look.dor ? 'd' : '')); f.hd = 1; q.translate(40, 0); q.scale(-1, 1); q.drawImage(o, 0, 0, 40, 56); _cs.set(key, f); return f; }
  const v = { down: 'd', left: 'l', up: 'u' }[dir], b = frame ? -1 : 0, R = new Relieve(40, 56, 1, 20, 53), P = paleta(look);
  if (look.err) R.pon('s' + coronaDe(look) + frame, 0, 0, 0, { s: .46 }); else R.pon('g' + (arm ? traje(look) : 3) + v + frame, 0, b, 0, { s: .94 }).pon('q' + cabDe(look) + v, 0, b + 1, 0, { s: .94 });
  c = R.canvas([P], { ex: look.err ? 1.3 : 1.12 });
  /* la mirada se pone a mano: a este tamaño son dos puntos */
  if (v !== 'u' && !look.err) { const x = c.getContext('2d'), T = tonos(look), y = OJO_Y + b, iris = look.skin === PIELES ? '#ff3a48' : '#e8e0d8', ojo = X => { px(x, X, y, 2, look.dor ? 1 : 2, '#17111a'); if (!look.dor) px(x, v === 'l' ? X + 1 : X < 20 ? X + 1 : X, y, 1, 1, iris); px(x, X, y - 1, 2, 1, T.piel[4]); }; if (v === 'l') ojo(14); else { ojo(16); ojo(22); } }
  c.hd = 1; _cs.set(key, c); return c;
}

const shadow = (cx, x, y, rx, ry = rx * .38, a = .34) => { cx.fillStyle = `rgba(28,16,36,${a})`; x = par(x); y = par(y); ry = par(Math.max(1.5, ry)); for (let j = -ry; j < ry; j += .5) { const w = par(rx * Math.sqrt(Math.max(0, 1 - ((j + .25) / ry) ** 2))); if (w > 0) cx.fillRect(x - w, y + j, w * 2, .5); } };
