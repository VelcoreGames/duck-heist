import { sueltaArma } from '../atraco/armas';
import { GameState, RoomType, DIR_VECTORS, OPPOSITE } from './constants';
import { key, type MapRoom } from './mapgen';
import { getBuild } from './itemRules';
import { playUiOpen, playUiBack } from './audio';
import type { GameEngine } from './types';
import { seededRandom } from './random';
import { completeTutorial } from './tutorial';
import { specialRoomKeyCost } from './keyAccess';
import { enTarjeta } from '../taller/taller';

export const ROOM_STYLE:Record<RoomType,{label:string;color:string;symbol:string}> = {
  [RoomType.START]:{label:'ENTRADA',color:'#63accc',symbol:'start'},
  [RoomType.COMBAT]:{label:'SALA NORMAL',color:'#8b9ca5',symbol:'normal'},
  [RoomType.ITEM]:{label:'SALA DE OBJETOS',color:'#eac56d',symbol:'item'},
  [RoomType.TREASURE]:{label:'SALA DEL TESORO',color:'#eac56d',symbol:'item'},
  [RoomType.SHOP]:{label:'TIENDA',color:'#71c799',symbol:'shop'},
  [RoomType.GUN_VAN]:{label:'CAMIONETA',color:'#e79a45',symbol:'van'},
  [RoomType.MINIBOSS]:{label:'MINIJEFE',color:'#e7a85f',symbol:'mini'},
  [RoomType.SUBBOSS]:{label:'SUBJEFE',color:'#db7f6f',symbol:'subboss'},
  [RoomType.BOSS]:{label:'JEFE DE PISO',color:'#c64b5d',symbol:'boss'},
  [RoomType.CHOICE]:{label:'RECOMPENSA',color:'#b39be0',symbol:'reward'},
  [RoomType.EVENT]:{label:'SALA ESPECIAL',color:'#b39be0',symbol:'event'},
  [RoomType.CHALLENGE]:{label:'DESAFÍO',color:'#c692a5',symbol:'challenge'},
  [RoomType.SECRET]:{label:'SALA SECRETA',color:'#af9cda',symbol:'secret'},
};

/** Read-only visibility: opening either map never discovers or generates rooms. */
export function visibleRoomKeys(e:GameEngine):Set<string> {
  const visible=new Set<string>();
  const revealFloor=getBuild(e.player).map>0;
  for(const [id,room] of e.map.rooms) {
    if(room.type===RoomType.SECRET) {
      if(room.visited || room.revealed || room.pista) visible.add(id);
      continue;
    }
    if(room.visited || room.revealed || revealFloor) visible.add(id);
    if(room.visited) for(const d of room.doors) {
      const v=DIR_VECTORS[d],next=key(room.gx+v.x,room.gy+v.y),r=e.map.rooms.get(next);
      if(r && (r.type!==RoomType.SECRET || r.revealed || r.visited)) visible.add(next);
    }
  }
  visible.add(e.currentKey);
  return visible;
}

export function knownPath(e:GameEngine,destination:string):string[] {
  const visible=visibleRoomKeys(e);
  if(!visible.has(destination)) return [];
  const previous=new Map<string,string|null>([[e.currentKey,null]]),queue=[e.currentKey];
  for(let i=0;i<queue.length;i++) {
    const id=queue[i],r=e.map.rooms.get(id);
    if(id===destination) break;
    if(!r) continue;
    for(const d of r.doors) {
      const v=DIR_VECTORS[d],next=key(r.gx+v.x,r.gy+v.y),other=e.map.rooms.get(next);
      if(!visible.has(next)||previous.has(next)||!other?.doors.includes(OPPOSITE[d])) continue;
      previous.set(next,id);queue.push(next);
    }
  }
  if(!previous.has(destination)) return [];
  const path:string[]=[];
  for(let at:string|null=destination;at!==null;at=previous.get(at) ?? null) path.unshift(at);
  return path;
}

export function openFloorMap(e:GameEngine) {
  if(enTarjeta(e) || ![GameState.PLAYING,GameState.PAUSED,GameState.FLOOR_INTRO,GameState.BOSS_INTRO].includes(e.state)) return false;
  e.mapView.returnState=e.state;e.mapView.selected=e.currentKey;e.mapView.frame=0;e.mapView.gpsTarget=null;
  e.state=GameState.MAP;e.keys={};e.mouseDown=false;sueltaArma(e);e.pad.shoot=false;e.pad.moveX=0;e.pad.moveY=0;playUiOpen();e.onStateChange?.(e.state);
  completeTutorial(e,'map');
  return true;
}
export function closeFloorMap(e:GameEngine) {
  if(e.state!==GameState.MAP) return false;
  e.state=e.mapView.returnState;e.keys={};e.mouseDown=false;e.pad.shoot=false;e.pad.moveX=0;e.pad.moveY=0;
  playUiBack();e.onStateChange?.(e.state);return true;
}
export function toggleFloorMap(e:GameEngine) {return e.state===GameState.MAP?closeFloorMap(e):openFloorMap(e);}
export function focusMapDestination(e:GameEngine,type:'shop'|'boss'|'stairs') {
  const visible=visibleRoomKeys(e);
  const destinations=[...visible].filter(id=>{
    const r=e.map.rooms.get(id)!;
    return type==='shop'?(r.type===RoomType.SHOP||r.type===RoomType.GUN_VAN):type==='boss'?r.type===RoomType.BOSS:!!e.contents.get(id)?.stairs;
  }).map(id=>({id,path:knownPath(e,id)})).filter(v=>v.path.length);
  destinations.sort((a,b)=>a.path.length-b.path.length);
  if(destinations[0]) {e.mapView.selected=destinations[0].id;e.mapView.gpsTarget=type;}
}

