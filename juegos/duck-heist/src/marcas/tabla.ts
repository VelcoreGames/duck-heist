// Lo que se sabe de las marcas sin preguntarle a nadie: en qué lugar vas, qué dice cada pantalla y cómo se comparan dos personas.
// Aquí no hay red ni pantallas; el estado vive en marcas.ts.
import { miAspecto } from '../banda/banda';
import { dailyKey } from '../game/dailyChallenge';
import type { DifficultyMode, GameEngine } from '../game/types';
import { cuenta, numero, tiempo } from '../menus/nombres';
import { DIFICULTAD_DE } from '../menus/textos';
import { leeTren } from '../tren/marcas';

export type PorDif = Partial<Record<DifficultyMode, number>>;
/** `sinfin` son rondas; `banco` y `tren`, segundos. Cada uno por dificultad. `sebusca` es el nivel más alto ganado. */
export interface Records { sinfin?: PorDif; banco?: PorDif; tren?: PorDif; sebusca?: number }
export interface Fila extends Records { u: string; aspecto: string; yo?: boolean; /** Sin puntos: ese día no ha jugado. */ puntos?: number; piso?: number }
/** Lo que contestó la base de un día: tú y tus amigos, ya en orden. `ayer`: quién ganó el día anterior. */
export interface Sabido { dia: string; ayer: string; gente: Fila[] }
export interface Tabla { /** Quienes ya jugaron, en orden. */ filas: Fila[]; yo: Fila; /** Del 1 en adelante; 0 si no has jugado. */ lugar: number; faltan: string[]; amigos: number; ayer: string }

const DIFS: DifficultyMode[] = ['easy', 'normal', 'hard', 'mad'];
const entre = (n: number, a: number, b: number) => Math.max(a, Math.min(b, Math.floor(n)));
const porDif = (f: (d: DifficultyMode) => number): PorDif => Object.fromEntries(DIFS.flatMap(d => { const n = f(d); return n > 0 ? [[d, n]] : []; }));
/** Tus récords de este aparato, como los pide la base. */
export const misRecords = (e: GameEngine): Required<Records> => {
  const tren = leeTren().tiempos;
  return { sinfin: porDif(d => entre(e.endlessRecords[d]?.round ?? 0, 0, 999)), banco: porDif(d => Math.floor((e.career.difficulty[d]?.bestTime ?? 0) / 60)), tren: porDif(d => tren[d] ?? 0), sebusca: e.seBusca.ganados.length };
};
/** Lo mejor que has hecho en el Diario de ese día, si este aparato lo sabe. */
export function miDia(e: GameEngine, dia: string): { puntos: number; piso: number } | null {
  const h = e.dailyProfile.current; return h.key === dia && h.attempts > 0 ? { puntos: entre(h.bestScore, 0, 99999), piso: entre(h.bestFloor, 1, 6) } : null;
}

/** Tu tabla de un día. Lo tuyo que la base todavía no sabe ya cuenta: sin señal o sin cuenta también tienes tu renglón. */
export function tabla(e: GameEngine, s: Sabido, dia = dailyKey()): Tabla {
  const alDia = s.dia === dia, suya = s.gente.find(q => q.yo), mia = miDia(e, dia), jugaron = alDia ? s.gente.filter(q => q.puntos !== undefined) : [];
  const deLaBase = alDia ? suya?.puntos : undefined, sube = mia && (deLaBase === undefined || mia.puntos > deLaBase), puntos = sube ? mia.puntos : deLaBase;
  const yo: Fila = { ...suya, u: suya?.u ?? '', aspecto: miAspecto(e), yo: true, puntos, piso: Math.max(mia?.piso ?? 0, alDia ? suya?.piso ?? 0 : 0) || undefined };
  const otros = jugaron.filter(q => !q.yo); let donde = -1;
  // En un empate va arriba quien lo hizo primero, y lo que la base no sabe es lo más nuevo.
  if (puntos !== undefined) { donde = sube ? otros.findIndex(q => q.puntos! < puntos) : jugaron.findIndex(q => q.yo); if (donde < 0) donde = otros.length; }
  const filas = donde < 0 ? otros : [...otros.slice(0, donde), yo, ...otros.slice(donde)];
  return { filas, yo, lugar: donde + 1, faltan: alDia ? s.gente.filter(q => !q.yo && q.puntos === undefined).map(q => q.u) : [], amigos: s.gente.filter(q => !q.yo).length, ayer: alDia ? s.ayer : '' };
}

