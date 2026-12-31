// Las muestras que se mueven en la pantalla de la banda: que pinten, que se entiendan y que se queden quietas si así lo pediste.
import { BANDA } from './banda';
import { DURA, MUESTRA_H, MUESTRA_W, pintaMuestra, pintaPreso, silueta } from './muestra';
import type { Casos } from './revisaBanda';

const lienzo = () => { const l = document.createElement('canvas'); l.width = MUESTRA_W; l.height = MUESTRA_H; return l.getContext('2d', { willReadFrequently: true })!; };
const datos = (c: CanvasRenderingContext2D) => c.getImageData(0, 0, c.canvas.width, c.canvas.height).data;
const difieren = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };

export const MUESTRA: Casos = {
  'cada muestra se mueve y va contando lo que pasa': () => BANDA.flatMap(({ id }) => {
    const c = lienzo(), dichos = new Set<string>(), mal: string[] = []; let antes: Uint8ClampedArray | null = null, quietos = 0;
    if (!(DURA[id] >= 4 && DURA[id] <= 12)) mal.push(`${id}: dura ${DURA[id]} segundos`);
    for (let t = 0; t < DURA[id]; t += .5) {
      const dice = pintaMuestra(c, id, t, false), d = datos(c); if (!dice) mal.push(`${id} no dice nada en el segundo ${t}`); dichos.add(dice);
      if (antes && difieren(antes, d) < 12) quietos++; antes = d;
    }
    return [...mal, dichos.size < 3 && `${id} solo dice ${dichos.size} cosas`, quietos > 3 && `${id} se queda pasmado ${quietos} veces`];
  }),
  'el mismo segundo se ve siempre igual': () => BANDA.map(({ id }) => { const a = lienzo(), b = lienzo(); pintaMuestra(b, id, 4.1, false); pintaMuestra(a, id, 2.3, false); pintaMuestra(b, id, 2.3, false); return difieren(datos(a), datos(b)) > 0 && `${id} cambia`; }),
  'con menos movimiento la muestra es una sola imagen': () => BANDA.flatMap(({ id, piso }) => { const a = lienzo(), b = lienzo(), uno = pintaMuestra(a, id, 0, true), dos = pintaMuestra(b, id, 3.3, true);
    const n = difieren(datos(a), datos(b)); if (piso !== null) { pintaPreso(a, id, 0, true); pintaPreso(b, id, 3.3, true); } return [n > 0 && `${id} se mueve`, uno !== dos && `${id} cambia de texto`, difieren(datos(a), datos(b)) > 0 && `${id} se mueve en su celda`]; }),
  'quien sigue en su celda sale en silueta': () => BANDA.filter(c => c.piso !== null).flatMap(({ id }) => {
    const s = silueta(id), d = s.getContext('2d')!.getImageData(0, 0, s.width, s.height).data, tonos = new Set<number>(); let llenos = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) { llenos++; tonos.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); }
    const c = lienzo(), dice = pintaPreso(c, id, 1, false); return [llenos < 400 && `${id} casi no se ve`, tonos.size !== 1 && `${id} enseña ${tonos.size} colores`, !dice && `${id} no dice qué hacer`];
  }),
};
