import { useState, type ReactNode } from 'react';
import { compa, escogido } from '../../banda/banda';
import { contractDefinitions, contractProgress } from '../../game/career';
import { CATALOG } from '../../game/catalog';
import { getSkin, SKINS } from '../../game/data';
import { logros } from '../../logros/logros';
import { DIFFICULTY_MODES } from '../../game/engine';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import type { RunHistoryEntry } from '../../game/types';
import { playUiMove } from '../../game/audio';
import { useMenus } from '../contexto';
import { Icono, Moneda, Pollito, Sirenas } from '../dibujos';
import { Escenario, Foro } from '../escenario';
import { Signo } from '../iconos';
import { Avance, Boton, Dato, Pantalla, Pestanas } from '../piezas';
import { cuenta, nombre, numero, tiempo } from '../nombres';
import { TOPE, yaGano } from '../../sebusca/sebusca';
import { DIFICULTAD, dureza } from '../textos';
import { leeSucursal } from '../../sucursal/marcas';
import { leeTren } from '../../tren/marcas';
import { Banco } from './Plan';

const HOJAS = [['resumen', 'Resumen'], ['atracos', 'Atracos'], ['records', 'Récords'], ['arsenal', 'Arsenal'], ['encargos', 'Encargos'], ['logros', 'Logros']].map(([id, n]) => ({ id, nombre: n }));
const FICHA = new Map(CATALOG.map(c => [c.id, c]));
const MODO = { heist: 'Atraco', endless: 'Sin fin', daily: 'Desafío diario' };
const AZUL = '#7db4ff';

const MODO_DE = (r: RunHistoryEntry) => r.jefes ? 'Puros jefes' : MODO[r.mode];

const parte = (r: RunHistoryEntry) => r.lugar === 'tren' ? `el tramo ${r.floor} del tren` : `el piso ${r.floor}${r.lugar ? ' de la sucursal' : ''}`;
const fin = (r: RunHistoryEntry) => r.outcome === 'victory' ? r.lugar === 'sucursal' ? '¡Te llevaste los ahorros!' : r.lugar ? '¡Te llevaste a la Masa Madre!' : '¡Te llevaste el Pan Dorado!' : r.mode === 'endless' ? `Llegaste a la ${r.jefes ? 'pelea' : 'ronda'} ${numero(r.round)}`
  : r.outcome === 'abandoned' ? `Lo dejaste en ${parte(r)}` : `Te atraparon en ${parte(r)}`;