// ---- cómo se dice
const ORDEN = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];
/** «segundo lugar» o «lugar 14»: así cabe después de «Subiste al». */
export const lugar = (n: number) => n < ORDEN.length ? `${ORDEN[n]} lugar` : `lugar ${n}`;
const enLugar = (n: number) => n < ORDEN.length ? `en ${lugar(n)}` : `en el ${lugar(n)}`;
const enCorto = (n: number) => n === 1 ? 'en primero' : n === 3 ? 'en tercero' : n < ORDEN.length ? `en ${ORDEN[n]}` : `en el ${lugar(n)}`;
const puntos = (n: number) => cuenta(n, 'punto', 'puntos');
const lista = (l: string[], y: string) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${y} ${l[l.length - 1]}`;

export function encabezado(t: Tabla): { titulo: string; nota: string } {
  const { filas, yo, lugar: n } = t;
  if (!filas.length) return { titulo: 'Nadie ha jugado hoy', nota: 'Te toca abrir.' };
  if (!n) return { titulo: 'Hoy no has jugado', nota: `${filas[0].u} va en primer lugar` };
  if (filas.length === 1) return { titulo: 'Hoy solo estás tú', nota: '' };
  const otro = n === 1 ? filas[1] : filas[n - 2], d = Math.abs(otro.puntos! - yo.puntos!);
  return { titulo: `Vas ${enLugar(n)}`, nota: !d ? `Con los mismos puntos que ${otro.u}` : n === 1 ? `Le llevas ${puntos(d)} a ${otro.u}` : `A ${puntos(d)} de ${otro.u}` };
}
/** «Hoy no han jugado Caro ni Memo.» Con más de tres, los demás se cuentan. */
export function faltanDe(l: string[]): string {
  if (!l.length) return ''; if (l.length === 1) return `Hoy no ha jugado ${l[0]}.`;
  return l.length > 3 ? `Hoy no han jugado ${l[0]}, ${l[1]} y ${l.length - 2} más.` : `Hoy no han jugado ${lista(l, 'ni')}.`;
}

/** Lo que dice la tarjeta del Diario en el inicio. Vacío: lo de siempre, porque no hay con quién comparar. */
export function enInicio(t: Tabla, pasaron: string[], amplio: boolean): string {
  const otros = t.filas.length - (t.lugar ? 1 : 0); if (!otros) return '';
  if (!t.lugar) return amplio ? otros === 1 ? '1 amigo ya jugó' : `${numero(otros)} amigos ya jugaron` : `${numero(otros)} ya ${otros === 1 ? 'jugó' : 'jugaron'}`;
  if (pasaron.length) return amplio ? pasaron.length === 1 ? `${pasaron[0]} te pasó` : `Te pasaron ${numero(pasaron.length)} amigos` : 'Te pasaron';
  return amplio ? `Vas ${enCorto(t.lugar)} de\u00a0${numero(t.filas.length)}` : t.lugar < ORDEN.length ? `E${enCorto(t.lugar).slice(1)}` : `Lugar ${t.lugar}`;
}

/** Al terminar un intento: tres renglones alrededor del tuyo y lo que cambió. `antes`: tu mejor marca del día hasta ese intento. */
export function alTerminar(t: Tabla, hizo: number, antes: number | null): { titulo: string; nota: string; cerca: { n: number; q: Fila }[] } | null {
  const { filas, yo, lugar: n } = t; if (filas.length < 2 || !n) return null;
  const otros = filas.filter(q => !q.yo), mejoro = antes === null || hizo > antes, era = antes === null ? 0 : 1 + otros.filter(q => q.puntos! >= antes).length;
  const de = Math.max(0, Math.min(n - 2, filas.length - 3)), cerca = filas.slice(de, de + 3).map((q, i) => ({ n: de + i + 1, q }));
  const titulo = antes === null ? `Entraste ${enLugar(n)}` : mejoro && n < era ? `Subiste al ${lugar(n)}` : `Sigues ${enLugar(n)}`;
  const arriba = filas[n - 2], abajo = filas[n], dif = (q: Fila, p: number) => puntos(Math.max(1, Math.abs(q.puntos! - p)));
  if (!mejoro) return { titulo, cerca, nota: arriba ? `Te faltaron ${dif(arriba, hizo)} para pasar a ${arriba.u}.` : 'Esta vez no mejoraste tu marca, pero nadie te ha pasado.' };
  const pasaste = antes === null ? [] : otros.filter(q => q.puntos! > antes && q.puntos! < yo.puntos!).map(q => q.u);
  const pasa = pasaste.length > 3 ? `Pasaste a ${pasaste.length} amigos.` : pasaste.length ? `Pasaste a ${lista(pasaste, 'y')}.` : antes === null ? '' : 'Es tu mejor marca de hoy.';
  const sigue = arriba ? `${arriba.u} ${pasaste.length ? 'sigue' : 'va'} arriba por ${dif(arriba, yo.puntos!)}.` : `Vas en primero: le llevas ${dif(abajo, yo.puntos!)} a ${abajo.u}.`;
  return { titulo, cerca, nota: `${pasa} ${sigue}`.trim() };
}

/** Durante el intento, a quién sigues: el amigo más cercano que lleva más que tú, o `primero` si ya los pasaste a todos.
 *  Para que no brinque cuando te pegan, cambia hasta que la diferencia pasa de 100 puntos. */
export function aSeguir(filas: Fila[], llevas: number, antes: string): string {
  const otros = filas.filter(q => !q.yo); if (!otros.length) return '';
  const sube = [...otros].reverse(), va = sube.findIndex(q => q.puntos! > llevas), toca = va < 0 ? sube.length : va;
  const era = antes === PRIMERO ? sube.length : sube.findIndex(q => q.u === antes); if (era < 0 || era === toca) return sube[toca]?.u ?? PRIMERO;
  const cambia = toca > era ? llevas >= sube[toca - 1].puntos! + 100 : llevas <= sube[toca].puntos! - 100;
  // De un salto pudo pasar a varios: se queda en el último que todavía no deja atrás por 100.
  if (cambia) return sube[toca]?.u ?? PRIMERO;
  if (toca > era) { let i = era; while (i < toca && llevas >= sube[i].puntos! + 100) i++; return sube[i]?.u ?? PRIMERO; }
  let i = era; while (i > toca && llevas <= sube[i - 1].puntos! - 100) i--; return sube[i]?.u ?? PRIMERO;
}
export const PRIMERO = '*';

// ---- cara a cara
export type Cual = 'diario' | 'sinfin' | 'sebusca' | 'banco' | 'tren';
export interface Duelo { id: Cual; nombre: string; mio: string; suyo: string; /** 1 ganas tú, -1 la otra persona, 0 van iguales. */ gana: -1 | 0 | 1; dice: string; /** Lo que dice el botón. */ va: string; dif: DifficultyMode; nivel: number }
const mejor = (a: PorDif = {}, b: PorDif = {}, menor: boolean): PorDif => porDif(d => { const x = a[d] ?? 0, y = b[d] ?? 0; return !x || !y ? x || y : menor ? Math.min(x, y) : Math.max(x, y); });
/** Lo de este aparato con lo que la base ya sabía de ti. */
export const junta = (a: Records, b: Records): Required<Records> => ({ sinfin: mejor(a.sinfin, b.sinfin, false), banco: mejor(a.banco, b.banco, true), tren: mejor(a.tren, b.tren, true), sebusca: Math.max(a.sebusca ?? 0, b.sebusca ?? 0) });
/** La dificultad más alta que tengan los dos; si no coinciden, la más alta de la otra persona, y si no tiene ninguna, la tuya. */
const conCual = (yo: PorDif, suyo: PorDif): DifficultyMode | undefined => { const alta = (f: (d: DifficultyMode) => unknown) => [...DIFS].reverse().find(f); return alta(d => yo[d] && suyo[d]) ?? alta(d => suyo[d]) ?? alta(d => yo[d]); };

export function compara(yo: Fila, suyo: Fila): Duelo[] {
  const l: Duelo[] = [], mia = junta(yo, {}), otra = junta(suyo, {});
  const pon = (id: Cual, nombre: string, a: number | undefined, b: number | undefined, menor: boolean, escribe: (n: number) => string, cuanto: (n: number) => string, nada: [string, string], dif: DifficultyMode = 'normal') => {
    const x = a ?? (menor ? Infinity : -1), y = b ?? (menor ? Infinity : -1), gana = x === y ? 0 : (x < y) === menor ? 1 : -1, d = Math.abs(x - y);
    const dice = a === undefined ? nada[0] : b === undefined ? nada[1] : !gana ? 'Van iguales' : gana > 0 ? `Le ganas por ${cuanto(d)}` : menor ? `Te gana por ${cuanto(d)}` : `Te ${d === 1 ? 'falta' : 'faltan'} ${cuanto(d)}`;
    l.push({ id, nombre, mio: a === undefined ? '–' : escribe(a), suyo: b === undefined ? '–' : escribe(b), gana, dice, va: gana > 0 ? 'Mejorar mi marca' : gana ? 'Ir por su marca' : 'Desempatar', dif, nivel: b ?? 0 });
  };
  const reloj = (s: number) => tiempo(s * 60), en = (que: string, d: DifficultyMode) => `${que}, en ${DIFICULTAD_DE[d]}`;
  if (yo.puntos !== undefined || suyo.puntos !== undefined) pon('diario', 'Diario de hoy', yo.puntos, suyo.puntos, false, numero, puntos, ['Hoy no has jugado', `${suyo.u} no ha jugado hoy`]);
  const f = conCual(mia.sinfin, otra.sinfin); if (f) pon('sinfin', en('Sin fin', f), mia.sinfin[f], otra.sinfin[f], false, n => `Ronda ${numero(n)}`, n => cuenta(n, 'ronda', 'rondas'), ['Todavía no lo juegas ahí', `${suyo.u} no lo ha jugado`], f);
  if (mia.sebusca || otra.sebusca) pon('sebusca', 'Se busca', mia.sebusca || undefined, otra.sebusca || undefined, false, n => `Nivel ${n}`, n => cuenta(n, 'nivel', 'niveles'), ['Todavía no ganas ninguno', `${suyo.u} no ha ganado ninguno`]);
  for (const [id, que] of [['banco', 'Banco'], ['tren', 'Tren']] as const) { const d = conCual(mia[id], otra[id]); if (d) pon(id, en(que, d), mia[id][d], otra[id][d], true, reloj, reloj, ['Todavía no lo terminas ahí', `${suyo.u} no lo ha terminado`], d); }
  return l;
}
export function marcador(l: Duelo[]): string {
  const yo = l.filter(q => q.gana > 0).length, otra = l.filter(q => q.gana < 0).length;
  return yo === otra ? yo ? `Van parejos, ${yo} a ${otra}` : '' : yo > otra ? `Vas ganando ${yo} a ${otra}` : `Te gana ${otra} a ${yo}`;
}
