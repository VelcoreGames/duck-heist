// Renderizador en dos capas:
//  · MUNDO  → coordenadas lógicas clásicas con backing store 4x para microdetalle
//  · UI     → presentaciones de piso y jefe. La pantalla de juego es HTML (src/partida/Hud.tsx)
import { TILE_SIZE, ROOM_WIDTH, ROOM_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT, UI_BASE_WIDTH, UI_OFFSET_X, HEIST_INTRO_FRAMES, HEIST_INTRO_SKIP_AFTER, GameState, RoomType, DIR_VECTORS, DOOR_TILE, FLOOR_THEMES, OBSTACLE_BASE, type FloorTheme } from './constants';
import {
  drawDuck, drawSecurityPigeon, drawGuardGoose, drawToasterTurret,
  drawRollingBagel, drawProjectile, drawCoin, drawChest, drawBoss,
  drawParticle, drawItem, drawWeaponIcon, drawShopPigeon, drawEvilCroissant,
  drawBankerChicken, drawPoliciaPato, drawPoliciaAntidisturbios, drawPoliciaEscopeta,
  drawPoliciaRapido, drawDronPolicial, drawPedestal, drawCandle, drawObstacle,
  drawDuckSkin, drawDizzyStars, kawaiiHandColors, drawBankKey, drawCrumbCluster,
} from './sprites';
import { WEAPONS, ITEMS, ACTIVE_ITEMS, BOSSES, SUBBOSSES, MINIBOSSES, ENEMIES, RARITY_COLORS, TOTAL_FLOORS, getSkin } from './data';
import { T, FLOOR_NAMES_ES } from './i18n';
import { text, titleText, drawPanel, drawMenuScene, drawTitleLogo } from './ui';
import { wrappedText } from './ui';
import { activeWeapon, currentRoomOf, getContentOf, difficultyLabel } from './engine';
import { drawVaultScene } from './titleScene';
import { visibleCanvasRect, legacyUiTransform } from './layout';
import { drawItemIcon } from './itemArt';
import { drawHeldWeapon, heldWeapon } from './heldWeapons';
import { drawKawaiiEnemy } from './kawaiiEnemies';
import { drawKawaiiRoomBackdrop, drawKawaiiDoor, colorMuro } from './kawaiiRoom';
import { drawKawaiiExtra } from './kawaiiProps';
import { PLAYER_ART_SCALE, ENEMY_ART_SCALE } from './constants';
import { getBuild, FOODS } from './itemRules';
import { grenadeLanding } from './aim';
import { EVENTS } from './events';
import { specialRoomKeyCost, specialRoomLocked } from './keyAccess';
import { drawTacticalEnemy, SPECIAL_ENEMIES } from './tacticalSprites';
import { pantallaDe } from '../menus/estado';
import { obstacleHitbox, obstacleCoverRect, obstacleMaxHp, obstacleOccludes, specialSolidRects, type WorldRect } from './worldProps';
import type { GameEngine, Enemy, RoomContent, Pedestal } from './types';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const duckAimDir=(angle:number):'up'|'down'|'left'|'right'=> {
  const x=Math.cos(angle),y=Math.sin(angle);
  return Math.abs(x)>Math.abs(y)?(x>=0?'right':'left'):(y>=0?'down':'up');
};
const easeOutCubic=(v:number)=>1-Math.pow(1-clamp(v,0,1),3);
// Destello de cuatro puntas en píxeles lógicos (efectos kawaii del pato).
function kawaiiSparkle(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,alpha:number){
  if(alpha<=0||r<=0)return;
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;
  const t=Math.max(.5,r*.32);
  ctx.fillRect(x-t*.5,y-r,t,r*2);ctx.fillRect(x-r,y-t*.5,r*2,t);
  ctx.fillStyle='#ffffff';ctx.fillRect(x-t*.5,y-t*.5,t,t);
  ctx.restore();
}
const BALLISTIC_PLAYER_PROJECTILES=new Set([
  'pistol_round','buckshot_player','smg_round','rifle_556','rifle_762','lmg_556',
  'magnum_round','suppressed_45','dmr_round','sniper_308','heavy_50','pdw_57','grenade_40mm',
]);
const smoothStep=(a:number,b:number,v:number)=>{
  const t=clamp((v-a)/(b-a),0,1);
  return t*t*(3-2*t);
};

