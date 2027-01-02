// Los retos: uno por piso del banco y uno por tramo del tren, para quien quiera. Cumplirlo paga migajas; perderlo no quita nada.
// Aquí vive cuáles hay, cuándo se cumplen y cuánto pagan. Solo mira lo que pasa en el atraco: no cambia ninguna regla.
import { sirenasDe } from '../atraco/alerta';
import { RoomType } from '../game/constants';
import type { MapRoom } from '../game/mapgen';
import type { GameEngine, RoomContent } from '../game/types';
import { donde, equivale, esSucursal, esUltimo } from '../tren/tren';

export type IdReto = 'limpias' | 'todas' | 'rafaga' | 'cuidado' | 'secreta' | 'activo' | 'prisa' | 'sirenas' | 'bolsa' | 'subjefe' | 'jefe';
export interface Reto {
  id: IdReto; piso: number; /** Cuánto llevas y cuánto hace falta. */ van: number; de: number; estado: 'va' | 'ya' | 'no';
  paga: number; /** En el último piso ya no hay en qué gastar migajas: paga monedas. */ monedas?: boolean;
  /** Cómo estabas al empezar el piso: golpes, tiempo y sirenas. */ golpes: number; desde: number; sirenas: number;
  /** La sala en la que estás, si ya estaba limpia al entrar y cuántos golpes llevabas. */ sala?: string; limpia?: boolean; alEntrar?: number;
  /** Las salas que ya contaron, y a qué hora cayó cada guardia de la ráfaga. */ contadas?: string[]; cayeron?: number[]; bajas?: number;
  /** Hasta qué momento se enseña aunque estés peleando. */ avisa: number;
}
interface Def { dureza: 1 | 2 | 3; dice: (r: Reto) => string; de?: (e: GameEngine) => number; puede?: (e: GameEngine) => boolean; mira: (q: Vista) => void }
interface Vista { e: GameEngine; r: Reto; s: MapRoom; c: RoomContent; golpes: number; /** Esta sala se acaba de limpiar. */ recien: boolean; entra: boolean; gana: () => void; pierde: () => void; lleva: (n: number) => void }

const PELEA = new Set([RoomType.COMBAT, RoomType.CHALLENGE]), CON_GUARDIAS = new Set([RoomType.COMBAT, RoomType.MINIBOSS]);
const salas = (e: GameEngine, f: (r: MapRoom) => boolean) => [...e.map.rooms.values()].filter(f);
const hay = (t: RoomType) => (e: GameEngine) => salas(e, r => r.type === t).length > 0;
/** Segundos para derrotar a los de la ráfaga, y minutos para llegar con el jefe. */
export const RAFAGA = 6, PRISA = 4, PRISA_CORTA = 2.5;
/** Lo que se pide no pasar: en el piso entero y con el jefe. */
export const CUIDADO = 2, CON_JEFE = 1;
const alJefe = (q: Vista, f: () => void) => { if (q.s.type === RoomType.BOSS) f(); };

