import { palabraLarga } from '../utiles';
import { FAMILIAS, cartaDe } from '../cartas';
import { DIBUJOS, DIBUJO_MODO, trazo, type Dibujo, type Trazo } from '../dibujos';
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

/** El dibujo de un modo de juego; toma los colores de la familia que lo rodea. */
export function IconoModo({ tipo }: { tipo: Tipo }) {
  if (tipo !== 'infinito') return <Trazos d={DIBUJO_MODO[tipo]} />;
  const lazo = 'M50 48 C42 34 35 28 27 28 a20 20 0 0 0 0 40 C35 68 42 62 50 48 C58 34 65 28 73 28 a20 20 0 0 1 0 40 C65 68 58 62 50 48 Z';
  return <svg viewBox="0 0 100 100" aria-hidden="true"><path className="lazo atras" d={lazo} transform="translate(0 9)" /><path className="lazo" d={lazo} /></svg>;
}

/** Una carta. `mini` quita la familia y el texto para verse bien en chico. */
export function Carta({ num, mini = false, propia = null }: { num: number; mini?: boolean; /** El texto, si la escribió alguien del grupo. */ propia?: string | null }) {
  const c = cartaDe({ carta: num, propia });
  return (
    <div className={`carta f-${c.familia}${mini ? ' mini' : ''}`}>
      <div className="carta-papel">
        <div className="carta-marco">
          <div className="carta-arriba">
            {propia ? null : <span className="carta-num">{c.num}</span>}
            {!mini && <span className="carta-familia">{FAMILIAS[c.familia]}</span>}
          </div>
          {propia ? <IconoModo tipo={c.familia === 'pregunta' ? 'verdad' : 'turbo'} /> : <Trazos d={DIBUJOS[num]} />}
          <div className={palabraLarga(c.nombre) ? 'carta-nombre largo' : 'carta-nombre'}>{c.nombre}</div>
          {!mini && <div className="carta-texto">{c.texto}</div>}
        </div>
      </div>
    </div>
  );
}

export function Reverso() {
  return <div className="reverso" aria-hidden="true"><div /></div>;
}
