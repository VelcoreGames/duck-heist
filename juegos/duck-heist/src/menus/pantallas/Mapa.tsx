import { aspectoDe } from '../../banda/banda';
import { useEffect, useMemo, useRef } from 'react';
import { DIR_VECTORS, GameState, RoomType } from '../../game/constants';
import { knownPath, roomStatus, visibleRoomKeys } from '../../game/floorMap';
import { getBuild } from '../../game/itemRules';
import { specialRoomKeyCost, specialRoomLocked } from '../../game/keyAccess';
import { key, type MapRoom } from '../../game/mapgen';
import type { GameEngine } from '../../game/types';
import { useMenus } from '../contexto';
import { Pollito } from '../dibujos';
import { cuenta } from '../nombres';
import { Escenario, Telon } from '../escenario';
import { salon } from '../escenas/banco';
import { Signo } from '../iconos';
import { Boton, Llave, Pantalla } from '../piezas';
import { nivelMuebles, esTren } from '../../tren/tren';
import { esFurgon } from '../../tren/salida';
import { Medallita } from '../../retos/Piezas';
import { conRetos, cuentaReto, dichoReto } from '../../retos/retos';
import { Trozo } from '../../rosca/Piezas';
import { quedaRebanada } from '../../rosca/rosca';
import { dondeVas } from './Llevo';

const SALA: Record<RoomType, string> = {
  [RoomType.START]: 'Entrada', [RoomType.COMBAT]: '', [RoomType.ITEM]: 'Objeto', [RoomType.TREASURE]: 'Tesoro', [RoomType.SHOP]: 'Tienda',
  [RoomType.GUN_VAN]: 'Camioneta', [RoomType.MINIBOSS]: 'Minijefe', [RoomType.SUBBOSS]: 'Subjefe', [RoomType.BOSS]: 'Jefe', [RoomType.CHOICE]: 'Premio',
  [RoomType.EVENT]: 'Especial', [RoomType.CHALLENGE]: 'Desafío', [RoomType.SECRET]: 'Secreta',
};
const corto = (e: GameEngine, id: string, r: MapRoom) => esFurgon(r) ? 'Furgón' : e.contents.get(id)?.stairs ? esTren(e.map.floorIndex) ? 'Paso' : 'Escaleras' : r.type === RoomType.START && esTren(e.map.floorIndex) ? 'Cola' : r.type === RoomType.EVENT && r.template === 'cafe' ? 'Café' : r.preso ? 'Celda' : r.techo ? 'Techo' : SALA[r.type];
const largo = (e: GameEngine, id: string, r: MapRoom) => corto(e, id, r) || (esTren(e.map.floorIndex) ? 'Vagón de guardias' : 'Sala de guardias');

function estado(e: GameEngine, id: string, r: MapRoom, pasos: number) {
  const cuesta = specialRoomKeyCost(r);
  const que = cuesta > 0 && !r.keyUnlocked ? `Está cerrada. Necesitas ${cuenta(cuesta, 'llave', 'llaves')}.` : !r.visited ? 'Sin visitar.' : roomStatus(e, id).replace(' · ', '. ') + '.';
  const donde = id === e.currentKey ? 'Estás aquí.' : pasos > 0 ? `Está a ${esTren(e.map.floorIndex) ? cuenta(pasos, 'vagón', 'vagones') : cuenta(pasos, 'sala', 'salas')} de aquí.` : 'Todavía no conoces el camino.';
  return `${que}${e.contents.get(id)?.taller ? ' Ahí está el taller.' : ''}${quedaRebanada(e, id) ? ' Huele a rosca.' : ''} ${donde}`;
}

