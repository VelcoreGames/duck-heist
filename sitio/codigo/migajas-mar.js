// La carta de un mar cualquiera, en otro hilo y con el mismo código del juego: lo que se ve aquí es lo que sale al jugar esa semilla.
import { semillaEscrita } from '../../juegos/migajas/src/motor/azar.ts';
import { carta, CUADROS } from '../../juegos/migajas/src/motor/carta.ts';
import { molde } from '../../juegos/migajas/src/motor/mundo.ts';
import { enHoja, pintaCarta } from '../../juegos/migajas/src/pinta/cartamar.ts';

self.onmessage = ({ data: { texto, W, n } }) => {
  const semilla = semillaEscrita(texto), c = carta(semilla), islas = Object.fromEntries(c.l.map(s => [s.isla, molde(s, semilla)]));
  // Todo navegado menos el puerto: ese se queda en la bruma, como en el juego hasta juntar las tres hojas.
  const m = { carta: c, mapa: { id: '', semilla, islas, vistas: 0, pisadas: 0 }, niebla: new Uint8Array(CUADROS * CUADROS).fill(1), nieblaV: 0, vista: a => a !== 'puerto', pisada: a => a !== 'puerto', pistasLeidas: () => 0 };
  const f = pintaCarta(m, W), l = c.l.filter(s => s.isla !== 'puerto').map(s => { const [x, y] = enHoja(m, s.x, s.y); return { isla: s.isla, nombre: s.nombre, bioma: s.bioma, x: +(x * 100).toFixed(2), y: +(y * 100).toFixed(2) }; });
  self.postMessage({ n, semilla, W, l, f }, [f.buffer]);
};
