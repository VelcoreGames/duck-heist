import { F } from '../textosFamilia';
import { Equipo } from './Equipo';
import { Icono } from './Icono';

/** Los dos equipos, con su gente y lo que llevan. `va`: a cuál le toca. `gana`: el que ganó, para el final. */
export function PanelEquipos({ de, puntos, va, gana, yo = '', nombre }: { de: string[][]; puntos?: number[]; va?: number; gana?: number; yo?: string; nombre: (id: string) => string }) {
  return (
    <div className="equipos" data-final={gana !== undefined || undefined}>{de.map((e, i) => (
      <section key={i} data-de={i} data-va={i === va || undefined} data-gana={i === gana || undefined}>
        {i === gana && <span className="corona"><Icono de="corona" tam={34} /></span>}
        <h2><Equipo de={i} /><span className="solo-voz">{F.nombre(i)}</span><span aria-hidden="true">{F.corto(i)}</span>{puntos && <b>{puntos[i]}</b>}</h2>
        <p>{e.map((id, n) => (id === yo ? (n ? 'tú' : 'Tú') : nombre(id))).join(', ')}</p>
      </section>
    ))}</div>
  );
}