/** Plano del piso. Solo orienta: no transporta ni descubre salas. */
export default function Mapa() {
  const { e, a, amplio, ancho, alto, mando, u } = useMenus(), area = useRef<HTMLDivElement>(null);
  const cuartos = [...visibleRoomKeys(e)].map(id => ({ id, r: e.map.rooms.get(id)! })).filter(c => c.r);
  const xs = cuartos.map(c => c.r.gx), ys = cuartos.map(c => c.r.gy), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const cols = Math.max(...xs) - x0 + 1, filas = Math.max(...ys) - y0 + 1;
  const tren = esTren(e.map.floorIndex), lado = amplio ? 400 : 270, W = ancho - lado - (amplio ? 74 : 38), H = alto - (amplio ? 104 + 90 : 56 + 30) - (amplio ? 36 : 0);
  // Cada celda es el botón completo, así que aunque el piso sea grande se puede tocar.
  const cw = Math.max(tren ? amplio ? 78 : 56 : amplio ? 96 : 62, Math.min(amplio ? 168 : 110, W / cols)), ch = Math.max(46, amplio ? 0 : 44 / u, Math.min(amplio ? 132 : 92, H / filas, tren ? cw : Infinity));
  const elegido = cuartos.some(c => c.id === e.mapView.selected) ? e.mapView.selected : e.currentKey, sala = e.map.rooms.get(elegido)!;
  const camino = knownPath(e, elegido), tramos = useMemo(() => new Set(camino.slice(1).map((id, i) => [id, camino[i]].sort().join('|'))), [camino.join()]);
  const jefe = cuartos.find(c => c.r.type === RoomType.BOSS), limpias = cuartos.filter(c => c.r.visited && c.r.cleared).length, gps = getBuild(e.player).gps, reto = conRetos(e) && e.run.reto?.piso === e.map.floorIndex ? e.run.reto : null;
  useEffect(() => { area.current?.querySelector('[data-aqui]')?.scrollIntoView({ block: 'center', inline: 'center' }); }, []);
  const caminos = cuartos.flatMap(({ id, r }) => r.doors.map(d => { const v = DIR_VECTORS[d], otra = key(r.gx + v.x, r.gy + v.y); return { id, otra, r, v }; }))
    .filter(l => cuartos.some(c => c.id === l.otra) && (l.v.x + l.v.y > 0 || !e.map.rooms.get(l.otra)!.doors.some(d => key(e.map.rooms.get(l.otra)!.gx + DIR_VECTORS[d].x, e.map.rooms.get(l.otra)!.gy + DIR_VECTORS[d].y) === l.id)));
  const letra = Math.min(amplio ? 26 : 19, (cw - (amplio ? 24 : 14)) / 3.4);
  const TIPO: Partial<Record<RoomType, string>> = { [RoomType.SHOP]: '#ffc23a', [RoomType.GUN_VAN]: '#ffc23a', [RoomType.ITEM]: '#d3a1ff', [RoomType.TREASURE]: '#d3a1ff', [RoomType.CHOICE]: '#d3a1ff', [RoomType.BOSS]: '#ff8f8f', [RoomType.MINIBOSS]: '#ff8f8f', [RoomType.SUBBOSS]: '#ff8f8f', [RoomType.EVENT]: '#9df07a', [RoomType.START]: '#7ec4ff' };
  return <Pantalla clase="mapa" acento="#3fd6c2" titulo={dondeVas(e)} volver={e.mapView.returnState === GameState.PAUSED ? 'Volver' : 'Seguir'}
    escenario={<Escenario fondo={<Telon clave={`${e.map.floorIndex}|${elegido}`} pinta={(q, w, h) => { salon(q, w, h, nivelMuebles(e.map.floorIndex)); if (elegido === e.currentKey) return; q.fillStyle = `rgba(18,10,26,${sala.visited ? .2 : .55})`; q.fillRect(0, 0, w, h) }} />}>
      <div className="mn-letrero mn-mapa-ficha" aria-live="polite" key={elegido}><b>{largo(e, elegido, sala)}</b><p>{estado(e, elegido, sala, camino.length - 1)}</p></div>
      <ul className="mn-mapa-datos">
        <li><Llave ancho={amplio ? 30 : 22} />{cuenta(e.player.bankKeys, 'llave', 'llaves')}</li>
        <li><Signo de="bien" ancho={amplio ? 26 : 18} color="#9df07a" />{tren ? cuenta(limpias, 'vagón limpio', 'vagones limpios') : cuenta(limpias, 'sala limpia', 'salas limpias')}</li>
        <li><Signo de="mapa" ancho={amplio ? 26 : 18} color="#ff8f8f" />{e.fuga ? esTren(e.map.floorIndex) ? 'El enganche está en el furgón' : 'La calle está hasta abajo' : !jefe ? 'Falta hallar al jefe' : jefe.r.cleared ? 'Le ganaste al jefe' : 'Encontraste al jefe'}</li>
        {reto && <li><Medallita ancho={amplio ? 26 : 18} estado={reto.estado} /><span>{reto.estado === 'va' ? <>{dichoReto(reto)}{cuentaReto(reto) && <b>{cuentaReto(reto)}</b>}</> : reto.estado === 'ya' ? 'Reto cumplido' : 'Reto perdido'}</span></li>}
      </ul>
      {gps > 0 && <div className="mn-mapa-gps" role="group" aria-label="Buscar en el mapa">{([['shop', 'Tienda'], ['boss', 'Jefe'], ['stairs', tren ? 'Paso' : 'Escaleras']] as const).map(([t, texto]) =>
        <Boton key={t} id={'gps-' + t} aria-pressed={e.mapView.gpsTarget === t} onClick={() => a.irAlAcceso(t)}>{texto}</Boton>)}</div>}
    </Escenario>}>
    <div className="mn-mapa-area mn-desliza" data-desliza ref={area}><div className="mn-mapa-salas" data-tren={tren || undefined} style={{ width: cols * cw, height: filas * ch }}>
      {caminos.map(({ id, otra, r, v }) => <i key={id + '|' + otra} data-camino={tramos.has([id, otra].sort().join('|')) || undefined}
        style={{ left: (r.gx - x0 + .5 + Math.min(0, v.x)) * cw - 4, top: (r.gy - y0 + .5 + Math.min(0, v.y)) * ch - 4, width: Math.abs(v.x) * cw + 8, height: Math.abs(v.y) * ch + 8 }} />)}
      {cuartos.map(({ id, r }) => <button key={id} type="button" data-id={'sala-' + id} data-principal={id === e.currentKey ? '' : undefined} data-aqui={id === e.currentKey || undefined}
        data-visitada={r.visited || undefined} data-vagon={tren && !r.gy || undefined} aria-pressed={id === elegido} aria-label={`${id === e.currentKey ? 'Tu sala: ' : ''}${largo(e, id, r)}. ${r.visited ? '' : 'Sin visitar.'}`}
        style={{ left: (r.gx - x0) * cw, top: (r.gy - y0) * ch, width: cw, height: ch, fontSize: Math.min(letra, (cw - (amplio ? 24 : 16)) / (.48 * Math.max(1, corto(e, id, r).length))), ['--k' as string]: TIPO[r.type] }}
        onClick={() => a.verSala(id)} onPointerEnter={ev => { if (ev.pointerType === 'mouse') a.verSala(id); }} onFocus={() => { if (mando.teclas) a.verSala(id); }}>
        <span>{id === e.currentKey ? <Pollito aspecto={aspectoDe(e)} ancho={Math.min(ch * .72, amplio ? 78 : 56)} vida /> : specialRoomLocked(r) && !corto(e, id, r) ? <Llave ancho={26} /> : corto(e, id, r)}</span>
        {id !== e.currentKey && specialRoomLocked(r) && !!corto(e, id, r) && <em><Llave ancho={amplio ? 24 : 18} /></em>}
        {quedaRebanada(e, id) && <em><Trozo ancho={amplio ? 26 : 19} /></em>}
      </button>)}
    </div></div>
    {amplio && <p className="mn-mapa-ayuda">{tren ? 'Elige un vagón para ver qué hay. La máquina va a la derecha.' : 'Elige una sala para ver qué hay. La línea amarilla es el camino.'}</p>}
  </Pantalla>;
}
