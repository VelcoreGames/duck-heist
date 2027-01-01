import type { ReactNode } from 'react';
import { Reverso } from './Trazos';

/** Las tres cartas de la portada. Salen tapadas en lo que llegan sus dibujos. */
export const Abanico = ({ de = () => <div className="tapada"><Reverso /></div> }: { de?: (cual: number, lugar: number) => ReactNode }) => (
  <div className="abanico-portada" aria-hidden="true">{([['p1', 0, 1], ['p3', 2, 2], ['p2', 1, 0]] as const).map(([clase, cual, lugar]) => <div key={clase} className={clase}><div>{de(cual, lugar)}</div></div>)}</div>
);
