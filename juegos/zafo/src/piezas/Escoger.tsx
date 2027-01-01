import type { DeMesa } from '../mesas';
import { Cara } from './Persona';

/** Para escoger a alguien de la mesa. */
export const Escoger = ({ d, de, alTocar, suena = 'voto' }: { d: DeMesa; de: string[]; alTocar: (id: string) => void; suena?: string }) => (
  <div className="personas" data-muchas={de.length > 4 || undefined}>{de.map(id => (
    <button key={id} type="button" className="persona" data-suena={suena} disabled={d.ocupado} onClick={() => alTocar(id)}><Cara nombre={d.nombre(id)} i={d.indice(id)} /><span className="nombre">{id === d.estado.yo.id ? 'Yo' : d.nombre(id)}</span></button>
  ))}</div>
);
