// Las metas. Cada una se calcula de lo que ya se guarda, así que también cuentan las partidas de antes.
import { ESTILOS, type Que } from './gustos.ts';
import { LOGROS, deOtros, leer, poner, totales } from './marcas.ts';
import { mejorRacha, misRetos, rachaRetos, van } from './reto.ts';
import { GRUPOS, JUEGOS, type Id } from './textos.ts';
import type { NombreIcono } from './piezas/Icono.tsx';

/** `meta`: cuánto hace falta; `va`: cuánto lleva. */
export interface Logro { k: string; t: string; sub: string; icono: NombreIcono; meta: number; va: (c: Cuenta) => number; }
interface Cuenta { t: ReturnType<typeof totales>; ganados: Set<string>; completos: number; retos: number; racha: number; }
/** En Bloques y en Repite la melodía no se gana: cuentan con acabar una. */
const SIN_GANAR = ['bloques', 'repite'];
export const ganados = (t = totales()) => new Set(Object.entries(t.por).filter(([id, x]) => x.g > 0 || (x.j > 0 && SIN_GANAR.includes(id))).map(([id]) => id).filter(id => JUEGOS.some(j => j.id === id)));
const enDificil = (c: Cuenta) => Object.values(c.t.por).filter(x => x.d > 0).length;
const grupo = (g: string, t: string, icono: NombreIcono): Logro => { const l = GRUPOS.find(x => x.g === g)!; return { k: `grupo-${g}`, t, sub: `Gana en todos los de ${l.corto}`, icono, meta: l.l.length, va: c => l.l.filter((id: Id) => c.ganados.has(id)).length }; };
/** Los que no salen de las cuentas: se marcan al momento de hacerlos. */
const unaVez = (k: string, t: string, sub: string, icono: NombreIcono): Logro => ({ k, t, sub, icono, meta: 1, va: () => (misLogros()[k] ? 1 : 0) });

