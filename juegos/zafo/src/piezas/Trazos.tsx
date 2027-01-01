import { ICONO, trazo, type Dibujo, type Trazo } from '../dibujos';
import type { Tipo } from '../tipos';

const TONO: Record<string, string> = { h: 'd1', n: 'd2', c: 'd3', f: 'd4' };
const hechos = new Map<string, Trazo>();
const trazar = (capa: string) => { let t = hechos.get(capa); if (!t) hechos.set(capa, t = trazo(capa)); return t; };
function Capas({ d }: { d: Dibujo }) {
  return d.map((capa, i) => {
    if (typeof capa !== 'string') return <g key={i} transform={`translate(${capa.x} ${capa.y}) rotate(${capa.g}) scale(${capa.e})`}><Capas d={capa.n} /></g>;
    const t = trazar(capa);
    return <path key={i} className={t.grosor ? `${TONO[t.tono]} linea` : TONO[t.tono]} strokeWidth={t.grosor || undefined} d={t.d} />;
  });
}
export const Trazos = ({ d, caja = '0 0 100 100' }: { d: Dibujo; caja?: string }) => <svg viewBox={caja} aria-hidden="true"><Capas d={d} /></svg>;

/** El icono de un juego, a todo color. */
export const IconoModo = ({ tipo }: { tipo: Tipo }) => <svg viewBox="0 0 100 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONO[tipo] }} />;

/** Una carta tapada. */
export function Reverso() {
  return <div className="reverso" aria-hidden="true"><div /></div>;
}