/** Explicit discovery hooks. None of these expose an undiscovered secret. */
export function applyMapItemEffects(e:GameEngine,newFloor=false) {
  const b=getBuild(e.player),rooms=e.map.rooms;
  const reveal=(id:string)=>{const r=rooms.get(id);if(r&&r.type!==RoomType.SECRET)r.revealed=true;};
  if(b.blueprint) {
    const connected=new Set<string>();
    for(const r of rooms.values()) if(r.visited) for(const d of r.doors){const v=DIR_VECTORS[d];connected.add(key(r.gx+v.x,r.gy+v.y));}
    for(const id of connected) {
      reveal(id);const r=rooms.get(id);if(!r||r.type===RoomType.SECRET)continue;
      for(const d of r.doors){const v=DIR_VECTORS[d];reveal(key(r.gx+v.x,r.gy+v.y));}
    }
  }
  if(b.shopReveal) for(const [id,r]of rooms) if(r.type===RoomType.SHOP||r.type===RoomType.GUN_VAN) reveal(id);
  if(b.guardLenses||b.gps) reveal(e.map.bossKey);
  if(b.secreto) for(const r of rooms.values()) if(r.type===RoomType.SECRET) r.pista=true;
  if(b.stainedMap && e.stainedFloor!==e.map.floorIndex) {
    const candidates=[...rooms.entries()].filter(([,r])=>![RoomType.START,RoomType.COMBAT,RoomType.SECRET].includes(r.type)&&!r.visited&&!r.revealed);
    if(candidates.length) {
      const rand=seededRandom(`${e.run.seed}:${e.map.floorIndex}:stain`);reveal(candidates[Math.floor(rand()*candidates.length)][0]);
    }
    e.stainedFloor=e.map.floorIndex;
  }
  if(newFloor) {e.mapView.selected=e.map.startKey;e.mapView.gpsTarget=null;}
}

export function roomStatus(e:GameEngine,id:string):string {
  const r=e.map.rooms.get(id),c=e.contents.get(id);
  if(!r)return '';
  const access=specialRoomKeyCost(r);
  if(access>0&&!r.keyUnlocked)return `Cerrada · Requiere ${access} ${access===1?'llave':'llaves'}`;
  if(!r.visited)return r.type===RoomType.SECRET&&!r.revealed?'Detrás de una pared · Dispárale':'Descubierta · Sin visitar';
  if(r.type===RoomType.BOSS||r.type===RoomType.SUBBOSS||r.type===RoomType.MINIBOSS) return r.cleared?(c?.stairs?'Derrotado · Escaleras':'Derrotado'):'Pendiente';
  if(r.preso&&r.cleared) return c?.jaula?.abierta?'Jaula abierta':'Jaula cerrada';
  if(c?.stairs) return 'Escaleras disponibles';
  if(c?.shopItems) return c.shopItems.every(i=>i.sold)?'Agotada':c.shopItems.some(i=>i.sold)?'Visitada · Compra realizada':'Visitada · Abierta';
  if(c?.choices) return c.choiceTaken?'Recompensa recogida':'Elige una recompensa';
  if(c?.pedestal) return c.pedestal.taken?'Objeto recogido':'Objeto disponible';
  if(c?.chest) return c.chest.opened?'Tesoro recogido':'Cofre cerrado';
  if(c?.event) return c.event.used?'Evento completado':'Evento pendiente';
  return r.cleared?'Sala despejada':'En combate';
}

/** Identical glyphs and colors are used by the minimap and full blueprint. */
export function drawRoomSymbol(c:CanvasRenderingContext2D,room:MapRoom,x:number,y:number,size:number,stairs=false) {
  const style=ROOM_STYLE[room.type],u=size/12;
  c.save();c.translate(x-size/2,y-size/2);c.scale(u,u);c.fillStyle=room.type===RoomType.COMBAT&&room.cleared?'#596f7c':style.color;
  const rect=(x:number,y:number,w:number,h:number)=>c.fillRect(x,y,w,h);
  if(stairs) {for(let i=0;i<4;i++) rect(2+i*2,8-i*2,2,2);rect(1,10,10,1);}
  else switch(style.symbol) {
    case 'item': c.beginPath();c.moveTo(6,1);c.lineTo(11,6);c.lineTo(6,11);c.lineTo(1,6);c.closePath();c.strokeStyle=style.color;c.lineWidth=1.4;c.stroke();rect(5,4,2,4);break;
    case 'shop':rect(2,2,8,2);rect(2,3,2,3);rect(3,5,7,2);rect(8,6,2,3);rect(2,9,8,2);rect(5,0,2,12);break;
    case 'van':rect(1,4,10,5);rect(3,2,5,3);c.fillStyle='#111820';rect(4,3,3,2);c.fillStyle=style.color;rect(2,9,2,2);rect(8,9,2,2);break;
    case 'boss':rect(2,2,8,6);rect(4,8,5,3);c.fillStyle='#152630';rect(3,4,2,2);rect(7,4,2,2);rect(6,8,1,3);break;
    case 'mini':case 'challenge':rect(5,1,2,7);rect(5,10,2,2);break;
    case 'reward':case 'event':case 'secret':
      c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?2.5:5;c.lineTo(6+Math.cos(a)*r,6+Math.sin(a)*r);}c.closePath();c.fill();break;
    case 'start':rect(2,5,8,6);c.beginPath();c.moveTo(1,5);c.lineTo(6,1);c.lineTo(11,5);c.fill();break;
    default:rect(2,2,8,8);break;
  }
  if(room.cleared && room.visited && !stairs) {
    c.strokeStyle='#d3e2d2';c.lineWidth=1.2;c.beginPath();c.moveTo(7,10);c.lineTo(9,12);c.lineTo(13,7);c.stroke();
  }
  c.restore();
}