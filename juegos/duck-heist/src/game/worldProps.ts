import { cuerpoJaula } from '../banda/celda';
import { CANVAS_HEIGHT, CANVAS_WIDTH, RoomType, OBSTACLES, OBSTACLES_PER_FLOOR } from './constants';
import type { RoomContent } from './types';
import { CAJAS_MUEBLES } from './cajasMuebles';

export type WorldPropKind =
  | 'jaula' | 'caldera' | 'chest' | 'pedestal' | 'choice' | 'event'
  | 'shop_stand' | 'gun_van' | 'cafe_counter' | 'tendero' | 'soborno' | 'taller' | 'olla';

export interface WorldRect {
  x:number;
  y:number;
  w:number;
  h:number;
  kind:WorldPropKind;
}

export interface ObstacleRect {
  x:number;
  y:number;
  w:number;
  h:number;
}

export type ObstacleMaterial='light'|'wood'|'metal'|'reinforced'|'structural';
export interface ObstacleDurability {
  hp:number;
  material:ObstacleMaterial;
  debris:string;
}

interface ObstacleFamilyPhysics {
  hp:number;
  material:ObstacleMaterial;
  debris:string;
  /** Cuerpo visual usado por proyectiles/explosiones. */
  projectile:{x:number;y:number;w:number;h:number};
}

/**
 * Las 20 siluetas físicas se reutilizan por piso, pero cada ID es un objeto
 * distinto. El tier del piso controla inversión, resistencia y acabado.
 */
export const OBSTACLE_FAMILY_PHYSICS:ReadonlyArray<ObstacleFamilyPhysics>=[
  {hp:18,material:'metal',      debris:'#5f7076', projectile:{x:3,y:4,w:26,h:26}}, // 0 terminal / ATM
  {hp:10,material:'light',      debris:'#b48d3e', projectile:{x:3,y:8,w:26,h:22}}, // 1 queue gate
  {hp:22,material:'metal',      debris:'#6f7d80', projectile:{x:3,y:4,w:26,h:26}}, // 2 carousel / display
  {hp:9, material:'light',      debris:'#53686d', projectile:{x:5,y:12,w:22,h:18}}, // 3 tote / coffer
  {hp:30,material:'reinforced', debris:'#69767a', projectile:{x:1,y:11,w:30,h:19}}, // 4 crate / chest
  {hp:50,material:'structural', debris:'#a1abad', projectile:{x:6,y:0,w:20,h:31}}, // 5 column / support
  {hp:26,material:'reinforced', debris:'#64747b', projectile:{x:5,y:7,w:22,h:23}}, // 6 access station
  {hp:12,material:'light',      debris:'#56676e', projectile:{x:5,y:7,w:22,h:22}}, // 7 alarm unit
  {hp:34,material:'reinforced', debris:'#77817f', projectile:{x:3,y:1,w:26,h:29}}, // 8 drawer stack
  {hp:11,material:'light',      debris:'#4d5b60', projectile:{x:4,y:11,w:24,h:19}}, // 9 hard case
  {hp:14,material:'metal',      debris:'#657277', projectile:{x:4,y:10,w:24,h:20}}, // 10 counter / lab
  {hp:25,material:'metal',      debris:'#657479', projectile:{x:4,y:4,w:27,h:26}}, // 11 cart / trolley
  {hp:32,material:'reinforced', debris:'#717c80', projectile:{x:3,y:0,w:26,h:30}}, // 12 locker / safe
  {hp:46,material:'structural', debris:'#8a9697', projectile:{x:2,y:6,w:28,h:24}}, // 13 cage
  {hp:17,material:'metal',      debris:'#728085', projectile:{x:4,y:3,w:24,h:27}}, // 14 printer / press
  {hp:8, material:'light',      debris:'#5c666a', projectile:{x:5,y:7,w:22,h:24}}, // 15 chair
  {hp:10,material:'light',      debris:'#617057', projectile:{x:3,y:0,w:26,h:30}}, // 16 planter
  {hp:13,material:'light',      debris:'#7d969d', projectile:{x:6,y:0,w:20,h:30}}, // 17 water station
  {hp:27,material:'metal',      debris:'#566d76', projectile:{x:2,y:4,w:28,h:26}}, // 18 surveillance console
  {hp:38,material:'reinforced', debris:'#59666d', projectile:{x:5,y:0,w:22,h:30}}, // 19 server / data vault
];

