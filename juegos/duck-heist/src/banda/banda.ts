// La banda: quién es cada compañero, con qué empieza y a quién ya liberaste. Las reglas de cada habilidad están en habilidades.ts.
import { notifyCloudSave } from '../cloud/cloudSaveEvents';
import { GameState } from '../game/constants';
import { seededRandom } from '../game/random';
import type { GameEngine } from '../game/types';
import { equivale, esSucursal } from '../tren/tren';

export type Quien = 'pollito' | 'radio' | 'bolillo' | 'tupper' | 'ganzua';
export interface Compa {
  id: Quien; nombre: string;
  /** Cómo se presenta en la pantalla de la banda. */
  frase: string;
  corazones: number;
  /** Qué tan rápido camina comparado con el pollito. */
  paso: number;
  arma: string; aparato: string;
  /** Cuánto pega su arma de inicio comparada con esa misma arma en otras manos. Sale de tools/banda_prueba.cjs vara. */
  pega: number;
  /** Cuánto abre su arma de inicio, si no abre como en otras manos. */
  abre?: number;
  suyo: { nombre: string; texto: string } | null;
  /** En qué piso está preso, contando desde cero. El pollito nunca lo está. */
  piso: number | null;
}
export interface CajonBanda { liberados: Quien[]; escogido: Quien; marcas: Quien[] }

export const BANDA: Compa[] = [
  { id: 'pollito', nombre: 'Pollito', frase: 'El de siempre: hace de todo un poco.', corazones: 5, paso: 1, arma: 'quack_blaster', aparato: 'emergency_quack', pega: 1, suyo: null, piso: null },
  { id: 'radio', nombre: 'Radio', frase: 'Una cotorra que habla sin parar y se sabe todas las frecuencias del banco.', corazones: 5, paso: 1, arma: 'homing_crumbs', aparato: 'interferencia', pega: .52, piso: 1,
    suyo: { nombre: 'Interferencia', texto: 'Apaga 5 segundos todo lo que tiene enchufe: cámaras, drones, torretas y cajeros. Mientras, su dron pelea contigo.' } },
  { id: 'bolillo', nombre: 'Bolillo', frase: 'Guajolote, panadero y muy difícil de detener.', corazones: 6, paso: .95, arma: 'breadcrumb_shotgun', aparato: 'emergency_quack', pega: .46, abre: .22, piso: 2,
    suyo: { nombre: 'Embestida', texto: 'Su esquive llega más lejos y pega. Empuja y marea a cada guardia que atraviesa, pero las balas sí le dan.' } },
  { id: 'tupper', nombre: 'Doña Tupper', frase: 'Abuela de tiempo completo. Nadie sale con hambre.', corazones: 7, paso: .88, arma: 'bread_boomerang', aparato: 'emergency_quack', pega: .44, piso: 3,
    suyo: { nombre: 'Para llevar', texto: 'Con la vida llena guarda hasta tres comidas. Cuando le queda un corazón, se come la primera.' } },
  { id: 'ganzua', nombre: 'Ganzúa', frase: 'Una urraca. Si brilla, ya es suyo.', corazones: 4, paso: 1.08, arma: 'tactical_toaster', aparato: 'emergency_quack', pega: .56, piso: 4,
    suyo: { nombre: 'Mano fina', texto: 'La primera puerta cerrada de cada piso la abre gratis. En el atraco sin fin escoge entre cuatro cajas.' } },
];
const IDS = BANDA.map(c => c.id);
const esQuien = (v: unknown): v is Quien => IDS.includes(v as Quien);

/** De 1 a 4, para enseñarla con cuadritos. */
export const rapidez = (c: Compa) => c.paso < .9 ? 1 : c.paso < 1 ? 2 : c.paso > 1 ? 4 : 3;

/** Quien no exista, o venga de un guardado de antes, es el pollito. */
export const compa = (id?: unknown): Compa => BANDA.find(c => c.id === id) ?? BANDA[0];
export const quienEs = (p: { quien?: unknown }): Quien => compa(p.quien).id;
/** Lo que cambia el golpe de esa arma en sus manos: solo la que trae de casa. */
export const golpeDe = (p: { quien?: unknown }, arma: string): number => { const c = compa(p.quien); return c.arma === arma ? c.pega : 1; };
export const abreDe = (p: { quien?: unknown }, arma: string): number | undefined => { const c = compa(p.quien); return c.arma === arma ? c.abre : undefined; };
export const libre = (e: GameEngine, id: Quien) => id === 'pollito' || e.banda.liberados.includes(id);

