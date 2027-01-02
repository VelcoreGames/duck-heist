// Un solo botón para todo: aquí se decide qué haría ahora mismo. Lo usan el botón del celular, la tecla y el ratón, y de aquí sale el letrero ("Talar", "Pescar").
import { nombreAqui, BIOMA } from './biomas.ts';
import { ALCANCE, C, CHANGO, esAgua, ISLENO, N, NATURAL, NOMBRE_COSA, type Isleno } from './datos.ts';
import type { Motor } from './motor.ts';
import { dentro, ij, lejos, px, py } from './mundo.ts';
import { costaCerca } from './navega.ts';
import type { Criatura, Jugador, Orden } from './tipos.ts';
import { PERSONA, type Donde, type Quien } from './vecinos.ts';

export type Panel = 'horno' | 'cofre' | 'trueque' | 'construir' | 'mochila' | 'reto' | 'platica' | 'vecino';
export interface Blanco { verbo: string; que: string; /** Dónde se marca. */ x: number; y: number; i: number; /** Solo criaturas. */ id?: number; orden?: Orden; abre?: Panel; /** Con quién se habla. */ quien?: Quien; /** Dejando picado el botón se repite. */ sigue: boolean; /** Por qué no se puede. */ no?: string; malo?: boolean }
const giro = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
export const islenoDe = (isla: string): Isleno | null => isla === 'naufragio' ? 'chela' : isla === 'cobre' ? 'marea' : isla === 'hierro' ? 'herrero' : null;

/** Lo que se puede hacer con lo que hay en una casilla. */
function enCasilla(m: Motor, j: Jugador, i: number): Blanco | null {
  const t = m.tierra(j.isla), c = t.cosa[i], b = { x: px(i), y: py(i), i, sigue: false }; if (t.zona[i] && c && NATURAL[c as 1] && c !== C.flor) return null;
  const gente = islenoDe(j.isla); if (gente && i === t.gente) return { ...b, verbo: 'Hacer trueque', que: ISLENO[gente].nombre, abre: 'trueque' };
  switch (c) {
    case C.botella: return { ...b, verbo: 'Leer', que: 'Botella con mensaje', orden: { q: 'botella', i } };
    case C.barco: return { ...b, verbo: 'Zarpar', que: 'Barco', orden: { q: 'zarpa' } };
    case C.baul: return { ...b, verbo: 'Abrir', que: 'Baúl del náufrago', orden: { q: 'baul', i } };
    case C.horno: return { ...b, verbo: 'Hornear', que: 'Horno', abre: 'horno' };
    case C.cofre: return { ...b, verbo: 'Abrir', que: 'Cofre', abre: 'cofre' };
    case C.banco: return { ...b, verbo: 'Construir', que: 'Mesa de trabajo', abre: 'construir' };
    case C.fragua: return { ...b, verbo: 'Forjar', que: 'Fragua', abre: 'mochila' };
    case C.cama: return { ...b, verbo: 'Dormir', que: 'Cama', orden: { q: 'duerme', i } };
    case C.trigal: case C.platanar: return t.crece.has(i) ? null : { ...b, verbo: 'Cosechar', que: c === C.trigal ? 'Trigal' : 'Platanar', orden: { q: 'pica', i }, sigue: true };
  }
  const n = NATURAL[c as 1]; if (!n) return null;
  return { ...b, verbo: c === C.fruto ? BIOMA[t.bioma].fruto?.verbo ?? n.verbo : n.verbo, que: nombreAqui(t.bioma, c) ?? n.nombre, orden: { q: 'pica', i }, sigue: true, ...(n.pide && j.niv.pico < n.pide && { no: `Necesitas un pico de ${n.pide === 1 ? 'piedra' : 'cobre'}` }) };
}
function conAnimal(j: Jugador, a: Criatura): Blanco | null {
  const b = { x: a.x, y: a.y, i: ij(a.x, a.y), id: a.id, sigue: false };
  if (a.tipo === 'chango') { if (a.dueno) return null; const n = j.bolsa.platano ?? 0; return { ...b, verbo: `Dar ${CHANGO.pide} ${NOMBRE_COSA.platano[1]}`, que: a.nombre ?? 'Chango', orden: { q: 'dale', c: a.id }, ...(n < CHANGO.pide && { no: `Pide ${CHANGO.pide} plátanos. Llevas ${n}` }) }; }
  if (a.tipo === 'rancio') return a.est === 'espera' ? { ...b, verbo: 'Enfrentar', que: 'Don Rancio', abre: 'reto' } : a.est === 'vencido' ? { ...b, verbo: 'Hablar', que: 'Don Rancio', abre: 'platica' } : null;
  return null;
}