export const RETOS: Record<IdReto, Def> = {
  limpias: { dureza: 1, de: e => donde(e.map.floorIndex).lugar === 'banco' ? 3 : 2, dice: r => `Limpia ${r.de} ${donde(r.piso).tren ? 'vagones' : 'salas'} sin que te toquen`, mira: q => {
    if (q.recien && PELEA.has(q.s.type) && q.golpes === q.r.alEntrar && !q.r.contadas?.includes(q.e.currentKey)) { q.r.contadas = [...q.r.contadas ?? [], q.e.currentKey]; q.lleva(q.r.van + 1); }
    if (q.r.van >= q.r.de) q.gana(); else if (q.s.type === RoomType.BOSS && q.recien) q.pierde(); } },
  todas: { dureza: 1, de: e => salas(e, r => CON_GUARDIAS.has(r.type)).length, dice: r => donde(r.piso).tren ? 'Limpia todos los vagones con guardias' : 'Limpia todas las salas con guardias', mira: q => {
    q.lleva(salas(q.e, r => CON_GUARDIAS.has(r.type) && r.cleared).length); if (q.r.van >= q.r.de) q.gana(); } },
  rafaga: { dureza: 1, de: e => equivale(e.map.floorIndex) >= 2 ? 5 : 4, dice: r => `Derrota a ${r.de} guardias en ${RAFAGA} segundos`, mira: q => {
    const t = q.e.run.time, n = q.e.stats.enemiesDefeated, antes = q.r.bajas ?? n; q.r.bajas = n;
    const van = [...q.r.cayeron ?? [], ...Array(Math.max(0, n - antes)).fill(t) as number[]].filter(k => t - k <= RAFAGA * 60); q.r.cayeron = van.slice(-q.r.de); q.lleva(Math.min(q.r.de, van.length)); if (q.r.van >= q.r.de) q.gana(); } },
  secreta: { dureza: 1, puede: hay(RoomType.SECRET), dice: () => 'Encuentra la sala secreta', mira: q => { if (q.s.type === RoomType.SECRET) q.gana(); } },
  cuidado: { dureza: 2, de: () => CUIDADO, dice: r => `Pasa el ${donde(r.piso).palabra.toLowerCase()} sin perder más de ${r.de} corazones`, mira: q => {
    q.lleva(q.golpes - q.r.golpes); if (q.r.van > q.r.de) q.pierde(); else if (q.recien) alJefe(q, q.gana); } },
  activo: { dureza: 1, puede: e => !!e.player.activeItem, dice: () => 'No uses tu objeto activo', mira: q => { if (q.recien) alJefe(q, q.gana); } },
  prisa: { dureza: 2, de: e => (esSucursal(e.map.floorIndex) ? PRISA_CORTA : PRISA) * 3600, dice: r => `Llega con el jefe en ${r.de % 3600 ? `${Math.floor(r.de / 3600)} minutos y medio` : `${r.de / 3600} minutos`}`, mira: q => {
    q.r.van = q.e.run.time - q.r.desde; if (q.s.type === RoomType.BOSS) q.gana(); else if (q.r.van >= q.r.de) q.pierde(); } },
  sirenas: { dureza: 2, puede: e => sirenasDe(e) < 5, dice: () => 'Que no suene otra sirena', mira: q => { if (sirenasDe(q.e) > q.r.sirenas) q.pierde(); else if (q.recien) alJefe(q, q.gana); } },
  bolsa: { dureza: 2, de: e => (esSucursal(e.map.floorIndex) ? 22 : 30) + equivale(e.map.floorIndex) * 6, dice: r => `Llega con el jefe con ${r.de} migajas`, mira: q => {
    q.r.van = Math.min(q.r.de, Math.floor(q.e.player.crumbs)); if (q.s.type === RoomType.BOSS) (q.r.van >= q.r.de ? q.gana : q.pierde)(); } },
  subjefe: { dureza: 3, puede: hay(RoomType.SUBBOSS), dice: () => 'Vence al subjefe sin que te toque', mira: q => {
    if (q.s.type !== RoomType.SUBBOSS) return; if (q.golpes > q.r.alEntrar!) q.pierde(); else if (q.recien) q.gana(); } },
  jefe: { dureza: 3, de: () => CON_JEFE, dice: () => 'Vence al jefe perdiendo máximo un corazón', mira: q => {
    if (q.s.type !== RoomType.BOSS) return; q.lleva(q.golpes - q.r.alEntrar!); if (q.r.van > q.r.de) q.pierde(); else if (q.recien) q.gana(); } },
};
export const IDS = Object.keys(RETOS) as IdReto[];
/** Lo que paga cada dureza en el primer piso. Crece con cada piso, como los precios. */
export const PAGA = { 1: 12, 2: 18, 3: 25 } as const, MONEDAS = { 1: 4, 2: 6, 3: 8 } as const;

const revuelve = (s: string) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
export const conRetos = (e: GameEngine) => e.gameMode === 'heist' && !e.fuga;
/** Escoge el de este piso con el código del banco, sin gastar la suerte del atraco. No repite mientras haya otros. */
export function ponReto(e: GameEngine) {
  delete e.run.reto; if (!conRetos(e) || e.tutorialRun && equivale(e.map.floorIndex) === 0) return;
  const piso = e.map.floorIndex, duro = equivale(piso), vistos = e.run.retosVistos ?? [], sale = (id: IdReto) => revuelve(`${e.run.seed}:reto:${piso}:${id}`);
  const pueden = IDS.filter(id => (RETOS[id].puede?.(e) ?? true) && RETOS[id].dureza <= (duro < 1 ? 1 : duro < 2 ? 2 : 3)).sort((a, b) => sale(a) - sale(b)), id = pueden.find(k => !vistos.includes(k)) ?? pueden[0]; if (!id) return;
  const d = RETOS[id], ultimo = esUltimo(piso); e.run.retosVistos = [...vistos, id];
  e.run.reto = { id, piso, van: 0, de: d.de?.(e) ?? 1, estado: 'va', paga: ultimo ? MONEDAS[d.dureza] : Math.round(PAGA[d.dureza] * (1 + duro * .15)), ...(ultimo ? { monedas: true } : null), golpes: e.run.dmgTaken, desde: e.run.time, sirenas: sirenasDe(e), avisa: e.run.time + 240 };
}

