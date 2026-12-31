import type { Estado } from '../tipos';
import { T, modoDe } from '../textos';
import type { Conexion } from '../useSala';
import { Icono, type NombreIcono } from './Icono';
import { MenuSala } from './MenuSala';

/** Lo de arriba mientras se juega: qué sala es, cómo va, tus puntos y el menú. */
export function Arriba({ estado, conexion, alSalir, sub, escudo = '' }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void; sub: string; escudo?: string }) {
  return (
    <header className="mesa-arriba">
      <span className="mesa-sala"><b>{estado.sala.nombre ?? modoDe(estado.sala.tipo).t}</b><span>{sub}</span></span>
      {escudo && <span className="pastilla escudo" role="img" aria-label={T.escudoMio(escudo)}><Icono de="escudo" tam={17} />{escudo}</span>}
      <span className="pastilla">{T.puntos(estado.yo.puntos)}</span>
      <MenuSala estado={estado} conexion={conexion} alSalir={alSalir} />
    </header>
  );
}

export function Pestanas<P extends string>({ de, va, ir }: { de: readonly { id: P; t: string; icono: NombreIcono; n?: number }[]; va: P; ir: (p: P) => void }) {
  return (
    <nav className="pestanas">
      {de.map(({ id, t, icono, n = 0 }) => (
        <button key={id} type="button" data-suena="pestana" aria-current={va === id ? 'page' : undefined} onClick={() => { ir(id); window.scrollTo(0, 0); }}>
          <Icono de={icono} /><span>{t}</span>{n > 0 && <span className="globo">{n}</span>}
        </button>
      ))}
    </nav>
  );
}
