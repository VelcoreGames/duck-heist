import { dichoPisos } from '../../atraco/fuga';
import { useState } from 'react';
import { conSirenas, nivelDeAlerta, sirenas } from '../../atraco/alerta';
import { ACTIVE_ITEMS, ITEMS } from '../../game/data';
import { donde } from '../../tren/tren';
import type { GameEngine } from '../../game/types';
import { aspectoDe } from '../../banda/banda';
import { playUiMove } from '../../game/audio';
import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { Escenario, Foro, Telon } from '../escenario';
import { pintaCerco } from '../escenas/banco';
import { cuenta, frase, nombre, numero, tecla, tiempo } from '../nombres';
import { Pantalla, Pestanas, Tecla } from '../piezas';
import { nombreNivel, todas } from '../../sebusca/sebusca';
import { DIFICULTAD_DE, dureza } from '../textos';
import { dichoTechos } from '../../tren/salida';
import { esTren } from '../../tren/tren';
import { cambioDe, NIVELES, nivelDe } from '../../taller/taller';
import { Combina } from '../../objetos/Piezas';
import { conDeCerca, diceDe, yaCombina } from '../../objetos/objetos';
import { Banco } from './Plan';
import { pintaFila } from '../escenas/puros';
import { enPuros } from '../../puros/dichos';
import { VUELTA } from '../../puros/puros';

/** En qué ronda o en qué pelea vas. */
export const rondaVa = (e: GameEngine) => `${enPuros(e) ? 'Pelea' : 'Ronda'} ${numero(Math.max(1, e.endless.round))}`;
/** "Piso 3 · Almacén de pan", "Tramo 2 · Pasajeros" o "Ronda 12". */
export const dondeVas = (e: GameEngine) => e.gameMode === 'endless' ? rondaVa(e)
  : e.fuga && esTren(e.map.floorIndex) ? `La salida · ${dichoTechos(e.map.rooms.get(e.currentKey)?.gx ?? 0)}` : e.fuga ? `La fuga · ${dichoPisos(e.map.floorIndex)}` : `${donde(e.map.floorIndex).dice} · ${nombre(donde(e.map.floorIndex).nombre)}`;
/** En Puros jefes: cuánto falta para el mercado. */
export const mercadoEn = (e: GameEngine) => { const n = Math.max(1, e.endless.round), faltan = VUELTA - 1 - (n - 1) % VUELTA; return faltan ? `El mercado abre en ${cuenta(faltan + 1, 'pelea', 'peleas')}.` : 'Gánala y abre el mercado.'; };
/** La línea de presión del atraco sin fin. */
export const presion = (e: GameEngine) => `Alerta ${numero(e.endless.alert)}, presión ${numero(e.endless.pressure)}%.`;
const modo = (e: GameEngine) => e.gameMode === 'daily' ? 'Desafío diario.' : enPuros(e) ? `Puros jefes${e.juntos ? ' con amigos' : ''}, ${DIFICULTAD_DE[e.difficulty].toLowerCase()}. ${mercadoEn(e)}` : e.gameMode === 'endless' ? `Sin fin${e.juntos ? ' con amigos' : ''}, ${DIFICULTAD_DE[e.difficulty].toLowerCase()}. ${presion(e)}`
  : e.juntos ? `Con amigos, ${DIFICULTAD_DE[e.difficulty].toLowerCase()}.` : `${dureza(e.difficulty, e.nivel)}. Código ${e.run.seed}.`;

/** Los objetos que llevas. Al pasar por uno se lee qué hace. */
function Objetos({ ids }: { ids: string[] }) {
  const { e, mando } = useMenus(), [cual, setCual] = useState(-1), def = ITEMS[ids[cual]];
  if (!ids.length) return <p className="mn-llevas-efecto">Todavía no encuentras ninguno.</p>;
  return <>
    <ul className="mn-llevas-objetos mn-desliza" data-desliza>
      {ids.map((id, i) => <li key={i}><button type="button" data-id={'objeto-' + i} aria-label={nombre(ITEMS[id]?.name ?? id)} aria-pressed={cual === i}
        onClick={() => setCual(i)} onPointerEnter={ev => { if (ev.pointerType === 'mouse') setCual(i); }} onFocus={() => { if (mando.teclas) setCual(i); }}><Icono id={id} ancho={56} /></button></li>)}
    </ul>
    <p className="mn-llevas-efecto" aria-live="polite">{def ? <><b>{nombre(def.name)}.</b> {frase(diceDe(e, def.id))}{yaCombina(e, def.id)[0] && ` Va con ${nombre(yaCombina(e, def.id)[0].con)}.`}</> : 'Pasa por uno para ver qué hace.'}</p>
  </>;
}