export const TODOS: Logro[] = [
  { k: 'primera', t: 'La primera', sub: 'Gana una partida', icono: 'listo', meta: 1, va: c => c.t.g },
  { k: 'gana10', t: 'Ya le agarré', sub: 'Gana 10 partidas', icono: 'copa', meta: 10, va: c => c.t.g },
  { k: 'gana50', t: 'Mano caliente', sub: 'Gana 50 partidas', icono: 'copa', meta: 50, va: c => c.t.g },
  { k: 'gana200', t: 'No fue chiripa', sub: 'Gana 200 partidas', icono: 'corona', meta: 200, va: c => c.t.g },
  { k: 'prueba10', t: 'De todo un poco', sub: 'Prueba 10 juegos distintos', icono: 'revolver', meta: 10, va: c => Object.keys(c.t.por).length },
  { k: 'piso13', t: 'Un tercio del piso', sub: 'Gana en 15 juegos distintos', icono: 'casa', meta: 15, va: c => c.ganados.size },
  { k: 'piso26', t: 'Ya se ve el piso', sub: 'Gana en 30 juegos distintos', icono: 'casa', meta: 30, va: c => c.ganados.size },
  { k: 'piso39', t: 'El piso completo', sub: `Gana en los ${JUEGOS.length} juegos`, icono: 'corona', meta: JUEGOS.length, va: c => c.ganados.size },
  grupo('tableros', 'Dueño del tablero', 'bandera'), grupo('cartas', 'As bajo la manga', 'cartas'), grupo('solitarios', 'En buena compañía', 'cartas'), grupo('pensar', 'Cabeza fría', 'foco'), grupo('palabras', 'De pocas palabras', 'lapiz'), grupo('mana', 'Buen ojo', 'mano'),
  { k: 'dificil1', t: 'Sin miedo', sub: 'Gana una en difícil', icono: 'escudo', meta: 1, va: enDificil },
  { k: 'dificil5', t: 'A la mala', sub: 'Gana en difícil en 5 juegos', icono: 'escudo', meta: 5, va: enDificil },
  { k: 'dificil15', t: 'Nada te para', sub: 'Gana en difícil en 15 juegos', icono: 'escudo', meta: 15, va: enDificil },
  { k: 'mate', t: 'Jaque a la máquina', sub: 'Gánale al ajedrez en difícil', icono: 'corona', meta: 1, va: c => c.t.por.ajedrez?.d ?? 0 },
  { k: 'racha5', t: 'En racha', sub: 'Gana 5 seguidas en un mismo juego y nivel', icono: 'sube', meta: 5, va: c => c.t.mr },
  { k: 'racha10', t: 'Imparable', sub: 'Gana 10 seguidas en un mismo juego y nivel', icono: 'sube', meta: 10, va: c => c.t.mr },
  { k: 'reto', t: 'Reto aceptado', sub: 'Cumple un reto del día', icono: 'calendario', meta: 1, va: c => c.retos },
  { k: 'retos3', t: 'Los tres de hoy', sub: 'Cumple los tres retos de un día', icono: 'calendario', meta: 1, va: c => c.completos },
  { k: 'semana', t: 'La semana entera', sub: '7 días seguidos con reto', icono: 'llama', meta: 7, va: c => c.racha },
  { k: 'mes', t: 'Ya es costumbre', sub: '30 días seguidos con reto', icono: 'llama', meta: 30, va: c => c.racha },
  unaVez('sudoku', 'Pulso de tinta', 'Resuelve un sudoku sin errores', 'lapiz'), unaVez('hanoi', 'Ni un paso de más', 'Acaba Torres de Hanói en lo menos que se puede', 'listo'), unaVez('senku', 'Justo al centro', 'Deja la última ficha en el centro en Brinca y quita', 'foco'), unaVez('adivina', 'Sin tronar ni uno', 'Adivina la palabra con los seis globos', 'mano'), unaVez('guia', 'Alumno aplicado', 'Termina una partida guiada', 'libro'),
];
/** Cuándo salió cada uno, en este aparato o en otro de la cuenta. */
export function misLogros(): Record<string, number> { const s = { ...leer<Record<string, number>>(LOGROS, {}) }; for (const o of deOtros()) for (const [k, c] of Object.entries(o.l ?? {})) s[k] = Math.min(s[k] ?? Infinity, c); return s; }
export function cuenta(): Cuenta { const t = totales(), r = misRetos(), l = Object.values(r).map(x => van(x).hechos); return { t, ganados: ganados(t), completos: l.filter(x => x === 3).length, retos: l.reduce((a, x) => a + x, 0), racha: Math.max(mejorRacha(r), rachaRetos(r)) }; }
const marca = (l: string[]) => { const c = Math.floor(Date.now() / 1000), ya = misLogros(), nuevos = l.filter(k => !ya[k]); if (nuevos.length) poner(LOGROS, { ...leer<Record<string, number>>(LOGROS, {}), ...Object.fromEntries(nuevos.map(k => [k, c])) }); return nuevos; };
/** Revisa todas las metas y dice cuáles acaban de salir. `hizo` son las que se hicieron en esta partida. */
export function revisaLogros(hizo: string[] = []): Logro[] { const c = cuenta(), n = marca([...hizo.filter(k => TODOS.some(x => x.k === k)), ...TODOS.filter(x => x.va(c) >= x.meta).map(x => x.k)]); return TODOS.filter(x => n.includes(x.k)); }
export const cuantosLogros = () => { const y = misLogros(); return TODOS.filter(x => y[x.k]).length; };
/** Lo que se abrió al pasar de `antes` a `ahora` logros. */
export const seAbrio = (antes: number, ahora: number) => (Object.keys(ESTILOS) as Que[]).flatMap(q => ESTILOS[q].l.filter(([, , n]) => n > antes && n <= ahora).map(([v, t]) => ({ q, v, t, de: ESTILOS[q].t })));
