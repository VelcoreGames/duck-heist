import { dichoPisos } from '../../atraco/fuga';
import { useState } from 'react';
import { conSirenas, NIVELES, sirenas } from '../../atraco/alerta';
import { ACTIVE_ITEMS, ITEMS } from '../../game/data';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import type { GameEngine } from '../../game/types';
import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { cuenta, frase, nombre, numero, tecla, tiempo } from '../nombres';
import { Cabeza, Dato, Tecla } from '../piezas';
import { DIFICULTAD_DE } from '../textos';

/** "Piso 3 · Almacén de pan" o "Ronda 12". */
export const dondeVas = (e: GameEngine) => e.gameMode === 'endless' ? `Ronda ${numero(Math.max(1, e.endless.round))}`
  : e.fuga ? `La fuga · ${dichoPisos(e.map.floorIndex)}` : `Piso ${e.map.floorIndex + 1} · ${nombre(FLOOR_NAMES_ES[e.map.floorIndex] ?? '')}`;
/** La línea de presión del atraco sin fin. */
export const presion = (e: GameEngine) => `Alerta ${numero(e.endless.alert)}, presión ${numero(e.endless.pressure)}%.`;
const modo = (e: GameEngine) => e.gameMode === 'daily' ? 'Desafío diario.' : e.gameMode === 'endless' ? `Sin fin, ${DIFICULTAD_DE[e.difficulty].toLowerCase()}. ${presion(e)}`
  : `${DIFICULTAD_DE[e.difficulty]}. Código ${e.run.seed}.`;

/** Los objetos que llevas. Al pasar por uno se lee qué hace. */
function Objetos({ ids }: { ids: string[] }) {
  const { mando } = useMenus(), [cual, setCual] = useState(-1), def = ITEMS[ids[cual]];
  if (!ids.length) return <p>Todavía no encuentras ninguno.</p>;
  return <>
    <ul className="mn-llevas-objetos mn-desliza" data-desliza>
      {ids.map((id, i) => <li key={i}><button type="button" data-id={'objeto-' + i} aria-label={nombre(ITEMS[id]?.name ?? id)} aria-pressed={cual === i}
        onClick={() => setCual(i)} onPointerEnter={ev => { if (ev.pointerType === 'mouse') setCual(i); }} onFocus={() => { if (mando.teclas) setCual(i); }}><Icono id={id} ancho={48} /></button></li>)}
    </ul>
    <p className="mn-llevas-efecto" aria-live="polite">{def ? <><b>{nombre(def.name)}.</b> {frase(def.description)}</> : ''}</p>
  </>;
}

/** Columna derecha de la pausa en pantallas grandes. */
export function Equipo() {
  const { e } = useMenus(), p = e.player, activo = p.activeItem ? ACTIVE_ITEMS[p.activeItem] : null;
  return <section className="mn-llevas" aria-label="Lo que llevas">
    <header>
      <h2>{dondeVas(e)}</h2>
      <p>{e.gameMode !== 'endless' && `${cuenta(e.stats.roomsCleared, 'sala limpia', 'salas limpias')}, `}{cuenta(e.stats.enemiesDefeated, 'guardia derrotado', 'guardias derrotados')}, {tiempo(e.run.time)} de atraco.</p>
      <p>{modo(e)}</p>
    </header>
    <div><h3>Armas</h3>
      <div className="mn-llevas-armas">{p.weapons.map((w, i) => w ? <div key={i}><Icono id={w.id} ancho={60} /><span>{nombre(w.name)}{p.weapons[1] && i === p.activeWeapon && <small>En la mano</small>}</span></div>
        : <div key={i} className="es-vacia">Lugar libre</div>)}</div></div>
    <div><h3>Objetos</h3><Objetos ids={p.items} /></div>
    {activo && <div><h3>Lo usas con <Tecla t={tecla(e.bindings.active)} control="Y" /></h3>
      <div className="mn-llevas-activo"><span className="mn-casilla"><Icono id={activo.id} ancho={48} /></span><p><b>{nombre(activo.name)}.</b> {frase(activo.description)}</p></div></div>}
  </section>;
}

/** La misma información, en su propia pantalla, cuando la ventana es chica. */
export default function Llevo() {
  const { e } = useMenus(), p = e.player, s = e.stats, r = e.run, nivel = NIVELES[sirenas(e.alert)], activo = p.activeItem ? ACTIVE_ITEMS[p.activeItem] : null;
  return <div className="mn-capa mn-llevo" data-capa tabIndex={-1}><div className="mn-velo" /><div className="mn-marco">
    <Cabeza titulo="Lo que llevo" nota={dondeVas(e)} />
    <div className="mn-llevo-hojas">
      <section className="mn-papel mn-desliza" data-desliza>
        <h2>Armas</h2>
        <ul className="mn-renglones">{p.weapons.map((w, i) => w && <li key={i}><Icono id={w.id} ancho={44} /><span><b>{nombre(w.name)}</b>{p.weapons[1] && i === p.activeWeapon ? 'En la mano' : frase(w.description)}</span></li>)}
          {activo && <li><Icono id={activo.id} ancho={40} /><span><b>{nombre(activo.name)}</b>{frase(activo.description)}</span></li>}</ul>
      </section>
      <section className="mn-papel mn-desliza" data-desliza>
        <h2>Objetos</h2>
        {p.items.length ? <ul className="mn-renglones">{p.items.map((id, i) => ITEMS[id] && <li key={i}><Icono id={id} ancho={40} /><span><b>{nombre(ITEMS[id].name)}</b>{frase(ITEMS[id].description)}</span></li>)}</ul>
          : <p>Todavía no encuentras ninguno.</p>}
      </section>
      <section className="mn-papel mn-desliza" data-desliza>
        <h2>El atraco</h2>
        {conSirenas(e) && <p><b>{nivel.nombre}.</b> {nivel.cambia}</p>}
        <dl>
          {conSirenas(e) && <Dato nombre="Sirenas">{sirenas(e.alert)} de 5</Dato>}
          {e.gameMode !== 'endless' && <Dato nombre="Salas limpias">{numero(s.roomsCleared)}</Dato>}
          <Dato nombre="Guardias">{numero(s.enemiesDefeated)}</Dato>
          <Dato nombre="Jefes">{numero(r.bosses)}</Dato>
          <Dato nombre="Daño hecho">{numero(r.dmgDealt)}</Dato>
          <Dato nombre="Daño recibido">{(Math.round(r.dmgTaken * 10) / 10).toLocaleString('es-MX')}</Dato>
          <Dato nombre="Migajas">{numero(Math.floor(p.crumbs))}</Dato>
          <Dato nombre="Tiempo">{tiempo(r.time)}</Dato>
          {e.gameMode === 'endless' && <><Dato nombre="Alerta">{numero(e.endless.alert)}</Dato><Dato nombre="Presión">{numero(e.endless.pressure)}%</Dato></>}
        </dl>
      </section>
    </div>
  </div></div>;
}
