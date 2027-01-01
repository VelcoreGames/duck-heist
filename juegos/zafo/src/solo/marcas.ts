// Las partidas a medias y las marcas de Jugar solo. Viven en este celular; las marcas también se juntan en la cuenta (ver nubeSolo.ts).
import type { Op, Resultado } from './tipos.ts';

const leer = <X,>(k: string, si: X): X => { try { return (JSON.parse(localStorage.getItem(k) ?? 'null') as X | null) ?? si; } catch { return si; } };
const poner = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin espacio o modo privado: se juega igual */ } };

/** Una partida sin terminar: lo que se escogió, cómo iba y cuántos segundos llevaba. `v` cambia si cambia la forma de guardarla. */
export interface Guardada { v: number; op: Op; e: unknown; seg: number; }
const V = 1, PARTIDA = 'mdu_solo_', OPCIONES = 'mdu_solo_op', MARCAS = 'mdu_solo_marcas', OTROS = 'mdu_solo_otros', DUENO = 'mdu_solo_de', APARATO = 'mdu_solo_aparato';
export const partidaDe = (id: string) => { const g = leer<Guardada | null>(PARTIDA + id, null); return g?.v === V && g.e ? g : null; };
export const guardaPartida = (id: string, g: Omit<Guardada, 'v'> | null) => poner(PARTIDA + id, g && { v: V, ...g });
export const opcionesDe = (id: string): Op => leer<Record<string, Op>>(OPCIONES, {})[id] ?? {};
export const guardaOpciones = (id: string, op: Op) => poner(OPCIONES, { ...leer<Record<string, Op>>(OPCIONES, {}), [id]: op });

/** j jugadas, g ganadas, e empates, r racha de ganadas, mr la mejor racha, m la mejor marca. */
export interface Marca { j: number; g: number; e: number; r: number; mr: number; m?: number; }
export type Marcas = Record<string, Marca>;
export const NADA: Marca = { j: 0, g: 0, e: 0, r: 0, mr: 0 };
export const misMarcas = (): Marcas => leer<Marcas>(MARCAS, {});
/** Las de los otros celulares de la misma cuenta, ya juntas. Las trae nubeSolo.ts. */
const deOtros = () => leer<Marcas[]>(OTROS, []);
/** Dos cuentas de lo mismo en una. La racha de ahora es la de este celular. */
export const junta = (a: Marca, b: Marca, menos: boolean): Marca => { const m = a.m === undefined ? b.m : b.m === undefined ? a.m : menos ? Math.min(a.m, b.m) : Math.max(a.m, b.m); return { j: a.j + b.j, g: a.g + b.g, e: a.e + b.e, r: a.r, mr: Math.max(a.mr, b.mr), ...(m === undefined ? {} : { m }) }; };
const entera = (x?: Partial<Marca>): Marca => ({ ...NADA, ...x });
const conOtros = (clave: string, mia: Marca, menos: boolean) => deOtros().reduce((a, o) => (o[clave] ? junta(a, entera(o[clave]), menos) : a), mia);
export const marcaDe = (clave: string, menos: boolean) => conOtros(clave, entera(misMarcas()[clave]), menos);
export const guardaOtros = (l: Marcas[]) => { const igual = JSON.stringify(l) === JSON.stringify(deOtros()); poner(OTROS, l.length ? l : null); return !igual; };
/** Las marcas son de quien entró. Si en este celular entra otra cuenta, las de antes se guardan aparte y salen las suyas. Dice si cambiaron. */
export function marcasDe(quien: string): boolean {
  const antes = leer(DUENO, '');
  if (antes === quien) return false;
  poner(DUENO, quien);
  if (!antes) return false; // lo que se jugó sin cuenta se va a la primera que entre
  poner(`${MARCAS}_${antes}`, misMarcas()); poner(MARCAS, leer(`${MARCAS}_${quien}`, null)); poner(OTROS, null);
  return true;
}
/** El nombre de este celular: un número al azar que no dice nada de él. */
export function aparato(): string { let a = leer(APARATO, ''); if (!a) { a = crypto.randomUUID(); poner(APARATO, a); } return a; }
/** Cada nivel y cada tamaño lleva su propia cuenta: ganarle a la fácil no es lo mismo. */
export const claveDe = (id: string, op: Op) => `${id}${Object.keys(op).filter(k => k !== 'con' && k !== 'sale').sort().map(k => `.${op[k]}`).join('')}`;
export function suma(a: Marca, r: Resultado, menos: boolean): Marca {
  const g = r.gano === true, racha = g ? a.r + 1 : r.gano === null ? a.r : 0, m = r.marca === undefined ? a.m : a.m === undefined ? r.marca : menos ? Math.min(a.m, r.marca) : Math.max(a.m, r.marca);
  return { j: a.j + 1, g: a.g + (g ? 1 : 0), e: a.e + (r.gano === null ? 1 : 0), r: racha, mr: Math.max(a.mr, racha), ...(m === undefined ? {} : { m }) };
}
/** Anota cómo acabó y dice si fue la mejor marca. Con tiempo o movimientos, la mejor es la menor, y solo cuenta si se ganó. */
export function anota(clave: string, r: Resultado, menos: boolean): { marca: Marca; mejor: boolean } {
  const todas = misMarcas(), antes = todas[clave] ?? NADA, marca = suma(antes, menos && r.gano !== true ? { ...r, marca: undefined } : r, menos);
  const todo = conOtros(clave, antes, menos), ahora = conOtros(clave, marca, menos);
  poner(MARCAS, { ...todas, [clave]: marca });
  return { marca: ahora, mejor: ahora.m !== undefined && ahora.m !== todo.m && todo.m !== undefined };
}
