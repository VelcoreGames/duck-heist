import type { ReactNode } from 'react';
import type { Color } from '../textos';
import { Icono, type NombreIcono } from './Icono';

/** Un renglón de menú: icono de color, qué hace y, si hace falta, una línea que lo explica. */
export function Renglon({ icono, color, t, sub, alTocar, href, peligro = false, apagado = false }: {
  icono: NombreIcono | ReactNode; color?: Color; t: string; sub?: string; alTocar?: () => void; href?: string; peligro?: boolean; apagado?: boolean;
}) {
  const dentro = <>
    <span className={color ? `renglon-icono f-${color}` : 'renglon-icono'}>{typeof icono === 'string' ? <Icono de={icono as NombreIcono} /> : icono}</span>
    <span className="renglon-texto"><b>{t}</b>{sub && <small>{sub}</small>}</span>
  </>;
  if (href) return <a className="renglon" href={href} target="_blank" rel="noopener">{dentro}</a>;
  return <button type="button" className="renglon" data-peligro={peligro || undefined} disabled={apagado} onClick={alTocar}>{dentro}</button>;
}
export const Renglones = ({ children, nombre }: { children: ReactNode; nombre?: string }) => <div className="renglones" role="group" aria-label={nombre}>{children}</div>;

/** El botón redondo de regresar, arriba a la izquierda. */
export const Atras = ({ nombre, alTocar }: { nombre: string; alTocar: () => void }) => <button type="button" className="redondo" data-suena="atras" aria-label={nombre} onClick={alTocar}><Icono de="atras" tam={24} /></button>;
