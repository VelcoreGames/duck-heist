// Los logros: qué pide cada uno, cómo vas y qué da. Unos dan monedas y otros ropa que no se compra.
// Casi todo sale de tu carrera, así que lo que ya habías hecho antes también cuenta. Lo que la carrera no apunta va en su propio cajón.
import { notifyCloudSave } from '../cloud/cloudSaveEvents';
import { WEAPONS } from '../game/data';
import type { CareerStats, GameEngine } from '../game/types';
import { IDS as RETOS_TODOS } from '../retos/retos';
import { nivelDe, NIVELES } from '../taller/taller';
import { leeSucursal, type MarcasSucursal } from '../sucursal/marcas';
import { leeTren, type MarcasTren } from '../tren/marcas';

export const CAJON_LOGROS = 'duckheist_logros';
/** `arma`: el nivel más alto al que llevaste un arma. `tipos`: qué retos distintos cumpliste. `cobrados`: los logros que ya dieron su premio. */
export interface CajonLogros { secretas: number; intactos: number; retos: number; tipos: string[]; arma: number; cobrados: string[] }
interface Cuentas { c: CareerStats; l: CajonLogros; tren: MarcasTren; corta: MarcasSucursal; cosas: number; mezclas: number; banda: number; busca: number }
export interface Logro { id: string; nombre: string; dice: string; de: number; van: (q: Cuentas) => number; monedas?: number; ropa?: string }

