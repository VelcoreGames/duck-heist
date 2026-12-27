import { palabraLarga } from '../utiles';
import { CARTAS, DIBUJO_MODO, FAMILIAS, dibujo, type Dibujo } from '../cartas';
import type { Tipo } from '../tipos';

function Trazos({ d: [p1, p2, p3, p4] }: { d: Dibujo }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path className="d1" d={p1} />{p2 && <path className="d2" d={p2} />}<path className="d3" d={p3} />{p4 && <path className="d2" d={p4} />}
    </svg>
  );
}

/** El dibujo de un modo de juego; toma los colores de la familia que lo rodea. */
export function IconoModo({ tipo }: { tipo: Tipo }) {
  if (tipo !== 'infinito') return <Trazos d={DIBUJO_MODO[tipo]} />;
  const lazo = 'M50 48 C42 34 35 28 27 28 a20 20 0 0 0 0 40 C35 68 42 62 50 48 C58 34 65 28 73 28 a20 20 0 0 1 0 40 C65 68 58 62 50 48 Z';
  return <svg viewBox="0 0 100 100" aria-hidden="true"><path className="lazo atras" d={lazo} transform="translate(0 9)" /><path className="lazo" d={lazo} /></svg>;
}

/** Una carta. `mini` quita la familia y el texto para verse bien en chico. */
export function Carta({ num, mini = false }: { num: number; mini?: boolean }) {
  const c = CARTAS[num];
  return (
    <div className={`carta f-${c.familia}${mini ? ' mini' : ''}`}>
      <div className="carta-papel">
        <div className="carta-marco">
          <div className="carta-arriba">
            <span className="carta-num">{c.num}</span>
            {!mini && <span className="carta-familia">{FAMILIAS[c.familia]}</span>}
          </div>
          <Trazos d={dibujo(num)} />
          <div className={palabraLarga(c.nombre) ? 'carta-nombre largo' : 'carta-nombre'}>{c.nombre}</div>
          {!mini && <div className="carta-texto">{c.texto}</div>}
        </div>
      </div>
    </div>
  );
}

export function Reverso() {
  return <div className="reverso" aria-hidden="true"><div>Me<br />Debes<br />Una</div></div>;
}
