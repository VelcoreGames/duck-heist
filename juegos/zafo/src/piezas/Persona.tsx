import { createContext, useContext } from 'react';
import { cara, type Pinta } from '../dibujos/caras';
import { colorDe } from '../utiles';

/** La cara que escogió cada quien, en el orden de la sala. Así basta con decir en qué lugar va alguien. */
export const CarasDeSala = createContext<readonly (number | null | undefined)[]>([]);

export const Pintado = ({ d, tam }: { d: Pinta[]; tam?: number }) => (
  <svg className="pintado" viewBox="0 0 100 100" width={tam} height={tam} aria-hidden="true">{d.map((p, i) => <path key={i} d={p.d} fill={p.relleno ?? 'none'} stroke={p.linea ?? undefined} strokeWidth={p.grosor || undefined} />)}</svg>
);

/** `i` es su lugar en la sala: de ahí salen su color y, si no ha escogido, su dibujo. `cual` enseña otra. */
export function Cara({ i, grande = false, cual }: { i: number; grande?: boolean; cual?: number }) {
  const suya = useContext(CarasDeSala)[i];
  return <span className={grande ? 'cara grande' : 'cara'} style={{ background: colorDe(i) }} aria-hidden="true"><Pintado d={cara(cual ?? suya ?? i).d} /></span>;
}