const deCerca = (c: CareerStats) => Object.entries(c.weapons).reduce((n, [id, w]) => n + (WEAPONS[id]?.cerca ? w.kills : 0), 0);
export const LOGROS: Logro[] = [
  { id: 'first_run', nombre: 'Primer expediente', dice: 'Termina un atraco, como te vaya.', de: 1, van: q => q.c.runs, monedas: 10 },
  { id: 'reto_1', nombre: 'Acepto el reto', dice: 'Cumple un reto de piso.', de: 1, van: q => q.l.retos, monedas: 10 },
  { id: 'first_win', nombre: 'Banco vaciado', dice: 'Escapa del banco con el Pan Dorado.', de: 1, van: q => q.c.wins - q.tren.salidas, monedas: 40 },
  { id: 'win_5', nombre: 'Serenata', dice: 'Gana 5 atracos, en el banco o en el tren.', de: 5, van: q => q.c.wins, ropa: 'mariachi' },
  { id: 'win_hard', nombre: 'Con toda elegancia', dice: 'Gana un atraco en Difícil o en Loco.', de: 1, van: q => q.c.difficulty.hard.wins + q.c.difficulty.mad.wins, ropa: 'catrin' },
  { id: 'enemy_100', nombre: 'Lista negra', dice: 'Derrota 100 guardias.', de: 100, van: q => q.c.totalEnemies, monedas: 15 },
  { id: 'enemy_1000', nombre: 'Terror del banco', dice: 'Derrota 1,000 guardias.', de: 1000, van: q => q.c.totalEnemies, monedas: 60 },
  { id: 'cerca_200', nombre: 'El camino del pan', dice: 'Derrota 200 guardias con armas de cerca.', de: 200, van: q => deCerca(q.c), ropa: 'samurai' },
  { id: 'boss_10', nombre: 'Problema de gerencia', dice: 'Derrota 10 jefes.', de: 10, van: q => q.c.totalBosses, monedas: 25 },
  { id: 'boss_30', nombre: 'A dos de tres caídas', dice: 'Derrota 30 jefes.', de: 30, van: q => q.c.totalBosses, ropa: 'luchador' },
  { id: 'intacto_2', nombre: 'Ni te vieron', dice: 'Pasa 2 pisos completos sin que te toquen.', de: 2, van: q => q.l.intactos, ropa: 'fantasma' },
  { id: 'secreta_5', nombre: 'Paredes huecas', dice: 'Encuentra 5 salas secretas.', de: 5, van: q => q.l.secretas, ropa: 'explorador' },
  { id: 'reto_10', nombre: 'No me retes', dice: 'Cumple 10 retos de piso.', de: 10, van: q => q.l.retos, monedas: 40 },
  { id: 'reto_todos', nombre: 'De todo un poco', dice: `Cumple los ${RETOS_TODOS.length} retos distintos.`, de: RETOS_TODOS.length, van: q => q.l.tipos.length, monedas: 120 },
  { id: 'synergy_5', nombre: 'Química delictiva', dice: 'Descubre 5 combinaciones.', de: 5, van: q => q.mezclas, monedas: 20 },
  { id: 'synergy_12', nombre: 'Mezcla peligrosa', dice: 'Descubre 12 combinaciones.', de: 12, van: q => q.mezclas, ropa: 'cientifico' },
  { id: 'taller_4', nombre: 'Mano de obra', dice: `Lleva un arma al nivel ${NIVELES} en el taller.`, de: NIVELES, van: q => q.l.arma, monedas: 30 },
  { id: 'damage_10k', nombre: 'Daños al patrimonio', dice: 'Haz 10,000 de daño en total.', de: 10000, van: q => q.c.totalDamage, monedas: 20 },
  { id: 'archive_40', nombre: 'Archivo abierto', dice: 'Descubre 40 cosas de la Colección.', de: 40, van: q => q.cosas, monedas: 25 },
  { id: 'archive_120', nombre: 'Museo del pan', dice: 'Descubre 120 cosas de la Colección.', de: 120, van: q => q.cosas, monedas: 80 },
  { id: 'banda_4', nombre: 'Banda completa', dice: 'Libera a tus cuatro compañeros.', de: 4, van: q => q.banda, monedas: 60 },
  { id: 'sucursal_1', nombre: 'Se rompió el cochinito', dice: 'Llévate los ahorros de la sucursal.', de: 1, van: q => q.corta.rotos, monedas: 20 },
  { id: 'tren_maquina', nombre: 'Hasta la máquina', dice: 'Llega al último tramo del tren del pan.', de: 4, van: q => q.tren.tramo, monedas: 25 },
  { id: 'tren_masa', nombre: 'Golpe sobre rieles', dice: 'Suelta el vagón con la Masa Madre adentro.', de: 1, van: q => q.tren.salidas, monedas: 40 },
  { id: 'tren_burbujas', nombre: 'Bien esponjada', dice: 'Saca a la Masa Madre con sus cinco burbujas.', de: 1, van: q => q.tren.esponjadas, ropa: 'masa_madre' },
  { id: 'tren_techos', nombre: 'Por las nubes', dice: 'Limpia 10 vagones del tren por el techo.', de: 10, van: q => q.tren.techos, ropa: 'aviador' },
  { id: 'endless_10', nombre: 'Doble turno', dice: 'Llega a la ronda 10 en Sin fin.', de: 10, van: q => q.c.bestEndlessRound, monedas: 20 },
  { id: 'endless_20', nombre: 'No hay salida', dice: 'Llega a la ronda 20 en Sin fin.', de: 20, van: q => q.c.bestEndlessRound, monedas: 50 },
  { id: 'jefes_5', nombre: 'Puño de acero', dice: 'Llega a la pelea 5 en Puros jefes.', de: 5, van: q => q.c.mejorPelea, monedas: 20 },
  { id: 'jefes_10', nombre: 'Cara a cara', dice: 'Llega a la pelea 10 en Puros jefes.', de: 10, van: q => q.c.mejorPelea, monedas: 60 },
  { id: 'jefes_20', nombre: 'El que manda', dice: 'Llega a la pelea 20 en Puros jefes.', de: 20, van: q => q.c.mejorPelea, monedas: 120 },
  { id: 'busca_3', nombre: 'Se ofrece recompensa', dice: 'Gana 3 niveles de Se busca.', de: 3, van: q => q.busca, monedas: 50 },
  { id: 'busca_10', nombre: 'Enemigo público', dice: 'Gana los 10 niveles de Se busca.', de: 10, van: q => q.busca, monedas: 150 },
  { id: 'runs_25', nombre: 'Reincidente', dice: 'Termina 25 atracos.', de: 25, van: q => q.c.runs, monedas: 40 },
];
export const logroDe = (id: string) => LOGROS.find(l => l.id === id);
/** El logro que da ese aspecto. */
export const logroDeRopa = (ropa: string) => LOGROS.find(l => l.ropa === ropa);

const n = (v: unknown, tope = 1e6) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(tope, Math.floor(v))) : 0;
const lista = (v: unknown, hay: readonly string[]) => Array.isArray(v) ? hay.filter(id => v.includes(id)) : [];
export function sanaLogros(raw: unknown): CajonLogros {
  const d = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  return { secretas: n(d.secretas), intactos: n(d.intactos), retos: n(d.retos), tipos: lista(d.tipos, RETOS_TODOS), arma: n(d.arma, NIVELES), cobrados: lista(d.cobrados, LOGROS.map(l => l.id)) };
}
export function leeLogros(): CajonLogros { try { return sanaLogros(JSON.parse(localStorage.getItem(CAJON_LOGROS) ?? 'null')); } catch { return sanaLogros(null); } }
const guarda = (l: CajonLogros) => { try { localStorage.setItem(CAJON_LOGROS, JSON.stringify(l)); notifyCloudSave(); } catch { /* sin almacenamiento */ } };