/** El lado derecho de la pausa: dónde vas y qué traes. En el celular va lo más importante; lo demás está en "Lo que llevo". */
export function Equipo() {
  const { e, amplio } = useMenus(), p = e.player, activo = p.activeItem ? ACTIVE_ITEMS[p.activeItem] : null;
  return <section className="mn-llevas" aria-label="Lo que llevas">
    <header>
      <h2>{dondeVas(e)}</h2>
      <p>{e.gameMode !== 'endless' && `${cuenta(e.stats.roomsCleared, 'sala limpia', 'salas limpias')}, `}{enPuros(e) ? cuenta(e.run.bosses, 'jefe vencido', 'jefes vencidos') : cuenta(e.stats.enemiesDefeated, 'guardia derrotado', 'guardias derrotados')}{e.run.time > 60 && `, ${tiempo(e.run.time)} de atraco`}.</p>
      {amplio && <p>{modo(e)}</p>}
    </header>
    <div className="mn-llevas-armas">{p.weapons.map((w, i) => w ? <div key={i} data-mano={(p.weapons[1] && i === p.activeWeapon) || undefined}><Icono id={w.id} ancho={amplio ? 84 : 52} /><span>{nombre(w.name)}{e.gameMode === 'endless' ? p.weapons[1] && i === p.activeWeapon && <small>En la mano</small> : <small>Nivel {nivelDe(w)}{p.weapons[1] && i === p.activeWeapon && ', en la mano'}</small>}</span></div>
      : <div key={i} className="es-vacia"><span>Lugar libre</span></div>)}</div>
    {amplio && <div className="mn-llevas-lista"><h3>{p.items.length ? cuenta(p.items.length, 'objeto', 'objetos') : 'Objetos'}</h3><Objetos ids={p.items} /></div>}
    {amplio && activo && <div className="mn-llevas-activo"><span className="mn-hueco-icono"><Icono id={activo.id} ancho={60} /></span><p><b>{nombre(activo.name)}</b>{frase(activo.description)}</p><Tecla t={tecla(e.bindings.active)} control="Y" /></div>}
  </section>;
}

