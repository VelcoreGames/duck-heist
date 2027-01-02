// El color de cada quien. Son doce; los diez primeros son además los de cada lugar de la sala, para quien no ha escogido.

/** El orden es el número que guarda la base: no se mueven. */
export const COLORES: readonly { t: string; c: string }[] = [
  { t: 'Amarillo', c: '#ffc42e' }, { t: 'Rosa', c: '#ff9fd4' }, { t: 'Azul', c: '#4d8dff' }, { t: 'Verde', c: '#34bd58' }, { t: 'Naranja', c: '#ff8228' }, { t: 'Morado', c: '#a874ff' },
  { t: 'Cielo', c: '#a5e8ff' }, { t: 'Turquesa', c: '#1fd1cd' }, { t: 'Rojo', c: '#ff4a5c' }, { t: 'Lima', c: '#d0f04a' }, { t: 'Blanco', c: '#ffffff' }, { t: 'Noche', c: '#4a58a0' },
];
const CUANTOS = COLORES.length;
/** El color `i`, sin salirse de la lista. */
export const colorDe = (i: number) => COLORES[((i % CUANTOS) + CUANTOS) % CUANTOS].c;
/** Con qué se escribe encima: solo el Noche es oscuro. */
export const sobre = (c: string) => (c === COLORES[11].c ? '#fff' : '#1b1320');

// Qué tanto se parecen dos colores a la vista (OKLab).
const lab = COLORES.map(({ c }) => {
  const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
});
const lejos = (a: number, b: number) => Math.hypot(...lab[a].map((v, i) => v - lab[b][i]));

/**
 * Con qué color sale cada quien. Van en el orden en que entraron: si dos quieren el mismo, se lo queda quien llegó primero
 * y a la otra persona le toca el más parecido que esté libre. Después van quienes no han escogido, y al último quienes ya se fueron.
 * Sigue hasta completar los doce, para quienes todavía no llegan.
 */
export function repartirColores(gente: readonly { color?: number | null; activo?: boolean }[]): number[] {
  const van: number[] = [], libres = new Set(COLORES.keys()), todos = Array.from({ length: Math.max(CUANTOS, gente.length) }, (_, i) => i);
  const quiere = (i: number) => { const c = gente[i]?.color; return c != null && c >= 0 && c < CUANTOS ? c : null; }, turno = (i: number) => (i >= gente.length ? 3 : gente[i].activo === false ? 2 : quiere(i) === null ? 1 : 0);
  for (const i of todos.sort((a, b) => turno(a) - turno(b) || a - b)) {
    const c = quiere(i) ?? i % CUANTOS, l = [...libres], va = !l.length || libres.has(c) ? c : quiere(i) === null ? l[0] : l.reduce((a, b) => (lejos(c, b) < lejos(c, a) ? b : a));
    libres.delete(va); van[i] = va;
  }
  return van;
}
