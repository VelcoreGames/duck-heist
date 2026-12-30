import { compa } from '../../banda/banda';
import { DIFFICULTY_MODES } from '../../game/engine';
import { TOTAL_FLOORS } from '../../game/data';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import { useMenus } from '../contexto';
import { Escenario, Telon } from '../escenario';
import { pintaCerco } from '../escenas/banco';
import { Boton, Dato, Pantalla, Tecla } from '../piezas';
import { nombre, numero } from '../nombres';
import { dureza } from '../textos';
import { Banco, sirenasDe } from './Plan';

/** Hay un atraco guardado: seguirlo o empezar otro. En el banco se ve en qué piso vas. */
export default function Guardado() {
  const { e, a } = useMenus(), atraco = e.pendingMode === 'heist';
  const dif = atraco ? e.heistCheckpointDifficulty : e.endlessCheckpointDifficulty, nivel = Math.max(1, DIFFICULTY_MODES.indexOf(dif ?? 'normal') + 1);
  const va = compa(atraco ? e.heistCheckpointQuien : e.endlessCheckpointQuien), aspecto = va.id === 'pollito' ? e.equippedSkin : va.id, piso = e.heistCheckpointFloor - 1, busca = atraco ? e.heistCheckpointNivel : 0;
  return <Pantalla clase="guardado" acento={atraco ? '#ffc23a' : '#c7a6ff'} titulo="Va a medias"
    escenario={<Escenario fondo={atraco ? <Banco nivel={busca ? sirenasDe(busca) : nivel} busca={busca} aspecto={aspecto} piso={piso} clave={`${nivel}|${aspecto}|${piso}|${busca}`} /> : <Telon clave={aspecto} pinta={(c, w, h, t) => pintaCerco(c, w, h, t, { nivel, aspecto })} />}>
      <Boton id="seguir" tipo="primario" principal onClick={() => a.retomar()}>Seguir<Tecla t="Enter" control="A" /></Boton>
    </Escenario>}>
    <section className="mn-guardado-donde">
      <small>{atraco ? e.heistCheckpointFuga ? 'Vas en' : 'Vas en el piso' : 'Vas en la ronda'}</small>
      {atraco && e.heistCheckpointFuga ? <><b>La fuga</b><p>Con el Pan Dorado en la espalda</p></>
        : atraco ? <><b>{e.heistCheckpointFloor} de {TOTAL_FLOORS}</b><p>{nombre(FLOOR_NAMES_ES[piso] ?? '')}</p></>
        : <><b>{numero(e.endlessCheckpointRound)}</b><p>Dejaste un atraco sin fin a medias</p></>}
    </section>
    <dl className="mn-datos">
      {(va.id !== 'pollito' || e.banda.liberados.length > 0) && <Dato nombre="Quién va">{va.nombre}</Dato>}
      {dif && <Dato nombre="Dificultad">{dureza(dif, busca)}</Dato>}
      {atraco && e.heistCheckpointSeed && <Dato nombre="Código">{e.heistCheckpointSeed}</Dato>}
    </dl>
    <Boton id="otro" icono="denuevo" onClick={() => a.empezarOtro()}>Empezar otro</Boton>
  </Pantalla>;
}
