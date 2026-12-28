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
import { Boton, Cabeza, Llave } from '../piezas';
import { dondeVas } from './Llevo';

const SALA: Record<RoomType, string> = {
  [RoomType.START]: 'Entrada', [RoomType.COMBAT]: '', [RoomType.ITEM]: 'Objeto', [RoomType.TREASURE]: 'Tesoro', [RoomType.SHOP]: 'Tienda',
  [RoomType.GUN_VAN]: 'Camioneta', [RoomType.MINIBOSS]: 'Minijefe', [RoomType.SUBBOSS]: 'Subjefe', [RoomType.BOSS]: 'Jefe', [RoomType.CHOICE]: 'Premio',
  [RoomType.EVENT]: 'Especial', [RoomType.CHALLENGE]: 'Desafío', [RoomType.SECRET]: 'Secreta',
};
const corto = (e: GameEngine, id: string, r: MapRoom) => e.contents.get(id)?.stairs ? 'Escaleras' : r.type === RoomType.EVENT && r.template === 'cafe' ? 'Café' : r.preso ? 'Celda' : SALA[r.type];
const largo = (e: GameEngine, id: string, r: MapRoom) => corto(e, id, r) || 'Sala de guardias';

function estado(e: GameEngine, id: string, r: MapRoom, pasos: number) {
  const cuesta = specialRoomKeyCost(r);
  const que = cuesta > 0 && !r.keyUnlocked ? `Está cerrada. Necesitas ${cuenta(cuesta, 'llave', 'llaves')}.` : !r.visited ? 'Sin visitar.' : roomStatus(e, id).replace(' · ', '. ') + '.';
  const donde = id === e.currentKey ? 'Estás aquí.' : pasos > 0 ? `Está a ${cuenta(pasos, 'sala', 'salas')} de aquí.` : 'Todavía no conoces el camino.';
  return `${que} ${donde}`;
}