// Después de los seis pisos van los tramos del tren, que aguantan y valen como los pisos 2, 3, 5 y 6 del banco, y al final los techos.
const floorHpBonus=[0,2,4,6,8,10,2,4,8,10,4] as const;
const floorValueBase=[120,650,2400,9000,32000,120000,650,2400,32000,120000,2400] as const;
const familyValueFactor=[
  1.5,.55,1.1,.75,1.7,2.4,2.0,1.0,1.8,.9,
  1.4,1.55,2.1,2.8,1.35,.8,1.0,1.25,2.25,2.65,
] as const;

export const obstacleFloorTier=(kind:number)=>Math.max(0,Math.min(floorHpBonus.length-1,Math.floor(kind/OBSTACLES_PER_FLOOR)));
export const obstacleFamilyIndex=(kind:number)=>((kind%OBSTACLES_PER_FLOOR)+OBSTACLES_PER_FLOOR)%OBSTACLES_PER_FLOOR;
export const obstacleValue=(kind:number)=>{
  const tier=obstacleFloorTier(kind),family=obstacleFamilyIndex(kind);
  return Math.round(floorValueBase[tier]*familyValueFactor[family]);
};

const dureza=(kind:number):ObstacleDurability=>{
  const family=OBSTACLE_FAMILY_PHYSICS[obstacleFamilyIndex(kind)];
  const tier=obstacleFloorTier(kind);
  return {
    hp:Math.max(6,Math.min(63,family.hp+floorHpBonus[tier])),
    material:(tier===4||tier===5)&&family.material==='light'?'metal':family.material,
    debris:family.debris,
  };
};
export const OBSTACLE_DURABILITY:ReadonlyArray<ObstacleDurability>=OBSTACLES.map((_,kind)=>dureza(kind));
const DURABLES=Array.from({length:floorHpBonus.length*OBSTACLES_PER_FLOOR},(_,kind)=>dureza(kind));

/** Lo que aguanta un mueble: nunca más de nueve tiros de la pistola con la que se empieza. */
export const obstacleMaxHp=(kind:number)=>Math.round((DURABLES[kind]?.hp??18)*.72);
export const obstacleMaterial=(kind:number)=>DURABLES[kind]?.material??'metal';
/** A qué suena al romperse: lo de vidrio, a vidrio; lo demás, a su material. */
export const obstacleSound=(kind:number)=>/display|screen|crystal|glass|masterpiece|painting|media_wall|diamond_(pile|mound|fountain)/.test(OBSTACLES[kind]??'')?'glass':obstacleMaterial(kind);
export const obstacleDebrisColor=(kind:number)=>DURABLES[kind]?.debris??'#7a8588';

/**
 * El cuerpo del mueble, medido de su dibujo: lo que se ve es lo que detiene las balas.
 * Los que ya no salen en el juego usan el de su familia.
 */
export function obstacleProjectileHitbox(kind:number,x:number,y:number):ObstacleRect {
  const q=CAJAS_MUEBLES[kind],h=q?{x:q[0],y:q[1],w:q[2],h:q[3]}:OBSTACLE_FAMILY_PHYSICS[obstacleFamilyIndex(kind)]?.projectile??{x:5,y:10,w:22,h:19};
  return {x:x+h.x,y:y+h.y,w:h.w,h:h.h};
}

/**
 * Lo que choca al caminar: el mismo cuerpo, sin la orilla negra y con dos píxeles libres arriba,
 * para que quien pasa por detrás asome los pies tras el mueble y nunca se suba en él.
 */
export function obstacleHitbox(kind:number,x:number,y:number):ObstacleRect {
  const q=obstacleProjectileHitbox(kind,x,y);
  return {x:q.x+1,y:q.y+2,w:q.w-2,h:q.h-3};
}

