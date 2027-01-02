import { createContext, useContext } from 'react';
import { colorDe, repartirColores } from '../colores';
import { cara, type Pinta } from '../dibujos/caras';

/** La cara y el color de cada quien, en el orden de la sala. Así basta con decir en qué lugar va alguien. */
export const comoSeVen = (gente: readonly { cara: number | null; color?: number | null; activo?: boolean }[]) => ({ caras: gente.map(q => q.cara), colores: repartirColores(gente).map(colorDe) });
export const GenteDeSala = createContext(comoSeVen([]));
/** Con qué color sale quien va en el lugar `i`. */
export function useColores() { const { colores } = useContext(GenteDeSala); return (i: number) => colores[i] ?? colorDe(i); }

export const Pintado = ({ d, tam }: { d: Pinta[]; tam?: number }) => (
  <svg className="pintado" viewBox="0 0 100 100" width={tam} height={tam} aria-hidden="true">{d.map((p, i) => <path key={i} d={p.d} fill={p.relleno ?? 'none'} stroke={p.linea ?? undefined} strokeWidth={p.grosor || undefined} />)}</svg>
);

/** `i` es su lugar en la sala: de ahí salen su cara y su color. `cual` y `color` enseñan otros, para quien no está en la sala. */
export function Cara({ i, grande = false, cual, color }: { i: number; grande?: boolean; cual?: number; color?: number }) {
  const { caras, colores } = useContext(GenteDeSala);
  return <span className={grande ? 'cara grande' : 'cara'} style={{ background: color === undefined ? colores[i] ?? colorDe(i) : colorDe(color) }} aria-hidden="true"><Pintado d={cara(cual ?? caras[i] ?? i).d} /></span>;
}
