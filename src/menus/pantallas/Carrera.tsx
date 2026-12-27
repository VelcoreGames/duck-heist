import { useState, type ReactNode } from 'react';
import { careerAchievements, contractDefinitions, contractProgress, type ContractDef } from '../../game/career';
import { CATALOG } from '../../game/catalog';
import { DIFFICULTY_MODES } from '../../game/engine';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import type { RunHistoryEntry } from '../../game/types';
import { playUiMove } from '../../game/audio';
import { useMenus } from '../contexto';
import { Icono, Moneda } from '../dibujos';
import { Avance, Cabeza, Dato, Pestanas } from '../piezas';
import { cuenta, nombre, numero, tiempo } from '../nombres';
import { DIFICULTAD, DIFICULTAD_DE } from '../textos';

const HOJAS = [['resumen', 'Resumen'], ['atracos', 'Atracos'], ['records', 'Récords'], ['arsenal', 'Arsenal'], ['encargos', 'Encargos'], ['logros', 'Logros']].map(([id, n]) => ({ id, nombre: n }));
const FICHA = new Map(CATALOG.map(c => [c.id, c]));
const MODO = { heist: 'Atraco', endless: 'Sin fin', daily: 'Desafío diario' };

const fin = (r: RunHistoryEntry) => r.outcome === 'victory' ? '¡Te llevaste el Pan Dorado!' : r.mode === 'endless' ? `Llegaste a la ronda ${numero(r.round)}`
  : r.outcome === 'abandoned' ? `Lo dejaste en el piso ${r.floor}` : `Te atraparon en el piso ${r.floor}`;
