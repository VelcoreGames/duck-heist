import type { ReactNode } from 'react';
import { podioCel, vanEquipos, type DeUno, type Partida, type Sale } from '../celular';
import { coloresDe, estalla } from '../efectos';
import { TARJETAS } from '../tarjetas';
import { T, modoDe } from '../textos';
import { G } from '../textosGente';
import { H } from '../textosNoche';
import { PanelEquipos } from './Equipos';
import { Cara } from './Persona';
import { IconoModo } from './Trazos';
import { Repite, seOye } from './Voz';
import { textoLargo } from '../utiles';

/** Las del grupo no dicen quién las escribió. */
export const deGrupo = (s: Sale | null) => !!s?.clave.startsWith('g ');
export const arribaDe = (juego: DeUno, va: Sale | null) => (deGrupo(va) ? H.delGrupo : va?.fiesta ? G.temporadas[TARJETAS[Number(va.clave)].temporada!] : modoDe(juego).t);

export const Tarjeta = ({ juego, arriba, children, chica, cuerpo, sello, lee = '' }: { /** Lo que se puede oír otra vez. */ lee?: string; juego: DeUno; arriba: string; children?: string; chica?: boolean; /** En lugar del texto, o debajo de él. */ cuerpo?: ReactNode; sello?: ReactNode }) => (
  <div className="tarjeta" data-chica={chica || undefined}><div className="tarjeta-marco"><div className="tarjeta-arriba"><span>{arriba}</span>{seOye(lee) ? <Repite texto={lee} /> : (children || cuerpo) && <IconoModo tipo={juego} />}</div>{children ? <p className="tarjeta-texto" data-largo={textoLargo(children)}>{children}</p> : !cuerpo && <div className="tarjeta-dibujo"><IconoModo tipo={juego} /></div>}{cuerpo}</div>{sello}</div>
);
/** Las caras de todos. `sin`: a quién no se puede tocar. */
export const Personas = ({ gente, van, tocar, grandes, sin = -1 }: { gente: Partida['gente']; van?: number[]; grandes: boolean; sin?: number; tocar: (i: number) => void }) => <div className="personas" data-grandes={grandes || undefined}>{gente.map((q, i) => i !== sin && <button key={i} type="button" className="persona" data-suena="voto" aria-pressed={van?.includes(i)} onClick={e => { estalla(e.currentTarget, coloresDe(e.currentTarget), 9); tocar(i); }}><Cara i={i} /><span className="nombre">{q.nombre}</span></button>)}</div>;

/** Cómo va la partida. `sumo`: lo que ganó cada quien en este turno. */
export function TablaCel({ p, sumo, conLugar = false }: { p: Partida; sumo?: number[]; conLugar?: boolean }) {
  if (p.equipos) return <EquiposCel p={p} />;
  const fila = (i: number, lugar?: number) => <li key={i}>{lugar !== undefined && <span className="lugar">{T.lugar(lugar)}</span>}<Cara i={i} /><span className="nombre">{p.gente[i].nombre}</span>{(sumo?.[i] ?? 0) > 0 && <span className="gano">{H.mas(sumo![i])}</span>}<b>{p.gente[i].puntos}</b></li>;
  return <ol className="tabla-noche">{conLugar ? podioCel(p.gente).map(q => fila(q.i, q.lugar)) : p.gente.map((_, i) => fila(i))}</ol>;
}
export const EquiposCel = ({ p, va, gana }: { p: Partida; va?: number; gana?: number }) => <PanelEquipos de={[0, 1].map(e => p.gente.flatMap((_, i) => (p.equipos![i] === e ? [String(i)] : [])))} puntos={vanEquipos(p)} va={va} gana={gana} nombre={id => p.gente[Number(id)].nombre} />;
