import { aspectoDe, compa } from '../../banda/banda';
import { useEffect, type ReactNode } from 'react';
import { playStamp } from '../../game/audio';
import { GameState } from '../../game/constants';
import { selloPan } from '../../atraco/fuga';
import { getSkin, SKINS, TOTAL_FLOORS } from '../../game/data';
import { logroDe } from '../../logros/logros';
import { selloMasa } from '../../tren/salida';
import { PISOS_SUCURSAL, TRAMOS, type Lugar } from '../../tren/tren';
import { REBANADAS } from '../../rosca/rosca';
import type { GameEngine } from '../../game/types';
import { useMarcas, type Marcas } from '../../marcas/marcas';
import { TablaTicket } from '../../marcas/Piezas';
import { alTerminar, tabla } from '../../marcas/tabla';
import { dailyKey } from '../../game/dailyChallenge';
import { recordsDe } from '../../game/engine';
import { enPuros } from '../../puros/dichos';
import { useMenus } from '../contexto';
import { Icono, Pollito } from '../dibujos';
import { Escenario, Foro } from '../escenario';
import { cuenta, nombre, numero, tiempo } from '../nombres';
import { Boton, Dato, Tecla } from '../piezas';
import { cartel, enLista, nivelVa, TOPE } from '../../sebusca/sebusca';
import { COLOR_MEDALLA, DIFICULTAD_DE, dureza, MEDALLA } from '../textos';
import { Cartel } from './SeBusca';

const EN_TREN = ['en el vagón de equipaje', 'entre los pasajeros', 'en el vagón comedor', 'junto a la máquina'];
const EN_SUCURSAL = ['en las ventanillas', 'en las oficinas', 'junto al Cochinito'];
const ATRAPADO = ['en la entrada del banco', 'en las oficinas de seguridad', 'en el almacén de pan', 'en la panadería', 'en la bóveda', 'junto al Pan Dorado'];

/** Lo que cambia de un lugar a otro: cómo se llama, qué te llevas y dónde te atrapan. */
const SITIO: Record<Lugar, { recibo: string; lugar: string; icono: string; pisos: number; gano: string; conEl: string; tomar: string; quedo: string; atrapado: string[] }> = {
  banco: { recibo: 'Banco del Pan', lugar: 'banco', icono: 'el_pan_dorado', pisos: TOTAL_FLOORS, gano: '¡Te llevaste el Pan Dorado!', conEl: 'el pan', tomar: 'levantarlo', quedo: 'El banco se quedó sin pan.', atrapado: ATRAPADO },
  tren: { recibo: 'Tren del Pan', lugar: 'tren', icono: 'la_masa_madre', pisos: TRAMOS.length, gano: '¡Te llevaste a la Masa Madre!', conEl: 'la Masa Madre', tomar: 'tomarla', quedo: 'El tren llegó a la estación sin ella.', atrapado: EN_TREN },
  sucursal: { recibo: 'Sucursal del Pan', lugar: 'sucursal', icono: 'los_ahorros', pisos: PISOS_SUCURSAL.length, gano: '¡Te llevaste los ahorros!', conEl: 'los ahorros', tomar: 'tomarlos', quedo: 'La sucursal amaneció sin cochinito.', atrapado: EN_SUCURSAL },
};
const sitio = (e: GameEngine) => SITIO[e.run.lugar ?? 'banco'];

