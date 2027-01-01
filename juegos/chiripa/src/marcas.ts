// Las partidas a medias, las marcas y el historial. Viven en este aparato; las marcas y el historial también se juntan en la cuenta (ver cuenta.ts).
import type { Gustos } from './gustos.ts';
import type { Retos } from './reto.ts';
import type { Op, Resultado } from './tipos.ts';

export const leer = <X,>(k: string, si: X): X => { try { return (JSON.parse(localStorage.getItem(k) ?? 'null') as X | null) ?? si; } catch { return si; } };
export const poner = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio o modo privado: se juega igual */ } };

/** Una partida sin terminar: lo que se escogió, cómo iba y cuántos segundos llevaba. `v` cambia si cambia la forma de guardarla. */
export interface Guardada { v: number; op: Op; e: unknown; seg: number; /** Solo en el reto: de qué día es. */ dia?: string; }
const V = 1, PARTIDA = 'ch_va_', OPCIONES = 'ch_opciones', MARCAS = 'ch_marcas', HISTORIAL = 'ch_historial', OTROS = 'ch_otros', DUENO = 'ch_de', APARATO = 'ch_aparato';
export const partidaDe = (id: string) => { const g = leer<Guardada | null>(PARTIDA + id, null); return g?.v === V && g.e ? g : null; };
export const guardaPartida = (id: string, g: Omit<Guardada, 'v'> | null) => poner(PARTIDA + id, g && { v: V, ...g });
export const opcionesDe = (id: string): Op => leer<Record<string, Op>>(OPCIONES, {})[id] ?? {};
export const guardaOpciones = (id: string, op: Op) => poner(OPCIONES, { ...leer<Record<string, Op>>(OPCIONES, {}), [id]: op });

