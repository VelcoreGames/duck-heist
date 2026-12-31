import type { Fila } from '../rondas';
import type { Jugador } from '../tipos';
import { Cara } from './Persona';

/** Quién contestó qué, con lo ganador marcado. */
export const Filas = ({ filas, jugadores }: { filas: Fila[]; jugadores: Jugador[] }) => (
  <ul className="filas" data-muchas={filas.length > 9 || undefined}>{filas.map((f, i) => (
    <li key={f.id} data-marca={f.marca || undefined} style={{ animationDelay: `${0.12 * i}s` }}>
      {f.cara && <Cara nombre={f.cara.nombre} i={jugadores.indexOf(f.cara)} />}
      <span className="fila-texto"><b>{f.titulo}</b>{f.detalle && <small>{f.detalle}</small>}</span>
      {f.n > 0 && <span className="fila-n">{f.n}</span>}
    </li>
  ))}</ul>
);
