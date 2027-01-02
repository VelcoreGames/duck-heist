// Los solteros de una semilla cualquiera, en otro hilo y con el mismo código del juego: los que salen aquí son los que hay al jugar esa semilla.
import { aldea } from '../../juegos/migajas/src/motor/aldeas.ts';
import { fijo, semillaEscrita } from '../../juegos/migajas/src/motor/azar.ts';
import { voces } from '../../juegos/migajas/src/motor/voces.ts';
import { deVecino } from '../../juegos/migajas/src/pinta/gente.ts';
import { retrato, RH, RW } from '../../juegos/migajas/src/pinta/retrato.ts';

/** Cuántos caben en la página. Hay de ocho a diez por partida. */
const CUANTOS = 8;
self.onmessage = ({ data: { texto, n } }) => {
  const semilla = semillaEscrita(texto), A = aldea(semilla), V = voces(A), solos = A.quienes.filter(v => A.de[v].papel === 'liga');
  // Si sobran, se van del pueblo que tenga más, para que salga gente de los tres.
  while (solos.length > CUANTOS) { const cuantos = v => solos.filter(o => A.de[o].isla === A.de[v].isla).length, mas = Math.max(...solos.map(cuantos)); solos.splice(solos.findLastIndex(v => cuantos(v) === mas), 1); }
  const W = RW * CUANTOS, H = RH * 2, d = new Uint32Array(W * H), l = solos.map((v, k) => {
    const P = A.de[v], t = deVecino(P), { voz, gusto } = V.de[v], dice = voz.hola[2].filter(f => !/[{[]/.test(f) && f.length < 96);
    ['normal', 'feliz'].forEach((gesto, b) => { const f = retrato(t, gesto); for (let y = 0; y < RH; y++) d.set(f.d.subarray(y * RW, (y + 1) * RW), (b * RH + y) * W + k * RW); });
    return { nombre: P.nombre, corto: P.corto, edad: P.edad, oficio: P.oficio, chamba: P.chamba, mujer: P.mujer, cantina: A.cantina[P.isla], pueblo: A.plano[P.isla].nombre, dice: dice[Math.floor(fijo(semilla, k, 711) * dice.length)] ?? voz.hola[2][0].replace(/\{[^}]*\}/g, ''), ama: gusto.ama };
  });
  self.postMessage({ n, semilla, W, H, l, f: d }, [d.buffer]);
};
