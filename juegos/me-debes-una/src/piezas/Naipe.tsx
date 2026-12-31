import { ACCIONES, FIGURAS } from '../dibujos';
import { PALOS, nombreNaipe, paloDe, valorDe } from '../naipes';
import { U } from '../textos';
import { Trazos } from './Carta';

/** La figura de un color. Los colores salen de la familia que la rodea. */
export const Figura = ({ palo }: { palo: number }) => <Trazos d={FIGURAS[palo]} />;
const Cuatro = () => <span className="cuatro">{PALOS.map((p, i) => <span key={p.t} className={`f-${p.color}`}><Figura palo={i} /></span>)}</span>;

/** Una carta de Última carta. */
export function Naipe({ n }: { n: number }) {
  const palo = paloDe(n), v = valorDe(n);
  const esquina = palo === null ? (v === 14 ? <b>{U.mas(3)}</b> : null) : <>{v < 10 ? <b>{v}</b> : v === 12 ? <b>{U.mas(2)}</b> : null}<Figura palo={palo} /></>;
  return (
    <span className={`naipe ${palo === null ? 'comodin' : `f-${PALOS[palo].color}`}`} role="img" aria-label={nombreNaipe(n)}>
      <span className="naipe-papel" aria-hidden="true">
        <span className="naipe-esquina">{esquina}</span>
        <span className="naipe-centro">
          {palo === null ? <><Cuatro />{v === 14 && <span className="naipe-frase">Me debes una</span>}</> : v < 10 ? <><Figura palo={palo} /><b>{v}</b></> : <><Trazos d={ACCIONES[v]} />{v === 12 && <b>{U.mas(2)}</b>}</>}
        </span>
        <span className="naipe-esquina abajo">{esquina}</span>
      </span>
    </span>
  );
}

/** El montón de donde se toma. */
export const Dorso = () => <span className="naipe dorso" aria-hidden="true"><span className="naipe-papel"><span>Me<br />Debes<br />Una</span></span></span>;