/** Con quién se va a entrar: en el diario, con quien toque hoy; en lo demás, con quien escogiste. */
export const quienVa = (e: GameEngine): Quien => e.pendingMode === 'daily' ? delDia(e.daily.key) : escogido(e);
export const escogido = (e: GameEngine): Quien => libre(e, e.banda.escogido) ? e.banda.escogido : 'pollito';
/** Cómo te ven tus amigos: quien escogiste o, si es el pollito, con la ropa que trae. */
export const miAspecto = (e: GameEngine): string => { const q = escogido(e); return q === 'pollito' ? e.equippedSkin : q; };

/** Cómo se dibuja quien está jugando. Los disfraces son del pollito. */
export function aspectoDe(e: GameEngine): string {
  // En la entrada al banco todavía no hay partida: camina quien va a entrar.
  const id = e.state === GameState.HEIST_INTRO ? quienVa(e) : quienEs(e.player);
  return id === 'pollito' ? e.equippedSkin : id;
}

// ---- lo que se guarda
const CAJON = 'duckheist_banda';
const lista = (v: unknown, sinPollito: boolean): Quien[] => Array.isArray(v) ? IDS.filter(id => v.includes(id) && !(sinPollito && id === 'pollito')) : [];

export function sanaBanda(raw: unknown, yaGano = false): CajonBanda {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { liberados: [], escogido: 'pollito', marcas: yaGano ? ['pollito'] : [] };
  const d = raw as Record<string, unknown>, liberados = lista(d.liberados, true), e = d.escogido;
  return { liberados, escogido: esQuien(e) && liberados.includes(e) ? e : 'pollito', marcas: lista(d.marcas, false) };
}
/** `yaGano`: quien ya había escapado con el pan antes de que existiera la banda tiene la marca del pollito. */
export function leeBanda(yaGano = false): CajonBanda {
  try { return sanaBanda(JSON.parse(localStorage.getItem(CAJON) ?? 'null'), yaGano); } catch { return sanaBanda(null, yaGano); }
}
/** Junta lo de aquí con lo que ya estuviera guardado: otra ventana pudo liberar a alguien mientras tanto. */
function guarda(e: GameEngine, elige?: Quien) {
  const b = e.banda;
  if (!e.testing) {
    const g = leeBanda(); b.liberados = IDS.filter(id => b.liberados.includes(id) || g.liberados.includes(id)); b.marcas = IDS.filter(id => b.marcas.includes(id) || g.marcas.includes(id));
    try { localStorage.setItem(CAJON, JSON.stringify({ ...b, escogido: elige ?? g.escogido })); notifyCloudSave(); } catch { /* sin almacenamiento */ }
  }
}
/** Suma a lo guardado a quienes se liberó jugando con amigos. */
export function juntaLibres(ids: Quien[]) {
  const g = leeBanda(), faltan = ids.filter(id => id !== 'pollito' && !g.liberados.includes(id)); if (!faltan.length) return;
  try { localStorage.setItem(CAJON, JSON.stringify({ ...g, liberados: IDS.filter(id => g.liberados.includes(id) || faltan.includes(id)) })); } catch { /* sin almacenamiento */ }
}
/** Verdadero solo la primera vez. Queda guardado en ese momento. */
export function libera(e: GameEngine, id: Quien): boolean {
  if (id === 'pollito' || e.banda.liberados.includes(id)) return false;
  e.banda.liberados.push(id); guarda(e); return true;
}
export function escoge(e: GameEngine, id: Quien): boolean {
  if (!libre(e, id)) return false;
  e.banda.escogido = id; guarda(e, id); return true;
}
/** El panecito junto al nombre: escapó con el Pan Dorado en un atraco normal. */
export function ponMarca(e: GameEngine) {
  const id = quienEs(e.player); if (e.gameMode !== 'heist' || e.banda.marcas.includes(id)) return;
  e.banda.marcas.push(id); guarda(e);
}

/** A quién tienen encerrado en ese piso. En el diario y en el sin fin no hay celdas. */
export const presoDe = (e: GameEngine, piso: number): Quien | null => e.gameMode !== 'heist' || esSucursal(piso) ? null : BANDA.find(c => c.piso === equivale(piso) && !libre(e, c.id))?.id ?? null;

// ---- el atraco del día
/** Desde qué día el diario presta compañeros. Antes, el pollito: las marcas de esos días no cambian. */
export const BANDA_DESDE = '2026-12-29';
const dia = (key: string) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const tanda = (n: number): Quien[] => { const r = seededRandom(`banda:${n}`), l = [...IDS]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** A quién le toca esa fecha, igual para todos. Cada cinco días salen los cinco, y nadie repite dos días seguidos. */
export function delDia(key: string): Quien {
  const n = dia(key) - dia(BANDA_DESDE); if (!(n >= 0)) return 'pollito';
  const t = Math.floor(n / 5), l = tanda(t); if (t > 0 && tanda(t - 1)[4] === l[0]) [l[0], l[1]] = [l[1], l[0]];
  return l[n % 5];
}