/** El identificador de cada atraco empieza con la hora en que terminó. */
const cuando = (r: RunHistoryEntry) => {
  const t = Number(r.id.split('-')[0]); if (!(t > 1e12)) return '';
  const d = new Date(t), hoy = new Date(), dias = Math.round((new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5);
  return dias <= 0 ? 'Hoy' : dias === 1 ? 'Ayer' : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
};

/** Tu carrera: a un lado la hoja que ves, al otro lo que escogiste de ella. */
export default function Carrera() {
  const { e, a, mando, amplio } = useMenus(), [, pinta] = useState(0), c = e.career, hoja = HOJAS[e.careerTab]?.id ?? 'resumen';
  const [donde, setDonde] = useState<Record<string, number>>({}), quien = compa(escogido(e)), aspecto = quien.id === 'pollito' ? e.equippedSkin : quien.id;
  /** Con la selección encima o al tocarlo, eso es lo que sale en el escenario. */
  const elige = (i: number) => { const va = () => setDonde(d => d[hoja] === i ? d : { ...d, [hoja]: i }); return { onFocus: () => { if (mando.teclas) va(); }, onClick: () => { va(); playUiMove(); } }; };
  const cual = (n: number) => Math.max(0, Math.min(donde[hoja] ?? (hoja === 'records' ? e.difficultyIndex : 0), n - 1));
  const heroe = <Pollito aspecto={aspecto} ancho={amplio ? 216 : 112} vida style={{ marginBottom: amplio ? -18 : -9 }} />;
  const foro = (arriba: ReactNode, abajo: ReactNode, clave: string, color = AZUL) => <Escenario fondo={<Foro tono="carrera" color={color} alto={amplio ? .5 : .44} clave={clave}>{arriba}</Foro>}>{abajo}</Escenario>;
  const vacio = (texto: string) => <p className="mn-vacio">{texto}</p>;
  // Las veces que ganaste incluyen las del tren, que tienen su propia cuenta.
  const tren = leeTren(), corta = leeSucursal(), panes = Math.max(0, c.wins - tren.salidas), veces = (n: number) => cuenta(n, 'vez', 'veces');
  let dentro: ReactNode, escenario: ReactNode;

  if (hoja === 'resumen') {
    const datos: [string, string][] = [['Atracos', numero(c.runs)], ['Te atraparon', numero(c.deaths)], ['Los dejaste', numero(c.abandoned)], ['Tiempo jugado', tiempo(c.totalPlayFrames)],
      ['Guardias derrotados', numero(c.totalEnemies)], ['Jefes derrotados', numero(c.totalBosses)], ['Salas limpias', numero(c.totalRooms)], ['Daño que hiciste', numero(c.totalDamage)],
      ['Corazones perdidos', numero(c.totalDamageTaken)], ['Mejor ronda sin fin', c.bestEndlessRound ? numero(c.bestEndlessRound) : '–'], ...(c.mejorPelea ? [['Mejor pelea de puros jefes', numero(c.mejorPelea)] as [string, string]] : []), ...(tren.tramo ? [[tren.salidas ? 'Masa Madre' : 'En el tren', tren.salidas ? veces(tren.salidas) : `Tramo ${tren.tramo} de 4`] as [string, string]] : []), ...(corta.piso ? [[corta.rotos ? 'Cochinitos rotos' : 'En la sucursal', corta.rotos ? numero(corta.rotos) : `Piso ${corta.piso} de 3`] as [string, string]] : []), ...(yaGano(e) ? [['Se busca', `${e.seBusca.ganados.length} de ${TOPE}`] as [string, string]] : [])];
    dentro = <dl className="mn-resumen">{datos.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>;
    escenario = foro(heroe, <div className="mn-letrero"><small>{panes ? 'Pan Dorado' : tren.salidas ? 'Masa Madre' : 'Tu mejor atraco'}</small><b>{panes ? `Te lo llevaste ${veces(panes)}` : tren.salidas ? `Te la llevaste ${veces(tren.salidas)}` : c.bestFloor ? `Llegaste al piso ${c.bestFloor}` : 'Está por venir'}</b>
      <p>{panes || tren.salidas ? '¡Y va por más!' : c.bestFloor ? `${nombre(FLOOR_NAMES_ES[c.bestFloor - 1])}. El Pan Dorado está en el 6.` : 'Termina uno y aquí lo verás.'}</p></div>, 'resumen');
  } else if (hoja === 'atracos') {
    const h = e.runHistory, i = cual(h.length), r = h[i], antes = r && h.slice(i + 1).find(x => x.mode === r.mode && !!x.jefes === !!r.jefes);
    const compara = (n: number, k: 'enemies' | 'bosses' | 'damage' | 'golden' | 'items') => {
      if (!antes) return null; const d = Math.round(n - antes[k]);
      return <small data-signo={Math.sign(d)}>{d === 0 ? 'igual' : (d > 0 ? '+' : '−') + numero(Math.abs(d))}</small>;
    };
    dentro = !r ? vacio('Todavía no hay atracos. Aquí se guardan los últimos 12.') : <div className="mn-historial mn-desliza" data-desliza>{h.map((x, n) => <button key={x.id} type="button" className="mn-fila mn-atraco" data-id={'atraco-' + n} data-principal={n === i ? '' : undefined} aria-pressed={n === i} {...elige(n)}>
      <Signo de={x.outcome === 'victory' ? 'carrera' : x.jefes ? 'jefes' : x.mode === 'endless' ? 'sinfin' : x.mode === 'daily' ? 'diario' : 'banda'} ancho={amplio ? 32 : 22} color={n === i ? '#1d1026' : x.outcome === 'victory' ? '#ffc23a' : '#cbb8cf'} />
      <span><b>{fin(x)}</b><small>{MODO_DE(x)} · {dureza(x.difficulty, x.nivel)}</small></span><em>{cuando(x)}</em></button>)}</div>;
    escenario = !r ? foro(heroe, <div className="mn-letrero"><b>Sin atracos</b><p>El primero te espera.</p></div>, 'nada')
      : <Escenario fondo={<Foro tono="carrera" color={AZUL} alto={1.3} clave="ficha" />}><section className="mn-detalle mn-desliza" data-desliza key={r.id}>
        <h2>{fin(r)}</h2><p>{antes ? 'A un lado, la diferencia con el anterior.' : `${MODO_DE(r)} · ${dureza(r.difficulty, r.nivel)}`}</p>
        <dl>
          <Dato nombre="Tiempo">{tiempo(r.time)}</Dato>
          {r.mode === 'daily' && <Dato nombre="Puntos">{numero(r.dailyScore ?? 0)}</Dato>}
          <Dato nombre="Guardias">{compara(r.enemies, 'enemies')}{numero(r.enemies)}</Dato>
          <Dato nombre="Jefes">{compara(r.bosses, 'bosses')}{numero(r.bosses)}</Dato>
          <Dato nombre="Daño">{compara(r.damage, 'damage')}{numero(r.damage)}</Dato>
          <Dato nombre="Objetos">{compara(r.items, 'items')}{numero(r.items)}</Dato>
          <Dato nombre="Monedas">{compara(r.golden, 'golden')}{numero(r.golden)}</Dato>
          <Dato nombre="Código" className="es-codigo">{r.seed}</Dato>
        </dl></section></Escenario>;
  } else if (hoja === 'records') {
    const i = cual(4), d = c.difficulty[DIFFICULTY_MODES[i]];
    dentro = <div className="mn-lista">{DIFFICULTY_MODES.map((m, n) => { const x = c.difficulty[m]; return <button key={m} type="button" data-id={'record-' + m} data-principal={n === i ? '' : undefined} aria-pressed={n === i} className="mn-fila mn-record" {...elige(n)}>
      <span><b>{DIFICULTAD[n].nombre}</b><small>{x.runs ? `${cuenta(x.runs, 'atraco', 'atracos')}, ${cuenta(x.wins, 'ganado', 'ganados')}` : 'Sin jugar'}</small></span><Sirenas cuantas={n + 1} ancho={amplio ? 30 : 20} /></button>; })}</div>;
    escenario = <Escenario fondo={<Banco corto nivel={i + 1} aspecto={aspecto} piso={d.bestFloor ? d.bestFloor - 1 : undefined} clave={`${i}|${d.bestFloor}|${aspecto}`} />}><dl className="mn-marcas" key={i}>
      <Dato nombre={tren.salidas || corta.rotos ? 'Mejor tiempo, banco' : 'Mejor tiempo'}>{tiempo(d.bestTime)}</Dato>{tren.salidas > 0 && <Dato nombre="Mejor tiempo, tren">{tiempo((tren.tiempos[DIFFICULTY_MODES[i]] ?? 0) * 60)}</Dato>}{corta.rotos > 0 && <Dato nombre="Mejor tiempo, sucursal">{tiempo((corta.tiempos[DIFFICULTY_MODES[i]] ?? 0) * 60)}</Dato>}<Dato nombre="Sin fin">{d.bestEndlessRound ? `Ronda ${numero(d.bestEndlessRound)}` : '–'}</Dato></dl></Escenario>;
  } else if (hoja === 'arsenal') {
    const max = amplio ? 10 : 8, armas = Object.entries(c.weapons).sort((x, y) => y[1].runs - x[1].runs || y[1].kills - x[1].kills).slice(0, max);
    const cosas = Object.entries(c.items).filter(([id]) => FICHA.has(id)).sort((x, y) => y[1].runs - x[1].runs).slice(0, max), todo = [...armas.map(([id, w]) => ({ id, veces: w.runs, guardias: w.kills as number | null })), ...cosas.map(([id, w]) => ({ id, veces: w.runs, guardias: null }))];
    const i = cual(todo.length), x = todo[i], n = (id: string) => nombre(FICHA.get(id)?.name ?? id);
    const repisa = (titulo: string, desde: number, l: [string, { runs: number }][]) => <section className="mn-repisa"><h2>{titulo}</h2>{l.length ? <div>{l.map(([id, w], k) => <button key={id} type="button" className="mn-pieza" data-id={'arsenal-' + (desde + k)} data-principal={desde + k === i ? '' : undefined} aria-pressed={desde + k === i} aria-label={`${n(id)}, ${cuenta(w.runs, 'atraco', 'atracos')}`} {...elige(desde + k)}>
      <Icono id={id} ancho={amplio ? 72 : 48} /></button>)}</div> : <><div>{[0, 1, 2, 3, 4].map(k => <i key={k} className="mn-pieza" data-falta />)}</div><p>Aquí salen después de tu primer atraco.</p></>}</section>;
    dentro = <>{repisa('Las armas que más usas', 0, armas)}{repisa('Los objetos que más llevas', armas.length, cosas)}</>;
    escenario = !x ? foro(heroe, <div className="mn-letrero"><b>Con las alas vacías</b><p>Lo que uses se queda anotado aquí.</p></div>, 'nada')
      : foro(<Icono key={x.id} id={x.id} ancho={amplio ? 180 : 96} />, <div className="mn-letrero" key={x.id}><b>{n(x.id)}</b><p>{cuenta(x.veces, 'atraco', 'atracos')}{x.guardias !== null && `, ${cuenta(x.guardias, 'guardia', 'guardias')}`}</p></div>, x.id);
  } else if (hoja === 'encargos') {
    const lista = (['daily', 'weekly'] as const).flatMap(p => contractDefinitions(e, p).map(d => { const listo = e.contracts[p].rewarded.includes(d.id), n = listo ? d.target : contractProgress(e, d); return { ...d, p, listo, n }; }));
    const i = cual(lista.length), x = lista[i];
    dentro = <div className="mn-dos">{(['daily', 'weekly'] as const).map(p => <section key={p} className="mn-encargos">
      <header><h2>{p === 'daily' ? 'Hoy' : 'Esta semana'}</h2><span>{p === 'daily' ? 'Cambian mañana' : 'Cambian el lunes'}</span></header>
      <div>{lista.map((d, k) => d.p !== p ? null : <button key={d.id} type="button" className="mn-fila mn-encargo" data-id={'encargo-' + k} data-principal={k === i ? '' : undefined} data-listo={d.listo || undefined} aria-pressed={k === i} {...elige(k)}>
        <span><b>{nombre(d.name)}</b><Avance parte={d.n / d.target} /><small>{d.listo ? 'Cobrado' : `${numero(d.n)} de ${numero(d.target)}`}</small></span>{d.listo ? <Signo de="bien" ancho={amplio ? 28 : 20} color={k === i ? '#1d1026' : '#9df07a'} /> : <strong>+{d.reward}</strong>}</button>)}</div></section>)}</div>;
    escenario = foro(x.listo ? <Signo key={x.id} de="bien" ancho={amplio ? 176 : 96} color="#9df07a" /> : <Icono key={x.id} id="golden_crumb" ancho={amplio ? 170 : 92} />, <div className="mn-letrero" key={x.id}><small>{x.listo ? 'Cobrado' : <>Vale {cuenta(x.reward, 'moneda', 'monedas')}</>}</small><b>{nombre(x.name)}</b><p>{x.description}{!x.listo && ' Se cobra solo al terminar un atraco.'}</p></div>, x.id, x.listo ? '#9df07a' : '#ffc23a');
  } else {
    const lista = logros(e), i = cual(lista.length), x = lista[i], hechos = lista.filter(l => l.ya).length, nuevos = e.logrosNuevos?.ids ?? [];
    dentro = <><p className="mn-logros-van"><b>{hechos} de {lista.length}</b> logrados. Dan monedas o ropa que no se compra. Con amigos no avanzan.</p>
      <div className="mn-logros mn-desliza" data-desliza>{lista.map((l, k) => <button key={l.id} type="button" className="mn-fila mn-logro" data-id={'logro-' + k} data-principal={k === i ? '' : undefined} data-listo={l.ya || undefined} aria-pressed={k === i} aria-label={`${l.nombre}. ${l.ya ? 'Logrado' : `${numero(l.lleva)} de ${numero(l.de)}`}`} {...elige(k)}>
      <i className="mn-logro-dibujo">{l.ropa ? <Pollito aspecto={l.ropa} ancho={amplio ? 58 : 40} /> : <Signo de="carrera" ancho={amplio ? 40 : 28} color={k === i ? '#1d1026' : l.ya ? '#ffc23a' : '#7a6a88'} />}</i><span><b>{l.nombre}</b>{l.ya ? <small>{nuevos.includes(l.id) ? '¡Nuevo!' : '¡Logrado!'}</small> : <Avance parte={l.lleva / l.de} />}</span></button>)}</div></>;
    escenario = foro(x.ropa ? <Pollito key={x.id} aspecto={x.ropa} ancho={amplio ? 216 : 112} vida style={{ marginBottom: amplio ? -18 : -9 }} /> : <Signo key={x.id} de="carrera" ancho={amplio ? 176 : 96} color={x.ya ? '#ffc23a' : '#8a7598'} />, <><div className="mn-letrero" key={x.id}><small>{x.ya ? '¡Logrado!' : `Llevas ${numero(x.lleva)} de ${numero(x.de)}`}</small><b>{x.nombre}</b><p>{x.dice}</p>
      <p className="mn-logro-da">{x.ya ? 'Te dio' : 'Da'} {x.ropa ? <b>el {nombre(getSkin(x.ropa).name, true)}</b> : <><b>{numero(x.monedas ?? 0)}</b><Moneda ancho={amplio ? 24 : 18} /></>}</p></div>
      {x.ropa && e.unlockedSkins.includes(x.ropa) && <Boton id="al-armario" tipo="oro" onClick={() => { a.abrir('armario'); a.verAspecto(SKINS.findIndex(s => s.id === x.ropa)); }}>Ver en el armario</Boton>}</>, x.id, x.ya ? '#ffc23a' : '#54356f');
  }
  return <Pantalla clase="carrera" acento={AZUL} riel="carrera" titulo="Carrera" nota={amplio ? `${cuenta(c.runs, 'atraco', 'atracos')} hasta hoy` : undefined} monedas={hoja === 'encargos' ? e.totalGoldenCrumbs : undefined} escenario={escenario}>
    <Pestanas nombre="Hojas de tu carrera" lista={HOJAS} activa={hoja} alCambiar={id => { e.careerTab = HOJAS.findIndex(h => h.id === id); playUiMove(); pinta(n => n + 1); }} />
    <div className="mn-hoja" key={hoja}>{dentro}</div>
  </Pantalla>;
}
