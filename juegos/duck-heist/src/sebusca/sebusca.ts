// Se busca: diez niveles para quien ya se llevó el Pan Dorado. Cada uno agrega una regla a las anteriores, sobre Normal.
// Aquí vive la tabla, lo que se guarda y qué pasa al ganar. Cada regla la aplica quien ya manda en eso: el motor, la alerta o la fuga.
import { aspectoDe, BANDA } from '../banda/banda';
import { notifyCloudSave } from '../cloud/cloudSaveEvents';
import { SKINS } from '../game/data';
import type { GameEngine } from '../game/types';

export type Estela = 'migajas' | 'sirena' | 'recibos' | 'insignias' | 'vapor' | 'chispas' | 'corazones' | 'plumas' | 'relampagos' | 'dorada';
export interface Cartel {
  nombre: string;
  /** Lo que este nivel cambia, en una frase. */
  regla: string;
  /** Lo mismo en pocas palabras, para juntarlo con las demás. */
  corta: string;
  /** Lo que ofrece el banco, en panes. Se lee en el cartel; no se cobra. */
  recompensa: number;
  estela: { id: Estela; nombre: string };
}
/** Cuánto cambia cada regla. Medido con tools/banda_prueba.cjs niveles. */
export const AJUSTE = { sirena: 20, precio: 1.25, elite: 2, topeElite: .8, disparo: .62, corazon: 1, refuerzos: 1, reloj: 70, escolta: 2 };
export const CARTELES: Cartel[] = [
  { nombre: 'Ya te conocen', regla: 'Entras con una sirena prendida.', corta: 'una sirena desde la entrada', recompensa: 500, estela: { id: 'sirena', nombre: 'Estela de sirena' } },
  { nombre: 'Precios de susto', regla: 'Todas las tiendas cobran 25% más.', corta: 'tiendas más caras', recompensa: 1000, estela: { id: 'recibos', nombre: 'Estela de recibos' } },
  { nombre: 'Más vigilancia', regla: 'En cada pelea hay un guardia más.', corta: 'un guardia más por pelea', recompensa: 2500, estela: { id: 'migajas', nombre: 'Estela de migajas' } },
  { nombre: 'Gente pesada', regla: 'Salen más guardias de élite.', corta: 'más guardias de élite', recompensa: 5000, estela: { id: 'insignias', nombre: 'Estela de insignias' } },
  { nombre: 'Sin descanso', regla: 'Bajar de piso ya no te cura.', corta: 'bajar de piso no cura', recompensa: 10000, estela: { id: 'vapor', nombre: 'Estela de vapor' } },
  { nombre: 'Gatillo fácil', regla: 'Los guardias disparan más seguido.', corta: 'disparan más seguido', recompensa: 25000, estela: { id: 'chispas', nombre: 'Estela de chispas' } },
  { nombre: 'Un corazón menos', regla: 'Entras con un corazón menos.', corta: 'un corazón menos', recompensa: 50000, estela: { id: 'corazones', nombre: 'Estela de corazones' } },
  { nombre: 'Radio abierta', regla: 'Los refuerzos llegan desde la primera sirena.', corta: 'refuerzos con una sirena', recompensa: 100000, estela: { id: 'plumas', nombre: 'Estela de plumas' } },
  { nombre: 'Salida corta', regla: `Con el Pan Dorado tienes ${AJUSTE.reloj} segundos para salir.`, corta: `${AJUSTE.reloj} segundos para escapar`, recompensa: 250000, estela: { id: 'relampagos', nombre: 'Estela de relámpagos' } },
  { nombre: 'Nadie se escapa', regla: 'Cada jefe llega con dos guardias de élite.', corta: 'jefes con dos guardias', recompensa: 1000000, estela: { id: 'dorada', nombre: 'Estela dorada' } },
];
export const TOPE = CARTELES.length;
export const cartel = (n: number): Cartel | undefined => CARTELES[n - 1];
export const REGLA = { sirena: 1, precio: 2, guardia: 3, elite: 4, cura: 5, disparo: 6, corazon: 7, refuerzos: 8, reloj: 9, escolta: 10 };
/** Lo que cobran de más las tiendas y el soborno. */
export const recargo = (e: GameEngine) => e.nivel >= REGLA.precio ? AJUSTE.precio : 1;
/** Lo que no sea un nivel, o venga de un guardado de antes, es no tener nivel. */
export const sanaNivel = (v: unknown): number => Number.isInteger(v) && (v as number) > 0 && (v as number) <= TOPE ? v as number : 0;