const conVecino = (d: Donde): Blanco => ({ x: d.x, y: d.y, i: ij(d.x, d.y), sigue: false, verbo: 'Hablar', que: PERSONA[d.v].nombre, abre: 'vecino', quien: d.v, ...(d.duerme && { no: `${PERSONA[d.v].corto} está durmiendo` }) });

/** Lo que se puede hacer a bordo: bajar si hay costa a la mano, o echar la caña. */
function aBordo(m: Motor, j: Jugador): Blanco | null {
  const b = { x: j.x, y: j.y, i: 0, sigue: false }, s = costaCerca(m, j.x, j.y); if (s) { const no = m.noBaja(j, s.isla); return { ...b, x: s.x, y: s.y, verbo: 'Desembarcar', que: m.vista(s.isla) ? s.nombre : 'Isla desconocida', orden: { q: 'desembarca', a: s.isla }, ...(no && { no }) }; }
  return j.niv.cana ? { ...b, verbo: 'Pescar', que: m.hayPeces(j.x, j.y) ? 'Cardumen' : 'Mar abierto', orden: { q: 'pesca', i: 0 }, sigue: true } : null;
}

/** Qué haría el botón ahora. `mira` es el punto del mapa donde está el ratón; sin él, cuenta hacia dónde está volteando. */
export function blanco(m: Motor, j: Jugador, mira: [number, number] | null): Blanco | null {
  if (j.isla === 'mar') return aBordo(m, j); const t = m.tierra(j.isla), dir = mira ? Math.atan2(mira[1] - j.y, mira[0] - j.x) : j.dir, alc = (j.niv.espada ? ALCANCE.espada : j.niv.lanza ? ALCANCE.lanza : ALCANCE.mano) + .3;
  // Primero, lo que te quiere hacer daño.
  let malo: Criatura | null = null, d = 1e9; for (const a of m.animales) { if (a.isla !== j.isla || a.tipo === 'chango' || a.est === 'espera' || a.est === 'vencido' || a.est === 'hoyo') continue; const r = lejos(a.x, a.y, j.x, j.y); if (r > alc + .5) continue; const g = giro(Math.atan2(a.y - j.y, a.x - j.x), dir); if (mira ? g < .9 || lejos(a.x, a.y, mira[0], mira[1]) < .9 : true) { const v = r + g * .4; if (v < d) { d = v; malo = a; } } }
  if (malo) return { verbo: 'Atacar', que: malo.tipo === 'rancio' ? 'Don Rancio' : m.sitio(j.isla).jabali.nombre, x: malo.x, y: malo.y, i: ij(malo.x, malo.y), id: malo.id, orden: { q: 'ataca', d: Math.atan2(malo.y - j.y, malo.x - j.x) }, sigue: true, malo: true };
  if (mira) {
    for (const a of m.animales) if (a.isla === j.isla && lejos(a.x, a.y - .3, mira[0], mira[1]) < .7 && lejos(a.x, a.y, j.x, j.y) < 2.8) { const b = conAnimal(j, a); if (b) return b; }
    for (const d of m.vecinos(j.isla)) if (Math.abs(d.x - mira[0]) < .5 && mira[1] < d.y + .5 && mira[1] > d.y - 1.7 && lejos(d.x, d.y, j.x, j.y) < 2.8) return conVecino(d);
    if (!dentro(mira[0], mira[1])) return null; const i = ij(mira[0], mira[1]);
    if (lejos(px(i), py(i), j.x, j.y) <= 2.3) { const b = enCasilla(m, j, i); if (b) return b; }
    // Lo alto (árboles, el isleño) se ve encima de la casilla de atrás: también se le puede apuntar ahí.
    const abajo = i + N; if (abajo < N * N && lejos(px(abajo), py(abajo), j.x, j.y) <= 2.3) { const b = enCasilla(m, j, abajo); if (b && !(NATURAL[t.cosa[abajo] as 1]?.solida === false)) return b; }
    return pesca(m, j, i);
  }
  const fx = j.x + Math.cos(dir) * .85, fy = j.y + Math.sin(dir) * .85; let mejor: Blanco | null = null, nota = 1.3;
  for (const a of m.animales) { if (a.isla !== j.isla || lejos(a.x, a.y, j.x, j.y) > 1.9) continue; const b = conAnimal(j, a); if (b) { const v = lejos(a.x, a.y, fx, fy) - .15 + (b.no ? .3 : 0); if (v < nota) { nota = v; mejor = b; } } }
  for (const d of m.vecinos(j.isla)) { if (lejos(d.x, d.y, j.x, j.y) > 2.3) continue; const v = lejos(d.x, d.y, fx, fy) - .35 + (d.duerme ? .6 : 0); if (v < nota) { nota = v; mejor = conVecino(d); } }
  const X = Math.floor(j.x), Y = Math.floor(j.y);
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
    if (!dentro(X + a, Y + b)) continue; const i = (Y + b) * N + X + a, r = lejos(px(i), py(i), j.x, j.y); if (r > 1.85) continue; const q = enCasilla(m, j, i); if (!q) continue;
    const v = lejos(px(i), py(i), fx, fy) + (q.no ? .25 : 0) - (q.abre || q.orden?.q === 'botella' ? .2 : 0) + (giro(Math.atan2(py(i) - j.y, px(i) - j.x), dir) > 1.9 && r > .6 ? .5 : 0); if (v < nota) { nota = v; mejor = q; }
  }
  return mejor ?? pesca(m, j, ij(j.x + Math.cos(dir) * 1.5, j.y + Math.sin(dir) * 1.5));
}
function pesca(m: Motor, j: Jugador, i: number): Blanco | null { const t = m.tierra(j.isla); return j.niv.cana && i >= 0 && i < N * N && esAgua(t.suelo[i]) && !t.cosa[i] && lejos(px(i), py(i), j.x, j.y) < 3.3 ? { verbo: 'Pescar', que: 'Mar', x: px(i), y: py(i), i, orden: { q: 'pesca', i }, sigue: true } : null; }

/** Lo que conviene comer de un toque: lo más sencillo que alcance a llenar, y lo que trae efecto se deja para el final. */
export function bocado(j: Jugador) {
  const falta = 100 - j.hambre, crudo = (['baya', 'hongo', 'pinon', 'platano', 'tuna', 'calabaza', 'pescado'] as const).filter(c => (j.bolsa[c] ?? 0) > 0);
  if (falta > 30 && j.bolsa.pan) return 'pan' as const; if (crudo.length && (falta < 30 || !j.bolsa.pan)) return falta > 14 ? crudo[crudo.length - 1] : crudo[0]; if (j.bolsa.pan) return 'pan' as const;
  return (['pan_calabaza', 'pan_bayas', 'pan_platano', 'empanada', 'pan_tuna', 'pan_pinon', 'pan_hongos', 'pan_cerezo', 'pan_chile'] as const).find(c => (j.bolsa[c] ?? 0) > 0) ?? null;
}