/** j jugadas, g ganadas, e empates, r racha de ganadas, mr la mejor racha, m la mejor marca. */
export interface Marca { j: number; g: number; e: number; r: number; mr: number; m?: number; }
export type Marcas = Record<string, Marca>;
export const NADA: Marca = { j: 0, g: 0, e: 0, r: 0, mr: 0 };
export const misMarcas = (): Marcas => leer<Marcas>(MARCAS, {});
/** Cómo acabó una partida: `i` qué juego, `o` con qué opciones, `g` 1 ganó, 0 perdió y 2 empate o sin ganador, `m` la marca y `c` cuándo (en segundos). */
export interface Anotada { i: string; o: Op; g: 0 | 1 | 2; m?: number; c: number; }
/** Lo de un aparato: sus marcas, lo último que se jugó en él, sus retos del día, sus logros (cuándo salió cada uno) y cómo le gusta verse. */
export interface Lleva { m: Marcas; h: Anotada[]; r?: Retos; l?: Record<string, number>; g?: Gustos; }
const ULTIMAS = 40;
/** Las llaves de lo que es de una persona y no del aparato. */
export const RETOS = 'ch_retos', LOGROS = 'ch_logros', GUSTOS = 'ch_gustos';
const lleno = <X extends object>(x: X | null) => (x && Object.keys(x).length ? x : undefined);
export const loMio = (): Lleva => ({ m: misMarcas(), h: miHistorial(), r: lleno(leer<Retos | null>(RETOS, null)), l: lleno(leer<Record<string, number> | null>(LOGROS, null)), g: lleno(leer<Gustos | null>(GUSTOS, null)) });
export const miHistorial = () => leer<Anotada[]>(HISTORIAL, []);
/** Lo de los otros aparatos de la misma cuenta. Lo trae cuenta.ts. */
export const deOtros = () => leer<Lleva[]>(OTROS, []);
/** Lo último de todos los aparatos, de lo más nuevo a lo más viejo. */
export const historial = (): (Anotada & { lejos: boolean })[] => [...miHistorial().map(x => ({ ...x, lejos: false })), ...deOtros().flatMap(o => o.h.map(x => ({ ...x, lejos: true })))].sort((a, b) => b.c - a.c).slice(0, ULTIMAS);
/** Dos cuentas de lo mismo en una. La racha de ahora es la de este aparato. */
export const junta = (a: Marca, b: Marca, menos: boolean): Marca => { const m = a.m === undefined ? b.m : b.m === undefined ? a.m : menos ? Math.min(a.m, b.m) : Math.max(a.m, b.m); return { j: a.j + b.j, g: a.g + b.g, e: a.e + b.e, r: a.r, mr: Math.max(a.mr, b.mr), ...(m === undefined ? {} : { m }) }; };
const entera = (x?: Partial<Marca>): Marca => ({ ...NADA, ...x });
const conOtros = (clave: string, mia: Marca, menos: boolean) => deOtros().reduce((a, o) => (o.m[clave] ? junta(a, entera(o.m[clave]), menos) : a), mia);
export const marcaDe = (clave: string, menos: boolean) => conOtros(clave, entera(misMarcas()[clave]), menos);
export function guardaOtros(l: Lleva[]) {
  const igual = JSON.stringify(l) === JSON.stringify(deOtros()); poner(OTROS, l.length ? l : null);
  // Los gustos son uno solo para toda la cuenta: valen los que se escogieron al último.
  const mio = leer<Gustos | null>(GUSTOS, null), ult = l.reduce<Gustos | null>((a, x) => (x.g && x.g.c > (a?.c ?? 0) ? x.g : a), mio);
  if (ult && ult !== mio) poner(GUSTOS, ult);
  return !igual;
}
/** Las marcas son de quien entró. Si en este aparato entra otra cuenta, las de antes se guardan aparte y salen las suyas. Dice si cambiaron. */
export function marcasDe(quien: string): boolean {
  const antes = leer(DUENO, '');
  if (antes === quien) return false;
  poner(DUENO, quien);
  if (!antes) return false; // lo que se jugó sin cuenta se va a la primera que entre
  for (const k of [MARCAS, HISTORIAL, RETOS, LOGROS, GUSTOS]) { poner(`${k}_${antes}`, leer(k, null)); poner(k, leer(`${k}_${quien}`, null)); }
  poner(OTROS, null);
  return true;
}
/** El nombre de este aparato: un número al azar que no dice nada de él. */
export function aparato(): string { let a = leer(APARATO, ''); if (!a) { a = crypto.randomUUID(); poner(APARATO, a); } return a; }
/** Cada nivel y cada tamaño lleva su propia cuenta: ganarle a la fácil no es lo mismo. */
export const claveDe = (id: string, op: Op) => `${id}${Object.keys(op).filter(k => k !== 'sale').sort().map(k => `.${op[k]}`).join('')}`;
export function suma(a: Marca, r: Resultado, menos: boolean): Marca {
  const g = r.gano === true, racha = g ? a.r + 1 : r.gano === null ? a.r : 0, m = r.marca === undefined ? a.m : a.m === undefined ? r.marca : menos ? Math.min(a.m, r.marca) : Math.max(a.m, r.marca);
  return { j: a.j + 1, g: a.g + (g ? 1 : 0), e: a.e + (r.gano === null ? 1 : 0), r: racha, mr: Math.max(a.mr, racha), ...(m === undefined ? {} : { m }) };
}
/** Todo lo que se ha jugado, con cada juego junto aunque tenga varios niveles. */
export function totales() {
  const claves = new Set([misMarcas(), ...deOtros().map(o => o.m)].flatMap(Object.keys)), por: Record<string, { j: number; g: number; /** Ganadas en difícil. */ d: number }> = {};
  let j = 0, g = 0, mr = 0;
  for (const k of claves) { const m = marcaDe(k, false), [id, ...op] = k.split('.'), p = (por[id] ??= { j: 0, g: 0, d: 0 }); p.j += m.j; p.g += m.g; if (op.includes('dificil')) p.d += m.g; j += m.j; g += m.g; mr = Math.max(mr, m.mr); }
  return { j, g, mr, por };
}
export function recuerda(id: string, op: Op, r: Resultado) { poner(HISTORIAL, [{ i: id, o: op, g: r.gano === true ? 1 : r.gano === false ? 0 : 2, ...(r.marca === undefined ? {} : { m: r.marca }), c: Math.floor(Date.now() / 1000) }, ...miHistorial()].slice(0, ULTIMAS)); }
/** Anota cómo acabó y dice si fue la mejor marca. Con tiempo o movimientos, la mejor es la menor, y solo cuenta si se ganó. */
export function anota(clave: string, r: Resultado, menos: boolean): { marca: Marca; mejor: boolean } {
  const todas = misMarcas(), antes = todas[clave] ?? NADA, marca = suma(antes, menos && r.gano !== true ? { ...r, marca: undefined } : r, menos);
  const todo = conOtros(clave, antes, menos), ahora = conOtros(clave, marca, menos);
  poner(MARCAS, { ...todas, [clave]: marca });
  return { marca: ahora, mejor: ahora.m !== undefined && ahora.m !== todo.m && todo.m !== undefined };
}