/** Un cuadro del reto. `al` suena cuando se cumple o se pierde. */
export function pasoReto(e: GameEngine, al: (que: 'ya' | 'no') => void) {
  const r = e.run.reto; if (!r || r.estado !== 'va' || !conRetos(e) || r.piso !== e.map.floorIndex) return;
  const s = e.map.rooms.get(e.currentKey), c = e.contents.get(e.currentKey); if (!s || !c) return;
  const entra = r.sala !== e.currentKey; if (entra) { r.sala = e.currentKey; r.limpia = s.cleared; r.alEntrar = e.run.dmgTaken; }
  const recien = !r.limpia && s.cleared; r.limpia = s.cleared;
  // El del subjefe y el del jefe se recuerdan justo al entrar a pelear.
  if (entra && (r.id === 'subjefe' && s.type === RoomType.SUBBOSS || r.id === 'jefe' && s.type === RoomType.BOSS) && !s.cleared) r.avisa = e.run.time + 180;
  const acaba = (que: 'ya' | 'no') => () => { if (r.estado !== 'va') return; r.estado = que; r.avisa = e.run.time + (que === 'ya' ? 270 : 170); if (que === 'ya') cobra(e, r); al(que); };
  RETOS[r.id].mira({ e, r, s, c, golpes: e.run.dmgTaken, recien, entra, gana: acaba('ya'), pierde: acaba('no'), lleva: n => { if (n > r.van && n < r.de) r.avisa = e.run.time + 130; r.van = n; } });
}
function cobra(e: GameEngine, r: Reto) {
  e.run.retosYa = [...e.run.retosYa ?? [], r.id];
  if (r.monedas) { e.totalGoldenCrumbs += r.paga; e.run.goldenEarned += r.paga; e.stats.goldenCrumbs += r.paga; } else { e.player.crumbs += r.paga; e.stats.breadStolen += r.paga; }
}
/** Usaste tu objeto activo. */
export function retoUsa(e: GameEngine, al: (que: 'no') => void) { const r = e.run.reto; if (r?.id === 'activo' && r.estado === 'va' && conRetos(e)) { r.estado = 'no'; r.avisa = e.run.time + 170; al('no'); } }

/** Un atraco guardado trae su reto a medias. Si no se entiende, ese piso se queda sin reto. */
export function sanaReto(q: unknown): Reto | undefined {
  const r = q as Reto | undefined, n = (v: unknown) => typeof v === 'number' && Number.isFinite(v); if (!r || typeof r !== 'object' || !RETOS[r.id] || !['va', 'ya', 'no'].includes(r.estado)) return undefined;
  return [r.piso, r.van, r.de, r.paga, r.golpes, r.desde, r.sirenas, r.avisa].every(n) ? { ...r, contadas: Array.isArray(r.contadas) ? r.contadas.filter(k => typeof k === 'string') : undefined, cayeron: Array.isArray(r.cayeron) ? r.cayeron.filter(n) : undefined } : undefined;
}
export const dichoReto = (r: Reto) => RETOS[r.id].dice(r);
export const dichoPaga = (r: Reto) => `${r.paga} ${r.monedas ? 'monedas' : 'migajas'}`;
/** La cuenta corta junto al texto: «1 de 3», lo que queda de tiempo o nada. */
export function cuentaReto(r: Reto): string | null {
  if (r.id === 'prisa') { const s = Math.max(0, Math.ceil((r.de - r.van) / 60)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  return r.id === 'limpias' || r.id === 'todas' || r.id === 'rafaga' || r.id === 'bolsa' ? `${r.van} de ${r.de}` : r.id === 'cuidado' ? `Perdiste ${String(Math.round(r.van * 10) / 10)}` : null;
}
/** Si ahora se enseña en la pantalla: con la sala limpia, o peleando cuando acaba de cambiar. */
export const seVeReto = (e: GameEngine, calma: boolean) => { const r = e.run.reto; return !!r && conRetos(e) && r.piso === e.map.floorIndex && (e.run.time < r.avisa || r.estado === 'va' && calma); };