function drawGroundLootBase(
  ctx:CanvasRenderingContext2D,x:number,y:number,color:string,frame:number,strength=.18,radius=14,
){
  ctx.save();
  const pulse=.5+.5*Math.sin(frame*.075+x*.03+y*.02);
  // Sombra + plataforma luminosa. Ninguna línea termina en punta para que no
  // vuelva a confundirse con flechas de interacción.
  ctx.globalAlpha=.30;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(x,y+9,radius*.78,3.4,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=strength*(.70+.30*pulse);ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y+6,radius,5.5,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=strength*.88;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+6,radius+2+pulse*2,6.5+pulse,0,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=.28;ctx.strokeStyle=color;
  const k=4,rx=radius+6,ry=10;
  ctx.beginPath();
  ctx.moveTo(x-rx,y+6-ry+k);ctx.lineTo(x-rx,y+6-ry);ctx.lineTo(x-rx+k,y+6-ry);
  ctx.moveTo(x+rx-k,y+6-ry);ctx.lineTo(x+rx,y+6-ry);ctx.lineTo(x+rx,y+6-ry+k);
  ctx.moveTo(x-rx,y+6+ry-k);ctx.lineTo(x-rx,y+6+ry);ctx.lineTo(x-rx+k,y+6+ry);
  ctx.moveTo(x+rx-k,y+6+ry);ctx.lineTo(x+rx,y+6+ry);ctx.lineTo(x+rx,y+6+ry-k);
  ctx.stroke();
  ctx.restore();
}
const obstacleIntegrity=(content:RoomContent,kind:number,tx:number,ty:number)=>{
  const hp=content.obstacleHp?.[tx+','+ty];
  return hp===undefined?1:clamp(hp/obstacleMaxHp(kind),0,1);
};


function drawGunVanScene(ctx:CanvasRenderingContext2D,f:number) {
  ctx.save();ctx.translate(CANVAS_WIDTH/2-UI_BASE_WIDTH/2,0);
  const pulse=.5+.5*Math.sin(f*.07);
  ctx.globalAlpha=.34;ctx.fillStyle='#020608';ctx.beginPath();ctx.ellipse(240,162,110,16,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;

  // Furgón negro reforzado, abierto como armería improvisada.
  ctx.fillStyle='#05080a';ctx.fillRect(143,88,170,61);
  ctx.fillStyle='#11181c';ctx.fillRect(152,80,112,10);ctx.fillRect(264,86,53,63);
  ctx.fillStyle='#2e3a40';ctx.fillRect(269,92,38,22);
  ctx.fillStyle='#54717a';ctx.globalAlpha=.50;ctx.fillRect(273,96,30,14);ctx.globalAlpha=1;
  ctx.fillStyle='#020405';ctx.fillRect(161,95,96,45);
  ctx.fillStyle='#151c20';ctx.fillRect(176,102,65,34);

  // Estantes de armas y luz cálida interna.
  ctx.globalAlpha=.12+.05*pulse;ctx.fillStyle='#d89143';ctx.fillRect(178,104,61,30);ctx.globalAlpha=1;
  for(let row=0;row<3;row++){
    ctx.fillStyle='#4b575b';ctx.fillRect(181,110+row*8,58,2);
    for(let i=0;i<3;i++){
      ctx.fillStyle=i===1?'#9c7744':'#69767a';ctx.fillRect(187+i*17,106+row*8,11,2);
      ctx.fillStyle='#252d31';ctx.fillRect(190+i*17,108+row*8,7,2);
    }
  }

  // Puerta lateral, remaches y señal clandestina.
  ctx.strokeStyle='#3d4b50';ctx.strokeRect(264.5,86.5,48,61);
  for(let y=93;y<143;y+=12){ctx.fillStyle='#778486';ctx.fillRect(267,y,2,2);}
  ctx.fillStyle='#a96b2d';ctx.fillRect(213,140,34,4);
  ctx.fillStyle='#e4b768';ctx.fillRect(221,141,18,1);
  ctx.fillStyle='#d7e2df';ctx.fillRect(306,105,5,4);ctx.fillStyle='#9e292d';ctx.fillRect(145,109,4,10);

  for(const x of [176,296]){
    ctx.fillStyle='#020304';ctx.beginPath();ctx.arc(x,150,15,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#465257';ctx.beginPath();ctx.arc(x,150,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#879396';ctx.beginPath();ctx.arc(x-2,148,2,0,Math.PI*2);ctx.fill();
  }

  ctx.globalAlpha=.10+.08*pulse;ctx.fillStyle='#e19b54';ctx.fillRect(165,144,135,2);ctx.globalAlpha=1;
  drawShopPigeon(ctx,322,119,f);
  ctx.restore();
}

function drawCafeScene(ctx:CanvasRenderingContext2D,f:number) {
  ctx.save();ctx.translate(CANVAS_WIDTH/2-UI_BASE_WIDTH/2,0);
  const steam=.35+.20*Math.sin(f*.08);
  // Barra semiclandestina de banco: madera cálida + acero de cocina.
  ctx.fillStyle='#3d2a22';ctx.fillRect(130,104,218,42);
  ctx.fillStyle='#82583d';ctx.fillRect(130,104,218,4);
  ctx.fillStyle='#d9b274';ctx.fillRect(136,111,206,3);
  ctx.fillStyle='#261b17';ctx.fillRect(142,119,194,19);
  for(let x=150;x<332;x+=28){ctx.fillStyle='#674634';ctx.fillRect(x,121,20,14);ctx.fillStyle='#b58054';ctx.fillRect(x+2,123,16,2);}

  // Máquina, vitrina y menú.
  ctx.fillStyle='#1d2529';ctx.fillRect(291,78,41,30);
  ctx.fillStyle='#839195';ctx.fillRect(296,82,31,13);
  ctx.fillStyle='#dce5e2';ctx.fillRect(300,85,23,6);
  ctx.fillStyle='#556366';ctx.fillRect(303,96,18,8);
  ctx.globalAlpha=steam*.35;ctx.fillStyle='#e7efe9';ctx.beginPath();ctx.ellipse(316,74,5,11,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;

  ctx.fillStyle='#e6d3aa';ctx.fillRect(146,78,66,25);
  ctx.fillStyle='#252521';ctx.fillRect(150,82,58,17);
  ctx.fillStyle='#e6b65f';ctx.fillRect(155,86,25,2);ctx.fillRect(155,91,38,2);ctx.fillRect(155,96,30,1);

  ctx.fillStyle='#8f5d3c';ctx.fillRect(221,101,38,5);ctx.fillStyle='#d8b67a';ctx.fillRect(226,98,28,4);
  drawShopPigeon(ctx,231,92,f);
  ctx.fillStyle='#f0ece2';ctx.fillRect(235,110,8,11);
  ctx.fillStyle='#c7855a';ctx.fillRect(237,111,4,2);
  ctx.restore();
}

function drawShopStand(ctx:CanvasRenderingContext2D,x:number,y:number,kind:'van'|'cafe'|'shop') {
  ctx.save();
  const pulse=.5+.5*Math.sin((x+y)*.02);
  ctx.globalAlpha=.32;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(x,y+18,22,5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  const body=kind==='van'?'#101619':kind==='cafe'?'#5a3c2d':'#1d332b';
  const mid=kind==='van'?'#273136':kind==='cafe'?'#865b41':'#355b4c';
  const edge=kind==='van'?'#d38b3f':kind==='cafe'?'#dfb77d':'#70c194';

  // Base física de tres capas y soporte central para el producto.
  ctx.fillStyle=body;ctx.fillRect(x-20,y+8,40,12);
  ctx.fillStyle=mid;ctx.fillRect(x-18,y+10,36,7);
  ctx.fillStyle='#090e11';ctx.fillRect(x-17,y+17,34,3);
  ctx.fillStyle=edge;ctx.fillRect(x-17,y+8,34,2);
  ctx.globalAlpha=.42;ctx.fillStyle='#f3efe3';ctx.fillRect(x-13,y+9,12,1);ctx.globalAlpha=1;
  ctx.fillStyle='#1b2326';ctx.fillRect(x-17,y+20,7,2);ctx.fillRect(x+10,y+20,7,2);
  ctx.fillStyle='#121b1f';ctx.fillRect(x-5,y+4,10,5);
  ctx.fillStyle=edge;ctx.globalAlpha=.58;ctx.fillRect(x-3,y+4,6,1);ctx.globalAlpha=1;

  // Luz de vitrina: simétrica y horizontal, no parece un marcador direccional.
  ctx.save();
  ctx.globalAlpha=.09+.045*pulse;ctx.fillStyle=edge;ctx.beginPath();ctx.ellipse(x,y+5,19,6,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.34;ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+8,18,4,0,0,Math.PI*2);ctx.stroke();
  ctx.restore();

  if(kind==='van'){
    ctx.fillStyle='#66757a';ctx.fillRect(x-17,y+12,4,4);ctx.fillRect(x+13,y+12,4,4);
    ctx.fillStyle='#d38b3f';ctx.globalAlpha=.35+.15*pulse;ctx.fillRect(x-2,y+12,4,2);ctx.globalAlpha=1;
    ctx.fillStyle='#9da9ad';ctx.fillRect(x-14,y+18,8,1);ctx.fillRect(x+6,y+18,8,1);
  }else if(kind==='cafe'){
    ctx.fillStyle='#d9c198';ctx.fillRect(x-15,y+12,30,1);ctx.fillStyle='#3f291f';ctx.fillRect(x-4,y+14,8,3);
    ctx.fillStyle='#f0d8aa';ctx.globalAlpha=.45;ctx.fillRect(x-10,y+18,20,1);ctx.globalAlpha=1;
  }else{
    ctx.fillStyle='#87d2a8';ctx.fillRect(x-15,y+13,3,3);ctx.fillRect(x+12,y+13,3,3);ctx.fillStyle='#cdebd9';ctx.fillRect(x-2,y+12,4,1);
    ctx.globalAlpha=.42;ctx.strokeStyle='#87d2a8';ctx.strokeRect(x-14.5,y+11.5,29,5);ctx.globalAlpha=1;
  }
  ctx.restore();
}
function drawVaultWings(ctx:CanvasRenderingContext2D,frame:number){
  if(UI_OFFSET_X<=0)return;
  ctx.save();
  const coreLeft=UI_OFFSET_X,coreRight=UI_OFFSET_X+UI_BASE_WIDTH;
  const regions:[[number,number],[number,number]]=[[0,coreLeft],[coreRight,CANVAS_WIDTH]];
  for(const [left,right] of regions){
    if(right<=left)continue;
    ctx.fillStyle='#10191f';ctx.fillRect(left,0,right-left,CANVAS_HEIGHT);
    for(let row=0;row<13;row++){
      const y=row*20;
      for(let x=left-24+(row%2?0:24);x<right;x+=48){
        ctx.fillStyle=((Math.floor(x/48)+row)&1)?'#17262c':'#1a2a30';
        ctx.fillRect(x,y,47,19);
        ctx.fillStyle='#24353a';ctx.fillRect(x+2,y+2,43,1);
      }
    }
    ctx.fillStyle='#172327';ctx.fillRect(left,258,right-left,94);
    for(let j=0;j<6;j++){
      const y=259+j*j*3;
      ctx.fillStyle='#344347';ctx.fillRect(left,y,right-left,1);
    }
    for(let x=left+18;x<right;x+=96){
      ctx.fillStyle='#0c1820';ctx.fillRect(x,0,14,280);
      ctx.fillStyle='#30434a';ctx.fillRect(x+3,0,8,280);
      ctx.fillStyle='#526268';ctx.fillRect(x+4,0,2,280);
      for(let y=15;y<280;y+=36){
        ctx.fillStyle='#829ba0';ctx.fillRect(x+6,y-1,3,3);
      }
      if((Math.floor(x/96)+Math.floor(frame/50))%3===0){
        ctx.globalAlpha=.13;ctx.fillStyle='#356593';ctx.fillRect(x+14,100,Math.min(55,right-x-14),110);ctx.globalAlpha=1;
      }
    }
  }
  ctx.restore();
}

// ===========================================================================
// CAPA DE MUNDO
// ===========================================================================
function drawSpecialRoomIdentity(
  ctx:CanvasRenderingContext2D,
  room:ReturnType<typeof currentRoomOf>,
  content:RoomContent,
  f:number,
){
  const cx=CANVAS_WIDTH/2,cy=CANVAS_HEIGHT/2,pulse=.5+.5*Math.sin(f*.045);
  ctx.save();
  const ring=(color:string,rx:number,ry:number,alpha=.12)=>{
    ctx.globalAlpha=alpha*(.82+.18*pulse);ctx.strokeStyle=color;ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.stroke();
  };
  switch(room.type){
    case RoomType.START:
      ctx.globalAlpha=.075;ctx.fillStyle='#e6c56f';
      ctx.fillRect(cx-70,cy-1,140,2);ctx.fillRect(cx-1,cy-46,2,92);
      ring('#e6c56f',72,42,.11);
      break;
    case RoomType.ITEM:
      ctx.globalAlpha=.08;ctx.fillStyle='#d8c57d';ctx.fillRect(cx-94,cy-44,188,88);
      ring('#e6c56f',86,46,.18);ring('#79b9d2',66,34,.07);
      break;
    case RoomType.TREASURE:
      ring('#e6c56f',88,50,.18);ring('#f3dda0',62,34,.10);
      ctx.globalAlpha=.08;ctx.strokeStyle='#e6c56f';ctx.strokeRect(cx-102.5,cy-61.5,205,123);
      break;
    case RoomType.SHOP:
    case RoomType.GUN_VAN:
      ctx.globalAlpha=.07;ctx.fillStyle=room.type===RoomType.GUN_VAN?'#d28b52':'#78c99a';
      ctx.fillRect(58,cy+51,CANVAS_WIDTH-116,2);
      for(let x=92;x<CANVAS_WIDTH-70;x+=72)ctx.fillRect(x,cy+45,28,1);
      break;
    case RoomType.CHALLENGE:
      ctx.globalAlpha=.14+.04*pulse;ctx.strokeStyle='#79b9d2';ctx.lineWidth=1;
      ctx.strokeRect(62.5,58.5,CANVAS_WIDTH-125,CANVAS_HEIGHT-117);
      ctx.globalAlpha=.06;ctx.fillRect(64,cy-1,CANVAS_WIDTH-128,2);
      break;
    case RoomType.MINIBOSS:
      ring('#d88b58',82,50,.16);break;
    case RoomType.SUBBOSS:
      ring('#e07562',96,59,.18);ring('#e6c56f',72,42,.07);break;
    case RoomType.BOSS:
      ring('#d85d58',112,70,.20);ring('#e6c56f',86,52,.09);
      ctx.globalAlpha=.07;ctx.strokeStyle='#d85d58';ctx.strokeRect(48.5,48.5,CANVAS_WIDTH-97,CANVAS_HEIGHT-97);
      break;
    case RoomType.SECRET:
      ctx.translate(cx,cy);ctx.rotate(Math.PI/4);
      ctx.globalAlpha=.12;ctx.strokeStyle='#b986d6';ctx.strokeRect(-45.5,-45.5,91,91);
      ctx.globalAlpha=.05;ctx.fillStyle='#b986d6';ctx.fillRect(-1,-62,2,124);ctx.fillRect(-62,-1,124,2);
      break;
    case RoomType.EVENT:
      ring('#bd91d5',78,45,.14);
      ctx.globalAlpha=.06;ctx.fillStyle='#bd91d5';ctx.fillRect(cx-56,cy-1,112,2);
      break;
    case RoomType.CHOICE:
      ctx.globalAlpha=.13;ctx.strokeStyle='#d8b46e';
      for(const off of [-58,58]){ctx.beginPath();ctx.ellipse(cx+off,cy,34,22,0,0,Math.PI*2);ctx.stroke();}
      ctx.globalAlpha=.06;ctx.fillStyle='#d8b46e';ctx.fillRect(cx-24,cy-1,48,2);
      break;
  }

  // Las salas con loot reciben "zonas limpias": luz suave detrás de cada
  // objeto para separarlo del fondo sin añadir símbolos que parezcan controles.
  const lootPoints:{x:number;y:number;color:string}[]=[];
  if(content.pedestal&&!content.pedestal.taken)lootPoints.push({x:content.pedestal.x+12,y:content.pedestal.y,color:'#e6c56f'});
  for(const p of content.choices??[])if(!p.taken)lootPoints.push({x:p.x+12,y:p.y,color:'#d8c57d'});
  for(const it of content.items)lootPoints.push({x:it.x+8,y:it.y+8,color:it.isWeapon?'#79c8ff':it.isActive?'#c995e6':'#d8c57d'});
  for(const p of lootPoints.slice(0,8)){
    const g=ctx.createRadialGradient(p.x,p.y,2,p.x,p.y,34);
    g.addColorStop(0,p.color+'1f');g.addColorStop(1,p.color+'00');
    ctx.fillStyle=g;ctx.globalAlpha=1;ctx.fillRect(p.x-36,p.y-36,72,72);
  }
  ctx.restore();
}

function drawEndlessArenaMood(ctx:CanvasRenderingContext2D,engine:GameEngine,f:number){
  if(engine.gameMode!=='endless')return;
  const e=engine.endless,alert=e.alert,pressure=e.pressure;
  const damageTier=e.round>=100?3:e.round>=50?2:e.round>=21?1:0;
  ctx.save();

  // La arena envejece, pero las fracturas nunca deben confundirse con
  // flechas/indicadores ni cruzar un objeto interactivo.
  if(damageTier>0){
    const content=getContentOf(engine);
    const protectedPoints:{x:number;y:number}[]=[];
    if(content.pedestal)protectedPoints.push({x:content.pedestal.x+12,y:content.pedestal.y});
    for(const p of content.choices??[])if(!p.taken)protectedPoints.push({x:p.x+12,y:p.y});
    for(const it of content.items)protectedPoints.push({x:it.x+8,y:it.y+8});
    for(const it of content.shopItems??[])if(!it.sold)protectedPoints.push({x:it.x,y:it.y});
    if(content.chest)protectedPoints.push({x:content.chest.x+10,y:content.chest.y+8});
    if(content.event)protectedPoints.push({x:content.event.x+8,y:content.event.y+8});
    if(content.stairs)protectedPoints.push({x:content.stairs.x+16,y:content.stairs.y+14});
    const safe=(x:number,y:number)=>protectedPoints.every(p=>Math.hypot(p.x-x,p.y-y)>44);

    const fractures=[[82,88],[142,258],[236,72],[324,244],[395,116],[108,190],[366,286]] as const;
    ctx.strokeStyle=damageTier>=3?'#352d2e':'#4a4340';
    ctx.lineWidth=1;
    ctx.globalAlpha=.075+damageTier*.022;
    let shown=0;
    for(let i=0;i<fractures.length&&shown<2+damageTier*2;i++){
      const [x,y]=fractures[i];
      if(!safe(x,y))continue;
      // Grieta radial irregular: sin chevrón, punta o dirección dominante.
      const base=(i*.83)%Math.PI;
      for(let b=0;b<3;b++){
        const a=base+b*Math.PI*.69+(b===1?.24:-.13);
        const r1=5+(i+b)%4,r2=r1+5+((i*3+b)%4);
        const mx=x+Math.cos(a)*r1,my=y+Math.sin(a)*r1;
        const ex=x+Math.cos(a+.18*(b-1))*r2,ey=y+Math.sin(a+.18*(b-1))*r2;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(mx,my);ctx.lineTo(ex,ey);ctx.stroke();
        if(b===0){
          ctx.beginPath();ctx.moveTo(mx,my);ctx.lineTo(mx+Math.cos(a-1.15)*4,my+Math.sin(a-1.15)*4);ctx.stroke();
        }
      }
      shown++;
    }
  }
  if(damageTier>=2){
    const scorch=[[116,118,20,7],[286,222,27,9],[378,174,18,6],[205,282,24,8]] as const;
    ctx.fillStyle='#211d1d';
    for(let i=0;i<scorch.length;i++){
      const [x,y,rx,ry]=scorch[i];
      ctx.globalAlpha=.045+.018*damageTier;
      ctx.beginPath();ctx.ellipse(x,y,rx,ry,(i%2?-.22:.18),0,Math.PI*2);ctx.fill();
    }
    // Humo bajo y pegado a paredes: ambientación, nunca tapa amenazas del centro.
    for(let i=0;i<3;i++){
      const t=(f*.006+i*.31)%1;
      const x=i===1?CANVAS_WIDTH-52:48+i*26;
      const y=CANVAS_HEIGHT-58-t*52;
      ctx.globalAlpha=(1-t)*(.035+.012*damageTier);
      ctx.fillStyle='#aab2ae';
      ctx.beginPath();ctx.ellipse(x+Math.sin(f*.018+i)*5,y,9+t*7,4+t*4,0,0,Math.PI*2);ctx.fill();
    }
  }
  if(damageTier>=3){
    const blink=.32+.28*(Math.sin(f*.14)>0?1:0);
    ctx.globalAlpha=blink;
    ctx.fillStyle='#e34d46';
    for(const [x,y] of [[42,48],[CANVAS_WIDTH-46,48],[42,CANVAS_HEIGHT-52],[CANVAS_WIDTH-46,CANVAS_HEIGHT-52]] as const){
      ctx.fillRect(x,y,4,2);
      ctx.globalAlpha=blink*.18;ctx.fillRect(x-5,y-3,14,8);ctx.globalAlpha=blink;
    }
  }

  if(alert>=2){
    const alarm=.022+Math.min(.07,alert*.006)+Math.max(0,pressure-45)*.0007;
    ctx.globalAlpha=alarm*(.75+.25*Math.sin(f*.045));
    ctx.fillStyle=alert>=8?'#b51f28':'#8d342f';
    ctx.fillRect(32,32,CANVAS_WIDTH-64,CANVAS_HEIGHT-64);
  }
  if(alert>=4){
    for(let i=0;i<4;i++){
      const y=58+i*68+Math.sin(f*.018+i)*5;
      ctx.globalAlpha=.025+Math.min(.05,alert*.003);
      ctx.fillStyle=i%2?'#d3d8c4':'#b7c9c7';
      ctx.fillRect(42,y,CANVAS_WIDTH-84,1);
    }
  }
  if(pressure>=50){
    const a=Math.min(.16,(pressure-45)*.0025)*(.78+.22*Math.sin(f*.08));
    const g=ctx.createRadialGradient(CANVAS_WIDTH/2,CANVAS_HEIGHT/2,115,CANVAS_WIDTH/2,CANVAS_HEIGHT/2,275);
    g.addColorStop(0,'rgba(150,28,32,0)');g.addColorStop(1,`rgba(150,28,32,${a})`);
    ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  }
  if(e.milestone){
    ctx.globalAlpha=.08+.03*Math.sin(f*.11);ctx.strokeStyle=e.round>=100?'#ff6c66':'#f4d03f';ctx.lineWidth=2;
    ctx.strokeRect(35,35,CANVAS_WIDTH-70,CANVAS_HEIGHT-70);
  }
  ctx.restore();
}

// Pato armado: cuerpo, manos y arma en la dirección de apuntado.
// Separado de renderWorld para poder revisarlo en una hoja de sprites.
export function drawArmedPlayer(ctx:CanvasRenderingContext2D,p:GameEngine['player'],weapon:ReturnType<typeof activeWeapon>,skinId:string,aimDir:'up'|'down'|'left'|'right',f:number){
  const currentWeapon=weapon;
  const recoilPower=currentWeapon.id==='plasma_baker'?3.15:currentWeapon.id==='baguette_launcher'?2.8:
    currentWeapon.id==='breadcrumb_shotgun'?2.55:currentWeapon.id==='baguette_sniper'?2.25:
    currentWeapon.id==='rubber_duck_cannon'||currentWeapon.id==='egg_cannon'||currentWeapon.id==='golden_egg_revolver'?1.75:
    currentWeapon.id==='quack_laser'||currentWeapon.id==='feather_gun'||currentWeapon.id==='homing_crumbs'?.75:1.15;
  const recoil=p.shootFlash>0?(p.shootFlash/6)*recoilPower:0;
  const drawX=p.x-Math.cos(p.facingAngle)*recoil,drawY=p.y-Math.sin(p.facingAngle)*recoil;
  const dashHorizontal=Math.abs(p.dashDir.x)>=Math.abs(p.dashDir.y);
  const sx=p.dashTimer>0?(dashHorizontal?1.18:.88):p.shootFlash>0?1.04:1;
  const sy=p.dashTimer>0?(dashHorizontal?.86:1.14):p.shootFlash>0?.97:1;
  const heavyStance=currentWeapon.id==='breadcrumb_shotgun'||currentWeapon.id==='baguette_launcher'||currentWeapon.id==='plasma_baker'||currentWeapon.id==='baguette_sniper';
  const moveAngle=Math.hypot(p.vx,p.vy)>.25?Math.atan2(p.vy,p.vx):p.facingAngle;
  const strafe=Math.sin(p.facingAngle-moveAngle);
  const interact=clamp((p.interactFlash??0)/12,0,1);
  const bodyLean=p.dashTimer>0?0:clamp(strafe*(p.moving?.055:.025),-.07,.07);
  // Kawaii: contoneo de pato al caminar (gira desde las patas, al ritmo del paso)
  // y respiración suave en reposo. No cambia la hitbox.
  const calm=p.dashTimer<=0&&p.hurtTimer<=0;
  const waddle=calm&&p.moving?Math.sin(f*.38)*.085:0;
  const breathe=calm&&!p.moving&&p.shootFlash<=0?Math.sin(f*.07)*.022:0;
  const heroScale=PLAYER_ART_SCALE;
  // Las distancias del arma se pensaron para la escala 1.18; se ajustan al tamaño actual.
  const bodyK=heroScale/1.18;
  // El arma y las manitas no bajan tanto como el cuerpo: un pollito con una
  // pistola grandota se lee mejor (y se ve más chiquito).
  const gunPx=Math.max(heroScale,.82),handPx=Math.max(heroScale,.72);
  const drawBody=()=>{
    ctx.save();
    ctx.translate(drawX+7,drawY+9+interact*1.5);
    ctx.rotate(bodyLean+(interact>0?Math.sin(p.facingAngle)*.035*interact:0));
    if(waddle){ctx.translate(0,8);ctx.rotate(waddle);ctx.translate(0,-8);}
    if(breathe){ctx.translate(0,8);ctx.scale(1-breathe*.5,1+breathe);ctx.translate(0,-8);}
    if(heavyStance&&p.shootFlash>0)ctx.translate(-Math.cos(p.facingAngle)*.8,-Math.sin(p.facingAngle)*.8);
    // El personaje debe convivir con cajeros, sillas y utilería de una baldosa:
    // se mantiene detallado, pero ya no domina visualmente la habitación.
    ctx.scale(sx*(1+interact*.025)*heroScale,sy*(1-interact*.045)*heroScale);
    drawDuckSkin(ctx,-7,-9,f,skinId,aimDir,p.moving,
      p.hurtTimer>0,p.dashTimer>0,p.shootFlash>0,false,true,p.facingAngle);
    ctx.restore();
  };

  // Arma y manitas. Todo gira alrededor del centro del cuerpo: el arma nunca
  // queda boca abajo (se voltea al apuntar a la izquierda), pasa detrás del
  // pato al apuntar hacia arriba y las manitas son redondas y sin rotar, así
  // se ven iguales en las 360 direcciones.
  const aimX=Math.cos(p.facingAngle),aimY=Math.sin(p.facingAngle);
  const gunFlip=aimX<-.02?-1:1;
  const gunBehind=aimY<-.38;
  // Al apuntar hacia arriba o abajo el arma se corre a un costado del pato
  // (del lado de la mano) para que no desaparezca detrás de la cabeza ni tape
  // la panza. En horizontal queda a la altura del pecho.
  const side=(aimY<0?11:6.5)*bodyK*Math.pow(Math.abs(aimY),1.4);
  const pivotX=drawX+7-aimY*gunFlip*side,pivotY=drawY+9+3*bodyK+aimX*gunFlip*side+interact*2.5;
  // La empuñadura queda a "reach" del centro; el arma se dibuja a la misma
  // escala de píxel que el pato para que todo se vea del mismo juego.
  const reach=6.5*bodyK;
  const held=heldWeapon(currentWeapon.id);
  const gripX=held.grip[0],gripY=held.grip[1];
  const muzzleLX=(held.muzzle[0]-gripX)*gunPx,muzzleLY=(held.muzzle[1]-gripY)*gunPx;
  const gunLen=muzzleLX;
  const heavyWeapon=currentWeapon.id==='breadcrumb_shotgun'||currentWeapon.id==='baguette_launcher'||currentWeapon.id==='plasma_baker'||currentWeapon.id==='baguette_sniper';
  const cooldownNorm=currentWeapon.fireRate>0?clamp(p.fireCooldown/currentWeapon.fireRate,0,1):0;
  const postShot=clamp((cooldownNorm-.35)/.65,0,1);
  let actionRot=0,actionX=0,actionY=0,weaponScaleX=1,weaponScaleY=1;
  switch(currentWeapon.id){
    case 'breadcrumb_shotgun':
      actionX=postShot*1.2;actionRot=-postShot*.025;break;
    case 'baguette_launcher':
      actionRot=postShot*.055;actionY=postShot*1.1;break;
    case 'baguette_sniper':
      actionRot=postShot*.035;actionY=postShot*.7;break;
    case 'golden_egg_revolver':
      actionRot=-postShot*.045;break;
    case 'plasma_baker':
      weaponScaleX=1+clamp(p.charge/70,0,1)*.055;weaponScaleY=1-clamp(p.charge/70,0,1)*.035;break;
    case 'feather_gun':
      actionY=Math.sin(f*.9)*Math.min(1,p.heat/100);break;
    case 'quack_laser':
      actionY=Math.sin(f*.7)*.45;break;
  }
  const weaponKick=p.shootFlash>0?(p.shootFlash/6)*(heavyWeapon?2.5:1.2):0;
  // Manitas vivas: aprietan al disparar y se mecen un poquito al caminar.
  const squeeze=p.shootFlash>0?1+.14*(p.shootFlash/6):1;
  const sway=p.moving&&p.dashTimer<=0?Math.sin(f*.38)*.6:0;
  const drawGunAndHands=()=>{
  ctx.save();
  ctx.translate(pivotX+aimX*reach,pivotY+aimY*reach);
  ctx.rotate(p.facingAngle+interact*.10*gunFlip);
  ctx.scale(1,gunFlip);
  ctx.globalAlpha=1-interact*.38;
  ctx.translate(-weaponKick+actionX,actionY+sway*gunFlip);
  ctx.rotate(actionRot);
  ctx.scale(weaponScaleX*gunPx,weaponScaleY*gunPx);
  drawHeldWeapon(ctx,currentWeapon.id);
  // A partir de aquí las coordenadas son píxeles del arma, con la empuñadura en (0,0).
  const mX=held.muzzle[0]-gripX,mY=held.muzzle[1]-gripY;

  // Calor y destellos propios de cada familia. Sólo dibujo; el balance no cambia.
  if(currentWeapon.id==='feather_gun'){
    const heat=clamp(p.heat/100,0,1);
    if(heat>.35){ctx.fillStyle=heat>.8?'#ff7a8a':'#ffc27a';ctx.globalAlpha=.3+heat*.45;ctx.fillRect(mX-6,mY-1,5,1);ctx.globalAlpha=1;}
    if(p.overheat>0){ctx.fillStyle='#ff7a8a';ctx.globalAlpha=.55+.25*Math.sin(f*.5);ctx.fillRect(mX-4,mY-3,2,2);ctx.globalAlpha=1;}
  }else if(currentWeapon.id==='quack_laser'){
    const hot=clamp((p.fireCooldown>0?1:0)+(p.shootFlash>0?.5:0),0,1);
    ctx.globalAlpha=.16+.22*hot;ctx.fillStyle='#ffc27a';ctx.fillRect(mX-9,mY-1,7,1);ctx.globalAlpha=1;
  }else if(currentWeapon.id==='golden_egg_revolver'&&postShot>.1){
    ctx.globalAlpha=.35*postShot;ctx.fillStyle='#fff0a3';ctx.fillRect(2,-3,2,2);ctx.globalAlpha=1;
  }

  // Casquillo que salta hacia arriba al disparar.
  if(p.shootFlash>0&&currentWeapon.id!=='quack_laser'&&currentWeapon.id!=='homing_crumbs'&&currentWeapon.id!=='feather_gun'){
    const shellAge=6-p.shootFlash;
    ctx.globalAlpha=.85-shellAge*.09;
    ctx.fillStyle=currentWeapon.id==='breadcrumb_shotgun'?'#ff8fb1':'#ffd45e';
    ctx.fillRect(Math.round(3-shellAge*.8),Math.round(-4-shellAge*.8),currentWeapon.id==='breadcrumb_shotgun'?2:1,1);
    ctx.globalAlpha=1;
  }
  if(p.charge>0&&(currentWeapon.id==='plasma_baker'||currentWeapon.id==='golden_egg_revolver'||currentWeapon.id==='baguette_sniper')){
    const q=clamp(p.charge/70,0,1);
    const chargeCol=currentWeapon.id==='plasma_baker'?'#ffd98a':currentWeapon.id==='baguette_sniper'?'#8ff0d6':'#ffd45e';
    ctx.globalAlpha=.18+q*.28;ctx.strokeStyle=chargeCol;ctx.lineWidth=.8;
    ctx.beginPath();ctx.arc(mX+1,mY,3+q*5,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=.25+q*.4;ctx.fillStyle='#fff0b0';ctx.fillRect(mX,mY-1,2,2);
    // Línea de estabilización corta: comunica precisión creciente sin
    // convertirla en mira láser permanente.
    if(q>.22){
      ctx.globalAlpha=.08+q*.18;ctx.strokeStyle=chargeCol;
      ctx.beginPath();ctx.moveTo(mX+4,mY);ctx.lineTo(mX+18+q*20,mY);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  ctx.restore();

  // Manitas: puntita de ala redonda de 5×5 con el mismo contorno selectivo
  // del pato (claro arriba/izquierda, oscuro abajo/derecha). No rotan, así se
  // ven iguales en cualquier dirección.
  const {hand,shade:handShade,outline:handOutline,outlineLight:handOutlineLight,shine:handShine}=kawaiiHandColors(skinId);
  const handAt=(lx:number,ly:number)=>{
    const ax=reach+lx-weaponKick+actionX,ay=(ly+actionY+sway*gunFlip)*gunFlip;
    const hx=pivotX+aimX*ax-aimY*ay,hy=pivotY+aimY*ax+aimX*ay;
    ctx.save();
    ctx.translate(hx,hy);ctx.scale(handPx*squeeze,handPx*squeeze);
    ctx.globalAlpha=1-interact*.25;
    ctx.fillStyle=handOutlineLight;ctx.fillRect(-1.5,-2.5,3,1);ctx.fillRect(-2.5,-1.5,1,3);
    ctx.fillStyle=handOutline;ctx.fillRect(-1.5,1.5,3,1);ctx.fillRect(1.5,-1.5,1,3);
    ctx.fillStyle=hand;ctx.fillRect(-1.5,-1.5,3,3);
    ctx.fillStyle=handShade;ctx.fillRect(-.5,.5,2,1);ctx.fillRect(.5,-.5,1,1);
    ctx.fillStyle=handShine;ctx.fillRect(-1.5,-1.5,1,1);
    ctx.restore();
  };
  if(held.front)handAt((held.front[0]-gripX)*gunPx,(held.front[1]-gripY)*gunPx);
  handAt(0,0);
  };

  if(gunBehind){drawGunAndHands();drawBody();}
  else{drawBody();drawGunAndHands();}

  if(p.shootFlash>0){
    const barrel=reach+gunLen-weaponKick,side2=muzzleLY*gunFlip;
    const mx=pivotX+aimX*barrel-aimY*side2,my=pivotY+aimY*barrel+aimX*side2;
    ctx.save();ctx.translate(mx,my);ctx.rotate(p.facingAngle);
    const shotgun=currentWeapon.id==='breadcrumb_shotgun';
    const plasma=currentWeapon.id==='plasma_baker'||currentWeapon.id==='quack_laser';
    const bread=currentWeapon.id==='baguette_launcher'||currentWeapon.id==='tactical_toaster';
    const flash=shotgun?10:plasma?9:bread?8:currentWeapon.id==='baguette_sniper'||currentWeapon.id==='rubber_duck_cannon'?7:5;
    ctx.globalAlpha=.76;
    ctx.fillStyle=plasma?'#fff0a8':bread?'#ffe0a0':shotgun?'#fff2c2':'#fff4d6';
    if(plasma){
      ctx.beginPath();ctx.arc(2,0,3+p.shootFlash*.35,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.42;ctx.strokeStyle='#f2c95b';ctx.beginPath();ctx.arc(2,0,6+p.shootFlash*.6,0,Math.PI*2);ctx.stroke();
    }else if(shotgun){
      for(const off of [-.28,0,.28]){
        ctx.save();ctx.rotate(off);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(flash,-2);ctx.lineTo(flash-3,0);ctx.lineTo(flash,2);ctx.closePath();ctx.fill();ctx.restore();
      }
    }else{
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(flash,-3);ctx.lineTo(flash-2,0);ctx.lineTo(flash,3);ctx.closePath();ctx.fill();
    }
    ctx.fillStyle=plasma?'#f2c95b':bread?'#d99a4b':'#efad4a';ctx.fillRect(1,-1,Math.max(2,flash-3),2);
    // Kawaii: estrella blanca y anillo rosa que se abre en cada disparo.
    const tw=clamp(p.shootFlash/6,0,1);
    kawaiiSparkle(ctx,flash*.6,0,2+tw*2.2,'#fffbe8',.95*tw);
    ctx.globalAlpha=.45*tw;ctx.strokeStyle='#ffc6d8';ctx.lineWidth=.6;
    ctx.beginPath();ctx.arc(flash*.6,0,2.5+(1-tw)*4.5,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }
}

/** Tiñe la escena del menú (bóveda) hacia ciruela/lavanda para que combine con la interfaz kawaii. */
function plumWash(ctx:CanvasRenderingContext2D){
  ctx.save();
  ctx.globalCompositeOperation='color';ctx.globalAlpha=.4;ctx.fillStyle='#6b55a8';ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.3;ctx.fillStyle='#ffd6e8';ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  ctx.restore();
}

/** Pedazo de la sala que se ve, en medidas de la sala. Puede pasar de las paredes. */
export interface Vista {x:number;y:number;w:number;h:number}

export function renderWorld(engine: GameEngine, vista: Vista) {
  const ctx = engine.ctx;
  const s = engine.state;
  const {x:vx,y:vy,w:vw,h:vh}=vista;
  if(s===GameState.HEIST_INTRO) {
    ctx.fillStyle='#10191f';ctx.fillRect(vx,vy,vw,vh);
    const intro=true;
    const elapsed=intro?HEIST_INTRO_FRAMES-engine.heistIntroTimer:0;
    const p=intro?clamp(elapsed/HEIST_INTRO_FRAMES,0,1):0;
    const opening=intro?easeOutCubic(clamp((p-.24)/.38,0,1)):0;
    const introAccent=engine.pendingMode==='endless'?'#d86b58':engine.pendingMode==='daily'?'#79b9d2':'#e6c56f';

    ctx.fillStyle='#10191f';ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
    drawVaultWings(ctx,engine.frame);

    ctx.save();
    if(intro&&!engine.settings.reduceMotion){
      // Una sola coreografía de cámara: establece la bóveda, acompaña el golpe
      // mecánico y termina asentada sobre el protagonista.
      const reveal=smoothStep(.12,.76,p);
      const zoom=1.072-.072*easeOutCubic(reveal);
      const offsetY=7*(1-easeOutCubic(smoothStep(0,.46,p)));
      const panX=-8*(1-smoothStep(.56,.84,p));
      const unlock=Math.sin(clamp((p-.245)/.095,0,1)*Math.PI);
      const micro=Math.sin(engine.frame*1.9)*unlock*1.05;
      ctx.translate(CANVAS_WIDTH/2+panX+micro,CANVAS_HEIGHT/2+offsetY);
      ctx.scale(zoom,zoom);
      ctx.translate(-CANVAS_WIDTH/2,-CANVAS_HEIGHT/2);
    }
    ctx.translate(UI_OFFSET_X,0);
    drawVaultScene(ctx,engine.frame,engine.equippedSkin,opening,engine.mouseX||240,engine.mouseY||176,p,introAccent);
    ctx.restore();

    if(intro){
      ctx.save();

      // La sala cae ligeramente antes del desbloqueo y la luz cálida gana peso
      // cuando aparece el interior real de la bóveda.
      const preOpen=1-smoothStep(.30,.62,p);
      ctx.fillStyle=`rgba(1,7,10,${.18*preOpen})`;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);

      const vignette=ctx.createRadialGradient(CANVAS_WIDTH*.58,CANVAS_HEIGHT*.52,76,CANVAS_WIDTH*.58,CANVAS_HEIGHT*.52,Math.max(CANVAS_WIDTH,CANVAS_HEIGHT)*.72);
      vignette.addColorStop(0,'rgba(2,7,9,0)');
      vignette.addColorStop(1,`rgba(2,7,9,${.42*(1-smoothStep(.74,.96,p))})`);
      ctx.fillStyle=vignette;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);

      // Barrido de acero sincronizado con los cerrojos.
      const sweep=smoothStep(.26,.61,p);
      if(sweep>0&&sweep<1){
        const sx=CANVAS_WIDTH*.30+sweep*CANVAS_WIDTH*.53;
        const g=ctx.createLinearGradient(sx-54,0,sx+54,0);
        g.addColorStop(0,'rgba(255,239,179,0)');
        g.addColorStop(.5,`rgba(255,239,179,${.14*Math.sin(sweep*Math.PI)})`);
        g.addColorStop(1,'rgba(255,239,179,0)');
        ctx.fillStyle=g;ctx.fillRect(0,34,CANVAS_WIDTH,CANVAS_HEIGHT-58);
      }

      // Entrada limpia y transición final al gameplay sin flash blanco.
      const fadeIn=1-smoothStep(0,.09,p);
      if(fadeIn>0){ctx.fillStyle=`rgba(2,7,10,${fadeIn})`;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);}
      const fadeOut=smoothStep(.935,1,p);
      if(fadeOut>0){ctx.fillStyle=`rgba(4,12,16,${fadeOut*.96})`;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);}
      ctx.restore();
    }
    plumWash(ctx);
    return;
  }

  const room = currentRoomOf(engine);
  const content = getContentOf(engine);
  const f = engine.frame;

  ctx.fillStyle=colorMuro(FLOOR_THEMES[engine.map.floorIndex]??FLOOR_THEMES[0]);ctx.fillRect(vx,vy,vw,vh);
  ctx.save();
  ctx.translate(engine.shakeX, engine.shakeY);

  drawRoomFloor(ctx, room, content, f, engine.map.floorIndex);
  drawSpecialRoomIdentity(ctx,room,content,f);
  if(room.modifier==='blackout') {
    ctx.fillStyle='rgba(2,10,18,.48)';ctx.fillRect(32,32,CANVAS_WIDTH-64,CANVAS_HEIGHT-64);
  }
  if(room.modifier==='waxed') {
    ctx.fillStyle='rgba(149,191,198,.06)';
    for(let x=48;x<CANVAS_WIDTH-48;x+=67)ctx.fillRect(x,52,16,238);
  }
  if(room.modifier==='alarm'&&!room.cleared){ctx.globalAlpha=.06+Math.sin(f*.05)*.025;ctx.fillStyle='#e15a4f';ctx.fillRect(32,32,CANVAS_WIDTH-64,CANVAS_HEIGHT-64);ctx.globalAlpha=1;}
  drawEndlessArenaMood(ctx,engine,f);

  // Ritmo visual del encuentro: alarma periférica, entradas y objetivos.
  if(!room.cleared&&content.enemies.length){
    const danger=content.dangerEventActive||room.modifier==='alarm'||engine.alert>=60;
    if(danger){
      const pulse=.035+.035*Math.sin(f*.11)**2;
      ctx.save();ctx.globalAlpha=pulse;ctx.fillStyle='#d85d58';
      ctx.fillRect(32,32,CANVAS_WIDTH-64,3);ctx.fillRect(32,CANVAS_HEIGHT-35,CANVAS_WIDTH-64,3);
      ctx.fillRect(32,35,3,CANVAS_HEIGHT-70);ctx.fillRect(CANVAS_WIDTH-35,35,3,CANVAS_HEIGHT-70);
      ctx.restore();
    }

    let marked=0;
    for(const e of content.enemies){
      if(marked>=5)break;
      const spawning=e.spawnAnim>0;
      const threatening=e.isBoss||e.elite||e.telegraph>.62||e.chargeTimer>0;
      if(!spawning&&!threatening)continue;
      const cx=e.x+e.size/2,cy=e.y+e.size/2;
      const col=e.isBoss?'#e66b60':e.elite?'#e6c56f':e.telegraph>.62?'#ef9b64':'#839da0';
      ctx.save();
      if(spawning){
        const total=e.isBoss?42:Math.max(18,e.spawnAnim),t=clamp(1-e.spawnAnim/total,0,1);
        ctx.globalAlpha=.16+.26*(1-t);ctx.strokeStyle=col;ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(cx,cy+e.size*.42,e.size*(.9-.25*t),e.size*(.34-.08*t),0,0,Math.PI*2);ctx.stroke();
      }
      if(threatening){
        const r=e.size*.65+5+(Math.sin(f*.12+e.id)+1)*1.5;
        ctx.globalAlpha=e.isBoss?.42:.24;ctx.strokeStyle=col;ctx.lineWidth=1;
        const s=4;
        ctx.beginPath();
        ctx.moveTo(cx-r,cy-r+s);ctx.lineTo(cx-r,cy-r);ctx.lineTo(cx-r+s,cy-r);
        ctx.moveTo(cx+r-s,cy-r);ctx.lineTo(cx+r,cy-r);ctx.lineTo(cx+r,cy-r+s);
        ctx.moveTo(cx-r,cy+r-s);ctx.lineTo(cx-r,cy+r);ctx.lineTo(cx-r+s,cy+r);
        ctx.moveTo(cx+r-s,cy+r);ctx.lineTo(cx+r,cy+r);ctx.lineTo(cx+r,cy+r-s);
        ctx.stroke();
      }
      ctx.restore();marked++;
    }
  }

  if(room.cleared&&content.clearAge!==undefined&&content.clearAge<54){
    const t=clamp(content.clearAge/54,0,1),sweep=smoothStep(0,1,t);
    ctx.save();
    ctx.globalAlpha=.16*(1-t);ctx.fillStyle='#78c99a';
    const y=48+sweep*(CANVAS_HEIGHT-96);
    ctx.fillRect(42,y,CANVAS_WIDTH-84,1);
    ctx.globalAlpha=.045*(1-t);ctx.fillRect(42,y-8,CANVAS_WIDTH-84,17);
    ctx.strokeStyle='#78c99a';ctx.globalAlpha=.18*(1-t);
    ctx.strokeRect(40.5,40.5,CANVAS_WIDTH-81,CANVAS_HEIGHT-81);
    ctx.restore();
  }

  if(content.airStrikes?.length){
    for(const a of content.airStrikes){
      ctx.save();
      if(a.warning>0){
        const t=1-a.warning/Math.max(1,a.warningTotal);
        ctx.globalAlpha=.25+.25*t;
        ctx.fillStyle='#b9663f';
        ctx.beginPath();ctx.ellipse(a.x,a.y+3,a.radius,a.radius*.42,0,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=.8;
        ctx.strokeStyle='#ffd06e';
        ctx.lineWidth=1.5;
        ctx.beginPath();ctx.ellipse(a.x,a.y+3,a.radius*(1.12-.1*t),a.radius*.46,0,0,Math.PI*2);ctx.stroke();
      }else if(a.fall>0){
        const t=1-a.fall/Math.max(1,a.fallTotal);
        const e=t*t*(3-2*t);
        const py=-28+(a.y+28)*e;
        ctx.globalAlpha=.25;
        ctx.fillStyle='#f0a94e';
        ctx.fillRect(a.x-2,py-22,4,20);
        ctx.globalAlpha=1;
        ctx.fillStyle='#69767b';
        ctx.fillRect(a.x-3,py-7,6,9);
        ctx.fillStyle='#c1c8c3';
        ctx.fillRect(a.x-2,py-6,4,3);
        ctx.fillStyle='#f2b84b';
        ctx.fillRect(a.x-2,py+2,4,4);
      }else if(a.impact>0){
        const t=1-a.impact/14;
        ctx.globalAlpha=.35*(1-t);
        ctx.fillStyle='#fff2b0';
        ctx.beginPath();ctx.arc(a.x,a.y,8+t*a.radius*.7,0,Math.PI*2);ctx.fill();
        ctx.globalAlpha=.75*(1-t);
        ctx.strokeStyle='#ffae4d';
        ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(a.x,a.y+2,8+t*a.radius,4+t*a.radius*.42,0,0,Math.PI*2);ctx.stroke();
      }
      ctx.restore();
    }
  }

  for (const p of content.puddles) {
    ctx.globalAlpha = Math.min(0.55, p.life / 200);
    const fire = p.kind === 'fire';
    ctx.fillStyle = p.kind==='radiation'?'#9dbf57':fire?'#ec8c42':p.kind==='smoke'?'#879994':p.kind==='butter'?'#e7c95d':p.life < 80 ? '#3d7fb8' : '#2d6fa8';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.radius ?? 16, (p.radius ?? 16) * .45, 0, 0, Math.PI * 2); ctx.fill();
    if (fire) { ctx.fillStyle = `rgba(255,210,80,${.25 + Math.sin(f * .2) * .1})`; ctx.beginPath(); ctx.ellipse(p.x, p.y - 2, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  // luces doradas de la escalera
  if (content.stairs) drawStairs(ctx, content.stairs, f);

  // puertas
  for (const d of room.doors) {
    const v = DIR_VECTORS[d];
    const target = engine.map.rooms.get(`${room.gx + v.x},${room.gy + v.y}`);
    if(target?.type===RoomType.SECRET && !target.revealed) {
      const t=DOOR_TILE[d],x=t.x*32,y=t.y*32;
      ctx.fillStyle='#233843';ctx.fillRect(x,y,32,32);
      ctx.strokeStyle='#0b1c25';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+15,y+2);ctx.lineTo(x+11,y+13);ctx.lineTo(x+18,y+21);ctx.lineTo(x+14,y+29);ctx.stroke();
      ctx.fillStyle='#a68d57';ctx.fillRect(x+22,y+27,2,2);continue;
    }
    const style = target?.type === RoomType.ITEM ? 'gold'
      : target?.type === RoomType.BOSS ? 'boss' : target?.type===RoomType.SHOP?'green'
      :target?.type===RoomType.GUN_VAN||target?.type===RoomType.MINIBOSS?'orange':target?.type===RoomType.CHOICE||target?.type===RoomType.TREASURE||target?.type===RoomType.SECRET?'purple':'silver';
    const t=DOOR_TILE[d],accessLocked=!!target&&specialRoomLocked(target);
    const doorLocked=!room.cleared||accessLocked;
    drawDoorThresholdAccent(ctx,t.x*TILE_SIZE,t.y*TILE_SIZE,d,style,!doorLocked,f);
    drawKawaiiDoor(ctx,t.x*TILE_SIZE,t.y*TILE_SIZE,d,style,doorLocked,content.doorAnim[d]??0,f,FLOOR_THEMES[Math.min(engine.map.floorIndex??0,FLOOR_THEMES.length-1)]);
    if(room.cleared&&accessLocked&&target){
      const x=t.x*TILE_SIZE,y=t.y*TILE_SIZE,cx=x+16,cy=y+16,cost=specialRoomKeyCost(target);
      ctx.save();
      ctx.fillStyle='rgba(10,14,16,.88)';ctx.fillRect(cx-6,cy-7,12,14);
      ctx.strokeStyle='#c6a866';ctx.lineWidth=1;ctx.strokeRect(cx-5.5,cy-6.5,11,13);
      ctx.fillStyle='#d9bd72';ctx.beginPath();ctx.arc(cx,cy-2,2.2,0,Math.PI*2);ctx.fill();
      ctx.fillRect(cx-1,cy,2,4);
      if(cost===2){ctx.fillStyle='#c6a866';ctx.fillRect(cx-9,cy-1,2,5);ctx.fillRect(cx+7,cy-1,2,5);}
      ctx.restore();
    }
  }

  // obstáculos
  for (let y = 0; y < ROOM_HEIGHT; y++) {
    for (let x = 0; x < ROOM_WIDTH; x++) {
      const t = room.layout[y][x];
      if (t >= OBSTACLE_BASE) {
        const kind=t-OBSTACLE_BASE;
        drawObstacle(ctx,x*TILE_SIZE,y*TILE_SIZE,kind,f,obstacleIntegrity(content,kind,x,y));
      }
    }
  }

  if (room.type === RoomType.ITEM) {
    drawCandle(ctx, TILE_SIZE * 3, CANVAS_HEIGHT / 2 - 30, f);
    drawCandle(ctx, CANVAS_WIDTH - TILE_SIZE * 3 - 8, CANVAS_HEIGHT / 2 - 30, f);
    drawCandle(ctx, TILE_SIZE * 4.5, CANVAS_HEIGHT / 2 + 50, f + 40);
    drawCandle(ctx, CANVAS_WIDTH - TILE_SIZE * 4.5, CANVAS_HEIGHT / 2 + 50, f + 40);
  }

  if (content.chest) drawChest(ctx, content.chest.x, content.chest.y, content.chest.opened, f);
  if (content.pedestal) drawPedestalFull(ctx, content.pedestal, f, engine);
  for(const ped of content.choices ?? []) if(!ped.taken) drawPedestalFull(ctx,ped,f,engine);
  if(content.event) {
    const event=content.event;
    drawPedestal(ctx,event.x-4,event.y+9,f,event.used);
    if(event.kind==='injured') drawDuckSkin(ctx,event.x,event.y,f,'robber','down',false,false,false,false,!event.used);
    else drawItemIcon(ctx,event.x-8,event.y-11,EVENTS[event.kind].icon,32);
  }

  if ((room.type === RoomType.SHOP || room.type === RoomType.GUN_VAN || content.cafe) && content.shopItems) {
    if(room.type===RoomType.GUN_VAN) drawGunVanScene(ctx,f);
    else if(content.cafe) drawCafeScene(ctx,f);
    else drawShopPigeon(ctx, CANVAS_WIDTH / 2 - 8, CANVAS_HEIGHT * 0.22, f);
    for (const it of content.shopItems) {
      if (it.sold) continue;
      drawShopStand(ctx,it.x,it.y,room.type===RoomType.GUN_VAN?'van':content.cafe?'cafe':'shop');
      const shopBob=Math.round(Math.sin(f*.06+it.x*.02));
      drawItemIcon(ctx,it.x-15,it.y-20+shopBob,it.itemId,30);
    }
  }

  if(engine.gameMode==='endless'&&engine.endless.hazardWarning>0&&engine.endless.hazardKind){
    const e=engine.endless,t=1-e.hazardWarning/54;
    ctx.save();ctx.globalAlpha=.16+.24*Math.sin((f+e.hazardWarning)*.42)**2;
    ctx.strokeStyle=e.hazardKind==='laser_cross'?'#ff6f64':e.hazardKind==='hot_corners'?'#ff9d5c':'#e6d66a';
    ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2;
    if(e.hazardKind==='laser_cross'){
      if(e.round%2===0){ctx.fillRect(58,CANVAS_HEIGHT/2-7,CANVAS_WIDTH-116,14);}
      else ctx.fillRect(CANVAS_WIDTH/2-7,56,14,CANVAS_HEIGHT-112);
    } else if(e.hazardKind==='hot_corners'){
      for(const [x,y] of [[66,66],[CANVAS_WIDTH-66,66],[66,CANVAS_HEIGHT-66],[CANVAS_WIDTH-66,CANVAS_HEIGHT-66]]){ctx.beginPath();ctx.arc(x,y,34,0,Math.PI*2);ctx.stroke();}
    } else {
      ctx.beginPath();ctx.ellipse(CANVAS_WIDTH/2,CANVAS_HEIGHT/2,92,76,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();void t;
  }

  for (const p of content.pickups) {
    const finiteLife=p.lifetime<99999;
    const blinkWindow=180;
    const blinkFast=p.lifetime<=60;
    const blinkOn=!finiteLife||p.lifetime>blinkWindow||(Math.floor(p.lifetime/(blinkFast?4:8))%2===0);
    if(!blinkOn) continue;

    ctx.save();
    if(finiteLife&&p.lifetime<=blinkWindow){
      const lifeFade=Math.max(.45,Math.min(1,p.lifetime/blinkWindow+.35));
      ctx.globalAlpha=lifeFade;
    }
    const food=p.type==='hp'||p.type==='sandwich'||p.type==='baguette'||p.type==='croissant'||p.type==='torta'||p.type==='pan_dorado';
    if(p.type==='bank_key'){
      drawGroundLootBase(ctx,p.x,p.y,'#e6c56f',f,.20,14);
      drawBankKey(ctx,p.x-8,p.y-13,f,16);
      ctx.globalAlpha=.32+.12*Math.sin(f*.10);
      ctx.strokeStyle='#f2dda0';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.x,p.y+4,11,4,0,0,Math.PI*2);ctx.stroke();
    }else if(food){
      const premium=p.type==='pan_dorado';
      drawGroundLootBase(ctx,p.x,p.y,premium?'#f4d03f':'#e98586',f,premium?.19:.10,premium?15:13);
      const bob=Math.round(Math.sin(f*.08+p.x*.02));
      drawItemIcon(ctx,p.x-14,p.y-17+bob,p.type,28,premium?'#f4d03f':undefined);
      ctx.globalAlpha*=premium?.55:.24;
      ctx.strokeStyle=premium?'#fff0a0':'#ffb6b2';ctx.lineWidth=1;
      ctx.beginPath();ctx.arc(p.x,p.y-2,premium?11:8,0,Math.PI*2);ctx.stroke();
    }else{
      if(engine.gameMode==='endless'){
        const golden=p.type==='golden_crumb',previousAlpha=ctx.globalAlpha;
        ctx.globalAlpha=previousAlpha*(golden?.24:.10);ctx.strokeStyle=golden?'#f4d03f':'#d79045';ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(p.x,p.y+4,golden?8:7,golden?4:3,0,0,Math.PI*2);ctx.stroke();
        if(golden){ctx.globalAlpha=previousAlpha*(.12+.06*Math.sin(f*.12));ctx.beginPath();ctx.arc(p.x,p.y,10,0,Math.PI*2);ctx.stroke();}
        ctx.globalAlpha=previousAlpha;
      }
      if(p.type==='golden_crumb')drawCoin(ctx,p.x,p.y,f,true,true);
      else drawCrumbCluster(ctx,p.x-8,p.y-11,f,16,true);
    }
    ctx.restore();
  }
  for (const it of content.items) {
    const fy=it.y+Math.sin(f*.07+it.x*.015)*2;
    const def=WEAPONS[it.itemId]??ITEMS[it.itemId]??ACTIVE_ITEMS[it.itemId];
    const rarityColor=RARITY_COLORS[def?.rarity ?? 3];
    const cursed=!!ITEMS[it.itemId]?.cursed;
    const categoryColor=cursed?'#9b5bb0':it.isWeapon?'#66c7ff':it.isActive?'#c98cff':rarityColor;
    const auraStrength=cursed?.24:it.isWeapon?.15:it.isActive?.18:.12+(def?.rarity??0)*.018;

    drawGroundLootBase(ctx,it.x+8,it.y+8,categoryColor,f,auraStrength,14+(def?.rarity??0));
    if((def?.rarity??0)>=3||cursed){
      const beamH=14+(def?.rarity??0)*3;
      const g=ctx.createLinearGradient(it.x+8,fy+12,it.x+8,fy-beamH);
      g.addColorStop(0,categoryColor+'00');g.addColorStop(.55,categoryColor+'18');g.addColorStop(1,categoryColor+'00');
      ctx.fillStyle=g;ctx.fillRect(it.x+1,fy-beamH,14,beamH+24);
    }
    drawItemIcon(ctx,it.x-7,fy-7,it.itemId,30,rarityColor);
    if(it.isWeapon){
      ctx.globalAlpha=.58;ctx.strokeStyle='#8edcff';ctx.beginPath();ctx.moveTo(it.x-1,fy+24);ctx.lineTo(it.x+17,fy+24);ctx.stroke();ctx.globalAlpha=1;
    }else if(it.isActive){
      ctx.globalAlpha=.62;ctx.strokeStyle='#d7a5ff';ctx.beginPath();ctx.arc(it.x+8,fy+8,17,Math.PI*.15,Math.PI*.85);ctx.stroke();ctx.globalAlpha=1;
    }
    if((def?.rarity??0)>=4&&f%26<8){
      ctx.fillStyle=categoryColor;ctx.globalAlpha=.75;
      ctx.fillRect(it.x-2,fy+1,2,2);ctx.fillRect(it.x+20,fy-3,1,1);ctx.globalAlpha=1;
    }
  }

  for (const e of content.enemies) drawEnemy(ctx, e, f, engine);
  for(const d of engine.deathEchoes) {
    const floorDeath=d.enemy.isBoss&&!!BOSSES[d.enemy.bossType],subDeath=d.enemy.isBoss&&!!SUBBOSSES[d.enemy.bossType];
    const familyLife=d.enemy.isBoss?0:d.enemy.type==='dron_policial'||d.enemy.type==='toaster_turret'?28:
      d.enemy.type==='rolling_bagel'||d.enemy.type==='evil_croissant'?18:
      d.enemy.type==='policia_antidisturbios'||d.enemy.type==='guard_goose'?24:20;
    const maxLife=floorDeath?68:subDeath?54:d.enemy.isBoss?46:familyLife;
    const deathT=clamp(d.life/maxLife,0,1);
    if(d.enemy.isBoss){
      const burst=1-deathT,cx=d.enemy.x+d.enemy.size/2,cy=d.enemy.y+d.enemy.size/2;
      ctx.save();
      ctx.globalAlpha=deathT*(floorDeath?.58:subDeath?.46:.34);
      ctx.strokeStyle=floorDeath?'#ffd85a':subDeath?'#ff9b68':'#f4d03f';
      ctx.lineWidth=floorDeath?2:1.5;
      ctx.beginPath();ctx.arc(cx,cy,14+burst*(floorDeath?54:38),0,Math.PI*2);ctx.stroke();
      if(floorDeath){ctx.globalAlpha*=.55;ctx.beginPath();ctx.arc(cx,cy,26+burst*78,0,Math.PI*2);ctx.stroke();}
      ctx.restore();
    }
    ctx.save();ctx.globalAlpha=deathT;
    const dcx=d.enemy.x+d.enemy.size/2,dcy=d.enemy.y+d.enemy.size/2,burst=1-deathT;
    ctx.translate(dcx,dcy);
    let drot=(1-deathT)*(floorDeath?.7:1.05),sx=.32+deathT*.68,sy=.18+deathT*.82,dy=0;
    if(!d.enemy.isBoss){
      switch(d.enemy.type){
        case 'dron_policial':
        case 'toaster_turret':
          drot=burst*2.2; sx=.55+deathT*.45; sy=.45+deathT*.55; dy=burst*5;
          break;
        case 'rolling_bagel':
          drot=burst*4.8; sx=.68+deathT*.32; sy=.32+deathT*.68; dy=burst*3;
          break;
        case 'evil_croissant':
          drot=burst*(d.enemy.id%2?1.6:-1.6);sx=.42+deathT*.58;sy=.25+deathT*.75;dy=burst*6;
          break;
        case 'policia_antidisturbios':
        case 'guard_goose':
          drot=burst*(d.enemy.id%2?.55:-.55);sx=.78+deathT*.22;sy=.18+deathT*.82;dy=burst*7;
          break;
        default:
          drot=burst*(d.enemy.id%2?.95:-.95);dy=burst*5;
      }
    }
    ctx.translate(0,dy);ctx.rotate(drot);ctx.scale(sx,sy);
    if(d.enemy.isBoss) drawBoss(ctx,-d.enemy.size/2,-d.enemy.size/2,d.enemy.bossType,f,0,1,false,d.enemy.bossPhase,0,d.enemy.bossParts);
    else if(!drawKawaiiEnemy(ctx,d.enemy.type,-d.enemy.size/2,-d.enemy.size/2,d.enemy.size,f,false,1,{dead:true})) {
      switch(d.enemy.type) {
        case 'toaster_turret':drawToasterTurret(ctx,-10,-10,f,false);break;
        case 'rolling_bagel':drawRollingBagel(ctx,-8,-8,f,false);break;
        case 'evil_croissant':drawEvilCroissant(ctx,-8,-8,f,false);break;
        case 'banker_chicken':drawBankerChicken(ctx,-8,-8,f,false);break;
        case 'guard_goose':drawGuardGoose(ctx,-10,-10,f,false);break;
        case 'dron_policial':drawDronPolicial(ctx,-8,-8,f,false);break;
        case 'policia_rapido':drawPoliciaRapido(ctx,-8,-8,f,false,1);break;
        case 'policia_escopeta':drawPoliciaEscopeta(ctx,-9,-9,f,false,1,0);break;
        case 'policia_antidisturbios':drawPoliciaAntidisturbios(ctx,-11,-11,f,false,{x:0,y:1},false,true);break;
        case 'policia_pato':drawPoliciaPato(ctx,-8,-8,f,false,1);break;
        default:drawSecurityPigeon(ctx,-8,-8,f,false);
      }
    }
    ctx.restore();

    if(!d.enemy.isBoss){
      const burst=1-deathT,cx=d.enemy.x+d.enemy.size/2,cy=d.enemy.y+d.enemy.size/2;
      ctx.save();ctx.globalAlpha=deathT*.55;
      const tech=d.enemy.type==='dron_policial'||d.enemy.type==='toaster_turret';
      const bread=d.enemy.type==='rolling_bagel'||d.enemy.type==='evil_croissant';
      const heavy=d.enemy.type==='policia_antidisturbios'||d.enemy.type==='guard_goose';
      const col=tech?'#8fb5c0':bread?'#d9a263':heavy?'#8b9aa2':'#e7e1d5';
      ctx.fillStyle=col;
      const pieces=heavy?5:tech?4:3;
      for(let i=0;i<pieces;i++){
        const a=i/pieces*Math.PI*2+(d.enemy.id%11)*.2,r=4+burst*(tech?15:heavy?12:10);
        const px=Math.round(cx+Math.cos(a)*r),py=Math.round(cy+Math.sin(a)*r*.65-burst*3);
        ctx.fillRect(px,py,tech?2:bread?2:1,tech?2:1);
      }
      ctx.globalAlpha=deathT*.28;ctx.strokeStyle=col;ctx.beginPath();ctx.ellipse(cx,cy+5,5+burst*(heavy?17:12),2+burst*5,0,0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }
  }
  // Al ensanchar el mundo, cada píxel lógico ocupa menos pantalla. Escalamos
  // sólo la REPRESENTACIÓN de las balas (no hitboxes ni daño) para mantener
  // legibilidad y separar claramente fuego aliado de fuego enemigo.
  const projectileRoomRatio=Math.max(1,CANVAS_WIDTH/UI_BASE_WIDTH);
  const projectileVisualBase=Math.min(1.42,1+(projectileRoomRatio-1)*.58);
  for (const p of engine.projectiles) {
    ctx.save();
    ctx.translate(p.x,p.y);
    const speed=Math.hypot(p.vx,p.vy)||1,dx=p.vx/speed,dy=p.vy/speed;
    const directional=p.friendly&&BALLISTIC_PLAYER_PROJECTILES.has(p.type)||p.type==='enemy_bullet'||p.type==='pistol'||p.type==='buckshot'||p.type==='drone_shot'||p.type==='sniper_baguette';
    if(directional)ctx.rotate(Math.atan2(p.vy,p.vx));
    const projectileVisualScale=p.friendly?projectileVisualBase:Math.min(1.55,projectileVisualBase*1.08);
    ctx.scale(projectileVisualScale,projectileVisualScale);

    // Halo de peligro: muy tenue pero suficiente para que el fuego enemigo no
    // se pierda contra mármol, oro, reflejos o props de los pisos nuevos.
    if(!p.friendly){
      ctx.globalAlpha=.16;ctx.fillStyle='#ff4f6d';ctx.beginPath();ctx.arc(0,0,p.type==='buckshot'?5.2:6.2,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.1;ctx.fillStyle='#ffc2cb';ctx.beginPath();ctx.arc(0,0,p.type==='buckshot'?3.2:4,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    } else if(BALLISTIC_PLAYER_PROJECTILES.has(p.type)) {
      // Balas del pato: halo crema y rosa (el fuego enemigo sigue naranja).
      ctx.globalAlpha=.14;ctx.fillStyle='#ffb3c8';ctx.beginPath();ctx.arc(0,0,p.type==='buckshot_player'?4.2:5.2,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.16;ctx.fillStyle='#fff1b8';ctx.beginPath();ctx.arc(0,0,p.type==='buckshot_player'?2.8:3.5,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    }

    // Estela corta y orientada para leer velocidad/dirección sin blur ni filtros.
    if(speed>1.8&&(directional||p.type==='coin_proj'||p.type==='toast'||p.type==='dough_ball')){
      ctx.save();
      if(!directional)ctx.rotate(Math.atan2(p.vy,p.vx));
      const hostile=!p.friendly;
      ctx.globalAlpha=hostile?.19:.18;ctx.fillStyle=hostile?'#e87620':'#ffb3c8';
      ctx.fillRect(-Math.min(16,5+speed*1.7),-1,Math.min(12,3+speed),2);
      ctx.globalAlpha=hostile?.13:.12;ctx.fillStyle=hostile?'#fca12d':'#ffe3a3';
      ctx.fillRect(-Math.min(13,4+speed*1.45),-1,Math.min(9,2+speed*.85),2);
      ctx.globalAlpha=hostile?.08:.075;ctx.fillStyle=hostile?'#fbd748':'#fff6d8';
      ctx.fillRect(-Math.min(20,7+speed*2.2),0,Math.min(9,2+speed*.72),1);
      ctx.restore();
    }

    if(p.nuclear){
      // El antiguo aura era un fillRect verde y se veía como un cuadrado
      // pegado al proyectil. Ahora el efecto es radial, pixel-art y barato:
      // dos halos circulares + una estela corta en la dirección del disparo.
      ctx.globalAlpha=.12;
      ctx.fillStyle='#96e05e';
      ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.20;
      ctx.beginPath();ctx.arc(0,0,5.5,0,Math.PI*2);ctx.fill();

      ctx.globalAlpha=.18;
      ctx.fillStyle='#c9f58f';
      ctx.beginPath();ctx.arc(-dx*6,-dy*6,2.6,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.10;
      ctx.beginPath();ctx.arc(-dx*10,-dy*10,1.8,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=1;
      ctx.scale(1.42,1.42);
    }

    drawProjectile(ctx,0,0,p.type,f);
    ctx.restore();
  }
  for (const g of engine.grenades) {
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.beginPath(); ctx.ellipse(g.x, g.y + 4, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(g.x, g.y - g.z); ctx.rotate(g.rot);
    drawItemIcon(ctx, -12, -12, 'bread_grenade', 24);
    ctx.restore();
    if (!g.airborne) {
      ctx.strokeStyle = g.fuse < 12 && f % 6 < 3 ? '#ff6b4a' : '#d4a574';
      ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(g.x, g.y, 10, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  const p = engine.player;
  const aimDir=duckAimDir(p.facingAngle);
  const b=getBuild(p);
  for(const child of p.companions) {
    ctx.save();ctx.translate(child.x+8,child.y+8);ctx.scale(.72,.72);
    if(child.kind==='chicken')drawBankerChicken(ctx,-8,-8,f,false);
    else {drawDuck(ctx,-8,-8,f*.7,'down',p.moving);if(child.kind==='guard'){ctx.fillStyle=p.guardianCooldown>0?'#4a5f6b':'#b3dce0';ctx.fillRect(3,0,7,9);}}
    ctx.restore();
  }
  if(b.aura>0) {
    ctx.globalAlpha=.17;ctx.strokeStyle='#a6bc70';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.x+7,p.y+8,52,42,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  }
  if(engine.decoy) drawItemIcon(ctx,engine.decoy.x-12,engine.decoy.y-12,engine.decoy.explosive?'fake_alarm':'duck_decoy',24);
  if(engine.remoteBomb) drawItemIcon(ctx,engine.remoteBomb.x-12,engine.remoteBomb.y-12,'remote_bomb',24);
  if(engine.drone) drawItemIcon(ctx,engine.drone.x-12,engine.drone.y-12,'crumb_drone',20);
  if(p.quackWave>0) {
    ctx.save();ctx.strokeStyle='#f4d384';ctx.globalAlpha=p.quackWave/24;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(p.x+7,p.y+8,10+(24-p.quackWave)*4,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  if(p.trayTimer>0) {
    ctx.save();ctx.translate(p.x+7+Math.cos(p.facingAngle)*17,p.y+8+Math.sin(p.facingAngle)*17);ctx.rotate(p.facingAngle);
    ctx.fillStyle='#b8d6d4';ctx.fillRect(-2,-14,4,28);ctx.restore();
  }
  if (p.activeItem === 'bread_grenade' && p.activeItemCooldown <= 0 && p.hp > 0) {
    const land = grenadeLanding(engine);
    ctx.save();
    ctx.globalAlpha = .28 + Math.sin(f * .12) * .08;
    ctx.strokeStyle = '#e8c99b';
    ctx.beginPath(); ctx.ellipse(land.x, land.y, 14, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1; ctx.restore();
  }
  if (p.hp > 0) {
    // Presencia del protagonista: sombra material + acento de la skin. La
    // silueta sigue siendo la misma y no afecta la hitbox.
    const skinVisual=getSkin(engine.equippedSkin);
    // El anillo se va llenando: completo y fuera de la vista, ya puedes esquivar otra vez.
    if(p.dashCooldown>0){
      const falta=clamp(p.dashCooldown/Math.max(1,45*b.dashCooldown),0,1);
      for(const [w,c,fin] of [[3.2,'#1d1026',1],[1.6,'#1fd3c0',1-falta]] as const){ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.ellipse(p.x+7,p.y+17,13,5,0,-Math.PI/2,-Math.PI/2+Math.PI*2*fin);ctx.stroke();}
    }
    ctx.save();
    ctx.globalAlpha=.34;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(p.x+7,p.y+9+12.6*PLAYER_ART_SCALE,8.2*PLAYER_ART_SCALE,2.7*PLAYER_ART_SCALE,0,0,Math.PI*2);ctx.fill();
    if(p.dashTimer>0||p.interactFlash>0){
      const life=p.dashTimer>0?clamp(p.dashTimer/12,0,1):clamp((p.interactFlash??0)/12,0,1);
      ctx.globalAlpha=.10+.16*life;ctx.strokeStyle=skinVisual.accent;ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(p.x+7,p.y+14,12+life*5,5+life*2,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();

    if(p.dashTimer>0){
      // Rastro de estrellitas detrás del dash.
      const dl=clamp(p.dashTimer/12,0,1);
      for(let i=0;i<4;i++){
        const back=8+i*6+(1-dl)*6,wob=Math.sin(f*.6+i*1.9)*3;
        kawaiiSparkle(ctx,p.x+7-p.dashDir.x*back+p.dashDir.y*wob,p.y+9-p.dashDir.y*back-p.dashDir.x*wob,
          1.6+((i+Math.floor(f/3))%2)*.9,i%2?'#ffc6d8':'#fff1a8',(.85-i*.17)*dl);
      }
      for(let i=4;i>=1;i--){
        ctx.save();
        ctx.globalAlpha=.045+i*.045;
        const ox=-p.dashDir.x*(i*5+3),oy=-p.dashDir.y*(i*5+3);
        ctx.translate(p.x+ox+7,p.y+oy+9);
        const horizontal=Math.abs(p.dashDir.x)>=Math.abs(p.dashDir.y);
        ctx.scale((horizontal?1.12:.9)*PLAYER_ART_SCALE,(horizontal?.88:1.1)*PLAYER_ART_SCALE);
        drawDuckSkin(ctx,-7,-9,f-i*2,engine.equippedSkin,aimDir,true,false,true,p.shootFlash>0,false,true,p.facingAngle);
        ctx.restore();
      }
      ctx.save();
      const dashLife=clamp(p.dashTimer/12,0,1);
      ctx.globalAlpha=.22+.18*dashLife;ctx.strokeStyle='#fff0a6';ctx.lineWidth=1;
      for(let i=-2;i<=2;i++){
        const side=i*3.2;
        const px=p.x+7-p.dashDir.x*(10+Math.abs(i)*2)+p.dashDir.y*side;
        const py=p.y+8-p.dashDir.y*(10+Math.abs(i)*2)-p.dashDir.x*side;
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-p.dashDir.x*(14+Math.abs(i)*3),py-p.dashDir.y*(14+Math.abs(i)*3));ctx.stroke();
      }
      ctx.globalAlpha=.12;ctx.fillStyle='#d9f2df';ctx.beginPath();ctx.ellipse(p.x+7-p.dashDir.x*5,p.y+10-p.dashDir.y*5,10,5,Math.atan2(p.dashDir.y,p.dashDir.x),0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    drawArmedPlayer(ctx,p,activeWeapon(p),engine.equippedSkin,aimDir,f);
    if(p.iFrames>0&&p.dashTimer<=0&&Math.floor(f*.35)%2===0){
      ctx.save();ctx.globalAlpha=.18;ctx.strokeStyle='#fff4d8';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.x+7,p.y+9,11*PLAYER_ART_SCALE,12*PLAYER_ART_SCALE,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
  }else{
    // El pato no desaparece al morir: cae y deja un último eco de plumas.
    const death=clamp(p.deathTimer/75,0,1),fall=1-death;
    ctx.save();
    ctx.globalAlpha=Math.max(.22,death);
    ctx.translate(p.x+7,p.y+10+fall*5);
    ctx.rotate((p.dir==='left'?-1:1)*fall*.95);
    ctx.scale(PLAYER_ART_SCALE,(.35+death*.65)*PLAYER_ART_SCALE);
    drawDuckSkin(ctx,-7,-9,f,engine.equippedSkin,p.dir,false,true,false,false);
    ctx.restore();
    // Estrellitas de mareo sobre el pato derrotado.
    ctx.save();ctx.globalAlpha=Math.min(1,.35+fall);drawDizzyStars(ctx,p.x+7,p.y-3+fall*7,f,7);ctx.restore();
    ctx.save();ctx.globalAlpha=.18*death;ctx.strokeStyle='#f4d384';ctx.beginPath();ctx.ellipse(p.x+7,p.y+15,10+fall*12,3+fall*3,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }

  // Segunda pasada de profundidad: props altos ocultan parcialmente a actores
  // que están detrás, sin taparlos cuando caminan por delante.
  drawForegroundProps(ctx,engine,room,content,f);

  for (const pt of engine.particles) drawParticle(ctx, pt.x, pt.y, pt.type, pt.life, pt.color);

  ctx.restore();

  // Daño recibido: la orilla de la pantalla se enrojece, con el pollito en el centro limpio.
  const ex=vx+vw/2,ey=vy+vh/2,radio=Math.hypot(vw,vh)/2;
  if(p.flash>0){
    const a=clamp(p.flash/10,0,1);
    const hurt=ctx.createRadialGradient(p.x+7,p.y+8,18,p.x+7,p.y+8,radio*1.1);
    hurt.addColorStop(0,'rgba(150,25,28,0)');
    hurt.addColorStop(.6,`rgba(150,25,28,${.05*a})`);
    hurt.addColorStop(1,`rgba(180,28,32,${.32*a})`);
    ctx.fillStyle=hurt;ctx.fillRect(vx,vy,vw,vh);
  }

  // Orillas apenas más oscuras: la vista se va al centro.
  const orilla=ctx.createRadialGradient(ex,ey,radio*.62,ex,ey,radio*1.05);
  orilla.addColorStop(0,'rgba(29,16,38,0)');orilla.addColorStop(1,'rgba(29,16,38,.42)');
  ctx.fillStyle=orilla;ctx.fillRect(vx,vy,vw,vh);
  if(p.hp<=1.5&&p.hp>0) {
    const late=engine.settings.reduceMotion?0:Math.sin(f*.09)*.06;
    const danger=ctx.createRadialGradient(ex,ey,radio*.5,ex,ey,radio);
    danger.addColorStop(0,'rgba(170,20,36,0)');danger.addColorStop(1,`rgba(170,20,36,${.38+late})`);
    ctx.fillStyle=danger;ctx.fillRect(vx,vy,vw,vh);
  }

  // Cambio de sala: se cierra y se abre una cortina metálica en la dirección en que caminas.
  if (engine.transition.active) {
    const t=clamp(engine.transition.timer/engine.transition.total,0,1);
    const close=t<.5?smoothStep(0,.5,t):1-smoothStep(.5,1,t);
    const dir=engine.transition.dir,lado=dir==='E'||dir==='W';
    ctx.save();
    ctx.fillStyle=`rgba(29,16,38,${.2+.5*close})`;ctx.fillRect(vx,vy,vw,vh);
    const largo=Math.round((lado?vw:vh)*.52*close);
    for(const [c,d] of [['#1d1026',0],['#4a3558',3]] as const){
      ctx.fillStyle=c;const g=d?d:largo;if(largo<=0)continue;
      if(lado){ctx.fillRect(vx+(d?largo-d:0),vy,g,vh);ctx.fillRect(vx+vw-largo,vy,g,vh);}
      else{ctx.fillRect(vx,vy+(d?largo-d:0),vw,g);ctx.fillRect(vx,vy+vh-largo,vw,g);}
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// El fondo arquitectónico es estático durante una sala. Se cachea a 2x,
// exactamente la misma densidad del mundo, y sólo se reconstruye al cambiar de
// sala/tema. Esto elimina los picos periódicos que se sentían como "trabones".
const ROOM_BACKDROP_SCALE=2;
let roomBackdropCanvas:HTMLCanvasElement|null=null;
let roomBackdropCtx:CanvasRenderingContext2D|null=null;
let roomBackdropRef:ReturnType<typeof currentRoomOf>|null=null;
let roomBackdropDeco='';
let roomBackdropSpecial=false;

function drawRoomBackdropCached(
  ctx:CanvasRenderingContext2D,
  room:ReturnType<typeof currentRoomOf>,
  theme:FloorTheme,
  f:number,
  special:boolean,
){
  if(!roomBackdropCanvas){
    roomBackdropCanvas=document.createElement('canvas');
    roomBackdropCanvas.width=CANVAS_WIDTH*ROOM_BACKDROP_SCALE;
    roomBackdropCanvas.height=CANVAS_HEIGHT*ROOM_BACKDROP_SCALE;
    roomBackdropCtx=roomBackdropCanvas.getContext('2d',{alpha:false});
  }
  const rebuild=!!roomBackdropCtx&&(
    roomBackdropRef!==room||
    roomBackdropDeco!==theme.deco||
    roomBackdropSpecial!==special
  );
  if(rebuild&&roomBackdropCtx&&roomBackdropCanvas){
    const b=roomBackdropCtx;
    b.setTransform(1,0,0,1,0,0);
    b.clearRect(0,0,roomBackdropCanvas.width,roomBackdropCanvas.height);
    b.setTransform(ROOM_BACKDROP_SCALE,0,0,ROOM_BACKDROP_SCALE,0,0);
    b.imageSmoothingEnabled=false;
    const sampledFrame=f;
    // Escenario kawaii: piso, muros, alfombra y luces en la rejilla de píxel de los personajes.
    const rugRoom=room.type!==RoomType.COMBAT&&room.type!==RoomType.CHALLENGE||((room.gx+room.gy)&1)===0;
    drawKawaiiRoomBackdrop(b,room.layout,theme,sampledFrame,room.type!==RoomType.START,rugRoom&&room.type!==RoomType.ITEM);
    roomBackdropRef=room;
    roomBackdropDeco=theme.deco;
    roomBackdropSpecial=special;
  }
  if(roomBackdropCanvas){
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(roomBackdropCanvas,0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
    ctx.restore();
  }
}

function doorAccentColor(style:string){
  return style==='gold'?'#e6c56f':
    style==='boss'?'#e06b60':
    style==='green'?'#78c99a':
    style==='orange'?'#d99a55':
    style==='purple'?'#bd91d5':
    '#8fb3bd';
}

function drawDoorThresholdAccent(
  ctx:CanvasRenderingContext2D,x:number,y:number,dir:'N'|'S'|'E'|'W',
  style:string,open:boolean,frame:number,
){
  const accent=doorAccentColor(style),pulse=.5+.5*Math.sin(frame*.075+x*.01+y*.01);
  ctx.save();

  // Luz proyectada hacia el interior: hace que una salida abierta sea
  // reconocible de inmediato sin añadir flechas o marcadores flotantes.
  if(open){
    let g:CanvasGradient;
    if(dir==='N'){
      g=ctx.createLinearGradient(0,y+26,0,y+72);
      g.addColorStop(0,accent+'42');g.addColorStop(1,accent+'00');
      ctx.fillStyle=g;ctx.fillRect(x+3,y+26,26,46);
      ctx.globalAlpha=.46+.12*pulse;ctx.fillStyle=accent;ctx.fillRect(x+5,y+31,22,1);
    }else if(dir==='S'){
      g=ctx.createLinearGradient(0,y+6,0,y-38);
      g.addColorStop(0,accent+'42');g.addColorStop(1,accent+'00');
      ctx.fillStyle=g;ctx.fillRect(x+3,y-38,26,46);
      ctx.globalAlpha=.46+.12*pulse;ctx.fillStyle=accent;ctx.fillRect(x+5,y,22,1);
    }else if(dir==='W'){
      g=ctx.createLinearGradient(x+26,0,x+72,0);
      g.addColorStop(0,accent+'42');g.addColorStop(1,accent+'00');
      ctx.fillStyle=g;ctx.fillRect(x+26,y+3,46,26);
      ctx.globalAlpha=.46+.12*pulse;ctx.fillStyle=accent;ctx.fillRect(x+31,y+5,1,22);
    }else{
      g=ctx.createLinearGradient(x+6,0,x-38,0);
      g.addColorStop(0,accent+'42');g.addColorStop(1,accent+'00');
      ctx.fillStyle=g;ctx.fillRect(x-38,y+3,46,26);
      ctx.globalAlpha=.46+.12*pulse;ctx.fillStyle=accent;ctx.fillRect(x,y+5,1,22);
    }
  }

  // Indicadores integrados al marco. Cerrado = rojo tenue; disponible = color
  // de la sala destino. Son decoración del marco, no controles.
  const lamp=open?accent:'#c95f58';
  ctx.globalAlpha=open?.82:.70;ctx.fillStyle=lamp;
  if(dir==='N'||dir==='S'){
    const ly=dir==='N'?y+25:y+5;
    ctx.fillRect(x+3,ly,2,3);ctx.fillRect(x+27,ly,2,3);
  }else{
    const lx=dir==='W'?x+25:x+5;
    ctx.fillRect(lx,y+3,3,2);ctx.fillRect(lx,y+27,3,2);
  }
  ctx.restore();
}


function drawRoomFloor(ctx: CanvasRenderingContext2D, room: ReturnType<typeof currentRoomOf>, content: RoomContent, f: number, floorIndex: number) {
  const th=FLOOR_THEMES[Math.min(floorIndex,FLOOR_THEMES.length-1)];
  const itemRoom=room.type===RoomType.ITEM;
  const itemTheme={
    floor:['#29252a','#332d32','#1b181c'],
    wall:['#40383d','#2d282c'],
    trim:'#c6a866',
    glow:'#e2c88b',
    deco:'vault',
  };
  const theme=itemRoom?itemTheme:th;

  drawRoomBackdropCached(ctx,room,theme,f,itemRoom);

  const cx=CANVAS_WIDTH/2,cy=CANVAS_HEIGHT/2;
  ctx.save();

  if(itemRoom){
    // Sala privada de inversión/valores: piedra oscura, alfombra borgoña y latón.
    ctx.fillStyle='rgba(38,18,23,.38)';
    ctx.fillRect(cx-72,cy-58,144,116);
    ctx.strokeStyle='rgba(198,168,102,.42)';ctx.lineWidth=1;
    ctx.strokeRect(cx-72.5,cy-58.5,145,117);
    ctx.strokeStyle='rgba(226,200,139,.17)';
    ctx.strokeRect(cx-65.5,cy-51.5,131,103);
    ctx.fillStyle='rgba(119,40,48,.20)';
    ctx.fillRect(cx-60,cy-46,120,92);

    // Medallón central muy discreto.
    ctx.globalAlpha=.18;ctx.strokeStyle='#c6a866';
    ctx.beginPath();ctx.ellipse(cx,cy,34,18,0,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.ellipse(cx,cy,25,12,0,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=1;

    for(let i=0;i<8;i++){
      const t=(f*.010+i*.125)%1;
      const px=cx+Math.sin(i*2.1+f*.008)*56;
      const py=CANVAS_HEIGHT-48-t*170;
      ctx.globalAlpha=(1-t)*.28;
      ctx.fillStyle=i%3===0?'#e6c56f':'#d8c7a4';
      ctx.fillRect(px,py,1+(i%3===0?1:0),1);
    }
    ctx.globalAlpha=1;
  }else if(room.type===RoomType.SHOP){
    // Oficina privada / corredor de compra: alfombra verde botella con borde de latón.
    const x=TILE_SIZE+34,y=TILE_SIZE+50,w=CANVAS_WIDTH-TILE_SIZE*2-68,h=CANVAS_HEIGHT-TILE_SIZE*2-76;
    ctx.fillStyle='rgba(17,43,35,.28)';ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='rgba(184,149,91,.32)';ctx.strokeRect(x+.5,y+.5,w-1,h-1);
    ctx.strokeStyle='rgba(213,190,139,.12)';ctx.strokeRect(x+6.5,y+6.5,w-13,h-13);
  }else if(room.type===RoomType.GUN_VAN){
    // El furgón sigue siendo clandestino, pero está estacionado sobre suelo bancario real.
    ctx.fillStyle='rgba(4,7,9,.24)';ctx.fillRect(TILE_SIZE,TILE_SIZE,CANVAS_WIDTH-TILE_SIZE*2,CANVAS_HEIGHT-TILE_SIZE*2);
    ctx.globalAlpha=.15;ctx.fillStyle='#bd835c';
    for(let x=90;x<CANVAS_WIDTH-70;x+=70)ctx.fillRect(x,286,34,2);
    ctx.globalAlpha=1;
  }else if(room.type===RoomType.BOSS||room.type===RoomType.SUBBOSS){
    const accent=room.type===RoomType.BOSS?'#b64f48':'#9f7657';
    ctx.globalAlpha=.08;ctx.strokeStyle=accent;ctx.lineWidth=2;
    ctx.strokeRect(45,45,CANVAS_WIDTH-90,CANVAS_HEIGHT-90);
    ctx.globalAlpha=.035;ctx.fillStyle=accent;
    ctx.fillRect(TILE_SIZE,TILE_SIZE,CANVAS_WIDTH-TILE_SIZE*2,CANVAS_HEIGHT-TILE_SIZE*2);
    ctx.globalAlpha=1;
    if(content.stairs){
      ctx.fillStyle='rgba(230,197,111,'+(0.045+Math.sin(f*.04)*.025)+')';
      ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
    }
  }else if(room.type===RoomType.TREASURE||room.type===RoomType.SECRET){
    const g=ctx.createRadialGradient(cx,cy,8,cx,cy,160);
    g.addColorStop(0,'rgba(230,197,111,.12)');
    g.addColorStop(.55,'rgba(184,149,91,.045)');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
    ctx.globalAlpha=.20;ctx.strokeStyle='#c6a866';
    ctx.strokeRect(cx-70.5,cy-48.5,141,97);
    ctx.globalAlpha=.08;ctx.strokeRect(cx-61.5,cy-40.5,123,81);
    ctx.globalAlpha=1;
  }else if(room.type===RoomType.CHOICE){
    ctx.globalAlpha=.13;ctx.strokeStyle='#a88c62';
    ctx.beginPath();ctx.ellipse(cx,cy,92,52,0,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.ellipse(cx,cy,74,39,0,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=1;
  }else if(room.type===RoomType.CHALLENGE){
    // Pista de seguridad integrada en la piedra, sin convertir el suelo en arena genérica.
    ctx.globalAlpha=.11;ctx.strokeStyle='#8faeb7';ctx.setLineDash([10,7]);
    ctx.strokeRect(56.5,54.5,CANVAS_WIDTH-113,CANVAS_HEIGHT-109);
    ctx.setLineDash([]);ctx.globalAlpha=1;
  }

  ctx.restore();
}

function drawStairs(ctx: CanvasRenderingContext2D, st: NonNullable<RoomContent['stairs']>, f: number) {
  const px=st.x,py=st.y,glow=.35+Math.sin(f*.06)*.18;
  ctx.save();
  ctx.globalAlpha=.42;ctx.fillStyle='#020508';ctx.beginPath();ctx.ellipse(px+16,py+29,25,8,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  const g=ctx.createLinearGradient(px,py-40,px,py+36);
  g.addColorStop(0,'rgba(244,208,63,'+(.28*glow*st.glow)+')');g.addColorStop(1,'rgba(244,208,63,0)');
  ctx.fillStyle=g;ctx.fillRect(px-22,py-44,76,80);
  ctx.globalAlpha=1;
  // Escotilla kawaii con escalones y flecha dorada que rebota.
  if(drawKawaiiExtra(ctx,'stairs',px,py)){
    const b=Math.round(Math.abs(Math.sin(f*.1))*2);
    ctx.fillStyle='#fff0a3';ctx.globalAlpha=.5+.4*glow;ctx.fillRect(px+15,py-8+b,2,4);ctx.fillRect(px+13,py-5+b,6,1);ctx.fillRect(px+14,py-4+b,4,1);
    ctx.restore();return;
  }
  ctx.fillStyle='#080c12';ctx.fillRect(px-3,py-3,38,35);
  ctx.strokeStyle='#343d48';ctx.lineWidth=1;ctx.strokeRect(px-2.5,py-2.5,36,34);
  for(let i=0;i<5;i++){
    const d=1-i*.15;
    ctx.fillStyle='rgb('+Math.round(40*d)+','+Math.round(46*d)+','+Math.round(62*d)+')';
    ctx.fillRect(px+i*2,py+26-i*6,32-i*4,6);
    ctx.fillStyle='rgba(255,214,102,'+(.12+i*.06)+')';ctx.fillRect(px+i*2,py+26-i*6,32-i*4,1);
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(px+i*2,py+31-i*6,32-i*4,1);
  }
  ctx.fillStyle='#b7942f';ctx.fillRect(px-4,py-4,3,32);ctx.fillRect(px+33,py-4,3,32);
  ctx.fillStyle='#f0cd61';ctx.fillRect(px-4,py-4,3,2);ctx.fillRect(px+33,py-4,3,2);
  for(let i=0;i<3;i++){ctx.fillStyle=(f>>4)%2===0?'#4ce07a':'#1c5c33';ctx.fillRect(px-3+i*18,py-8,3,3);}
  ctx.restore();
}
function drawPedestalFull(ctx: CanvasRenderingContext2D, ped: Pedestal, f: number, engine: GameEngine) {
  const def=WEAPONS[ped.itemId]??ITEMS[ped.itemId]??ACTIVE_ITEMS[ped.itemId]??FOODS[ped.itemId];
  const color=ITEMS[ped.itemId]?.cursed?'#8b54a6':RARITY_COLORS[def?.rarity ?? 3];
  ctx.save();ctx.translate(0,Math.round(18*(1-(ped.rise ?? 1))));ctx.globalAlpha=ped.rise ?? 1;
  drawPedestal(ctx,ped.x,ped.y+6,f,ped.taken,color);
  if(ped.taken) {ctx.restore();return;}

  const isWeapon=!!WEAPONS[ped.itemId],isActive=!!ACTIVE_ITEMS[ped.itemId];
  const displayColor=ITEMS[ped.itemId]?.cursed?'#b986d6':isWeapon?'#79c8ff':isActive?'#c995e6':color;
  const cx=ped.x+12,cy=ped.y-10,pulse=.5+.5*Math.sin(f*.075+ped.x*.02);
  // Vitrina limpia y simétrica alrededor del objeto.
  ctx.save();
  ctx.globalAlpha=.075+.035*pulse;ctx.fillStyle=displayColor;ctx.beginPath();ctx.arc(cx,cy,25,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.28+.12*pulse;ctx.strokeStyle=displayColor;ctx.lineWidth=1;
  ctx.beginPath();ctx.ellipse(cx,ped.y+8,20+pulse*2,5+pulse,0,0,Math.PI*2);ctx.stroke();
  const k=5,r=22;ctx.globalAlpha=.42;ctx.beginPath();
  ctx.moveTo(cx-r,cy-r+k);ctx.lineTo(cx-r,cy-r);ctx.lineTo(cx-r+k,cy-r);
  ctx.moveTo(cx+r-k,cy-r);ctx.lineTo(cx+r,cy-r);ctx.lineTo(cx+r,cy-r+k);
  ctx.moveTo(cx-r,cy+r-k);ctx.lineTo(cx-r,cy+r);ctx.lineTo(cx-r+k,cy+r);
  ctx.moveTo(cx+r-k,cy+r);ctx.lineTo(cx+r,cy+r);ctx.lineTo(cx+r,cy+r-k);ctx.stroke();
  ctx.restore();

  // foco de luz para el botín del jefe
  if (ped.bossLoot) {
    const g = ctx.createRadialGradient(ped.x + 12, ped.y - 10, 4, ped.x + 12, ped.y - 10, 70);
    g.addColorStop(0, 'rgba(255,224,102,0.30)');
    g.addColorStop(1, 'rgba(255,224,102,0)');
    ctx.fillStyle = g;
    ctx.fillRect(ped.x - 60, ped.y - 80, 144, 160);
    // haz
    ctx.globalAlpha = 0.18 + Math.sin(f * 0.05) * 0.08;
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.moveTo(ped.x + 4, ped.y - 60);
    ctx.lineTo(ped.x + 20, ped.y - 60);
    ctx.lineTo(ped.x + 30, ped.y + 20);
    ctx.lineTo(ped.x - 6, ped.y + 20);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      const t = (f * 0.02 + i * 0.16) % 1;
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.fillStyle = i % 2 ? '#fff3b0' : '#f4d03f';
      ctx.fillRect(ped.x + 2 + Math.sin(i * 2 + f * 0.04) * 18, ped.y + 24 - t * 60, 2, 2);
      ctx.globalAlpha = 1;
    }
  }

  ctx.globalAlpha=.3;ctx.fillStyle='#06141c';ctx.fillRect(ped.x+1,ped.y+6,22,3);ctx.globalAlpha=1;
  // El objeto expuesto gana tamaño real de lectura; antes seguía viéndose como
  // el mismo icono de 24 px aunque el renderer fuera 4x.
  drawItemIcon(ctx,ped.x-4,ped.y-30+Math.round(Math.sin(f*.06)*2),ped.itemId,32,color);
  const n=(def?.rarity ?? 0)>=3?3:1;
  for(let i=0;i<n;i++) {
    const a=(f*.017+i*.33)%1;ctx.globalAlpha=(1-a)*.45;ctx.fillStyle=color;
    ctx.fillRect(ped.x+10+Math.sin(i*2+f*.05)*15,ped.y+8-a*36,1,2);
  }
  ctx.restore();
  void engine;
}

function actorBehindRect(engine:GameEngine,content:RoomContent,r:WorldRect|{x:number;y:number;w:number;h:number}){
  const actors=[
    {x:engine.player.x+7,y:engine.player.y+15,flying:false},
    ...content.enemies.map(e=>({x:e.x+e.size/2,y:e.y+e.size,flying:e.flying})),
  ];
  return actors.some(a=>!a.flying&&a.x>=r.x-8&&a.x<=r.x+r.w+8&&a.y>=r.y-18&&a.y<=r.y+4);
}

function actorInsideCover(engine:GameEngine,content:RoomContent,r:{x:number;y:number;w:number;h:number}){
  const actors=[
    {x:engine.player.x+7,y:engine.player.y+15,flying:false},
    ...content.enemies.map(e=>({x:e.x+e.size/2,y:e.y+e.size,flying:e.flying})),
  ];
  return actors.some(a=>!a.flying&&a.x>=r.x&&a.x<=r.x+r.w&&a.y>=r.y&&a.y<=r.y+r.h);
}

function drawForegroundProps(
  ctx:CanvasRenderingContext2D,
  engine:GameEngine,
  room:ReturnType<typeof currentRoomOf>,
  content:RoomContent,
  f:number,
){
  // Obstáculos procedurales: se vuelve a dibujar sólo la franja que debe quedar
  // delante de un actor situado detrás. La colisión usa la base real, por lo que
  // el pato puede acercarse visualmente sin atravesar el objeto.
  for(let ty=0;ty<ROOM_HEIGHT;ty++)for(let tx=0;tx<ROOM_WIDTH;tx++){
    const tile=room.layout[ty][tx];
    if(tile<OBSTACLE_BASE)continue;
    const kind=tile-OBSTACLE_BASE,x=tx*TILE_SIZE,y=ty*TILE_SIZE;
    if(!obstacleOccludes(kind))continue;
    const hit=obstacleHitbox(kind,x,y),cover=obstacleCoverRect(kind,x,y);
    if(!actorInsideCover(engine,content,cover))continue;
    const bandBottom=Math.min(y+TILE_SIZE,Math.max(y+12,hit.y+5));
    ctx.save();
    ctx.beginPath();ctx.rect(x-2,y-3,TILE_SIZE+4,bandBottom-y+3);ctx.clip();
    drawObstacle(ctx,x,y,kind,f,obstacleIntegrity(content,kind,tx,ty));
    ctx.restore();
  }

  const rects=specialSolidRects(room.type,content);
  const behind=(kind:WorldRect['kind'])=>{
    const r=rects.find(q=>q.kind===kind);
    return r&&actorBehindRect(engine,content,r)?r:null;
  };

  const chestRect=behind('chest');
  if(content.chest&&chestRect){
    ctx.save();ctx.beginPath();ctx.rect(content.chest.x-3,content.chest.y-3,26,chestRect.y-content.chest.y+8);ctx.clip();
    drawChest(ctx,content.chest.x,content.chest.y,content.chest.opened,f);ctx.restore();
  }

  if(content.pedestal){
    const r=rects.find(q=>q.kind==='pedestal'&&Math.abs(q.x-(content.pedestal!.x-3))<1);
    if(r&&actorBehindRect(engine,content,r)){
      ctx.save();ctx.beginPath();ctx.rect(content.pedestal.x-8,content.pedestal.y-30,40,r.y-content.pedestal.y+10);ctx.clip();
      drawPedestalFull(ctx,content.pedestal,f,engine);ctx.restore();
    }
  }
  for(const ped of content.choices ?? []){
    if(ped.taken)continue;
    const r=rects.find(q=>q.kind==='choice'&&Math.abs(q.x-(ped.x-3))<1);
    if(r&&actorBehindRect(engine,content,r)){
      ctx.save();ctx.beginPath();ctx.rect(ped.x-8,ped.y-30,40,r.y-ped.y+10);ctx.clip();
      drawPedestalFull(ctx,ped,f,engine);ctx.restore();
    }
  }

  if(content.event){
    const r=behind('event');
    if(r){
      ctx.save();ctx.beginPath();ctx.rect(content.event.x-10,content.event.y-18,38,r.y-content.event.y+12);ctx.clip();
      drawPedestal(ctx,content.event.x-4,content.event.y+9,f,content.event.used);
      if(content.event.kind==='injured')drawDuckSkin(ctx,content.event.x,content.event.y,f,'robber','down',false,false,false,false,!content.event.used);
      else drawItemIcon(ctx,content.event.x-8,content.event.y-11,EVENTS[content.event.kind].icon,32);
      ctx.restore();
    }
  }

  const vanRect=behind('gun_van');
  if(vanRect){
    ctx.save();ctx.beginPath();ctx.rect(vanRect.x-12,72,vanRect.w+24,vanRect.y-66);ctx.clip();
    drawGunVanScene(ctx,f);ctx.restore();
  }
  const cafeRect=behind('cafe_counter');
  if(cafeRect){
    ctx.save();ctx.beginPath();ctx.rect(cafeRect.x-10,72,cafeRect.w+20,cafeRect.y-65);ctx.clip();
    drawCafeScene(ctx,f);ctx.restore();
  }

  for(const it of content.shopItems ?? []){
    if(it.sold)continue;
    const r=rects.find(q=>q.kind==='shop_stand'&&Math.abs((q.x+18)-it.x)<1);
    if(!r||!actorBehindRect(engine,content,r))continue;
    ctx.save();ctx.beginPath();ctx.rect(it.x-24,it.y+5,48,13);ctx.clip();
    drawShopStand(ctx,it.x,it.y,room.type===RoomType.GUN_VAN?'van':content.cafe?'cafe':'shop');
    if(it.isFood)drawItemIcon(ctx,it.x-12,it.y-12,it.itemId,24);
    else if(it.isWeapon)drawWeaponIcon(ctx,it.x-8,it.y-8,it.itemId);
    else drawItem(ctx,it.x-8,it.y-8,it.itemId,f);
    ctx.restore();
  }
}

function drawBossMutationOverlay(ctx:CanvasRenderingContext2D,e:Enemy,f:number,engine:GameEngine){
  if(engine.gameMode!=='endless'||!e.mutation)return;
  const cx=e.x+e.size/2,cy=e.y+e.size/2;
  const pulse=.55+.45*Math.sin(f*.16+e.id);
  const color=e.mutation==='TORMENTA'?'#79c8ff':e.mutation==='BLINDADO'?'#aab9c8':e.mutation==='CAZADOR'?'#ff6d63':e.mutation==='REFUERZOS'?'#d6b06a':'#ff8b55';
  ctx.save();
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.5;
  ctx.globalAlpha=.11+.07*pulse;
  ctx.beginPath();ctx.ellipse(cx,cy+3,e.size*.78,e.size*.62,0,0,Math.PI*2);ctx.stroke();

  if(e.mutation==='FRENÉTICO'){
    // Trazos de velocidad y postura visual agresiva.
    ctx.globalAlpha=.45+.25*pulse;ctx.lineWidth=2;
    const back=e.moveAngle+Math.PI;
    for(let i=-1;i<=1;i++){
      const a=back+i*.32,r1=e.size*.48,r2=e.size*(.82+i*.04);
      ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);
      ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);ctx.stroke();
    }
    ctx.globalAlpha=.75;ctx.fillRect(cx-6,e.y-10,12,2);
  } else if(e.mutation==='BLINDADO'){
    // Placas externas visibles: el volumen del boss se percibe más pesado.
    ctx.globalAlpha=.88;
    ctx.fillRect(e.x-4,cy-7,6,14);ctx.fillRect(e.x+e.size-2,cy-7,6,14);
    ctx.fillRect(cx-8,e.y-5,16,5);
    ctx.fillStyle='#dce3e8';ctx.globalAlpha=.75;
    ctx.fillRect(e.x-2,cy-4,2,2);ctx.fillRect(e.x+e.size,cy-4,2,2);ctx.fillRect(cx-1,e.y-3,2,2);
  } else if(e.mutation==='CAZADOR'){
    // Visor + retícula sólo durante el wind-up real: información visual, no ruido falso.
    ctx.globalAlpha=.9;ctx.fillRect(cx-9,e.y-8,18,3);
    ctx.fillStyle='#fff0df';ctx.fillRect(cx-2,e.y-8,4,3);
    if(e.telegraph>.05){
      const px=engine.player.x+7,py=engine.player.y+8;
      ctx.globalAlpha=.16+e.telegraph*.24;ctx.setLineDash([4,4]);
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(px,py);ctx.stroke();ctx.setLineDash([]);
      ctx.globalAlpha=.5+e.telegraph*.35;
      ctx.strokeRect(px-8,py-8,16,16);
      ctx.beginPath();ctx.arc(px,py,11,0,Math.PI*2);ctx.stroke();
    }
  } else if(e.mutation==='REFUERZOS'){
    // Baliza de mando / radio activa.
    ctx.globalAlpha=.8;
    ctx.beginPath();ctx.moveTo(cx,e.y-3);ctx.lineTo(cx,e.y-16);ctx.stroke();
    ctx.fillRect(cx-2,e.y-18,4,4);
    ctx.globalAlpha=.22+.24*pulse;
    for(let r=7;r<=13;r+=6){ctx.beginPath();ctx.arc(cx,e.y-15,r,Math.PI*1.15,Math.PI*1.85);ctx.stroke();}
  } else if(e.mutation==='TORMENTA'){
    // Arcos cortos alrededor del cuerpo; azul exclusivo para no confundirse con daño normal.
    ctx.globalAlpha=.62+.2*pulse;ctx.lineWidth=1.5;
    for(let i=0;i<4;i++){
      const a=f*.025+i*Math.PI/2;
      const x1=cx+Math.cos(a)*e.size*.56,y1=cy+Math.sin(a)*e.size*.46;
      const x2=cx+Math.cos(a+.22)*e.size*.82,y2=cy+Math.sin(a+.22)*e.size*.72;
      const mx=(x1+x2)/2+Math.sin(f*.18+i)*5,my=(y1+y2)/2+Math.cos(f*.16+i)*4;
      ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(mx,my);ctx.lineTo(x2,y2);ctx.stroke();
    }
    ctx.globalAlpha=.75;ctx.fillRect(cx-5,e.y-10,10,2);
  }
  ctx.restore();
}

function enemyPose(e:Enemy,f:number){
  const speed=Math.hypot(e.vx,e.vy),tele=clamp(e.telegraph,0,1),hurt=clamp(e.hurtTimer/8,0,1);
  let rot=0,sx=1,sy=1,dx=0,dy=0;
  switch(e.behavior){
    case 'swarmer':
    case 'roller':
    case 'k9':
      rot=clamp(e.vx*.035,-.12,.12);sx=1+Math.min(.08,speed*.025);sy=1-Math.min(.07,speed*.02);
      break;
    case 'shotgunner':
      sx=1+tele*.06;sy=1-tele*.055;dx=-Math.cos(e.moveAngle)*tele*2;
      break;
    case 'sniper':
      sx=1-tele*.035;sy=1+tele*.06;rot=-Math.sin(e.moveAngle)*tele*.025;
      break;
    case 'turret':
    case 'camera':
    case 'atm':
      sx=1+tele*.03;sy=1+tele*.03;dy=-tele;
      break;
    case 'shielded':
      sx=1+(e.chargeTimer>0?.08:0);sy=1-(e.chargeTimer>0?.06:0);rot=clamp(e.vx*.025,-.07,.07);
      break;
    case 'chaser':
    case 'baton':
      rot=clamp(e.vx*.025,-.08,.08);dx=Math.sin(f*.22+e.id)*Math.min(1.5,speed*.4);
      break;
    default:
      rot=clamp(e.vx*.012,-.045,.045);
  }
  if(e.recover>0){const r=clamp(e.recover/30,0,1);sx-=r*.05;sy+=r*.035;dy+=r*1.5;}
  if(hurt>0){sx+=hurt*.035;sy-=hurt*.03;dx-=Math.sign(e.vx||1)*hurt*.9;}
  return {rot,sx,sy,dx,dy};
}

function drawEnemyRoleAccent(ctx:CanvasRenderingContext2D,e:Enemy,f:number){
  const cx=e.x+e.size/2,cy=e.y+e.size/2,t=clamp(e.telegraph,0,1),def=ENEMIES[e.type];
  ctx.save();
  switch(e.behavior){
    case 'sniper':
      if(t>.05){ctx.globalAlpha=.18+t*.28;ctx.strokeStyle='#e76a5f';ctx.beginPath();ctx.arc(cx,cy,e.size*.72+t*4,0,Math.PI*2);ctx.stroke();}
      break;
    case 'shotgunner':
      if(t>.05){ctx.globalAlpha=.16+t*.22;ctx.strokeStyle='#e3a45c';for(const a of [-.18,0,.18]){ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(e.moveAngle+a)*(28+t*24),cy+Math.sin(e.moveAngle+a)*(28+t*24));ctx.stroke();}}
      break;
    case 'drone':
      ctx.globalAlpha=.12+.06*Math.sin(f*.16+e.id);ctx.strokeStyle='#79cfe0';ctx.beginPath();ctx.ellipse(cx,cy+5,e.size*.7,e.size*.32,0,0,Math.PI*2);ctx.stroke();
      break;
    case 'roller':
    case 'swarmer':
      if(Math.hypot(e.vx,e.vy)>1.4){ctx.globalAlpha=.14;ctx.strokeStyle='#d7b474';ctx.beginPath();ctx.moveTo(cx-e.vx*3,cy-e.vy*3);ctx.lineTo(cx-e.vx*8,cy-e.vy*8);ctx.stroke();}
      break;
    case 'shielded':
      if(e.chargeTimer>0){ctx.globalAlpha=.22+.12*Math.sin(f*.4);ctx.strokeStyle='#ff7468';ctx.beginPath();ctx.arc(cx,cy,e.size*.74,0,Math.PI*2);ctx.stroke();}
      break;
  }

  // Retroceso/flash posterior al disparo, derivado del cooldown real.
  if(def?.fireRate&&def.fireRate>0&&e.fireCooldown>=Math.max(1,def.fireRate-7)){
    const ang=e.behavior==='shielded'?e.shieldAngle:e.moveAngle;
    const muzzle=e.size*.72+(e.behavior==='shotgunner'?8:3),mx=cx+Math.cos(ang)*muzzle,my=cy+Math.sin(ang)*muzzle;
    ctx.translate(mx,my);ctx.rotate(ang);
    const heavy=e.behavior==='shotgunner'||e.type==='toaster_turret';
    ctx.globalAlpha=.72;ctx.fillStyle=heavy?'#ffd18a':'#fff0c5';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(heavy?8:5,-2);ctx.lineTo(heavy?6:4,0);ctx.lineTo(heavy?8:5,2);ctx.closePath();ctx.fill();
    ctx.fillStyle=heavy?'#ef8a43':'#e8b65f';ctx.fillRect(1,-1,heavy?5:3,2);
  }
  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, f: number, engine: GameEngine) {
  const hurt = e.hurtTimer > 0;
  const player = engine.player;
  const dirX = (player.x + 7) > (e.x + e.size / 2) ? 1 : -1;

  if(e.spawnAnim>0){
    const total=e.isBoss?42:Math.max(18,e.spawnAnim);
    const t=clamp(1-e.spawnAnim/total,0,1);
    const cx=e.x+e.size/2,cy=e.y+e.size/2;
    const tech=e.type==='dron_policial'||e.type==='toaster_turret'||e.behavior==='turret'||e.behavior==='camera'||e.behavior==='atm';
    const rush=e.behavior==='roller'||e.behavior==='swarmer'||e.behavior==='k9';
    const heavy=e.behavior==='shielded'||e.type==='guard_goose';
    const col=e.isBoss?'#ff6b63':e.elite?'#f4d03f':tech?'#74b8c9':heavy?'#d79b69':'#ff8a63';
    ctx.save();
    if(tech){
      // Seguridad tecnológica entra mediante haz vertical y anillo de calibración.
      ctx.globalAlpha=.12+.42*(1-t);ctx.fillStyle=col;
      ctx.fillRect(cx-1,e.y-26-(1-t)*8,2,26+(1-t)*8);
      ctx.globalAlpha=.16+.35*(1-t);ctx.strokeStyle=col;ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(cx,cy+e.size*.35,e.size*(.8-.3*t),e.size*(.26-.08*t),0,0,Math.PI*2);ctx.stroke();
    }else if(rush){
      // Enemigos de carrera "entran deslizándose": líneas bajas, no rayo vertical.
      ctx.globalAlpha=.16+.34*(1-t);ctx.strokeStyle=col;ctx.lineWidth=1;
      for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(cx-20-(1-t)*14,cy+i*4);ctx.lineTo(cx-4,cy+i*3);ctx.stroke();}
      ctx.beginPath();ctx.ellipse(cx,cy+e.size*.42,e.size*(.72-.2*t),e.size*.20,0,0,Math.PI*2);ctx.stroke();
    }else if(heavy){
      // Unidades pesadas aterrizan con una compresión de suelo.
      ctx.globalAlpha=.16+.36*(1-t);ctx.strokeStyle=col;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(cx,cy+e.size*.44,e.size*(.95-.22*t),e.size*(.25-.06*t),0,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.10+.20*(1-t);ctx.fillStyle=col;ctx.fillRect(cx-8,cy+e.size*.28,16,2);
    }else{
      ctx.globalAlpha=.18+.55*(1-t);ctx.strokeStyle=col;ctx.lineWidth=e.isBoss?2:1;
      ctx.beginPath();ctx.ellipse(cx,cy+e.size*.36,e.size*(.7-.25*t),e.size*(.3-.1*t),0,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.18+.4*(1-t);ctx.fillStyle=col;
      ctx.fillRect(cx-1,e.y-18-(1-t)*7,2,18+(1-t)*7);
      ctx.fillRect(cx-7+t*5,cy-1,14-t*10,2);
    }
    ctx.globalAlpha=t;
    ctx.restore();
  }

  // aura de élite
  if (e.elite) {
    const pulse = 0.22 + Math.sin(f * 0.09 + e.id) * 0.1;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#f4d03f';
    ctx.beginPath();
    ctx.ellipse(e.x + e.size / 2, e.y + e.size / 2 + 4, e.size * 0.85, e.size * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 2; i++) {
      const t = (f * 0.025 + i * 0.5) % 1;
      ctx.globalAlpha = (1 - t) * 0.8;
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(e.x + e.size / 2 + Math.sin(f * 0.06 + i * 3) * e.size * 0.5, e.y + e.size - t * e.size * 1.4, 2, 2);
    }
    ctx.globalAlpha = 1;
    // corona de élite
    const cy2 = e.y - 12;
    ctx.fillStyle = '#f4d03f';
    ctx.fillRect(e.x + e.size / 2 - 4, cy2 + 3, 8, 3);
    ctx.fillRect(e.x + e.size / 2 - 4, cy2, 2, 3);
    ctx.fillRect(e.x + e.size / 2 - 1, cy2 + 1, 2, 2);
    ctx.fillRect(e.x + e.size / 2 + 2, cy2, 2, 3);
  }

  // ardiendo por salsa picante / tostadas
  if (e.burn > 0) {
    for (let i = 0; i < 2; i++) {
      const t = ((f + i * 13) % 22) / 22;
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.fillStyle = i % 2 ? '#ff9f43' : '#ff5b4f';
      ctx.fillRect(e.x + e.size / 2 - 3 + Math.round(Math.sin((f + i * 7) * 0.3) * 4),
        e.y + e.size - 2 - t * 12, 2, 3);
    }
    ctx.globalAlpha = 1;
  }
  // ralentizado por charcos
  if (e.slowTimer > 0) {
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#7fb3d5';
    ctx.fillRect(e.x, e.y + e.size - 1, e.size, 2);
    ctx.globalAlpha = 1;
  }

  // Sombra/contacto por familia: mejora lectura de peso sin añadir HUD falso.
  const enemyTech=e.type==='dron_policial'||e.type==='toaster_turret'||e.behavior==='turret'||e.behavior==='camera'||e.behavior==='atm';
  const enemyBread=e.type==='rolling_bagel'||e.type==='evil_croissant'||e.type==='banker_chicken';
  const enemyHeavy=e.type==='policia_antidisturbios'||e.type==='guard_goose'||e.behavior==='shielded';
  const groundAccent=enemyTech?'#79c8d8':enemyBread?'#d8a566':enemyHeavy?'#9ba7ac':'#718b93';
  ctx.save();
  ctx.globalAlpha=e.isBoss?.38:.28;ctx.fillStyle='#020609';ctx.beginPath();
  ctx.ellipse(e.x+e.size/2,e.y+e.size-1,e.size*(e.isBoss?.56:.46),e.isBoss?4:2.7,0,0,Math.PI*2);ctx.fill();
  if(e.isBoss||e.elite){
    ctx.globalAlpha=e.isBoss?.18:.09;ctx.strokeStyle=e.isBoss?'#e6c56f':groundAccent;ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(e.x+e.size/2,e.y+e.size,e.size*(e.isBoss?.72:.58),e.isBoss?7:4.5,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();

  if (e.isBoss) {
    const cx=e.x+e.size/2,cy=e.y+e.size/2;
    const bossDef=BOSSES[e.bossType]??SUBBOSSES[e.bossType]??MINIBOSSES[e.bossType];
    if((e.phaseTransition??0)>0){
      const pt=e.phaseTransition??0;
      const total=BOSSES[e.bossType]?54:SUBBOSSES[e.bossType]?42:30;
      const progress=clamp(1-pt/total,0,1);
      const accent=bossDef?.accent??'#f4d03f',secondary=bossDef?.secondary??accent;
      ctx.save();
      ctx.globalAlpha=Math.min(.82,pt/Math.max(12,total*.34));
      ctx.strokeStyle=accent;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx,cy,12+progress*42,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha*=.58;ctx.strokeStyle=secondary;ctx.beginPath();ctx.arc(cx,cy,22+progress*58,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.12+.14*Math.sin(f*.35);ctx.fillStyle=accent;ctx.beginPath();ctx.arc(cx,cy,18+(total-pt)*.42,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.24+.32*(1-progress);ctx.lineWidth=1;
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5+f*.015,r1=18+progress*16,r2=34+progress*38;
        ctx.strokeStyle=i%2?secondary:accent;
        ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);ctx.stroke();
      }
      ctx.restore();
    }
    if(e.telegraph>.05){
      const t=e.telegraph,ang=e.moveAngle;
      const accent=bossDef?.accent??(BOSSES[e.bossType]?'#ff6a63':SUBBOSSES[e.bossType]?'#f1a26f':'#ffd166');
      const secondary=bossDef?.secondary??accent;
      const step=e.bossAttackIndex??0;
      const preview=!bossDef?.legacy&&bossDef?.pattern?.sequence.length
        ? bossDef.pattern.sequence[(step+e.bossPhase*bossDef.pattern.phaseShift)%bossDef.pattern.sequence.length]
        : undefined;
      const px=engine.player.x+7,py=engine.player.y+8;
      ctx.save();
      ctx.globalAlpha=.18+t*.38;
      ctx.strokeStyle=accent;
      ctx.lineWidth=2+t*2;
      ctx.beginPath();ctx.arc(cx,cy,e.size*.62+t*8,0,Math.PI*2);ctx.stroke();

      // La previsualización anticipa la geometría real del próximo patrón.
      if(preview==='ring'||preview==='spiral'||preview==='nova'){
        ctx.globalAlpha=.14+t*.32;ctx.strokeStyle=secondary;
        for(let r=0;r<2+(preview==='spiral'?1:0);r++){
          ctx.beginPath();ctx.arc(cx,cy,28+t*(26+r*12)+r*12,0,Math.PI*2);ctx.stroke();
        }
      }else if(preview==='cage'||preview==='mines'){
        ctx.globalAlpha=.14+t*.3;ctx.strokeStyle=secondary;ctx.setLineDash([4,4]);
        const n=preview==='cage'?8:6,rad=preview==='cage'?64:48;
        for(let i=0;i<n;i++){
          const a=i/n*Math.PI*2+f*.005;
          const x=px+Math.cos(a)*rad,y=py+Math.sin(a)*rad;
          ctx.beginPath();ctx.arc(x,y,7+t*4,0,Math.PI*2);ctx.stroke();
        }
        ctx.setLineDash([]);
      }else if(preview==='lanes'){
        ctx.globalAlpha=.1+t*.22;ctx.strokeStyle=secondary;ctx.setLineDash([7,5]);
        const horizontal=(step+e.bossPhase)%2===0;
        for(const off of [-38,0,38]){
          ctx.beginPath();
          if(horizontal){ctx.moveTo(34,CANVAS_HEIGHT/2+off);ctx.lineTo(CANVAS_WIDTH-34,CANVAS_HEIGHT/2+off);}
          else{ctx.moveTo(CANVAS_WIDTH/2+off,34);ctx.lineTo(CANVAS_WIDTH/2+off,CANVAS_HEIGHT-34);}
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }else if(preview==='summon'){
        ctx.globalAlpha=.22+t*.32;ctx.fillStyle=secondary;
        for(let i=0;i<4;i++){const a=f*.025+i*Math.PI/2;ctx.fillRect(cx+Math.cos(a)*34-2,cy+Math.sin(a)*27-2,4,4);}
      }else if(preview==='warp'){
        ctx.globalAlpha=.18+t*.3;ctx.strokeStyle=secondary;ctx.setLineDash([3,5]);
        ctx.beginPath();ctx.arc(cx,cy,36+t*12,0,Math.PI*2);ctx.stroke();
        ctx.beginPath();ctx.arc(px,py,16+t*10,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      }else{
        ctx.globalAlpha=.2+t*.34;ctx.strokeStyle=secondary;ctx.setLineDash([5,4]);
        const rays=preview==='crossfire'?3:preview==='fan'?3:preview==='sniper'?1:preview==='rush'?2:1;
        for(let i=0;i<rays;i++){
          const offset=rays===1?0:(i-(rays-1)/2)*(preview==='crossfire'?.38:.16);
          ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(ang+offset)*(78+t*60),cy+Math.sin(ang+offset)*(78+t*60));ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // Los bosses clásicos muestran la geometría real del ataque YA elegido,
      // no una previsualización procedural que pueda contradecir su coreografía corporal.
      if(bossDef?.legacy&&e.bossPreparedAttack!==undefined){
        const atk=e.bossPreparedAttack;
        ctx.globalAlpha=.12+t*.32;ctx.strokeStyle=secondary;ctx.lineWidth=1.5;
        const aimLine=(width=1)=>{
          ctx.lineWidth=width+t*1.5;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(px,py);ctx.stroke();ctx.setLineDash([]);
        };
        const targetRing=(x:number,y:number,r:number)=>{
          ctx.beginPath();ctx.ellipse(x,y+2,r,r*.46,0,0,Math.PI*2);ctx.stroke();
        };
        switch(e.bossType){
          case 'captain_honk':
            if(atk===1)aimLine(2);else if(atk===2){for(let i=0;i<4;i++){const a=i*Math.PI/2+f*.01;ctx.fillStyle=secondary;ctx.fillRect(cx+Math.cos(a)*42-2,cy+Math.sin(a)*30-2,4,4);}}else if(atk>=3)targetRing(cx,cy,38+t*22);else aimLine();
            break;
          case 'comisario_pico_duro':
            if(atk===2||atk===4)aimLine(2);else if(atk===1||atk===3)targetRing(cx,cy,42+t*20);else aimLine();
            break;
          case 'toaster_9000':
            if(atk===1){for(let i=0;i<6+e.bossPhase*2;i++){const a=i/(6+e.bossPhase*2)*Math.PI*2;targetRing(cx+Math.cos(a)*(55+e.bossPhase*14),cy+Math.sin(a)*(55+e.bossPhase*14),8+t*5);}}
            else if(atk===4)targetRing(px,py,28+t*18);
            else targetRing(cx,cy,34+t*25);
            break;
          case 'general_ganso':
            if(atk===0||atk===1||atk===4)aimLine(atk===0?2:1);else targetRing(cx,cy,38+t*22);
            break;
          case 'don_levadura':
            if(atk===1)targetRing(cx,cy,48+e.bossPhase*18);
            else if(atk===2||atk===4)targetRing(px,py,24+t*18);
            else targetRing(cx,cy,34+t*18);
            break;
          case 'director_seguridad':
            if(atk===3||atk===4){for(let i=0;i<4;i++){const a=i*Math.PI/2+f*.008;targetRing(px+Math.cos(a)*50,py+Math.sin(a)*38,10+t*7);}}
            else if(atk===2){for(const off of [-.22,.22]){ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(px+Math.cos(ang+Math.PI/2)*off*130,py+Math.sin(ang+Math.PI/2)*off*130);ctx.stroke();}}
            else targetRing(cx,cy,36+t*24);
            break;
          case 'head_baker':
            if(atk===2)aimLine(2);else if(atk===1)targetRing(cx,cy,e.bossPhase?78:56);else if(atk===3)targetRing(px,py,24+t*16);else aimLine();
            break;
          case 'el_auditor':
            if(atk===1){for(const [dx,dy] of [[52,45],[-52,45],[52,-45],[-52,-45]])targetRing(px+dx,py+dy,10+t*7);}
            else if(atk===2)targetRing(cx,cy,36+t*22);else aimLine();
            break;
          case 'ganso_antidisturbios':
            if(atk===0)aimLine(3);else if(atk===1||atk===3)targetRing(cx,cy,38+t*22);else aimLine();
            break;
          case 'cajero_3000':
            if(atk===1){for(const off of [-.18,.18]){const a=ang+off;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*(95+t*55),cy+Math.sin(a)*(95+t*55));ctx.stroke();}}
            else if(atk>=2)targetRing(cx,cy,40+t*24);else aimLine();
            break;
        }
      }

      // Firma del rol: incluso antes del disparo se entiende qué clase de amenaza es.
      if(bossDef&&!bossDef.legacy){
        ctx.globalAlpha=.12+t*.26;
        ctx.strokeStyle=accent;
        ctx.lineWidth=1.5;
        switch(bossDef.role){
          case 'artillery':
          case 'warden':
            ctx.setLineDash([3,4]);
            for(let i=0;i<4;i++){const a=i*Math.PI/2+f*.004;ctx.beginPath();ctx.arc(px+Math.cos(a)*48,py+Math.sin(a)*36,10+t*8,0,Math.PI*2);ctx.stroke();}
            ctx.setLineDash([]);
            break;
          case 'sniper':
          case 'executioner':
            ctx.lineWidth=1+t*2;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(px,py);ctx.stroke();
            ctx.beginPath();ctx.arc(px,py,7+t*5,0,Math.PI*2);ctx.stroke();
            break;
          case 'charger':
            ctx.globalAlpha=.18+t*.32;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(ang)*(95+t*75),cy+Math.sin(ang)*(95+t*75));ctx.stroke();
            break;
          case 'vortex':
          case 'storm':
          case 'reactor':
            for(let r=0;r<2+(bossDef.role==='reactor'?1:0);r++){ctx.beginPath();ctx.arc(cx,cy,32+r*14+t*18,0,Math.PI*2);ctx.stroke();}
            break;
          case 'swarm':
            for(let i=0;i<5;i++){const a=f*.02+i*Math.PI*2/5;ctx.fillStyle=secondary;ctx.fillRect(cx+Math.cos(a)*38-2,cy+Math.sin(a)*28-2,4,4);}
            break;
          case 'bulwark':
            ctx.beginPath();ctx.arc(cx,cy,e.size*.75+t*10,-.8,.8);ctx.stroke();
            break;
          case 'duelist':
          case 'trickster':
            ctx.setLineDash([2,5]);ctx.beginPath();ctx.arc(cx,cy,34+t*16,ang-.9,ang+.9);ctx.stroke();ctx.setLineDash([]);
            break;
        }
      }
      ctx.restore();
    }
    ctx.save();
    const sequenceActive=e.bossSequenceAttack!==undefined;
    const wind=e.telegraph>.05?e.telegraph:(sequenceActive?.28+.10*Math.sin(f*.18):0);
    const choreoAttack=e.bossPreparedAttack??e.bossSequenceAttack;
    const phasePulse=(e.phaseTransition??0)>0?Math.sin((54-(e.phaseTransition??0))*.28)*.045:0;
    const bossVisualScale=(BOSSES[e.bossType]?1.18:SUBBOSSES[e.bossType]?1.14:1.10);
    const scale=bossVisualScale*(1+wind*.055+phasePulse);
    ctx.translate(cx,cy);
    ctx.scale(scale,bossVisualScale*Math.max(.9,1-wind*.025+phasePulse));
    ctx.translate(-cx,-cy);

    // Presencia de jefe/subjefe: plataforma visual dependiente de fase.
    const bossAccent=bossDef?.accent??'#e6c56f',bossSecondary=bossDef?.secondary??bossAccent;
    ctx.save();
    const groundPhasePulse=.5+.5*Math.sin(f*.055+e.bossPhase);
    ctx.globalAlpha=.07+.035*groundPhasePulse;ctx.fillStyle=bossAccent;ctx.beginPath();
    ctx.ellipse(cx,cy+e.size*.38,e.size*.72,e.size*.24,0,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.22+.08*groundPhasePulse;ctx.strokeStyle=bossSecondary;ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(cx,cy+e.size*.38,e.size*(.72+e.bossPhase*.035),e.size*(.24+e.bossPhase*.012),0,0,Math.PI*2);ctx.stroke();
    const ticks=Math.min(8,4+(bossDef?.phases??1));
    for(let i=0;i<ticks;i++){
      const a=i/ticks*Math.PI*2,r=e.size*.80;
      const tx=cx+Math.cos(a)*r,ty=cy+e.size*.38+Math.sin(a)*e.size*.29;
      ctx.globalAlpha=.18;ctx.fillStyle=i<=e.bossPhase?bossAccent:'#405258';ctx.fillRect(Math.round(tx)-1,Math.round(ty)-1,2,2);
    }
    ctx.restore();

    // IMPORTANTE: no usar ctx.filter al recibir daño.
    // En Chrome, brightness/saturate fuerza una ruta de composición mucho más
    // cara sobre el canvas. Como hurtTimer vuelve a 8 en cada impacto, disparar
    // rápido contra un jefe mantenía el filtro activo casi permanentemente y
    // provocaba exactamente la ralentización observada durante jefe/subjefe.
    drawBoss(ctx, e.x, e.y, e.bossType, f, e.hp, e.maxHp, hurt, e.bossPhase, sequenceActive?wind:e.telegraph, e.bossParts, choreoAttack, e.bossAttackRecovery??0, e.bossAttackRecoveryMax??0);
    ctx.restore();

    // Feedback de impacto barato: un pulso de contorno en vez de filtrar todos
    // los píxeles del jefe. Conserva lectura del golpe sin penalizar el frame.
    if(hurt){
      const pulse=.20+.10*((e.hurtTimer&1)===0?1:0);
      ctx.save();
      ctx.globalAlpha=pulse;
      ctx.strokeStyle='#fff3c4';
      ctx.lineWidth=1;
      ctx.beginPath();
      ctx.ellipse(cx,cy+1,(e.hitboxW??e.size)*.52,(e.hitboxH??e.size)*.52,0,0,Math.PI*2);
      ctx.stroke();
      ctx.restore();
    }
    drawBossMutationOverlay(ctx,e,f,engine);
  } else if(SPECIAL_ENEMIES.has(e.type)) {
    const p=enemyPose(e,f),cx=e.x+e.size/2,cy=e.y+e.size/2;
    // Sprites a tamaño nativo: escala 1 para que el píxel coincida con el escenario.
    const tacticalScale=ENEMY_ART_SCALE;
    ctx.save();ctx.translate(cx+p.dx,cy+p.dy);ctx.rotate(p.rot);ctx.scale(p.sx*tacticalScale,p.sy*tacticalScale);ctx.translate(-cx,-cy);
    if(!drawKawaiiEnemy(ctx,e.type,e.x,e.y,e.size,f,hurt,dirX,{moving:Math.hypot(e.vx,e.vy)>.12,telegraph:e.telegraph,seed:e.id}))
      drawTacticalEnemy(ctx,e.type,e.x,e.y,f,hurt,e.moveAngle,e.telegraph);
    ctx.restore();
    drawEnemyRoleAccent(ctx,e,f);
  } else {
    const p=enemyPose(e,f),cx=e.x+e.size/2,cy=e.y+e.size/2;
    const regularScale=ENEMY_ART_SCALE;
    ctx.save();ctx.translate(cx+p.dx,cy+p.dy);ctx.rotate(p.rot);ctx.scale(p.sx*regularScale,p.sy*regularScale);ctx.translate(-cx,-cy);
    const kawaiiDrawn=drawKawaiiEnemy(ctx,e.type,e.x,e.y,e.size,f,hurt,
      e.type==='policia_antidisturbios'?(Math.cos(e.shieldAngle)<0?-1:1):dirX,
      {moving:Math.hypot(e.vx,e.vy)>.12,telegraph:e.telegraph,seed:e.id,
        shield:e.type==='policia_antidisturbios'&&e.recover<=0?{x:Math.cos(e.shieldAngle),y:Math.sin(e.shieldAngle)}:undefined,
        charging:e.type==='policia_antidisturbios'&&e.chargeTimer>0});
    if(!kawaiiDrawn) switch (e.type) {
      case 'policia_pato': drawPoliciaPato(ctx, e.x, e.y, f, hurt, dirX); break;
      case 'policia_rapido': drawPoliciaRapido(ctx, e.x, e.y, f, hurt, dirX); break;
      case 'policia_escopeta': drawPoliciaEscopeta(ctx, e.x, e.y, f, hurt, dirX, e.telegraph); break;
      case 'dron_policial': drawDronPolicial(ctx, e.x, e.y, f, hurt); break;
      case 'policia_antidisturbios':
        drawPoliciaAntidisturbios(ctx, e.x, e.y, f, hurt,
          { x: Math.cos(e.shieldAngle), y: Math.sin(e.shieldAngle) },
          e.chargeTimer > 0, e.recover > 0);
        break;
      case 'security_pigeon': drawSecurityPigeon(ctx, e.x, e.y, f, hurt); break;
      case 'guard_goose': drawGuardGoose(ctx, e.x, e.y, f, hurt); break;
      case 'toaster_turret': drawToasterTurret(ctx, e.x, e.y, f, hurt); break;
      case 'rolling_bagel': drawRollingBagel(ctx, e.x, e.y, f, hurt); break;
      case 'evil_croissant': drawEvilCroissant(ctx, e.x, e.y, f, hurt); break;
      case 'banker_chicken': drawBankerChicken(ctx, e.x, e.y, f, hurt); break;
      default: drawSecurityPigeon(ctx, e.x, e.y, f, hurt);
    }
    ctx.restore();
    drawEnemyRoleAccent(ctx,e,f);
  }

  if(!e.isBoss && e.elite){
    const cx=e.x+e.size/2,cy=e.y+e.size/2,pulse=.5+.5*Math.sin(f*.16+e.id);
    ctx.save();
    ctx.globalAlpha=.16+.12*pulse;ctx.strokeStyle='#f4d03f';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(cx,cy+2,e.size*.72,e.size*.58,0,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=.55+.25*pulse;ctx.fillStyle='#f4d03f';
    ctx.fillRect(Math.round(cx)-4,e.y-10,2,3);ctx.fillRect(Math.round(cx),e.y-13,2,6);ctx.fillRect(Math.round(cx)+4,e.y-10,2,3);
    ctx.fillRect(Math.round(cx)-5,e.y-7,12,2);
    ctx.globalAlpha=.4;
    for(let i=0;i<3;i++){const a=f*.025+i*2.1;ctx.fillRect(Math.round(cx+Math.cos(a)*(e.size*.65)),Math.round(cy+Math.sin(a)*(e.size*.48)),2,2);}
    ctx.restore();
  }

  if(hurt&&!e.isBoss){
    const cx=e.x+e.size/2,cy=e.y+e.size/2,pulse=.16+.10*((e.hurtTimer&1)===0?1:0);
    ctx.save();ctx.globalAlpha=pulse;ctx.strokeStyle='#fff1cf';ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(cx,cy,e.size*.58,e.size*.50,0,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=.22;ctx.fillStyle='#fff6dd';ctx.fillRect(Math.round(cx)-1,Math.round(cy)-1,3,3);
    ctx.restore();
  }

  if(!e.isBoss&&e.hp<e.maxHp){
    const w=Math.max(14,e.size),x=e.x+(e.size-w)/2,y=e.y-7,pct=clamp(e.hp/e.maxHp,0,1);
    ctx.fillStyle='rgba(2,8,11,.82)';ctx.fillRect(x-1,y-1,w+2,4);
    ctx.fillStyle=e.elite?'#e6c56f':'#5d2b2b';ctx.fillRect(x,y,w,2);
    ctx.fillStyle=e.elite?'#f3d982':pct<.3?'#e2665c':'#b84e4b';ctx.fillRect(x,y,Math.round(w*pct),2);
    ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(x,y,Math.round(w*pct),1);
  }

  // --- AVISO DE ATAQUE (telegrafía legible) ---
  if (e.telegraph > 0.05) {
    const t = e.telegraph;
    const cx = e.x + e.size / 2, cy = e.y + e.size / 2;
    const ang=e.behavior==='shielded'?e.shieldAngle:e.behavior==='sniper'||e.behavior==='k9'?e.moveAngle:Math.atan2(engine.player.y + 8 - cy, engine.player.x + 7 - cx);
    ctx.save();
    // línea de puntería
    ctx.globalAlpha = 0.18 + t * 0.42;
    ctx.strokeStyle = e.behavior === 'shotgunner' ? '#ff9f43' : '#ff5b4f';
    ctx.lineWidth = e.behavior === 'shotgunner' ? 5 : 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * (e.size * 0.5), cy + Math.sin(ang) * (e.size * 0.5));
    const reach=e.behavior==='sniper'?440:e.behavior==='k9'?135:e.behavior==='shielded'?90:e.behavior==='shotgunner'?150:110;
    ctx.lineTo(cx+Math.cos(ang)*reach*(e.behavior==='sniper'?1:t),cy+Math.sin(ang)*reach*(e.behavior==='sniper'?1:t));
    ctx.stroke();
    ctx.setLineDash([]);
    // marca de peligro encima
    ctx.globalAlpha = 0.55 + t * 0.45;
    ctx.fillStyle = '#ff3b30';
    const my = e.y - 14 - Math.round(t * 3);
    ctx.fillRect(cx - 1, my, 2, 6);
    ctx.fillRect(cx - 1, my + 7, 2, 2);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  ctx.globalAlpha = 1;
}


function renderHeistIntroUI(engine:GameEngine) {
  const ctx=engine.ui!;
  const elapsed=HEIST_INTRO_FRAMES-engine.heistIntroTimer;
  const p=clamp(elapsed/HEIST_INTRO_FRAMES,0,1);
  const mode=engine.pendingMode;
  const cfg=mode==='endless'
    ? {accent:'#d86b58',title:'ATRACO SIN FIN',meta:'RONDA 1 · SUPERVIVENCIA',status:'PRESIÓN ACTIVADA',kicker:'PROTOCOLO // SIN FIN'}
    : mode==='daily'
      ? {accent:'#79b9d2',title:'DESAFÍO DIARIO',meta:'OPERACIÓN DEL DÍA',status:'OPERACIÓN SINCRONIZADA',kicker:'PROTOCOLO // DIARIO'}
      : {accent:'#e6c56f',title:'EL BANCO DEL PAN',meta:'PISO 1 / 6 · '+difficultyLabel(engine),status:'INFILTRACIÓN AUTORIZADA',kicker:'ATRACO PRINCIPAL'};
  const cream='#f2e6be';

  ctx.save();

  // Letterbox muy breve: establece tono cinematográfico y desaparece antes
  // de que aparezca la información importante.
  const bars=Math.round(16*(1-smoothStep(.06,.40,p)));
  if(bars>0){
    ctx.fillStyle='rgba(3,9,12,.86)';
    ctx.fillRect(0,0,UI_BASE_WIDTH,bars);
    ctx.fillRect(0,CANVAS_HEIGHT-bars,UI_BASE_WIDTH,bars);
  }

  // Marca de entrada: rápida, no compite con la bóveda.
  const logoAlpha=(1-smoothStep(.08,.24,p))*smoothStep(0,.05,p);
  if(logoAlpha>0){
    ctx.globalAlpha=logoAlpha;
    drawTitleLogo(ctx,UI_BASE_WIDTH/2,59,engine.frame);
    ctx.globalAlpha=1;
  }

  // Briefing minimalista. Sin una tarjeta pesada: línea, título y estado.
  const infoIn=smoothStep(.43,.57,p);
  const infoOut=1-smoothStep(.84,.94,p);
  const infoAlpha=infoIn*infoOut;
  if(infoAlpha>0){
    const x=28,y=145,slide=13*(1-easeOutCubic(infoIn)),w=200;
    ctx.globalAlpha=infoAlpha;

    const shade=ctx.createLinearGradient(x-slide,y,x+w-slide,y);
    shade.addColorStop(0,'rgba(4,14,18,.78)');
    shade.addColorStop(.72,'rgba(4,14,18,.35)');
    shade.addColorStop(1,'rgba(4,14,18,0)');
    ctx.fillStyle=shade;ctx.fillRect(x-slide,y-18,w,99);

    ctx.fillStyle=cfg.accent;ctx.globalAlpha=infoAlpha*.88;ctx.fillRect(x-slide,y-18,3,99);
    ctx.fillRect(x+11-slide,y-8,62,1);
    ctx.globalAlpha=infoAlpha;

    text(ctx,cfg.kicker,x+12-slide,y,4.35,cfg.accent,'left',true,false);
    titleText(ctx,cfg.title,x+12-slide,y+31,12.5,cream,'left',false);
    text(ctx,cfg.meta,x+12-slide,y+51,4.85,'#91a4a3','left',true,false);

    const auth=smoothStep(.64,.75,p);
    ctx.globalAlpha=infoAlpha*auth;
    ctx.fillStyle='rgba(120,201,154,.085)';ctx.fillRect(x+12-slide,y+61,166,16);
    ctx.fillStyle=cfg.accent;ctx.fillRect(x+12-slide,y+61,3,16);
    text(ctx,cfg.status,x+23-slide,y+72,4.45,mode==='endless'?'#ef8b7a':mode==='daily'?'#9acde2':'#9bd8b4','left',true,false);
    ctx.globalAlpha=1;
  }

  // Telemetría superior pequeña, legible pero secundaria.
  const telemetry=smoothStep(.13,.28,p)*(1-smoothStep(.72,.88,p));
  if(telemetry>0){
    ctx.globalAlpha=telemetry;
    const label=p<.31?'CERROJOS // VERIFICANDO':p<.52?'BÓVEDA // DESBLOQUEANDO':'BÓVEDA // ABIERTA';
    text(ctx,label,24,27,4.15,'#71878b','left',true,false);
    const bw=118;
    ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(24,33,bw,2);
    ctx.fillStyle=cfg.accent;ctx.fillRect(24,33,bw*smoothStep(.10,.62,p),2);
    ctx.globalAlpha=1;
  }

  // Confirmación visual junto a la bóveda al final de la secuencia.
  const ready=smoothStep(.71,.79,p)*(1-smoothStep(.88,.95,p));
  if(ready>0){
    ctx.globalAlpha=ready;
    const rx=382,ry=112;
    ctx.fillStyle='rgba(4,15,18,.64)';ctx.fillRect(rx-48,ry-10,96,20);
    ctx.fillStyle=cfg.accent;ctx.fillRect(rx-48,ry-10,2,20);
    text(ctx,'ACCESO CONCEDIDO',rx,ry+3,4.15,mode==='endless'?'#ef8b7a':mode==='daily'?'#9acde2':'#a8dab9','center',true,false);
    ctx.globalAlpha=1;
  }

  if(elapsed>=HEIST_INTRO_SKIP_AFTER&&p<.88){
    const a=Math.min(1,(elapsed-HEIST_INTRO_SKIP_AFTER)/10)*(.62+.14*Math.sin(engine.frame*.08));
    ctx.globalAlpha=a;
    text(ctx,(TOUCH_UI?'TOCA LA PANTALLA · OMITIR':'ENTER / ESPACIO / CLIC · OMITIR'),UI_BASE_WIDTH/2,CANVAS_HEIGHT-18,4.2,'#879997','center',true,false);
    ctx.globalAlpha=1;
  }

  // Pulso localizado al soltar los cerrojos.
  const flash=Math.sin(clamp((p-.255)/.14,0,1)*Math.PI);
  if(flash>0){
    const fg=ctx.createRadialGradient(336,170,20,336,170,125);
    fg.addColorStop(0,`rgba(255,231,163,${flash*.16})`);
    fg.addColorStop(1,'rgba(255,231,163,0)');
    ctx.fillStyle=fg;ctx.fillRect(205,42,275,260);
  }

  ctx.restore();
}

/** Duck Heist Móvil: zonas del HUD que se tocan directo (coordenadas del canvas). */
/** Duck Heist Móvil: textos de menú dicen "TOCA" en vez de "CLIC". */
let TOUCH_UI=false;

export function renderUI(engine: GameEngine) {
  TOUCH_UI=!!engine.touchMode;
  const ctx = engine.ui;
  if (!ctx) return;
  if (pantallaDe(engine)) return; // los menús son HTML y viven en src/menus
  const s = engine.state;
  ctx.save();
  ctx.scale(engine.uiScale, engine.uiScale);
  ctx.imageSmoothingEnabled = true;

  const legacy=(draw:()=>void)=>{
    const t=legacyUiTransform();
    ctx.save();
    ctx.translate(t.x,t.y);
    ctx.scale(t.scale,t.scale);
    draw();
    ctx.restore();
  };
  switch (s) {
    case GameState.HEIST_INTRO: legacy(()=>renderHeistIntroUI(engine)); break;
    case GameState.FLOOR_INTRO: renderFloorIntroUI(engine); break;
    case GameState.BOSS_INTRO: renderBossIntroUI(engine); break;
    case GameState.FLOOR_CLEAR: renderFloorClearUI(engine); break;
  }

  ctx.restore();
}

function renderFloorIntroUI(engine: GameEngine) {
  const ctx=engine.ui!,t=engine.floorIntroTimer,f=engine.frame;
  const idx=engine.map.floorIndex;
  const theme=FLOOR_THEMES[idx]??FLOOR_THEMES[0];
  const accent=theme.trim,glowColor=theme.glow;
  const a=t>80?(110-t)/30:Math.min(1,t/30);
  const alpha=clamp(a,0,1);
  const cx=CANVAS_WIDTH/2;
  const slide=(1-alpha)*24;

  ctx.save();
  ctx.fillStyle='rgba(3,6,12,'+(.93*alpha)+')';ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  const glow=ctx.createRadialGradient(cx,154,12,cx,154,260);
  glow.addColorStop(0,glowColor+'28');glow.addColorStop(.5,glowColor+'0D');glow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.globalAlpha=alpha;ctx.fillStyle=glow;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  for(let y=0;y<CANVAS_HEIGHT;y+=8){ctx.fillStyle='rgba(255,255,255,.015)';ctx.fillRect(0,y,CANVAS_WIDTH,1);}

  const panelW=Math.min(560,CANVAS_WIDTH-56),panelX=cx-panelW/2;
  ctx.fillStyle='rgba(5,12,18,.92)';ctx.fillRect(panelX,83+slide,panelW,171);
  ctx.strokeStyle=accent;ctx.globalAlpha=.52;ctx.strokeRect(panelX+.5,83.5+slide,panelW-1,170);ctx.globalAlpha=alpha;
  ctx.fillStyle=accent;ctx.fillRect(panelX,83+slide,5,171);
  ctx.fillRect(panelX,83+slide,panelW,2);

  text(ctx,'DESCENSO AL BANCO · SECTOR '+String(idx+1).padStart(2,'0'),panelX+18,106+slide,5.3,accent,'left',true,false);
  text(ctx,'SEGURIDAD '+(idx===0?'BÁSICA':idx<3?'REFORZADA':idx<5?'ALTA':'MÁXIMA'),panelX+panelW-18,106+slide,5.1,'#8d9fa2','right',true,false);

  const sectorIcon=['crumb','stolen_helmet','baguette','toaster','golden_crumb','pan_dorado'][idx];
  const iconCx=panelX+40,iconCy=141+slide;
  ctx.save();
  const sectorPulse=.5+.5*Math.sin(f*.10);
  ctx.globalAlpha=.10+.05*sectorPulse;ctx.fillStyle=glowColor;ctx.beginPath();ctx.arc(iconCx,iconCy,30,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.45;ctx.strokeStyle=accent;ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(iconCx,iconCy,25+sectorPulse*2,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,r=31;
    ctx.fillStyle=accent;ctx.globalAlpha=.45;ctx.fillRect(Math.round(iconCx+Math.cos(a)*r)-1,Math.round(iconCy+Math.sin(a)*r)-1,2,2);
  }
  ctx.restore();
  drawItemIcon(ctx,panelX+24,125+slide,sectorIcon,32);
  titleText(ctx,T.floor+' '+(idx+1)+'/6',panelX+68,147+slide,18,accent,'left',false);
  titleText(ctx,FLOOR_NAMES_ES[idx],panelX+68,176+slide,idx===5?18:20,'#efe5c8','left',true);

  ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(panelX+18,194+slide,panelW-36,1);
  text(ctx,idx===0?'LA OPERACIÓN COMIENZA AQUÍ':idx===5?'ÚLTIMA CÁMARA · NO HAY MARCHA ATRÁS':'LA SEGURIDAD AUMENTA · ADAPTA TU BUILD',panelX+18,215+slide,6.1,'#9cafaf','left',true,false);

  const progressW=Math.min(250,panelW-60),progressX=panelX+panelW-progressW-20,py=231+slide;
  ctx.globalAlpha=.22;ctx.fillStyle=accent;ctx.fillRect(panelX+18,py-1,Math.max(42,progressX-panelX-34),1);ctx.globalAlpha=alpha;
  ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(progressX,py,progressW,4);
  const segment=progressW/6;
  for(let i=0;i<6;i++){
    ctx.fillStyle=i<idx?theme.wall[0]:i===idx?accent:'rgba(255,255,255,.10)';
    ctx.fillRect(progressX+i*segment+1,py+1,segment-2,2);
    text(ctx,String(i+1),progressX+i*segment+segment/2,py+15,4.2,i===idx?accent:'#64777c','center',i===idx,false);
  }

  ctx.globalAlpha=.22+.16*Math.sin(f*.14);ctx.strokeStyle=glowColor;ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(panelX+40,141+slide,28,0,Math.PI*2);ctx.stroke();
  ctx.restore();
}
function renderBossIntroUI(engine: GameEngine) {
  const ctx=engine.ui!,t=engine.bossIntroTimer,f=engine.frame;
  const bosses=getContentOf(engine).enemies.filter((e:Enemy)=>e.isBoss);
  const introBoss=bosses[0];
  const def=introBoss?(BOSSES[introBoss.bossType]??SUBBOSSES[introBoss.bossType]??MINIBOSSES[introBoss.bossType]):undefined;
  const doubleThreat=bosses.length>1;
  const floorBoss=!!(introBoss&&BOSSES[introBoss.bossType]);
  const subBoss=!!(introBoss&&SUBBOSSES[introBoss.bossType]);
  const finalBoss=!!def?.finalBoss;
  const tierLabel=doubleThreat?'DOBLE AMENAZA':finalBoss?'JEFE FINAL':floorBoss?'JEFE DE PISO':subBoss?'SUBJEFE':'MINIJEFE';
  const familyLabels:Record<string,string>={
    command:'MANDO',finance:'FINANZAS',bakery:'HORNO',tech:'SEGURIDAD TECNOLÓGICA',
    riot:'ANTIDISTURBIOS',war:'MILITAR',wealth:'CAPITAL',vault:'BÓVEDA',
  };
  const roleLabels:Record<string,string>={
    artillery:'ARTILLERÍA',duelist:'DUELISTA',bulwark:'BASTIÓN',swarm:'ENJAMBRE',
    sniper:'FRANCOTIRADOR',storm:'TORMENTA',warden:'CARCELERO',charger:'ARIETE',
    vortex:'VÓRTICE',executioner:'EJECUTOR',reactor:'REACTOR',trickster:'EMBOSCADOR',
  };
  const attackLabels:Record<string,string>={
    fan:'ABANICO',ring:'ANILLO',spiral:'ESPIRAL',crossfire:'FUEGO CRUZADO',
    cage:'CERCO',mines:'MINAS',lanes:'CORREDORES',rush:'EMBESTIDA',
    summon:'REFUERZOS',sniper:'TIRO DE PRECISIÓN',nova:'NOVA',warp:'TELETRANSPORTE',
  };
  const accent=doubleThreat?'#ff6158':(def?.accent??'#f4d03f');
  const secondary=doubleThreat?'#f4d03f':(def?.secondary??'#e8c99b');
  const family=doubleThreat?'MULTI-OBJETIVO':def?((familyLabels[def.family]??'SEGURIDAD')+' · '+(roleLabels[def.role]??'ÉLITE')):'SEGURIDAD';
  const phaseCount=def?.phases??(floorBoss?3:subBoss?2:1);
  const attackNames=(def?.pattern.sequence??[]).slice(0,3).map(a=>attackLabels[a]??a.toUpperCase());
  const location=engine.gameMode==='endless'?('RONDA '+engine.endless.round):('PISO '+(engine.map.floorIndex+1)+'/6');
  const pulse=.5+.5*Math.sin(f*.12);
  const introAlpha=clamp((170-Math.min(170,t))/18,0,1);

  // Layout fluido: en widescreen el dossier crece de verdad, no queda pegado
  // a los primeros 480 px del canvas.
  const safe=visibleCanvasRect(10);
  const totalW=Math.min(safe.w,620);
  const x0=safe.x+(safe.w-totalW)/2;
  const gap=Math.max(12,Math.min(18,totalW*.025));
  const leftW=Math.round(totalW*.60);
  const rightW=totalW-leftW-gap;
  const leftX=x0,rightX=leftX+leftW+gap;
  const top=50,panelH=244;
  const portraitCx=rightX+rightW/2,portraitCy=171;

  ctx.save();
  ctx.fillStyle='rgba(3,5,12,.965)';ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  const glow=ctx.createRadialGradient(portraitCx,160,10,portraitCx,160,Math.max(220,rightW*1.5));
  glow.addColorStop(0,accent+'32');glow.addColorStop(.46,accent+'12');glow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  for(let y=0;y<CANVAS_HEIGHT;y+=7){ctx.fillStyle='rgba(255,255,255,.018)';ctx.fillRect(0,y,CANVAS_WIDTH,1);}
  ctx.globalAlpha=.10;ctx.strokeStyle=accent;ctx.lineWidth=1;
  for(let x=-80;x<CANVAS_WIDTH+80;x+=28){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+88,44);ctx.stroke();}
  ctx.globalAlpha=1;

  // Banda superior de alarma.
  ctx.fillStyle='rgba(5,10,17,.96)';ctx.fillRect(0,0,CANVAS_WIDTH,34);
  ctx.fillStyle=accent;ctx.fillRect(0,31,CANVAS_WIDTH,3);
  ctx.globalAlpha=.16+.1*pulse;ctx.fillStyle=accent;ctx.fillRect(0,0,CANVAS_WIDTH,31);ctx.globalAlpha=1;
  text(ctx,'PROTOCOLO DE SEGURIDAD // AMENAZA DETECTADA',x0,20,5.7,'#d9e0df','left',true,false);
  text(ctx,tierLabel,x0+totalW,20,7,accent,'right',true,false);

  // Dossier informativo.
  drawPanel(ctx,leftX,top,leftW,panelH,'rgba(7,14,21,.965)',accent,'rgba(255,255,255,.035)');
  ctx.fillStyle=accent;ctx.fillRect(leftX,top,5,panelH);
  ctx.globalAlpha=.2;ctx.fillStyle=secondary;ctx.fillRect(leftX+5,top+27,leftW-5,1);ctx.globalAlpha=1;

  const name=engine.bossIntroName||def?.name||'AMENAZA DESCONOCIDA';
  const nameSize=name.length>28?12.5:name.length>22?15:name.length>15?18:21;
  text(ctx,tierLabel,leftX+16,top+19,5.3,accent,'left',true,false);
  titleText(ctx,name,leftX+16,top+53,nameSize,secondary,'left',true);
  wrappedText(ctx,engine.bossIntroSubtitle||def?.subtitle||'',leftX+16,top+69,leftW-32,6.2,9,3,'#b7c3c4',false);

  const infoY=top+104,infoX=leftX+14,infoW=leftW-28,colW=infoW/3;
  ctx.fillStyle='rgba(255,255,255,.045)';ctx.fillRect(infoX,infoY,infoW,39);
  text(ctx,'CLASE',infoX+10,infoY+13,4.2,'#60777d','left',false,false);
  wrappedText(ctx,family,infoX+10,infoY+28,colW-14,5.6,6.3,2,'#e0e6e3',true);
  text(ctx,'FASES',infoX+colW+8,infoY+13,4.2,'#60777d','left',false,false);
  text(ctx,String(phaseCount),infoX+colW+8,infoY+29,7.2,secondary,'left',true,false);
  text(ctx,engine.gameMode==='endless'?'ARENA':'UBICACIÓN',infoX+colW*2+6,infoY+13,4.2,'#60777d','left',false,false);
  wrappedText(ctx,location,infoX+colW*2+6,infoY+28,colW-12,5.2,6.2,2,'#e0e6e3',true);

  text(ctx,'PATRÓN DE COMBATE',leftX+16,top+161,4.5,'#71898d','left',true,false);
  const roleName=def?(roleLabels[def.role]??'ÉLITE'):'ATAQUE ESPECIAL';
  const shown=attackNames.length?[roleName,...attackNames.slice(0,2)]:[roleName,'PRESIÓN DE ÁREA','CAMBIO DE FASE'];
  shown.forEach((label,i)=>{
    const y=top+170+i*21;
    ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(leftX+16,y,leftW-32,17);
    ctx.fillStyle=i%2?secondary:accent;ctx.fillRect(leftX+16,y,3,17);
    text(ctx,String(i+1).padStart(2,'0'),leftX+27,y+12,4.4,i%2?secondary:accent,'left',true,false);
    text(ctx,label,leftX+51,y+12,5.4,'#d7dfdc','left',true,false);
  });

  // Panel visual del objetivo.
  drawPanel(ctx,rightX,top,rightW,panelH,'rgba(5,10,17,.93)',secondary,'rgba(255,255,255,.025)');
  ctx.save();ctx.beginPath();ctx.rect(rightX+1,top+1,rightW-2,panelH-2);ctx.clip();
  ctx.globalAlpha=.11;ctx.strokeStyle=accent;ctx.lineWidth=1;
  for(let x=rightX+8;x<rightX+rightW;x+=18){ctx.beginPath();ctx.moveTo(x,top+10);ctx.lineTo(x,top+panelH-8);ctx.stroke();}
  for(let y=top+12;y<top+panelH-4;y+=18){ctx.beginPath();ctx.moveTo(rightX+5,y);ctx.lineTo(rightX+rightW-5,y);ctx.stroke();}
  const ring1=Math.min(54,rightW*.28),ring2=Math.min(72,rightW*.38);
  ctx.globalAlpha=.28+.14*pulse;ctx.strokeStyle=secondary;ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(portraitCx,portraitCy,ring1+pulse*4,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(portraitCx,portraitCy,ring2-pulse*3,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+f*.006,r1=ring1+6,r2=ring2;
    ctx.globalAlpha=.24;ctx.beginPath();ctx.moveTo(portraitCx+Math.cos(a)*r1,portraitCy+Math.sin(a)*r1);ctx.lineTo(portraitCx+Math.cos(a)*r2,portraitCy+Math.sin(a)*r2);ctx.stroke();
  }
  ctx.globalAlpha=1;

  // Escáner del expediente: encuadra la silueta sin tapar el arte del jefe.
  ctx.save();
  const scanTop=top+18,scanBottom=top+panelH-40;
  const scanY=scanTop+((f*.72)%(scanBottom-scanTop));
  const scanGlow=ctx.createLinearGradient(0,scanY-8,0,scanY+8);
  scanGlow.addColorStop(0,'rgba(255,255,255,0)');
  scanGlow.addColorStop(.5,accent+'28');
  scanGlow.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=scanGlow;ctx.fillRect(rightX+7,scanY-8,rightW-14,16);
  ctx.globalAlpha=.52;ctx.strokeStyle=accent;ctx.lineWidth=1;
  const br=Math.min(18,rightW*.12),pad=10;
  ctx.beginPath();
  ctx.moveTo(rightX+pad,top+pad+br);ctx.lineTo(rightX+pad,top+pad);ctx.lineTo(rightX+pad+br,top+pad);
  ctx.moveTo(rightX+rightW-pad-br,top+pad);ctx.lineTo(rightX+rightW-pad,top+pad);ctx.lineTo(rightX+rightW-pad,top+pad+br);
  ctx.moveTo(rightX+pad,top+panelH-pad-br);ctx.lineTo(rightX+pad,top+panelH-pad);ctx.lineTo(rightX+pad+br,top+panelH-pad);
  ctx.moveTo(rightX+rightW-pad-br,top+panelH-pad);ctx.lineTo(rightX+rightW-pad,top+panelH-pad);ctx.lineTo(rightX+rightW-pad,top+panelH-pad-br);
  ctx.stroke();
  ctx.restore();

  if(bosses.length>1){
    bosses.slice(0,2).forEach((boss,i)=>{
      const bossFloor=!!BOSSES[boss.bossType],bossSub=!!SUBBOSSES[boss.bossType];
      const scale=bossFloor?1.42:bossSub?1.25:1.12;
      const spread=Math.min(42,rightW*.22);
      ctx.save();ctx.translate(portraitCx+(i===0?-spread:spread),portraitCy);ctx.scale(scale,scale);
      drawBoss(ctx,-boss.size/2,-boss.size/2,boss.bossType,f,boss.hp,boss.maxHp,false,boss.bossPhase);
      ctx.restore();
    });
  }else if(introBoss){
    const portraitScale=finalBoss?2.12:floorBoss?1.9:subBoss?1.64:1.46;
    ctx.save();ctx.translate(portraitCx,portraitCy);ctx.scale(portraitScale,portraitScale);
    drawBoss(ctx,-introBoss.size/2,-introBoss.size/2,introBoss.bossType,f,introBoss.hp,introBoss.maxHp,false,introBoss.bossPhase);
    ctx.restore();
  }

  ctx.globalAlpha=.94;
  const phaseRailW=Math.min(86,rightW-30),phaseRailX=portraitCx-phaseRailW/2,phaseRailY=top+203;
  for(let i=0;i<phaseCount;i++){
    const segW=(phaseRailW-(phaseCount-1)*4)/phaseCount;
    ctx.fillStyle=i===0?accent:'rgba(255,255,255,.10)';
    ctx.fillRect(phaseRailX+i*(segW+4),phaseRailY,segW,3);
    ctx.globalAlpha=i===0?.75:.35;
    ctx.fillStyle=i===0?secondary:'#607277';ctx.fillRect(phaseRailX+i*(segW+4),phaseRailY,segW,1);
    ctx.globalAlpha=.94;
  }
  text(ctx,doubleThreat?'DOS HOSTILES PRIORITARIOS':'OBJETIVO PRIORITARIO',portraitCx,top+217,5.2,accent,'center',true,false);
  const threat=finalBoss?'MÁXIMO':floorBoss?'ALTO':subBoss?'ELEVADO':'MODERADO';
  text(ctx,'AMENAZA · '+threat,portraitCx,top+232,4.4,'#91a2a4','center',true,false);
  ctx.restore();

  // Pie de presentación alineado a todo el dossier.
  ctx.globalAlpha=introAlpha;
  ctx.fillStyle='rgba(3,7,12,.94)';ctx.fillRect(x0,307,totalW,27);
  ctx.fillStyle=accent;ctx.fillRect(x0,307,totalW,2);
  const blink=(f%36)<24;
  text(ctx,blink?'PREPÁRATE · EL COMBATE COMIENZA':'MANTÉN LA DISTANCIA · LEE EL PATRÓN',x0+12,325,5.2,blink?secondary:'#87999b','left',true,false);
  text(ctx,'ENTER / ESPACIO · SALTAR',x0+totalW-12,325,4.8,'#6f8286','right',true,false);
  ctx.globalAlpha=1;
  ctx.restore();
}
function renderFloorClearUI(engine: GameEngine) {
  const ctx = engine.ui!;
  const t = engine.floorClearTimer;
  const a = clamp(t / 30, 0, 1) * clamp((120 - t) / 20, 0, 1);
  ctx.fillStyle = `rgba(4,5,12,${0.92 * clamp(a + 0.2, 0, 1)})`;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.globalAlpha = clamp(a, 0, 1);
  titleText(ctx, T.floorComplete, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 14, 22, '#39d353');
  text(ctx, T.descending, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 8, 12, '#a9b3c4', 'center', true);
  const dots = '.'.repeat(1 + Math.floor(engine.frame / 14) % 3);
  text(ctx,engine.map.floorIndex+1>=TOTAL_FLOORS?'SALIDA DEL BANCO':`${T.floor} ${engine.map.floorIndex+2}/6${dots}`,CANVAS_WIDTH/2,206,12,'#f4d03f','center',true);
  ctx.globalAlpha = 1;
}

export function fmtTime(frames: number) {
  const sec = Math.floor(frames / 60);
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export { drawMenuScene };
