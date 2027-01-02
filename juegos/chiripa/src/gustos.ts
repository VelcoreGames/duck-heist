// Cómo le gusta verse a cada quien: el dorso de las cartas, su color, el tablero y sus juegos favoritos. Todo se gana jugando.
import { GUSTOS, leer, poner } from './marcas.ts';

export interface Gustos { /** Cuándo se cambió: entre varios aparatos vale lo último. */ c: number; dorso?: string; fichas?: string; tablero?: string; fav?: string[]; /** La cara del perfil; sin ella, la inicial. */ cara?: string; /** Si quiere salir en la tabla del Reto del día. */ tabla?: boolean; }
export type Que = 'dorso' | 'fichas' | 'tablero';
/** Cada estilo: cómo se llama por dentro, su nombre y con cuántos logros se abre. Los colores están en extras.css. */
export const ESTILOS: Record<Que, { t: string; sub: string; l: [string, string, number][] }> = {
  dorso: { t: 'Dorso de las cartas', sub: 'En los juegos de cartas y los solitarios', l: [['', 'Mosaico', 0], ['rayas', 'Rayas', 2], ['escamas', 'Escamas', 5], ['talavera', 'Talavera', 9], ['papel', 'Papel picado', 14], ['oro', 'Oro', 20]] },
  fichas: { t: 'Tu color', sub: 'Con ese sales en todos los juegos. Si alguien más lo traía, cambia al suyo.', l: [['', 'Amarillo', 0], ['naranja', 'Naranja', 0], ['rojo', 'Rojo', 0], ['chicle', 'Rosa', 0], ['morado', 'Morado', 0], ['azul', 'Azul', 0], ['cielo', 'Cielo', 0], ['turquesa', 'Turquesa', 0], ['verde', 'Verde', 0], ['lima', 'Lima', 0], ['blanco', 'Blanco', 0], ['noche', 'Noche', 0]] },
  tablero: { t: 'El tablero', sub: 'En ajedrez y damas', l: [['', 'Clásico', 0], ['nogal', 'Nogal', 3], ['mar', 'Mar', 6], ['bugambilia', 'Bugambilia', 10], ['marmol', 'Mármol', 16]] },
};
export const gustos = (): Gustos => leer<Gustos>(GUSTOS, { c: 0 });
/** Pone en la página lo escogido, para que los estilos lo vean. */
export function aplicaGustos() {
  const g = gustos(), h = document.documentElement;
  for (const q of Object.keys(ESTILOS) as Que[]) if (g[q]) h.dataset[q] = g[q]; else delete h.dataset[q];
}
export function cambiaGustos(x: Partial<Gustos>) { poner(GUSTOS, { ...gustos(), ...x, c: Date.now() }); aplicaGustos(); }
export const favoritos = () => gustos().fav ?? [];
export function ponFavorito(id: string, si: boolean) { const l = favoritos().filter(x => x !== id); cambiaGustos({ fav: si ? [...l, id] : l }); }