interface Cosa { id: string; nombre: string; texto: string; que: string }
/** Todo lo que traes, pieza por pieza, y cómo va el atraco. */
export default function Llevo() {
  const { e, a, mando, amplio } = useMenus(), [cual, setCual] = useState(0), [hoja, setHoja] = useState<'equipo' | 'atraco'>('equipo'), p = e.player, s = e.stats, r = e.run, nivel = nivelDeAlerta(e, sirenas(e.alert)), activo = p.activeItem ? ACTIVE_ITEMS[p.activeItem] : null;
  const cosas: Cosa[] = [...p.weapons.flatMap((w, i) => w ? [{ id: w.id, nombre: nombre(w.name), texto: cambioDe(w) ? `${cambioDe(w)!.nombre}: ${cambioDe(w)!.dice}` : frase(w.special || w.description), que: `${p.weapons[1] && i === p.activeWeapon ? 'En la mano' : 'Arma'}${e.gameMode === 'endless' ? '' : `, nivel ${nivelDe(w)} de ${NIVELES}`}` }] : []),
    ...(activo ? [{ id: activo.id, nombre: nombre(activo.name), texto: frase(activo.description), que: 'Tu objeto' }] : []),
    ...p.items.flatMap(id => ITEMS[id] ? [{ id, nombre: nombre(ITEMS[id].name), texto: `${frase(diceDe(e, id))}${conDeCerca(e, id) ? ` ${conDeCerca(e, id)}` : ''}`, que: 'Siempre contigo' }] : [])];
  const i = Math.min(cual, cosas.length - 1), x = cosas[i], pocas = cosas.length <= (amplio ? 15 : 10), sinFin = e.gameMode === 'endless', puros = enPuros(e), aspecto = aspectoDe(e), ver = (n: number) => { if (n !== i) { setCual(n); playUiMove(); } };
  const datos: [string, string][] = [...(conSirenas(e) ? [['Sirenas', `${sirenas(e.alert)} de 5`] as [string, string]] : []), ...(sinFin ? [] : [['Salas limpias', numero(s.roomsCleared)] as [string, string]]), ...(puros ? [] : [['Guardias', numero(s.enemiesDefeated)] as [string, string]]), ['Jefes', numero(r.bosses)],
    ['Daño hecho', numero(r.dmgDealt)], ['Daño recibido', (Math.round(r.dmgTaken * 10) / 10).toLocaleString('es-MX')], ['Migajas', numero(Math.floor(p.crumbs))], ['Tiempo', tiempo(r.time)], ...(puros ? [['Sin un rasguño', cuenta(e.endless.perfectRounds, 'pelea', 'peleas')]] as [string, string][] : sinFin ? [['Alerta', numero(e.endless.alert)], ['Presión', `${numero(e.endless.pressure)}%`]] as [string, string][] : [])];
  return <Pantalla clase="llevo" acento="#ffc23a" titulo="Lo que llevo" nota={dondeVas(e)}
    escenario={hoja === 'equipo' && x ? <Escenario fondo={<Foro tono="pausa" color="#ffc23a" alto={amplio ? .5 : .42} clave={x.id}><Icono key={i} id={x.id} ancho={amplio ? 176 : 96} /></Foro>}>
      <div className="mn-letrero" key={i}><small>{x.que}</small><b>{x.nombre}</b><p>{x.texto}</p><Combina l={yaCombina(e, x.id)} ya ancho={amplio ? 30 : 25} /></div></Escenario>
      : <Escenario fondo={sinFin ? <Telon pinta={(q, w, h, t) => puros ? pintaFila(q, w, h, t, { nivel: 2, aspecto, tapa: amplio ? 46 : 52 }) : pintaCerco(q, w, h, t, { nivel: 2, aspecto })} /> : <Banco corto nivel={Math.max(1, sirenas(e.alert))} aspecto={aspecto} piso={e.map.floorIndex} clave={`${e.map.floorIndex}|${aspecto}`} />}>
        {conSirenas(e) ? <div className="mn-letrero"><b>{nivel.nombre}</b><p>{nivel.cambia}</p></div> : sinFin && <div className="mn-letrero"><b>{dondeVas(e)}</b><p>{puros ? mercadoEn(e) : presion(e)}</p></div>}</Escenario>}>
    <Pestanas nombre="Lo que llevo" activa={hoja} lista={[{ id: 'equipo', nombre: 'Tu equipo', icono: 'llevo' }, { id: 'atraco', nombre: puros ? 'La pelea' : 'El atraco', icono: puros ? 'jefes' : 'banda' }]} alCambiar={h => { playUiMove(); setHoja(h); a.avisar(''); }} />
    {hoja === 'equipo' ? <div className="mn-vitrina mn-desliza" data-desliza data-pocas={pocas || undefined}>{cosas.map((c, n) => <button key={n} type="button" className="mn-pieza" data-id={'cosa-' + n} data-principal={n === i ? '' : undefined} aria-pressed={n === i} aria-label={`${c.nombre}. ${c.que}`}
      onFocus={() => { if (mando.teclas) ver(n); }} onClick={() => ver(n)}><Icono id={c.id} ancho={amplio ? pocas ? 92 : 76 : pocas ? 62 : 50} /></button>)}</div>
      : <><dl className="mn-resumen">{datos.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>
        {e.nivel > 0 && e.gameMode === 'heist' && <p className="mn-siguen"><b>{nombreNivel(e.nivel)}:</b> {todas(e.nivel)}.</p>}</>}
  </Pantalla>;
}
