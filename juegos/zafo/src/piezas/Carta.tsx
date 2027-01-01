import { palabraLarga } from '../utiles';
import { FAMILIAS, cartaDe } from '../cartas';
import { DIBUJO_PROPIA } from '../dibujos';
import { DIBUJOS } from '../dibujos/cartas';
import { G } from '../textosGente';
import { Trazos } from './Trazos';

/** Una carta. `mini` quita la familia y el texto para verse bien en chico. */
export function Carta({ num, mini = false, propia = null }: { num: number; mini?: boolean; /** El texto, si la escribió alguien del grupo. */ propia?: string | null }) {
  const c = cartaDe({ carta: num, propia });
  return (
    <div className={`carta f-${c.familia}${mini ? ' mini' : ''}`}>
      <div className="carta-papel">
        <div className="carta-marco">
          <div className="carta-arriba">
            {propia ? null : <span className="carta-num">{c.num}</span>}
            {!mini && <span className="carta-familia">{c.temporada && !propia ? G.temporadas[c.temporada] : FAMILIAS[c.familia]}</span>}
          </div>
          <Trazos d={propia ? DIBUJO_PROPIA[c.familia === 'pregunta' ? 'pregunta' : 'reto'] : DIBUJOS[num]} />
          <div className={palabraLarga(c.nombre) ? 'carta-nombre largo' : 'carta-nombre'}>{c.nombre}</div>
          {!mini && <div className="carta-texto">{c.texto}</div>}
        </div>
      </div>
    </div>
  );
}
