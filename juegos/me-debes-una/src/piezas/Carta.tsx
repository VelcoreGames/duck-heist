import { CARTAS, FAMILIAS, dibujo } from '../cartas';

/** Una carta. `mini` quita la familia y el texto para verse bien en chico. */
export function Carta({ num, mini = false }: { num: number; mini?: boolean }) {
  const c = CARTAS[num];
  const [p1, p2, p3, p4] = dibujo(num);
  return (
    <div className={`carta f-${c.familia}${mini ? ' mini' : ''}`}>
      <div className="carta-papel">
        <div className="carta-marco">
          <div className="carta-arriba">
            <span className="carta-num">{c.num}</span>
            {!mini && <span className="carta-familia">{FAMILIAS[c.familia]}</span>}
          </div>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path className="d1" d={p1} />{p2 && <path className="d2" d={p2} />}<path className="d3" d={p3} />{p4 && <path className="d2" d={p4} />}
          </svg>
          <div className="carta-nombre">{c.nombre}</div>
          {!mini && <div className="carta-texto">{c.texto}</div>}
        </div>
      </div>
    </div>
  );
}

export function Reverso() {
  return <div className="reverso" aria-hidden="true"><div>Me<br />Debes<br />Una</div></div>;
}