const junta = (e: GameEngine, c: CareerStats, l: CajonLogros): Cuentas => ({ c, l, tren: leeTren(), corta: leeSucursal(), cosas: Object.values(e.discovered).reduce((t, x) => t + x.length, 0), mezclas: e.discovered.synergies?.length ?? 0, banda: e.banda.liberados.filter(id => id !== 'pollito').length, busca: e.seBusca.ganados.length });
/** Lo que este atraco le suma al cajón. */
function suma(l: CajonLogros, e: GameEngine): CajonLogros {
  const r = e.run, ya = r.retosYa ?? [], sube = r.time > 0 && e.gameMode !== 'endless' ? Math.max(0, ...e.player.weapons.map(w => w ? nivelDe(w) : 0)) : 0;
  return { ...l, secretas: l.secretas + (r.secretas ?? 0), intactos: l.intactos + (r.intactos ?? 0), retos: l.retos + ya.length, tipos: RETOS_TODOS.filter(id => l.tipos.includes(id) || ya.includes(id)), arma: Math.max(l.arma, sube) };
}
export interface Avance extends Logro { /** Cuánto llevas, sin pasarse. */ lleva: number; ya: boolean }
const mide = (q: Cuentas): Avance[] => LOGROS.map(l => { const lleva = Math.max(0, Math.min(l.de, l.van(q))); return { ...l, lleva, ya: lleva >= l.de || q.l.cobrados.includes(l.id) }; });
/** Cómo vas en cada uno, con lo que ya está apuntado. */
export const logros = (e: GameEngine) => mide(junta(e, e.career, leeLogros()));

/** Al terminar un atraco: apunta lo que hiciste en él. Va después de sumarlo a la carrera. */
export function apuntaLogros(e: GameEngine) { const l = leeLogros(), ahora = suma(l, e); if (JSON.stringify(l) !== JSON.stringify(ahora)) guarda(ahora); }
/** Da el premio de los logros que ya cumpliste y no habían pagado. Devuelve cuáles. Quien llama guarda el progreso. */
export function cobraLogros(e: GameEngine): string[] {
  const l = leeLogros(), nuevos = mide(junta(e, e.career, l)).filter(x => x.lleva >= x.de && !l.cobrados.includes(x.id)); if (!nuevos.length) return [];
  guarda({ ...l, cobrados: [...l.cobrados, ...nuevos.map(x => x.id)] });
  for (const x of nuevos) { if (x.monedas) e.totalGoldenCrumbs += x.monedas; if (x.ropa && !e.unlockedSkins.includes(x.ropa)) e.unlockedSkins.push(x.ropa); }
  return nuevos.map(x => x.id);
}

/** Los que se cumplen a media partida: los dice una vez, y se cobran al terminar. Junta la carrera con lo que llevas en este atraco. */
export function logrosDelCamino(e: GameEngine): string[] {
  const r = e.run, c = e.career, l = leeLogros(), armas = { ...c.weapons };
  for (const [id, w] of Object.entries(r.weaponStats)) armas[id] = { ...(armas[id] ?? { runs: 0, wins: 0, shots: 0, damage: 0, kills: 0 }), kills: (armas[id]?.kills ?? 0) + w.kills };
  const va: CareerStats = { ...c, weapons: armas, totalEnemies: c.totalEnemies + e.stats.enemiesDefeated, totalBosses: c.totalBosses + r.bosses, totalDamage: c.totalDamage + r.dmgDealt, bestEndlessRound: Math.max(c.bestEndlessRound, e.gameMode === 'endless' && !e.endless.jefes ? e.endless.round : 0), mejorPelea: Math.max(c.mejorPelea, e.gameMode === 'endless' && e.endless.jefes ? e.endless.round : 0) };
  const dichos = r.logrosDichos ?? [], nuevos = mide(junta(e, va, suma(l, e))).filter(x => x.lleva >= x.de && !l.cobrados.includes(x.id) && !dichos.includes(x.id)).map(x => x.id);
  if (nuevos.length) r.logrosDichos = [...dichos, ...nuevos]; return nuevos;
}
