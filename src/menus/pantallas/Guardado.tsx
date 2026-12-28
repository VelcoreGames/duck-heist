import { compa } from '../../banda/banda';
import { TOTAL_FLOORS } from '../../game/data';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import { useMenus } from '../contexto';
import { Arte } from '../dibujos';
import { Boton, Dato, Tecla, Volver } from '../piezas';
import { nombre, numero } from '../nombres';
import { DIFICULTAD_DE } from '../textos';

/** Hay un atraco guardado: seguirlo o empezar otro. */
export default function Guardado() {
  const { e, a, amplio } = useMenus(), atraco = e.pendingMode === 'heist';
  const dif = atraco ? e.heistCheckpointDifficulty : e.endlessCheckpointDifficulty;
  const va = compa(atraco ? e.heistCheckpointQuien : e.endlessCheckpointQuien);
  return <div className="mn-capa mn-madera" data-capa tabIndex={-1}><div className="mn-marco mn-plano mn-centro">
    <div className="mn-arriba"><Volver /></div>
    <section className="mn-papel mn-nota">
      <Arte de="chinche" ancho={amplio ? 30 : 24} alto={amplio ? 30 : 24} className="mn-chinche" />
      <h1>{atraco ? 'Dejaste un atraco a medias' : 'Dejaste un atraco sin fin a medias'}</h1>
      <dl>
        {atraco && e.heistCheckpointFuga ? <Dato nombre="Vas en">La fuga<small>Con el Pan Dorado en la espalda</small></Dato>
          : atraco ? <Dato nombre="Vas en el piso">{e.heistCheckpointFloor} de {TOTAL_FLOORS}<small>{nombre(FLOOR_NAMES_ES[e.heistCheckpointFloor - 1] ?? '')}</small></Dato>
          : <Dato nombre="Vas en la ronda">{numero(e.endlessCheckpointRound)}</Dato>}
        {(va.id !== 'pollito' || e.banda.liberados.length > 0) && <Dato nombre="Quién va">{va.nombre}</Dato>}
        {dif && <Dato nombre="Dificultad">{DIFICULTAD_DE[dif]}</Dato>}
        {atraco && e.heistCheckpointSeed && <Dato nombre="Código">{e.heistCheckpointSeed}</Dato>}
      </dl>
      <footer>
        <Boton id="otro" onClick={() => a.empezarOtro()}>Empezar otro</Boton>
        <Boton id="seguir" tipo="primario" principal onClick={() => a.retomar()}>Seguir<Tecla t="Enter" control="A" /></Boton>
      </footer>
    </section>
  </div></div>;
}
