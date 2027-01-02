import { compa } from '../../banda/banda';
import { DIFFICULTY_MODES, guardadoDe } from '../../game/engine';
import { ROJO, vaAPuros } from '../../puros/dichos';
import { donde } from '../../tren/tren';
import { useMenus } from '../contexto';
import { Escenario, Telon } from '../escenario';
import { pintaCerco } from '../escenas/banco';
import { pintaFila } from '../escenas/puros';
import { Boton, Dato, Pantalla, Tecla } from '../piezas';
import { nombre, numero } from '../nombres';
import { dureza } from '../textos';
import { Banco, sirenasDe } from './Plan';

/** Hay un atraco guardado: seguirlo o empezar otro. En el dibujo se ve en qué piso o tramo vas. */
export default function Guardado() {
  const { e, a, amplio } = useMenus(), atraco = e.pendingMode === 'heist', jefes = vaAPuros(e), g = guardadoDe(e, jefes);
  const dif = atraco ? e.heistCheckpointDifficulty : g?.dif, nivel = Math.max(1, DIFFICULTY_MODES.indexOf(dif ?? 'normal') + 1);
  const va = compa(atraco ? e.heistCheckpointQuien : g?.quien ?? 'pollito'), aspecto = va.id === 'pollito' ? e.equippedSkin : va.id, piso = e.heistCheckpointFloor - 1, busca = atraco ? e.heistCheckpointNivel : 0, aqui = donde(piso);
  return <Pantalla clase="guardado" acento={atraco ? '#ffc23a' : jefes ? ROJO : '#c7a6ff'} titulo="Va a medias"
    escenario={<Escenario fondo={atraco ? <Banco nivel={busca ? sirenasDe(busca) : nivel} busca={busca} aspecto={aspecto} piso={piso} clave={`${nivel}|${aspecto}|${piso}|${busca}`} /> : <Telon clave={aspecto} pinta={(c, w, h, t) => jefes ? pintaFila(c, w, h, t, { nivel, aspecto, tapa: amplio ? 30 : 34 }) : pintaCerco(c, w, h, t, { nivel, aspecto })} />}>
      <Boton id="seguir" tipo="primario" principal onClick={() => a.retomar()}>Seguir<Tecla t="Enter" control="A" /></Boton>
    </Escenario>}>
    <section className="mn-guardado-donde">
      <small>{atraco ? e.heistCheckpointFuga ? 'Vas en' : `Vas en el ${aqui.palabra.toLowerCase()}` : jefes ? 'Vas en la pelea' : 'Vas en la ronda'}</small>
      {atraco && e.heistCheckpointFuga ? aqui.tren ? <><b>La salida</b><p>Con la Masa Madre en la espalda</p></> : <><b>La fuga</b><p>Con el Pan Dorado en la espalda</p></>
        : atraco ? <><b>{aqui.n} de {aqui.de}</b><p>{nombre(aqui.nombre)}{aqui.lugar === 'sucursal' && ', en la sucursal'}</p></>
        : <><b>{numero(g?.ronda ?? 1)}</b><p>{jefes ? 'Dejaste a los jefes esperando' : 'Dejaste un atraco sin fin a medias'}</p></>}
    </section>
    <dl className="mn-datos">
      {(va.id !== 'pollito' || e.banda.liberados.length > 0) && <Dato nombre="Quién va">{va.nombre}</Dato>}
      {dif && <Dato nombre="Dificultad">{dureza(dif, busca)}</Dato>}
      {atraco && e.heistCheckpointSeed && <Dato nombre="Código">{e.heistCheckpointSeed}</Dato>}
    </dl>
    <Boton id="otro" icono="denuevo" onClick={() => a.empezarOtro()}>{jefes ? 'Empezar de cero' : 'Empezar otro'}</Boton>
  </Pantalla>;
}