function titular(e: GameEngine, gano: boolean) {
  if (enPuros(e)) return e.endless.round > 1 ? `Llegaste a la pelea ${numero(e.endless.round)}` : 'Te tumbaron en la primera pelea';
  if (e.gameMode === 'endless') return `Aguantaste ${cuenta(Math.max(1, e.endless.round), 'ronda', 'rondas')}`;
  if (gano) return e.gameMode === 'daily' ? 'Completaste el desafío de hoy' : sitio(e).gano;
  if (e.fuga) return `Te atraparon con ${sitio(e).conEl} en las manos`;
  const l = sitio(e).atrapado; return `Te atraparon ${l[Math.min(l.length, Math.max(1, e.run.floorReached)) - 1]}`;
}
/** Completar la rosca se dice siempre, hasta si te atraparon. */
function nota(e: GameEngine, gano: boolean, m: Marcas) {
  if (e.gameMode === 'daily' && e.dailyResult) {
    if (e.daily.key !== dailyKey()) return 'Pasó la medianoche: estos puntos quedan en el desafío de ayer.';
    const r = alTerminar(tabla(e, m), e.dailyResult.score, e.dailyResult.before); if (r) return r.nota;
  }
  if (!e.run.rosca?.completa) return notaDelAtraco(e, gano);
  return gano && (e.run.nivelGanado || e.run.ropa || e.run.primerPan) ? `${notaDelAtraco(e, gano)} Y completaste la rosca: el Pato rosca ya es tuyo.` : 'Completaste la rosca. El Pato rosca te espera en el armario.';
}
function notaDelAtraco(e: GameEngine, gano: boolean) {
  if (e.gameMode === 'daily') return e.dailyResult?.newBest ? 'Es tu mejor marca de hoy.' : 'Puedes intentarlo otra vez hoy mismo.';
  if (enPuros(e)) return e.endless.round > 1 && e.jefesRecords[e.difficulty].round <= e.endless.round ? 'Es lo más lejos que has llegado.' : 'Esta vez ganaron los jefes.';
  if (e.gameMode === 'endless') return e.endlessRecords[e.difficulty].round <= e.endless.round ? 'Es lo más lejos que has llegado.' : 'Esta vez ganó el banco.';
  const ropa = SKINS.find(s => s.id === e.run.ropa); if (ropa && !e.run.nivelGanado) return `Ganaste el ${nombre(ropa.name, true)}. Te espera en el armario.`;
  if (!gano && e.fuga) return `Las monedas que ganaste al ${sitio(e).tomar} son tuyas.`;
  if (gano && e.run.nivelGanado) return `${e.run.nivelGanado === TOPE ? 'Ya no hay cartel que te pare. ' : ''}Ganaste la ${cartel(e.run.nivelGanado)!.estela.nombre.toLowerCase()} y ya la llevas puesta.`;
  if (gano && e.run.primerPan) return 'Ahora todos te buscan: en el plan se abrió Se busca, con diez niveles.';
  return gano ? sitio(e).quedo : e.newRecord ? 'Es lo más lejos que has llegado.' : `Lo que traías se quedó en ${e.run.lugar === 'sucursal' ? 'la' : 'el'} ${sitio(e).lugar}. Tus monedas no.`;
}