/** Quien tiene los pies aquí está detrás del mueble: la orilla de arriba se pinta encima de él. */
export function obstacleCoverRect(kind:number,x:number,y:number):ObstacleRect {
  const hit=obstacleHitbox(kind,x,y);
  return {x:hit.x,y:hit.y-8,w:hit.w,h:13};
}

/** Lo que choca de un objeto que no es mueble: lo que se ve de él, con la misma regla de la orilla. Medidas desde su propio punto. */
const cuerpo=(x:number,y:number,izq:number,arriba:number,der:number,abajo:number):ObstacleRect=>({x:x+izq+1,y:y+arriba+2,w:der-izq-2,h:abajo-arriba-3});

/** Pedestal: toda la columna. Lo que flota encima no choca. */
export const PEDESTAL_INTERACT_RADIUS=42;
export const pedestalHitbox=(ped:{x:number;y:number}):ObstacleRect=>cuerpo(ped.x,ped.y,0,13,24,42);
/** Desde el centro de la base se alcanza por cualquier lado estando fuera de ella. */
export const pedestalInteractPoint=(ped:{x:number;y:number})=>({x:ped.x+12,y:ped.y+18});
/** Lo mismo para la mesa de un suceso y para las mesitas de la tienda, el café y la camioneta. */
export const ALCANCE_EVENTO=42,ALCANCE_PUESTO=34;
export const puntoEvento=(ev:{x:number;y:number})=>({x:ev.x+8,y:ev.y+22});
export const puntoPuesto=(s:{x:number;y:number})=>({x:s.x,y:s.y+10});

/** Rectángulos sólidos de props especiales dibujados fuera del tilemap. */
export function specialSolidRects(roomType:RoomType,content:RoomContent):WorldRect[] {
  const out:WorldRect[]=[],pon=(kind:WorldPropKind,q:ObstacleRect)=>{out.push({...q,kind});},medio=CANVAS_WIDTH/2;
  if(content.chest)pon('chest',cuerpo(content.chest.x,content.chest.y,-3,-3,23,19));
  if(content.acto?.caldera)pon('caldera',content.acto.caldera);
  if(content.jaula)pon('jaula',cuerpoJaula(content.jaula));
  if(content.pedestal)pon('pedestal',pedestalHitbox(content.pedestal));
  for(const ped of content.choices ?? [])if(!ped.taken)pon('choice',pedestalHitbox(ped));
  if(content.event)pon('event',cuerpo(content.event.x,content.event.y,-4,16,20,45));
  // La olla de tamales, de las asas para adentro.
  if(content.olla)pon('olla',cuerpo(content.olla.x,content.olla.y,-19,-17,19,12));
  if(content.taller)pon('taller',cuerpo(content.taller.x,content.taller.y,-27,4,27,25));
  if(content.soborno)pon('soborno',cuerpo(content.soborno.x,content.soborno.y,-13,1,13,16));
  if(roomType===RoomType.GUN_VAN){pon('gun_van',cuerpo(medio,80,-97,0,81,80));pon('tendero',cuerpo(medio+88,134,-1,-2,19,19));}
  if(content.cafe)pon('cafe_counter',cuerpo(medio,78,-110,-6,110,68));
  else if(roomType===RoomType.SHOP&&content.shopItems)pon('tendero',cuerpo(medio-8,CANVAS_HEIGHT*.22,-1,-2,19,19));
  for(const it of content.shopItems ?? [])if(!it.sold)pon('shop_stand',cuerpo(it.x,it.y,-21,5,21,22));
  return out;
}

export function rectsOverlap(
  ax:number,ay:number,aw:number,ah:number,
  b:ObstacleRect,
){
  return ax < b.x+b.w && ax+aw > b.x && ay < b.y+b.h && ay+ah > b.y;
}

export function pointInRect(px:number,py:number,r:ObstacleRect){
  return px>=r.x && px<r.x+r.w && py>=r.y && py<r.y+r.h;
}
