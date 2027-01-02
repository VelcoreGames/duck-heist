// Lo que este celular recuerda de quien juega: su cara, sus favoritos, lo último que jugó y con cuántos. No sale de aquí.
import { COLORES } from './colores.ts';
import { CARAS } from './dibujos/caras.ts';
import { MODOS, esCaliente } from './textos.ts';
import type { Largo, Tipo } from './tipos';

export type Ambiente = 'tranquilo' | 'fiesta' | 'pareja';

const leer = <V,>(clave: string, si: V): V => { try { return (JSON.parse(localStorage.getItem(clave) ?? 'null') as V | null) ?? si; } catch { return si; } };
const guardar = (clave: string, v: unknown) => { try { localStorage.setItem(clave, JSON.stringify(v)); } catch { /* modo privado */ } };

const CARA = 'mdu_cara', FAVORITOS = 'mdu_favoritos', ULTIMOS = 'mdu_ultimos', GUSTO = 'mdu_gusto';

/** La cara con la que se entra a las salas. La primera vez sale una al azar. */
export function caraGuardada(): number {
  const n = leer(CARA, -1);
  if (Number.isInteger(n) && n >= 0 && n < CARAS.length) return n;
  const nueva = Math.floor(Math.random() * CARAS.length);
  guardar(CARA, nueva);
  return nueva;
}
export const guardarCara = (n: number) => guardar(CARA, n);
const COLOR = 'mdu_color';
/** El color con el que me ven en todas las salas. Mientras no escoja, vacío: toca el del lugar. */
export const colorGuardado = () => { const n = leer<unknown>(COLOR, null); return typeof n === 'number' && COLORES[n] ? n : null; };
export const guardarColor = (n: number) => guardar(COLOR, n);
const NOMBRE = 'mdu_nombre'; // va sin comillas, como se guardó siempre
export const nombreGuardado = () => { try { return localStorage.getItem(NOMBRE) ?? ''; } catch { return ''; } };
export const guardarNombre = (n: string) => { try { localStorage.setItem(NOMBRE, n.trim()); } catch { /* opcional */ } };

// Los calientes no se guardan en ninguna lista: no tienen por qué salir a la vista en el menú.
const juegos = (clave: string) => { const l = leer<unknown>(clave, []); return Array.isArray(l) ? (l as Tipo[]).filter(t => MODOS.some(m => m.id === t) && !esCaliente(t)) : []; };
export const favoritos = () => juegos(FAVORITOS);
export const esFavorito = (t: Tipo) => favoritos().includes(t);
/** Lo pone o lo quita, y dice cómo quedó. */
export function cambiarFavorito(t: Tipo): boolean {
  const l = favoritos(), ya = l.includes(t);
  guardar(FAVORITOS, ya ? l.filter(x => x !== t) : [t, ...l]);
  return !ya;
}
/** Del más reciente al más viejo. */
export const ultimos = () => juegos(ULTIMOS);
export const anotarUltimo = (t: Tipo) => { if (!esCaliente(t)) guardar(ULTIMOS, [t, ...ultimos().filter(x => x !== t)].slice(0, 12)); };

export const gustoGuardado = (): { gente: number; ambiente: Ambiente } => { const g = leer<{ gente?: number; ambiente?: Ambiente }>(GUSTO, {}); return { gente: Math.min(10, Math.max(2, Number(g.gente) || 4)), ambiente: g.ambiente === 'tranquilo' || g.ambiente === 'pareja' ? g.ambiente : 'fiesta' }; };
export const guardarGusto = (g: { gente: number; ambiente: Ambiente }) => guardar(GUSTO, g);

const FAMILIAR = 'mdu_familiar';
/** Si en este celular se juega en modo familiar. Lo siguen las salas que se crean aquí y los juegos de un solo celular. */
export const esFamiliar = () => leer<unknown>(FAMILIAR, false) === true;
export const ponerFamiliar = (si: boolean) => guardar(FAMILIAR, si);

/** El dorso de las cartas. El de siempre es el de Zafo, que va sin nada. */
export const DORSOS = ['', 'rayas', 'talavera', 'papel', 'escamas', 'oro'] as const;
const DORSO = 'mdu_dorso';
export const dorsoGuardado = () => { const d = leer(DORSO, ''); return (DORSOS as readonly string[]).includes(d) ? d : ''; };
export function ponerDorso(d: string) { guardar(DORSO, d); document.documentElement.dataset.dorso = d; }

const LARGO = 'mdu_largo';
/** Qué tan largas le gustan a este celular: con eso empieza la sala que se crea aquí. */
export const largoGuardado = (): Largo => { const n = leer<unknown>(LARGO, 0); return n === -1 || n === 1 ? n : 0; };
export const guardarLargo = (n: Largo) => guardar(LARGO, n);

const LETRA = 'mdu_letra';
/** La letra grande es de este celular: los demás la ven como siempre. */
export const letraGrande = () => leer<unknown>(LETRA, false) === true;
export function ponerLetra(si: boolean) { guardar(LETRA, si); if (si) document.documentElement.dataset.letra = 'grande'; else delete document.documentElement.dataset.letra; }