// ---- lo que se guarda
export interface CajonSeBusca {
  /** Con qué aspecto se ganó cada nivel, en orden: el primero es el del nivel 1. */
  ganados: string[];
  /** El nivel que escogiste, o cero si vas sin nivel. */
  va: number;
  /** La estela puesta. Nula es la de siempre. */
  estela: Estela | null;
}
const CAJON = 'duckheist_sebusca', ASPECTOS = new Set<string>([...SKINS.map(s => s.id), ...BANDA.filter(b => b.id !== 'pollito').map(b => b.id)]);
const deNivel = (id: unknown) => CARTELES.findIndex(c => c.estela.id === id) + 1;

export function sanaSeBusca(raw: unknown): CajonSeBusca {
  const d = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  // Un aspecto que ya no existe no borra el nivel: sale el pollito de siempre.
  const lista: unknown[] = Array.isArray(d.ganados) ? d.ganados : [], corte = lista.findIndex(a => typeof a !== 'string'), n = deNivel(d.estela);
  const ganados = (lista.slice(0, corte < 0 ? TOPE : Math.min(TOPE, corte)) as string[]).map(a => ASPECTOS.has(a) ? a : 'robber');
  return { ganados, va: Math.min(sanaNivel(d.va), ganados.length + 1), estela: n > 0 && n <= ganados.length ? d.estela as Estela : null };
}
export function leeSeBusca(): CajonSeBusca {
  try { return sanaSeBusca(JSON.parse(localStorage.getItem(CAJON) ?? 'null')); } catch { return sanaSeBusca(null); }
}
/** Otra ventana pudo ganar un nivel mientras tanto: se queda la lista más larga. Lo escogido solo cambia si lo escogiste aquí. */
function guarda(e: GameEngine, elige: Partial<Pick<CajonSeBusca, 'va' | 'estela'>>) {
  if (e.testing) return;
  const b = e.seBusca, g = leeSeBusca(); if (g.ganados.length > b.ganados.length) b.ganados = g.ganados;
  try { localStorage.setItem(CAJON, JSON.stringify({ ganados: b.ganados, va: g.va, estela: g.estela, ...elige })); notifyCloudSave(); } catch { /* sin almacenamiento */ }
}

// ---- qué está abierto
export const yaGano = (e: GameEngine) => e.madUnlocked || Object.values(e.career.difficulty).some(d => d.wins > 0);
/** El nivel más alto que se puede jugar. Cero mientras no te lleves el pan una vez. La sucursal no tiene niveles. */
export const abierto = (e: GameEngine) => yaGano(e) ? Math.min(TOPE, e.seBusca.ganados.length + 1) : 0;
/** Con qué nivel se va a entrar al siguiente atraco. */
export const nivelVa = (e: GameEngine) => e.lugar === 'sucursal' ? 0 : Math.min(e.seBusca.va, abierto(e));
/** Cero es dejar Se busca de lado y jugar con la dificultad que escojas. */
export function escogeNivel(e: GameEngine, n: number): boolean {
  if (n < 0 || n > abierto(e)) return false;
  if (e.seBusca.va !== n) { e.seBusca.va = n; guarda(e, { va: n }); } return true;
}
export const tieneEstela = (e: GameEngine, id: Estela) => deNivel(id) <= e.seBusca.ganados.length;
export function ponEstela(e: GameEngine, id: Estela | null): boolean {
  if (id && !tieneEstela(e, id)) return false;
  e.seBusca.estela = id; guarda(e, { estela: id }); return true;
}

/** Escapar en el nivel más alto lo gana: cuelga tu cartel, te pone su estela y deja escogido el que sigue. */
export function ganaNivel(e: GameEngine) {
  const n = e.nivel, b = e.seBusca; if (e.gameMode !== 'heist' || !n || n !== b.ganados.length + 1) return;
  b.ganados = [...b.ganados, aspectoDe(e)]; b.estela = CARTELES[n - 1].estela.id; b.va = Math.min(TOPE, n + 1); e.run.nivelGanado = n;
  guarda(e, { va: b.va, estela: b.estela });
}

// ---- cómo se dice
/** "Se busca, nivel 3". */
export const nombreNivel = (n: number) => `Se busca, nivel ${n}`;
export const enLista = (l: string[]) => l.length < 2 ? l.join() : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
/** Las reglas que un nivel trae de los de abajo: "un guardia más por pelea y una sirena desde la entrada". */
export const heredadas = (n: number) => enLista(CARTELES.slice(0, Math.max(0, n - 1)).map(c => c.corta));
export const todas = (n: number) => heredadas(n + 1);