/** El identificador de cada atraco empieza con la hora en que terminó. */
const cuando = (r: RunHistoryEntry) => {
  const t = Number(r.id.split('-')[0]); if (!(t > 1e12)) return '';
  const d = new Date(t), hoy = new Date(), dias = Math.round((new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5);
  return dias <= 0 ? 'Hoy' : dias === 1 ? 'Ayer' : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
};

export default function Carrera() {
  const { e, mando, amplio } = useMenus(), [, pinta] = useState(0), [cual, setCual] = useState(0), c = e.career;
  const hoja = HOJAS[e.careerTab]?.id ?? 'resumen', vacia = <p className="mn-papel mn-vacio">Todavía no hay atracos. Aquí se guardan los últimos 12.</p>;
  let dentro: ReactNode;
  if (hoja === 'resumen') {
    const datos: [string, string][] = [['Atracos', numero(c.runs)], ['Ganados', numero(c.wins)], ['Te atraparon', numero(c.deaths)], ['Los dejaste', numero(c.abandoned)],
      ['Guardias derrotados', numero(c.totalEnemies)], ['Jefes derrotados', numero(c.totalBosses)], ['Salas limpias', numero(c.totalRooms)], ['Tiempo jugado', tiempo(c.totalPlayFrames)],
      ['Daño que hiciste', numero(c.totalDamage)], ['Corazones perdidos', numero(c.totalDamageTaken)], ['Piso más lejano', c.bestFloor ? `${c.bestFloor} de 6` : '–'], ['Mejor ronda sin fin', c.bestEndlessRound ? numero(c.bestEndlessRound) : '–']];
    dentro = <dl className="mn-resumen">{datos.map(([n, v]) => <div key={n} className="mn-papel"><dt>{n}</dt><dd>{v}</dd></div>)}</dl>;
  } else if (hoja === 'atracos') {
    const h = e.runHistory, r = h[Math.min(cual, h.length - 1)], antes = r && h.slice(h.indexOf(r) + 1).find(x => x.mode === r.mode);
    const compara = (n: number, k: 'enemies' | 'bosses' | 'damage' | 'golden' | 'items') => {
      if (!antes) return null; const d = Math.round(n - antes[k]);
      return <small data-signo={Math.sign(d)}>{d === 0 ? 'igual' : (d > 0 ? '+' : '−') + numero(Math.abs(d))}</small>;
    };
    dentro = !r ? vacia : <div className="mn-historial">
      <div className="mn-desliza" data-desliza>{h.map((x, i) => <button key={x.id} type="button" className="mn-papel mn-atraco" data-id={'atraco-' + i} data-principal={i === cual ? '' : undefined} aria-pressed={x === r}
        onFocus={() => { if (mando.teclas) setCual(i); }} onClick={() => setCual(i)}>
        <span><b>{MODO[x.mode]} · {DIFICULTAD_DE[x.difficulty]}</b><small>{fin(x)}</small></span><em>{cuando(x)}</em></button>)}</div>
      <section className="mn-papel mn-detalle mn-desliza" data-desliza>
        <h2>{fin(r)}</h2>
        <p>{r.mode !== 'endless' && r.outcome !== 'victory' ? nombre(FLOOR_NAMES_ES[r.floor - 1] ?? '') + '. ' : ''}{antes ? 'A un lado, la diferencia con el anterior.' : ''}</p>
        <dl>
          <Dato nombre="Tiempo">{tiempo(r.time)}</Dato>
          {r.mode === 'daily' && <Dato nombre="Puntos">{numero(r.dailyScore ?? 0)}</Dato>}
          <Dato nombre="Guardias">{compara(r.enemies, 'enemies')}{numero(r.enemies)}</Dato>
          <Dato nombre="Jefes">{compara(r.bosses, 'bosses')}{numero(r.bosses)}</Dato>
          <Dato nombre="Daño que hiciste">{compara(r.damage, 'damage')}{numero(r.damage)}</Dato>
          <Dato nombre="Objetos">{compara(r.items, 'items')}{numero(r.items)}</Dato>
          <Dato nombre="Monedas">{compara(r.golden, 'golden')}{numero(r.golden)}</Dato>
          <Dato nombre="Código">{r.seed}</Dato>
        </dl>
      </section>
    </div>;
  } else if (hoja === 'records') {
    const f: [string, (d: typeof c.difficulty.easy) => string][] = [['Atracos', d => numero(d.runs)], ['Ganados', d => numero(d.wins)], ['Piso más lejano', d => d.bestFloor ? `${d.bestFloor} de 6` : '–'],
      ['Mejor tiempo', d => tiempo(d.bestTime)], ['Mejor ronda sin fin', d => d.bestEndlessRound ? numero(d.bestEndlessRound) : '–'], ['Más puntos sin fin', d => d.bestEndlessScore ? numero(d.bestEndlessScore) : '–']];
    dentro = <table className="mn-papel mn-records"><thead><tr><td />{DIFICULTAD.map(d => <th key={d.nombre} scope="col">{d.nombre}</th>)}</tr></thead>
      <tbody>{f.map(([n, v]) => <tr key={n}><th scope="row">{n}</th>{DIFFICULTY_MODES.map(m => <td key={m}>{v(c.difficulty[m])}</td>)}</tr>)}</tbody></table>;
  } else if (hoja === 'arsenal') {
    const max = amplio ? 6 : 4;
    const armas = Object.entries(c.weapons).sort((x, y) => y[1].runs - x[1].runs || y[1].kills - x[1].kills).slice(0, max);
    const cosas = Object.entries(c.items).filter(([id]) => FICHA.has(id)).sort((x, y) => y[1].runs - x[1].runs).slice(0, max);
    const fila = (id: string, dato: string) => <li key={id}><Icono id={id} ancho={amplio ? 48 : 36} /><b>{nombre(FICHA.get(id)?.name ?? id)}</b><span>{dato}</span></li>;
    dentro = <div className="mn-dos">
      <section className="mn-papel mn-arsenal"><h2>Las armas que más usas</h2>{armas.length ? <ul>{armas.map(([id, w]) => fila(id, `${cuenta(w.runs, 'atraco', 'atracos')} · ${cuenta(w.kills, 'guardia', 'guardias')}`))}</ul> : <p>Aquí salen después de tu primer atraco.</p>}</section>
      <section className="mn-papel mn-arsenal"><h2>Los objetos que más llevas</h2>{cosas.length ? <ul>{cosas.map(([id, w]) => fila(id, cuenta(w.runs, 'atraco', 'atracos')))}</ul> : <p>Aquí salen después de tu primer atraco.</p>}</section>
    </div>;
  } else if (hoja === 'encargos') {
    const tarjeta = (d: ContractDef) => {
      const n = contractProgress(e, d), listo = e.contracts[d.period].rewarded.includes(d.id);
      return <li key={d.id} className="mn-papel mn-encargo" data-listo={listo || undefined}>
        <div><b>{nombre(d.name)}</b><b>{listo ? 'Cobrado' : <>+{d.reward}<Moneda ancho={amplio ? 26 : 22} /></>}</b></div>
        <div><span>{d.description}</span><span>{numero(listo ? d.target : n)} de {numero(d.target)}</span></div>
        <Avance parte={listo ? 1 : n / d.target} />
      </li>;
    };
    dentro = <div className="mn-dos">{(['daily', 'weekly'] as const).map(p => <section key={p} className="mn-encargos">
      <header><h2>{p === 'daily' ? 'Hoy' : 'Esta semana'}</h2><span>{p === 'daily' ? 'Cambian mañana' : 'Cambian el lunes'}</span></header>
      <ul>{contractDefinitions(e, p).map(tarjeta)}</ul></section>)}</div>;
  } else {
    dentro = <ul className="mn-logros">{careerAchievements(e).map(l => { const [n, d] = l.progress.split('/').map(Number);
      return <li key={l.id} className="mn-papel mn-encargo" data-listo={l.unlocked || undefined}><div><b>{nombre(l.name)}</b></div><div><span>{l.description}</span></div>
        <div className="mn-logro-pie">{l.unlocked ? '¡Logrado!' : `${numero(Math.floor(n))} de ${numero(d)}`}</div><Avance parte={n / d} /></li>; })}</ul>;
  }
  return <div className="mn-capa mn-corcho" data-capa tabIndex={-1}><div className="mn-marco">
    <Cabeza titulo="Carrera" nota={amplio && hoja === 'encargos' ? 'Se cobran solos al terminar un atraco.' : undefined} />
    <Pestanas nombre="Hojas de tu carrera" lista={HOJAS} activa={hoja} alCambiar={id => { e.careerTab = HOJAS.findIndex(h => h.id === id); playUiMove(); pinta(n => n + 1); }} />
    <div className="mn-tablero" key={hoja}>{dentro}</div>
  </div></div>;
}