/** El recibo del atraco: sirve para los cuatro finales (perdido, ganado, sin fin y diario). */
export default function Ticket() {
  const { e, a, amplio, quieto } = useMenus(), marcas = useMarcas(), r = e.run, s = e.stats, n = e.endless, d = e.dailyResult, gano = e.state === GameState.VICTORY || (e.state === GameState.CONFIRM && e.confirmReturnState === GameState.VICTORY);
  const sinFin = e.gameMode === 'endless', puros = enPuros(e), diario = e.gameMode === 'daily', encargos = e.paidContracts, ganados = (r.logros ?? []).flatMap(id => logroDe(id) ?? []), monedas = r.goldenEarned + (d?.reward ?? 0) + encargos.reduce((t, c) => t + c.reward, 0) + ganados.reduce((t, l) => t + (l.monedas ?? 0), 0);
  const filas: [string, ReactNode][] = sinFin ? [
    ['Puntos', numero(n.score)], ['Tu récord', `${puros ? 'Pelea' : 'Ronda'} ${numero(recordsDe(e, puros)[e.difficulty].round)}`], ...(puros ? [['Jefes vencidos', numero(r.bosses)]] as [string, ReactNode][] : [['Guardias derrotados', numero(s.enemiesDefeated)], ['Jefes', numero(r.bosses)]] as [string, ReactNode][]),
    [puros ? 'Peleas sin un rasguño' : 'Rondas sin un rasguño', numero(n.perfectRounds)], ['Mejor racha', numero(n.maxPerfectStreak)],
    ['Lo que más te pegó', n.damageBySource.projectile + n.damageBySource.contact === 0 ? 'Nada' : n.damageBySource.projectile >= n.damageBySource.contact ? 'Los disparos' : 'Los golpes'], ['Tiempo', tiempo(r.time)],
  ] : [
    [r.lugar === 'tren' ? 'Llegaste al tramo' : 'Llegaste al piso', `${r.floorReached} de ${sitio(e).pisos}`], ['Salas limpias', numero(s.roomsCleared)], ['Guardias derrotados', numero(s.enemiesDefeated)], ['Jefes', numero(r.bosses)],
    ...(diario ? [] : [['Panes robados', numero(s.breadStolen)] as [string, ReactNode]]), ...(r.rosca ? [['Rebanadas de rosca', `${r.rosca.van} de ${REBANADAS}`] as [string, ReactNode]] : []), ...(!diario && r.retosVistos?.length ? [['Retos cumplidos', `${r.retosYa?.length ?? 0} de ${r.retosVistos.length}`] as [string, ReactNode]] : []), ['Tiempo', tiempo(r.time)],
  ];
  // Con un nivel recién ganado, el botón ya va por el que sigue.
  const ganado = gano && !diario && !sinFin ? r.nivelGanado ?? 0 : 0, sigue = ganado && nivelVa(e) !== e.nivel ? nivelVa(e) : 0;
  const deNivel = diario || sinFin ? '' : sigue ? `Ir por el nivel ${sigue}` : e.nivel ? `Repetir el nivel ${e.nivel}` : '';
  const tamales = !!r.rosca && !!e.player.corona;
  const libres = (r.liberados ?? []).map(id => compa(id).nombre.replace(' ', '\u00a0'));
  const llevabas = [...e.player.weapons.flatMap(w => w ? [{ id: w.id, name: w.name }] : []), ...(e.player.activeItem ? [{ id: e.player.activeItem, name: '' }] : []), ...e.player.items.map(id => ({ id, name: '' }))];
  const caben = amplio ? 8 : 7, ver = llevabas.length > caben ? llevabas.slice(0, caben - 1) : llevabas;
  // El sello cae con su golpe, ya que salió el ticket.
  const sellado = gano && !!e.fuga || tamales;
  useEffect(() => { if (!sellado) return; const t = setTimeout(playStamp, 560); return () => clearTimeout(t); }, [sellado]);
  return <div className="mn-capa mn-pantalla mn-fin" data-capa data-gano={gano || undefined} tabIndex={-1} style={{ ['--acento' as string]: gano || sinFin && !puros || d?.newBest ? '#ffc23a' : '#ff8a7a' }}>
    <section className="mn-panel mn-recibo mn-desliza" data-desliza aria-label="Ticket del atraco"><i className="mn-ranura" aria-hidden="true" /><div className="mn-recibo-papel" data-largo={filas.length + encargos.length + ganados.length + (d?.reward ? 1 : 0) + (diario ? 2 : 0) + (gano && e.fuga ? 1 : 0) + (tamales ? 1 : 0) + Math.min(2, libres.length) > 6 || undefined}>
        <header><h2>{sitio(e).recibo}</h2><p>Comprobante de atraco · {diario ? 'Desafío diario' : `${puros ? 'Puros jefes, ' : sinFin ? 'Sin fin, ' : ''}${sinFin ? DIFICULTAD_DE[e.difficulty].toLowerCase() : dureza(e.difficulty, e.nivel)}`}</p></header>
        {diario && d && <div className="mn-recibo-medalla"><i style={{ background: COLOR_MEDALLA[d.medal] }} /><span><b>{MEDALLA[d.medal]}</b>{cuenta(d.score, 'punto', 'puntos')}</span><span><b>{numero(e.dailyProfile.current.bestScore)}</b>Tu mejor marca</span></div>}
        {diario && d && <TablaTicket />}
        <dl>{filas.map(([k, v]) => <Dato key={k} nombre={k}>{v}</Dato>)}{libres.length > 0 && <Dato nombre="Liberaste a" className="es-larga">{enLista(libres)}</Dato>}</dl>
        {encargos.length > 0 && <dl className="es-encargos">{encargos.map(c => <Dato key={c.name} nombre={`Encargo: ${nombre(c.name).toLowerCase()}`}>+{numero(c.reward)}</Dato>)}</dl>}
        {ganados.length > 0 && <dl className="es-encargos">{ganados.map(l => <Dato key={l.id} nombre={`Logro: ${l.nombre.toLowerCase()}`}>{l.ropa ? nombre(getSkin(l.ropa).name, true).replace(/^Pato /, '') : `+${numero(l.monedas ?? 0)}`}</Dato>)}</dl>}
        {d && d.reward > 0 && <dl className="es-encargos"><Dato nombre={`Premio de ${MEDALLA[e.dailyProfile.current.bestMedal].toLowerCase()}`}>+{numero(d.reward)}</Dato></dl>}
        <dl className="es-total"><Dato nombre="Monedas que te llevas">+{numero(monedas)}</Dato></dl>
        {gano && e.fuga && <p className="mn-sello">{r.lugar === 'sucursal' ? 'Cochinito roto' : (r.lugar ? selloMasa : selloPan)(e.fuga.trozos)}</p>}
        {tamales && <p className="mn-sello es-tamales">Puso los tamales</p>}
        <footer><i aria-hidden="true" />{!sinFin && !diario && <p>Código del atraco: <b>{r.seed}</b></p>}<p>No se aceptan devoluciones.</p></footer>
    </div></section>
    <Escenario fondo={<Foro tono={gano ? 'banda' : 'pausa'} color={gano ? '#ffc23a' : '#ff8a7a'} alto={amplio ? .6 : .53}><span className="mn-final-quien"><Pollito aspecto={aspectoDe(e)} ancho={amplio ? 220 : 104} cara={gano ? 'open' : 'dizzy'} vida={gano && !quieto} style={{ marginBottom: amplio ? -18 : -9 }} />{gano && !diario && <Icono id={sitio(e).icono} ancho={amplio ? 120 : 58} />}{ganado > 0 && <Cartel n={ganado} e={e} ancho={amplio ? 190 : 84} className="mn-cartel mn-final-cartel" />}</span></Foro>}>
      <header className="mn-final-titulo"><h1>{titular(e, gano)}</h1><p role="status">{nota(e, gano, marcas)}</p></header>
      {llevabas.length > 0 && <ul className="mn-final-llevabas" aria-label="Lo que llevabas">{ver.map((x, i) => <li key={i}><Icono id={x.id} ancho={amplio ? 52 : 32} /></li>)}{ver.length < llevabas.length && <li>+{llevabas.length - ver.length}</li>}</ul>}
      <div className="mn-final-botones">
        <Boton id="otro" tipo="primario" principal icono={deNivel ? undefined : 'denuevo'} onClick={() => a.otroAtraco()}>{deNivel || (diario ? 'Jugar otra vez' : puros ? 'Otra pelea' : 'Otro atraco')}<Tecla t="Enter" control="A" /></Boton>
        <Boton id="guarida" className="es-grande" icono={amplio ? 'inicio' : undefined} onClick={() => a.terminar()}>Volver al inicio</Boton>
      </div>
    </Escenario>
  </div>;
}