/** Plano del piso. Solo orienta: no transporta ni descubre salas. */
export default function Mapa() {
  const { e, a, amplio, ancho, alto, mando, entrada, u } = useMenus(), area = useRef<HTMLDivElement>(null);
  const cuartos = [...visibleRoomKeys(e)].map(id => ({ id, r: e.map.rooms.get(id)! })).filter(c => c.r);
  const xs = cuartos.map(c => c.r.gx), ys = cuartos.map(c => c.r.gy), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const cols = Math.max(...xs) - x0 + 1, filas = Math.max(...ys) - y0 + 1;
  const W = Math.min(ancho, amplio ? 1280 : 920) - (amplio ? 474 : 312), ayuda = amplio || filas < 6;
  const H = Math.min(alto, amplio ? 800 : 500) - (amplio ? 190 : 50 + Math.max(44, 44 / u) + (ayuda ? 32 : 0));
  // Cada celda es el botón completo, así que aunque el piso sea grande se puede tocar.
  const cw = Math.max(amplio ? 96 : 62, Math.min(amplio ? 150 : 104, W / cols)), ch = Math.max(46, amplio ? 0 : 44 / u, Math.min(amplio ? 124 : 92, H / filas));
  const elegido = cuartos.some(c => c.id === e.mapView.selected) ? e.mapView.selected : e.currentKey, sala = e.map.rooms.get(elegido)!;
  const camino = knownPath(e, elegido), tramos = useMemo(() => new Set(camino.slice(1).map((id, i) => [id, camino[i]].sort().join('|'))), [camino.join()]);
  const jefe = cuartos.find(c => c.r.type === RoomType.BOSS), limpias = cuartos.filter(c => c.r.visited && c.r.cleared).length, gps = getBuild(e.player).gps;
  useEffect(() => { area.current?.querySelector('[data-aqui]')?.scrollIntoView({ block: 'center', inline: 'center' }); }, []);
  const caminos = cuartos.flatMap(({ id, r }) => r.doors.map(d => { const v = DIR_VECTORS[d], otra = key(r.gx + v.x, r.gy + v.y); return { id, otra, r, v }; }))
    .filter(l => cuartos.some(c => c.id === l.otra) && (l.v.x + l.v.y > 0 || !e.map.rooms.get(l.otra)!.doors.some(d => key(e.map.rooms.get(l.otra)!.gx + DIR_VECTORS[d].x, e.map.rooms.get(l.otra)!.gy + DIR_VECTORS[d].y) === l.id)));
  const letra = Math.min(amplio ? 26 : 19, (cw - (amplio ? 24 : 14)) / 3.4);
  return <div className="mn-capa mn-mapa mn-plano" data-capa tabIndex={-1}><div className="mn-marco">
    <Cabeza titulo={dondeVas(e)} volver={e.mapView.returnState === GameState.PAUSED ? 'Volver' : 'Seguir'} />
    <div className="mn-mapa-cuerpo">
      <div className="mn-mapa-area mn-desliza" data-desliza ref={area}><div className="mn-mapa-salas" style={{ width: cols * cw, height: filas * ch }}>
        {caminos.map(({ id, otra, r, v }) => <i key={id + '|' + otra} data-camino={tramos.has([id, otra].sort().join('|')) || undefined}
          style={{ left: (r.gx - x0 + .5 + Math.min(0, v.x)) * cw - 3, top: (r.gy - y0 + .5 + Math.min(0, v.y)) * ch - 3, width: Math.abs(v.x) * cw + 6, height: Math.abs(v.y) * ch + 6 }} />)}
        {cuartos.map(({ id, r }) => <button key={id} type="button" data-id={'sala-' + id} data-principal={id === e.currentKey ? '' : undefined} data-aqui={id === e.currentKey || undefined}
          data-visitada={r.visited || undefined} aria-pressed={id === elegido} aria-label={`${id === e.currentKey ? 'Tu sala: ' : ''}${largo(e, id, r)}. ${r.visited ? '' : 'Sin visitar.'}`}
          style={{ left: (r.gx - x0) * cw, top: (r.gy - y0) * ch, width: cw, height: ch, fontSize: Math.min(letra, (cw - (amplio ? 16 : 12)) / (.48 * Math.max(1, corto(e, id, r).length))) }}
          onClick={() => a.verSala(id)} onPointerEnter={ev => { if (ev.pointerType === 'mouse') a.verSala(id); }} onFocus={() => { if (mando.teclas) a.verSala(id); }}>
          <span>{id === e.currentKey ? <Pollito aspecto={aspectoDe(e)} ancho={Math.min(ch * .72, amplio ? 74 : 56)} /> : specialRoomLocked(r) && !corto(e, id, r) ? <Llave ancho={26} /> : corto(e, id, r)}
            {id !== e.currentKey && specialRoomLocked(r) && <em><Llave ancho={amplio ? 24 : 18} /></em>}</span>
        </button>)}
      </div></div>
      <aside className="mn-papel">
        <h2>{largo(e, elegido, sala)}</h2>
        <p aria-live="polite">{estado(e, elegido, sala, camino.length - 1)}</p>
        <ul>
          <li><Llave ancho={amplio ? 30 : 24} />{cuenta(e.player.bankKeys, 'llave', 'llaves')}</li>
          <li>{cuenta(limpias, 'sala limpia', 'salas limpias')}</li>
          <li>{!jefe ? 'Aún no encuentras al jefe' : jefe.r.cleared ? 'Ya le ganaste al jefe' : 'Ya sabes dónde está el jefe'}</li>
        </ul>
        {gps > 0 && <div className="mn-mapa-gps" role="group" aria-label="Buscar en el mapa">{([['shop', 'Tienda'], ['boss', 'Jefe'], ['stairs', 'Escaleras']] as const).map(([t, texto]) =>
          <Boton key={t} id={'gps-' + t} aria-pressed={e.mapView.gpsTarget === t} onClick={() => a.irAlAcceso(t)}>{texto}</Boton>)}</div>}
      </aside>
    </div>
    {ayuda && <p className="mn-mapa-ayuda">{entrada === 'dedos' ? 'Toca una sala para ver qué hay.' : 'Elige una sala para ver qué hay.'} La línea amarilla es el camino.</p>}
  </div></div>;
}
