// Renderizador en dos capas:
//  · MUNDO  → coordenadas lógicas clásicas con backing store 4x para microdetalle
//  · UI     → canvas a resolución nativa con tipografía nítida
import {
  TILE_SIZE, ROOM_WIDTH, ROOM_HEIGHT, CANVAS_WIDTH, CANVAS_HEIGHT, UI_BASE_WIDTH, UI_OFFSET_X, ART_SCALE,
  HEIST_INTRO_FRAMES, HEIST_INTRO_SKIP_AFTER,
  GameState, RoomType, DIR_VECTORS, DOOR_TILE, FLOOR_THEMES, OBSTACLE_BASE,
  type FloorTheme,
} from './constants';
import {
  drawDuck, drawHeart, drawSecurityPigeon, drawGuardGoose, drawToasterTurret,
  drawRollingBagel, drawProjectile, drawCoin, drawChest, drawBoss,
  drawParticle, drawItem, drawWeaponIcon, drawShopPigeon, drawEvilCroissant,
  drawBankerChicken, drawPoliciaPato, drawPoliciaAntidisturbios, drawPoliciaEscopeta,
  drawPoliciaRapido, drawDronPolicial, drawPedestal, drawCandle, drawObstacle,
  drawDuckSkin, drawDizzyStars, kawaiiHandColors, drawBankKey, drawCrumbCluster,
} from './sprites';
import {
  WEAPONS, ITEMS, ACTIVE_ITEMS, BOSSES, SUBBOSSES, MINIBOSSES, ENEMIES, META_UPGRADES,
  RARITY_COLORS, RARITY_NAMES, TOTAL_FLOORS, SKINS, getSkin,
} from './data';
import { T, FLOOR_NAMES_ES } from './i18n';
import {
  text, titleText, drawPanel, drawMenuScene, drawTitleLogo, drawBar,
  drawMenuBackdrop, drawMenuHeader, drawMenuCard, drawMouseButton,
  drawSectionLabel, drawKeyChip,
} from './ui';
import { wrappedText, drawMenuFooter } from './ui';
import { activeWeapon, currentRoomOf, getContentOf, SETTING_ROWS, settingValue, shopPrice, DIFFICULTY_MODES, DIFFICULTIES, difficultyLabel, endlessMarketOptions } from './engine';
import { drawVaultScene } from './titleScene';
import {
  mainMenuRect, visibleCanvasRect, useWideMainMenu, legacyUiTransform, difficultyRect, DIFFICULTY_START, SEED_INPUT, SEED_RANDOM, BACK_BUTTON,
  pauseRect, CONFIRM_RECTS, WARDROBE, WARDROBE_ACTION,
  settingsRect, settingsMinusRect, settingsPlusRect, settingsActionRect,
  upgradeRect, upgradeActionRect, endlessResumeRect,
  ENDLESS_REWARD as ENDLESS_REWARD_LAYOUT, ENDLESS_SECONDARY, SWAP_CANCEL, endActionRect, inside,
} from './layout';
import { renderFloorMap, visibleRoomKeys, ROOM_STYLE, drawRoomSymbol } from './floorMap';
import { drawItemIcon } from './itemArt';
import { drawHeldWeapon, heldWeapon } from './heldWeapons';
import { drawKawaiiEnemy } from './kawaiiEnemies';
import { drawKawaiiRoomBackdrop, drawKawaiiDoor } from './kawaiiRoom';
import { drawKawaiiExtra } from './kawaiiProps';
import { PLAYER_ART_SCALE, ENEMY_ART_SCALE } from './constants';
import { getBuild, FOODS } from './itemRules';
import { renderCollection } from './collectionUI';
import { nearbyTooltip, type TooltipTarget } from './tooltips';
import { grenadeLanding } from './aim';
import { ACTIVE_SWAP } from './layout';
import { EVENTS } from './events';
import { MODIFIER_LABELS } from './modifiers';
import { specialRoomKeyCost, specialRoomLocked } from './keyAccess';
import { drawTacticalEnemy, SPECIAL_ENEMIES } from './tacticalSprites';
import { actionPrompt, touchPromptLabel, touchUseVerb } from './gamepad';
import { pantallaDe } from '../menus/estado';
import { keyLabel } from './controls';
import { renderControls } from './controlsUI';
import { renderCareer } from './careerUI';
import { renderDailyBrief, renderDailyHUD, renderDailyResult } from './dailyChallengeUI';
import { dailyMedalColor } from './dailyChallenge';
import { endlessStage } from './endless';
import { obstacleHitbox, obstacleCoverRect, obstacleMaxHp, obstacleOccludes, specialSolidRects, pedestalInteractPoint, PEDESTAL_INTERACT_RADIUS, type WorldRect } from './worldProps';
import type { GameEngine, Enemy, RoomContent, Pedestal, EndlessRewardOption } from './types';
import { GAME_VERSION_LABEL } from './version';

const dist = (x1: number, y1: number, x2: number, y2: number) => Math.hypot(x2 - x1, y2 - y1);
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
const menuFrame = (engine:GameEngine) => engine.settings.reduceMotion ? 0 : engine.frame;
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
    const heavy=plasma||bread||shotgun;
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

export function renderWorld(engine: GameEngine) {
  const ctx = engine.ctx;
  const s = engine.state;
  if(s===GameState.MENU || s===GameState.DIFFICULTY || s===GameState.DAILY_BRIEF || s===GameState.HEIST_INTRO) {
    const intro=s===GameState.HEIST_INTRO;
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

  if (s === GameState.HOW_TO_PLAY || s === GameState.SETTINGS ||
      s === GameState.WARDROBE || s === GameState.UPGRADES || s===GameState.COLLECTION || s===GameState.CONTROLS || s===GameState.CAREER) {
    ctx.fillStyle='#10191f';ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
    drawVaultWings(ctx,engine.frame);
    ctx.save();ctx.translate(UI_OFFSET_X,0);drawVaultScene(ctx,engine.frame,engine.equippedSkin);ctx.restore();
    plumWash(ctx);
    ctx.fillStyle = 'rgba(19,15,36,0.86)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    return;
  }
  if (s === GameState.GAME_OVER || s === GameState.VICTORY) {
    ctx.fillStyle = '#08060c';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    return;
  }

  const room = currentRoomOf(engine);
  const content = getContentOf(engine);
  const f = engine.frame;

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
    ctx.globalAlpha=.78;text(ctx,`PELIGRO · ${e.hazardKind==='laser_cross'?'LÁSER':e.hazardKind==='hot_corners'?'ESQUINAS':'ANILLO'}`,CANVAS_WIDTH/2,42,5.6,'#ffb079','center',true);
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
  let nearestEndlessItem:{x:number;y:number;itemId:string;isWeapon:boolean;isActive:boolean;d:number}|null=null;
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
    if(engine.gameMode==='endless'){
      const d=dist(it.x+8,it.y+8,engine.player.x+7,engine.player.y+8);
      if(d<38&&(!nearestEndlessItem||d<nearestEndlessItem.d))nearestEndlessItem={...it,d};
    }
  }  if(nearestEndlessItem){
    const it=nearestEndlessItem;
    const def=WEAPONS[it.itemId]??ITEMS[it.itemId]??ACTIVE_ITEMS[it.itemId];
    text(ctx,it.isWeapon?'ARMA':it.isActive?'ACTIVO':'OBJETO',it.x+8,it.y-15,5.2,it.isWeapon?'#7fd6ff':it.isActive?'#d4a6ff':'#e7d48a','center',true);
    text(ctx,actionPrompt(engine,'interact')+' · TOMAR   '+actionPrompt(engine,'recycle')+' · RECICLAR',it.x+8,it.y+34,4.8,'#d4d9d2','center');
    if(def?.name) text(ctx,def.name,it.x+8,it.y-7,4.8,'#c8d0cc','center');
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

  // Daño recibido: borde direccional/viñeta en lugar de un baño rojo plano.
  if(p.flash>0){
    const a=clamp(p.flash/10,0,1);
    ctx.save();
    const hurt=ctx.createRadialGradient(p.x+7,p.y+8,18,p.x+7,p.y+8,Math.max(CANVAS_WIDTH,CANVAS_HEIGHT)*.72);
    hurt.addColorStop(0,'rgba(150,25,28,0)');
    hurt.addColorStop(.6,`rgba(150,25,28,${.035*a})`);
    hurt.addColorStop(1,`rgba(180,28,32,${.22*a})`);
    ctx.fillStyle=hurt;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
    ctx.globalAlpha=.38*a;ctx.strokeStyle='#ff6c63';ctx.lineWidth=2;
    ctx.strokeRect(2,2,CANVAS_WIDTH-4,CANVAS_HEIGHT-4);
    ctx.restore();
  }

  // viñeta
  const vg = ctx.createRadialGradient(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.3,
    CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if(p.hp<=1) {
    const danger=ctx.createRadialGradient(CANVAS_WIDTH/2,CANVAS_HEIGHT/2,130,CANVAS_WIDTH/2,CANVAS_HEIGHT/2,Math.max(275,CANVAS_WIDTH*.58));
    danger.addColorStop(0,'rgba(145,25,32,0)');danger.addColorStop(1,`rgba(145,25,32,${.16+Math.sin(f*.05)*.035})`);
    ctx.fillStyle=danger;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
  }

  // aviso de bloqueo
  if (content.lockFlash > 0) {
    const a = content.lockFlash / 45;
    ctx.globalAlpha = a * 0.3;
    ctx.fillStyle = room.cleared ? '#39d353' : '#ff3b30';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 3);
    ctx.fillRect(0, CANVAS_HEIGHT - 3, CANVAS_WIDTH, 3);
    ctx.fillRect(0, 0, 3, CANVAS_HEIGHT);
    ctx.fillRect(CANVAS_WIDTH - 3, 0, 3, CANVAS_HEIGHT);
    ctx.globalAlpha = 1;
  }

  // Transición entre salas como compuerta de bóveda direccional.
  if (engine.transition.active) {
    const t=clamp(engine.transition.timer/engine.transition.total,0,1);
    const close=t<.5?smoothStep(0,.5,t):1-smoothStep(.5,1,t);
    const dir=engine.transition.dir;
    ctx.save();
    ctx.fillStyle=`rgba(2,8,11,${.28+.48*close})`;ctx.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);
    ctx.fillStyle='#101d22';ctx.globalAlpha=.92;
    if(dir==='E'||dir==='W'){
      const shutter=Math.round(CANVAS_WIDTH*.52*close);
      ctx.fillRect(0,0,shutter,CANVAS_HEIGHT);ctx.fillRect(CANVAS_WIDTH-shutter,0,shutter,CANVAS_HEIGHT);
      ctx.fillStyle='#496066';ctx.fillRect(shutter-3,0,3,CANVAS_HEIGHT);ctx.fillRect(CANVAS_WIDTH-shutter,0,3,CANVAS_HEIGHT);
    }else{
      const shutter=Math.round(CANVAS_HEIGHT*.52*close);
      ctx.fillRect(0,0,CANVAS_WIDTH,shutter);ctx.fillRect(0,CANVAS_HEIGHT-shutter,CANVAS_WIDTH,shutter);
      ctx.fillStyle='#496066';ctx.fillRect(0,shutter-3,CANVAS_WIDTH,3);ctx.fillRect(0,CANVAS_HEIGHT-shutter,CANVAS_WIDTH,3);
    }
    ctx.globalAlpha=.22*close;ctx.fillStyle='#e6c56f';
    for(let i=0;i<6;i++){
      if(dir==='E'||dir==='W')ctx.fillRect(CANVAS_WIDTH/2-2,CANVAS_HEIGHT/2-52+i*20,4,8);
      else ctx.fillRect(CANVAS_WIDTH/2-52+i*20,CANVAS_HEIGHT/2-2,8,4);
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

// ===========================================================================
// CAPA DE UI
// ===========================================================================

function drawWideMenuChrome(engine:GameEngine,_label:string,accent='#e6c56f') {
  if(CANVAS_WIDTH<=UI_BASE_WIDTH+16)return;
  const ctx=engine.ui!;
  const safe=visibleCanvasRect(8);
  const safeLeft=safe.x,safeRight=safe.x+safe.w;

  ctx.save();

  // Sin barra superior: el fondo y el propio encabezado de cada panel deben
  // llevar la identidad. Conservamos únicamente una ayuda inferior discreta.
  const bottomY=Math.min(CANVAS_HEIGHT-23,safe.y+safe.h-23);

  ctx.fillStyle='rgba(5,13,18,.86)';
  ctx.fillRect(safeLeft,bottomY,safe.w,18);
  ctx.globalAlpha=.24;
  ctx.fillStyle=accent;
  ctx.fillRect(safeLeft,bottomY,safe.w,1);
  ctx.globalAlpha=1;
  text(ctx,'ESC · VOLVER / PAUSA',safeLeft+10,bottomY+12,4.25,'#788f93','left',true,false);
  text(ctx,'F · PANTALLA COMPLETA',safeRight-10,bottomY+12,4.25,'#788f93','right',true,false);

  ctx.restore();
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
export const TOUCH_HUD:{pause:{x:number;y:number;w:number;h:number}|null;map:{x:number;y:number;w:number;h:number}|null;event:Array<{x:number;y:number;w:number;h:number}>}={pause:null,map:null,event:[]};
/** Duck Heist Móvil: textos de menú dicen "TOCA" en vez de "CLIC". */
let TOUCH_UI=false;
const CLIC=()=>TOUCH_UI?'TOCA':'CLIC';

export function renderUI(engine: GameEngine) {
  TOUCH_UI=!!engine.touchMode;
  const ctx = engine.ui;
  if (!ctx) return;
  // Celular: estos menús se dibujan en HTML grande (src/MobileMenus.tsx).
  if (pantallaDe(engine)) return; // los menús son HTML (src/menus)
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
  const framedLegacy=(draw:()=>void,label:string,accent:string)=>{
    if(useWideMainMenu())drawWideMenuChrome(engine,label,accent);
    legacy(draw);
  };

  switch (s) {
    case GameState.MENU: {
      // El layout aprobado usa el bloque clásico 480x352 centrado y reserva
      // el ancho adicional para los railes laterales. Así no se estira el panel
      // principal ni cambia la jerarquía al entrar en fullscreen.
      if(useWideMainMenu())drawWideMenuChrome(engine,'CENTRO DE OPERACIONES','#e6c56f');
      legacy(()=>renderMenuUI(engine,false));
      break;
    }
    case GameState.DIFFICULTY: framedLegacy(()=>renderDifficultyUI(engine),'SELECCIÓN DE RIESGO','#d86b58'); break;
    case GameState.DAILY_BRIEF: framedLegacy(()=>renderDailyBrief(engine),'DESAFÍO DIARIO','#79b9d2'); break;
    case GameState.MAP: framedLegacy(()=>renderFloorMap(engine),'PLANO DEL BANCO','#79b9d2'); break;
    case GameState.COLLECTION: framedLegacy(()=>renderCollection(engine),'ARCHIVO DEL ATRACO','#b992d8'); break;
    case GameState.HEIST_INTRO:
      legacy(()=>renderHeistIntroUI(engine));
      break;
    case GameState.HOW_TO_PLAY: framedLegacy(()=>renderHowToPlayUI(engine),'MANUAL DEL LADRÓN','#d7b56c'); break;
    case GameState.SETTINGS: framedLegacy(()=>renderSettingsUI(engine),'SISTEMA DEL ATRACO','#8fb7c8'); break;
    case GameState.CONTROLS: framedLegacy(()=>renderControls(engine),'CONFIGURACIÓN DE CONTROLES','#79b9d2'); break;
    case GameState.CAREER: framedLegacy(()=>renderCareer(engine),'EXPEDIENTE DE CARRERA','#78c99a'); break;
    case GameState.WARDROBE: framedLegacy(()=>renderWardrobeUI(engine),'ARMARIO DEL LADRÓN','#79b9d2'); break;
    case GameState.UPGRADES: framedLegacy(()=>renderUpgradesUI(engine),'MEJORAS PERMANENTES','#e6c56f'); break;
    case GameState.GAME_OVER: framedLegacy(()=>renderGameOverUI(engine),'OPERACIÓN FALLIDA','#d85d58'); break;
    case GameState.VICTORY: framedLegacy(()=>renderVictoryUI(engine),'OPERACIÓN COMPLETADA','#78c99a'); break;
    case GameState.PAUSED:
      drawHUD(engine); renderPrompts(engine); framedLegacy(()=>renderPausedUI(engine),'ATRACO EN PAUSA','#e6c56f'); break;
    case GameState.FLOOR_INTRO:
      drawHUD(engine); renderFloorIntroUI(engine); break;
    case GameState.BOSS_INTRO:
      drawHUD(engine); renderPrompts(engine); renderBossIntroUI(engine); break;
    case GameState.ENDLESS_REWARD:
      drawHUD(engine); framedLegacy(()=>renderEndlessRewardUI(engine),'RECOMPENSA DE RONDA','#d8c57d'); break;
    case GameState.ENDLESS_RESUME:
      framedLegacy(()=>renderEndlessResumeUI(engine),engine.pendingMode==='heist'?'REINGRESO ATRACO':'REINGRESO SIN FIN',engine.pendingMode==='heist'?'#e6c56f':'#d86b58'); break;
    case GameState.RUN_INFO:
      framedLegacy(()=>renderRunInfoUI(engine),'DOSSIER EN CURSO','#79b9d2'); break;
    case GameState.CONFIRM:
      framedLegacy(()=>renderConfirmUI(engine),'CONFIRMACIÓN REQUERIDA','#d85d58'); break;
    case GameState.FLOOR_CLEAR:
      renderFloorClearUI(engine); break;
    default:
      drawHUD(engine);
      renderPrompts(engine);
      if(engine.keys.tab) legacy(()=>renderRunStats(engine));
      if(s===GameState.PLAYING)drawAimReticle(engine);
      break;
  }

  ctx.restore();
}

/** Mira kawaii grande: anillo rosa con contorno oscuro grueso, cuatro marcas y
 *  punto central. Se lee sobre pisos claros y oscuros; se encoge al disparar. */
function drawAimReticle(engine:GameEngine){
  let x=engine.mouseX,y=engine.mouseY;
  if(engine.touchMode){
    // Celular: la mira aparece sólo mientras disparas, sobre el blanco (o hacia donde apuntas).
    if(!engine.touchAim)return;
    x=engine.touchAim.x;y=engine.touchAim.y;
  }else if(engine.lastInput==='gamepad')return;
  const ctx=engine.ui!;
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>CANVAS_WIDTH||y>CANVAS_HEIGHT)return;
  const firing=engine.player.shootFlash>0;
  const r=firing?5.6:7+Math.sin(engine.frame*.12)*.4;
  const col=firing?'#ffe45e':'#ff4f8b';
  ctx.save();
  ctx.lineCap='round';
  // halo suave para despegar la mira del fondo
  ctx.globalAlpha=.22;ctx.fillStyle='#130f24';ctx.beginPath();ctx.arc(x,y,r+5,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  const ring=(w:number,c:string)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();};
  const ticks=(w:number,c:string)=>{
    ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(x+dx*(r+3),y+dy*(r+3));ctx.lineTo(x+dx*(r+7.5),y+dy*(r+7.5));}
    ctx.stroke();
  };
  ring(4.2,'#130f24');ticks(4.2,'#130f24');
  ring(2.2,col);ticks(2.2,col);
  ctx.globalAlpha=.85;ctx.strokeStyle='#ffffff';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x,y,r,Math.PI*1.1,Math.PI*1.45);ctx.stroke();ctx.globalAlpha=1;
  ctx.fillStyle='#130f24';ctx.beginPath();ctx.arc(x,y,2.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x,y,1.1,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// PROMPTS Y FICHAS (coordenadas de mundo, tipografía nítida)
// ---------------------------------------------------------------------------
function renderRunStats(engine:GameEngine) {
  const ctx=engine.ui!,r=engine.run,s=engine.stats,p=engine.player,mf=menuFrame(engine);
  drawMenuBackdrop(ctx,mf,.94,'#79b9d2');
  drawMenuHeader(ctx,'DOSSIER DE LA RUN','Lectura rápida mientras mantienes TAB.',mf,'#79b9d2','ESTADO DE LA OPERACIÓN');

  const metrics:[string,string,string][]=[
    [engine.gameMode==='endless'?'RONDA':'PISO',engine.gameMode==='endless'?String(engine.endless.round):r.floorReached+'/'+TOTAL_FLOORS,'#e6c56f'],
    ['SALAS',String(s.roomsCleared),'#dce7df'],
    ['ENEMIGOS',String(s.enemiesDefeated),'#dce7df'],
    ['JEFES',String(r.bosses),'#d86b58'],
    [engine.gameMode==='endless'?'MIGAS':'MIGAJAS',String(Math.floor(p.crumbs)),'#e1c786'],
    ['PAN ROBADO',String(s.breadStolen),'#d8b46e'],
    ['OBJETOS',String(r.items),'#78c99a'],
    ['ARMAS',String(r.weaponsFound),'#79b9d2'],
    ['DAÑO HECHO',String(Math.round(r.dmgDealt)),'#78c99a'],
    ['DAÑO RECIBIDO',String(Math.round(r.dmgTaken*10)/10),'#d85d58'],
    ['TIEMPO',fmtTime(r.time),'#79b9d2'],
    ['DIFICULTAD',difficultyLabel(engine),'#e6c56f'],
  ];

  drawMenuCard(ctx,34,76,412,216,false,'#79b9d2','rgba(8,20,26,.96)');
  drawSectionLabel(ctx,'RENDIMIENTO EN CURSO',50,96,'#79b9d2');
  metrics.forEach(([k,v,col],i)=>{
    const colIdx=i%4,row=Math.floor(i/4),x=52+colIdx*97,y=122+row*51;
    text(ctx,k,x,y,4.25,'#687d81','left',false,false);
    text(ctx,v,x,y+17,8.2,col,'left',true,false);
    ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(x,y+25,78,1);
  });

  if(engine.gameMode==='endless'){
    const pressureColor=engine.endless.pressure>=75?'#d85d58':engine.endless.pressure>=50?'#e6a04e':'#78c99a';
    text(ctx,'PRESIÓN',52,278,4.3,'#687d81','left',false,false);
    hudMeter(ctx,105,274,190,engine.endless.pressure/100,pressureColor);
    text(ctx,`${Math.round(engine.endless.pressure)}% · ${engine.endless.threatRank}`,428,279,5,pressureColor,'right',true,false);
  }else{
    text(ctx,'SEMILLA · '+r.seed,52,279,4.8,'#708689','left',true,false);
  }
  drawMenuFooter(ctx,'SUELTA TAB PARA CERRAR','LECTURA TÁCTICA','#79b9d2');
}

/** Móvil: acción contextual detectada en este cuadro (alimenta el botón USAR). */
let PROMPT_USE:string|null=null;
function prompt(ctx: CanvasRenderingContext2D, x: number, y: number, label: string, color = '#f4d03f') {
  if(TOUCH_UI){PROMPT_USE??=touchUseVerb(label);label=touchPromptLabel(label);}
  ctx.save();
  ctx.font = `700 7.2px ${"'Chakra Petch', sans-serif"}`;
  const w = Math.min(236,ctx.measureText(label).width + 22),h=18,left=x-w/2,top=y-11;
  ctx.fillStyle='rgba(3,11,15,.92)';ctx.fillRect(left,top,w,h);
  ctx.strokeStyle='rgba(113,151,154,.30)';ctx.strokeRect(left+.5,top+.5,w-1,h-1);
  ctx.fillStyle=color;ctx.fillRect(left,top,3,h);
  ctx.globalAlpha=.28;ctx.fillRect(left+3,top,w-3,1);ctx.globalAlpha=1;
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillStyle='rgba(0,0,0,.78)';ctx.fillText(label,x+1,y+2);
  ctx.fillStyle='#f0e6c8';ctx.fillText(label,x,y+2);
  ctx.fillStyle=color;ctx.fillRect(x-8,top+h-3,16,1);
  ctx.restore();
}

function renderPrompts(engine: GameEngine) {
  const ctx = engine.ui!;
  const room = currentRoomOf(engine);
  const content = getContentOf(engine);
  const p = engine.player;
  const f = engine.frame;
  const safe=visibleCanvasRect(8),safeLeft=safe.x,safeRight=safe.x+safe.w;
  const targets:TooltipTarget[]=[];
  PROMPT_USE=null;TOUCH_HUD.event=[];
  for(const ped of [content.pedestal,...(content.choices ?? [])]) {
    if(!ped || ped.taken) continue;
    const use=pedestalInteractPoint(ped);
    const action=`${actionPrompt(engine,'interact')} · ${ped.isWeapon&&isFull(p)?'REEMPLAZAR ARMA':'RECOGER'}`;
    targets.push({id:ped.itemId,x:use.x,y:use.y,action,header:ped.bossLoot?T.bossLoot:content.choices?'ELIGE SOLO UNO':undefined});
    if(dist(p.x+7,p.y+8,use.x,use.y)<PEDESTAL_INTERACT_RADIUS+2) prompt(ctx,ped.x+12,ped.y+42,actionPrompt(engine,'interact')+' · '+(content.choices?'ELEGIR':'RECOGER'));
  }
  for(const it of content.items) {
    targets.push({id:it.itemId,x:it.x+8,y:it.y+8,action:`${actionPrompt(engine,'interact')} · ${it.isWeapon&&isFull(p)?'REEMPLAZAR ARMA':'RECOGER'}`});
    if(dist(p.x+7,p.y+8,it.x+8,it.y+8)<30) prompt(ctx,it.x+8,it.y-10,`${actionPrompt(engine,'interact')} · RECOGER`);
  }
  for(const food of content.pickups) if(FOODS[food.type]) targets.push({id:food.type,x:food.x,y:food.y,action:p.hp>=p.maxHp?'VIDA COMPLETA':'ACÉRCATE PARA CURARTE'});

  if (content.chest && !content.chest.opened &&
      dist(p.x + 7, p.y + 8, content.chest.x + 10, content.chest.y + 8) < 32) {
    prompt(ctx, content.chest.x + 10, content.chest.y - 12, `${actionPrompt(engine,'interact')} · ABRIR`);
  }

  if (content.shopItems) {
    text(ctx, room.type===RoomType.GUN_VAN?'EL PROVEEDOR':content.cafe?'BARISTA MIGAJÓN':'DON MIGAJÓN', CANVAS_WIDTH/2, CANVAS_HEIGHT*.16, 11, room.type===RoomType.GUN_VAN?'#e79a45':content.cafe?'#e7b978':'#f4d03f', 'center', true);
    if((content.merchantUntil ?? 0)>f) text(ctx,`“${content.merchantLine}”`, CANVAS_WIDTH/2,120,8,'#d5c8a2');
    for (const s of content.shopItems) {
      if (s.sold) { text(ctx, T.sold, s.x, s.y + 26, 8, '#5c6472'); continue; }
      const price=shopPrice(engine,s),near=dist(p.x+7,p.y+8,s.x,s.y)<40;
      text(ctx,`${price} MIGAJAS`,s.x,s.y+30+(near?Math.sin(f*.12):0),8,(s.deniedUntil ?? 0)>f?'#ff6868':p.crumbs>=price?'#d8bf76':'#ab6b64');
      targets.push({id:s.itemId,x:s.x,y:s.y,price,action:`${actionPrompt(engine,'interact')} · COMPRAR`});
      if (dist(p.x + 7, p.y + 8, s.x, s.y) < 30) {
        const fullWarn = s.isWeapon && isFull(p);
        prompt(ctx, s.x, s.y - 24,
          `${actionPrompt(engine,'interact')} · ${fullWarn?'REEMPLAZAR ARMA':'COMPRAR'}`,
          fullWarn ? '#ff9f43' : '#f4d03f');
      }
    }
  }
  nearbyTooltip(engine,targets);
  for(const d of room.doors){
    const v=DIR_VECTORS[d],target=engine.map.rooms.get(`${room.gx+v.x},${room.gy+v.y}`),tile=DOOR_TILE[d];
    if(!target||(target.type===RoomType.SECRET&&!target.revealed))continue;
    if(dist(p.x+7,p.y+8,tile.x*32+16,tile.y*32+16)<50){
      const xx=clamp(tile.x*32+16,95,CANVAS_WIDTH-95),yy=clamp(tile.y*32+16,48,CANVAS_HEIGHT-67);
      const cost=specialRoomKeyCost(target),locked=cost>0&&!target.keyUnlocked;
      if(target.type!==RoomType.COMBAT)text(ctx,ROOM_STYLE[target.type].label,xx,yy,7.2,ROOM_STYLE[target.type].color,'center',true);
      if(locked){
        const enough=p.bankKeys>=cost;
        let label=enough?`${actionPrompt(engine,'interact')} · ABRIR · ${cost} ${cost===1?'LLAVE':'LLAVES'}`:`REQUIERE ${cost} ${cost===1?'LLAVE':'LLAVES'}`;
        if(TOUCH_UI&&enough){PROMPT_USE??='ABRIR';label=touchPromptLabel(label);}
        text(ctx,label,xx,yy+12,5.2,enough?'#e6c56f':'#df746d','center',true,false);
      }
    }
  }
  if(content.event && dist(p.x+7,p.y+8,content.event.x+8,content.event.y+8)<54) {
    const event=content.event,def=EVENTS[event.kind];
    // En celular el panel va arriba al centro y sus opciones se tocan.
    const w=145,h=110,x=TOUCH_UI?Math.round(CANVAS_WIDTH/2-w/2):35,y=TOUCH_UI?40:65;
    ctx.fillStyle='rgba(9,23,30,.97)';ctx.fillRect(x,y,w,h);ctx.fillStyle='#bd91d5';ctx.fillRect(x,y,2,h);
    drawItemIcon(ctx,x+9,y+9,def.icon,24);
    wrappedText(ctx,def.name,x+41,y+20,w-50,9,11,2,'#dfc5e6',true);
    wrappedText(ctx,event.used?event.message:def.description,x+10,y+53,w-20,8,11,2,'#b9cac0');
    if(!event.used) {
      def.options.forEach((s,i)=>{
        if(TOUCH_UI){
          const r={x:x+5,y:y+69+i*13,w:w-10,h:13};TOUCH_HUD.event.push(r);
          if(event.selected===i){ctx.fillStyle='rgba(244,208,63,.14)';ctx.fillRect(r.x,r.y,r.w,r.h);}
        }
        text(ctx,`${i+1} · ${s}`,x+11,y+78+i*13,8,event.selected===i?'#f4d03f':'#728c8c','left',event.selected===i);
      });
      if(TOUCH_UI){PROMPT_USE??='CONFIRMAR';prompt(ctx,event.x+8,event.y+39,'TOCA UNA OPCIÓN · CONFIRMAR');}
      else prompt(ctx,event.x+8,event.y+39,'1 / 2 · ELEGIR    '+actionPrompt(engine,'interact')+' · CONFIRMAR');
    }
  }
  if(content.challenge==='alarm' && !room.cleared) text(ctx,`ALARMA · ${Math.ceil((content.alarmTimer ?? 0)/60)} s`, CANVAS_WIDTH/2,64,9,'#e2a477','center',true);
  if(content.challenge==='flawless' && !room.cleared) text(ctx,content.damaged?'DESAFÍO: SIN BONIFICACIÓN':'DESAFÍO: SIN RECIBIR DAÑO', CANVAS_WIDTH/2,64,8,'#cdaacb');
  if(room.modifier && !room.cleared && engine.roomLabelTimer<=0) {
    text(ctx,MODIFIER_LABELS[room.modifier]+(room.modifier==='cameras'&&!content.modifierResolved?` · ${Math.ceil((content.securityTimer ?? 0)/60)} s`:''), CANVAS_WIDTH/2,46,7,'#b9a58d');
  }

  if (content.stairs) {
    const st = content.stairs;
    const near = dist(p.x + 7, p.y + 8, st.x + 16, st.y + 16) < 46;
    if (near && st.unlocked) {
      prompt(ctx,st.x+16,st.y-14,`${actionPrompt(engine,'interact')} · BAJAR AL SIGUIENTE PISO`,'#39d353');
    } else if (!st.unlocked) {
      text(ctx, T.stairsLocked, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 96, 10, '#ff9f43');
    }
  }

  if(TOUCH_UI){
    engine.touchUse=PROMPT_USE;
    engine.touchRecycle=engine.gameMode==='endless'&&content.items.some(it=>dist(it.x+8,it.y+8,p.x+7,p.y+8)<38);
  }

  // aviso de puertas bloqueadas
  if (content.lockFlash > 0) {
    const a = clamp(content.lockFlash / 45, 0, 1);
    ctx.globalAlpha = a;
      text(ctx, room.cleared ? T.roomClear : T.lockedDoors, CANVAS_WIDTH / 2, 44, 10,
      room.cleared ? '#39d353' : '#ff5b4f', 'center', true);
    ctx.globalAlpha = 1;
  }

  // Etiqueta de sala como identificación operativa, no texto flotante.
  if(engine.roomLabelTimer>0){
    const t=engine.roomLabelTimer,endless=engine.gameMode==='endless';
    const a=endless?Math.min(1,t/14):(t>75?(95-t)/20:Math.min(1,t/25));
    const alpha=clamp(a,0,1),w=endless?132:178,h=20,x=CANVAS_WIDTH/2-w/2,y=endless?34:43;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.fillStyle='rgba(3,11,15,.78)';ctx.fillRect(x,y,w,h);
    ctx.strokeStyle='rgba(124,157,157,.22)';ctx.strokeRect(x+.5,y+.5,w-1,h-1);
    ctx.fillStyle=endless?'#a9a17d':'#e3c989';ctx.fillRect(x,y,3,h);
    text(ctx,endless?'SECTOR SIN FIN':'NUEVO SECTOR',x+10,y+7,3.9,endless?'#777963':'#6f8486','left',true,false);
    text(ctx,engine.roomLabel,x+w/2,y+16,endless?5.1:6.1,endless?'#b7b18d':'#e3c989','center',true,false);
    ctx.restore();
  }

  // ficha de objeto recogido
  if (engine.pickupCard) {
    const c = engine.pickupCard;
    const a = clamp(c.timer / 25, 0, 1);
    ctx.globalAlpha = a;
    const x=safeLeft,y=58,w=140,h=c.first?69:55;
    ctx.fillStyle='rgba(10,22,28,.96)';ctx.fillRect(x,y,w,h);ctx.fillStyle=RARITY_COLORS[c.rarity];ctx.fillRect(x,y,2,h);
    if(c.first) text(ctx,c.isWeapon?'NUEVA ARMA DESCUBIERTA':'NUEVO OBJETO DESCUBIERTO',x+9,y+12,6.2,'#e5cd8e','left',true);
    drawItemIcon(ctx,x+8,y+(c.first?24:12),c.itemId,24);
    wrappedText(ctx,c.name,x+37,y+(c.first?29:17),w-45,8,10,2,'#f0e2b5',true);
    wrappedText(ctx,c.desc,x+9,y+h-18,w-18,7,9,2,'#aebfb5');
    ctx.globalAlpha = 1;
  }
  if(engine.synergyNotice) {
    const notice=engine.synergyNotice;ctx.globalAlpha=Math.min(1,notice.timer/20);
    text(ctx,'SINERGIA · '+notice.name, CANVAS_WIDTH/2,282,10,'#d0a4ec','center',true);ctx.globalAlpha=1;
  }
  if(engine.tutorialHint && !engine.pickupCard && !engine.swap) {
    const hint=engine.tutorialHint;
    const key=hint.kind==='map'?actionPrompt(engine,'map'):hint.kind==='wheel'?actionPrompt(engine,'weapons'):actionPrompt(engine,'dash');
    const label=hint.kind==='map'?'ABRIR MAPA':hint.kind==='wheel'?'CAMBIAR ARMA':'ESQUIVAR';
    const line=engine.touchMode?(hint.kind==='dash'||key===label?`TOCA ${key}`:`TOCA ${key} · ${label}`):`${hint.kind==='wheel'?'USA':'PRESIONA'} ${key} · ${label}`;
    ctx.globalAlpha=Math.min(1,hint.timer/30);text(ctx,line, CANVAS_WIDTH/2,266,8,'#ccddba','center',true);ctx.globalAlpha=1;
  }
  for(const d of engine.damageNumbers) {
    ctx.globalAlpha=d.life;text(ctx,d.value===0?T.block:String(Math.round(d.value)),d.x,d.y,d.crit?11:8,d.crit?'#f9d889':'#f0ebd7','center',true);ctx.globalAlpha=1;
  }
  if(p.combo>=3 && p.comboTimer>0 && !engine.pickupCard) {
    ctx.globalAlpha=Math.min(.85,p.comboTimer/35);
    text(ctx,`${p.combo} · ${p.combo>=10?'ATRACO PERFECTO':p.combo>=6?'IMPARABLE':'RACHA'}`, safeRight,280,7,'#bca969','right');ctx.globalAlpha=1;
  }

  // tarjeta de daño recibido
  if (p.flash > 6) {
    text(ctx, '¡AY!', p.x + 7, p.y - 6, 9, '#ff5b4f', 'center', true);
  }

  // indicadora de cambio de arma
  if (p.switchAnim > 0) {
    const a = p.switchAnim / 12;
    ctx.globalAlpha = a;
    text(ctx, activeWeapon(p).name, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 76, 13, '#fff6c9', 'center', true);
    ctx.globalAlpha = 1;
  }

  // mensaje flotante
  if (engine.toastTimer > 0 && !engine.pickupCard) {
    const betweenRounds=engine.gameMode==='endless'&&!engine.endless.roundActive&&engine.endless.nextRoundTimer>0;
    const a = Math.min(1, engine.toastTimer / (betweenRounds?12:30));
    ctx.globalAlpha = betweenRounds?Math.min(.78,a):a;
    text(ctx, engine.toast, CANVAS_WIDTH / 2, betweenRounds?CANVAS_HEIGHT-52:CANVAS_HEIGHT-70, betweenRounds?6.2:9, betweenRounds?'#9aa8a0':'#fff6c9', 'center', !betweenRounds);
    ctx.globalAlpha = 1;
  }

  // mantener R
  if (engine.restartHold > 0) {
    const pr = engine.restartHold / 48;
    drawPanel(ctx, CANVAS_WIDTH / 2 - 110, CANVAS_HEIGHT / 2 - 26, 220, 48);
    text(ctx, T.holdRestart, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 8, 11, '#ff9f43', 'center', true);
    drawBar(ctx, CANVAS_WIDTH / 2 - 80, CANVAS_HEIGHT / 2 + 2, 160, pr, '#f4d03f');
  }

  // pista de la rueda
  if (p.weapons.filter(Boolean).length > 1 && engine.run.time < 620 && engine.frame % 160 < 100) {
    text(ctx,`${actionPrompt(engine,'weapons')} · CAMBIAR ARMA`, CANVAS_WIDTH/2,244,7,'#8792a5');
  }

  if (engine.swap) renderSwapUI(engine);
  if (engine.activeSwap) renderActiveSwapUI(engine);
}

function renderActiveSwapUI(engine: GameEngine) {
  const ctx = engine.ui!;
  const req = engine.activeSwap!;
  const current = ACTIVE_ITEMS[engine.player.activeItem ?? ''] ?? ACTIVE_ITEMS.emergency_quack;
  const next = ACTIVE_ITEMS[req.itemId] ?? current;
  const box = ACTIVE_SWAP;
  drawMenuBackdrop(ctx,menuFrame(engine),.92,'#c98cff');
  drawMenuHeader(ctx,'OBJETO ACTIVO','El actual volverá al suelo.',engine.frame,'#c98cff','CAMBIO DE EQUIPO');

  drawMenuCard(ctx,box.x,78,box.w,132,true,'#c98cff','rgba(12,20,30,.97)');
  drawSectionLabel(ctx,'ENCONTRADO',box.x+18,98,'#c98cff');
  drawItemIcon(ctx,box.x+28,box.y+56,next.id,36);
  wrappedText(ctx,next.name,box.x+78,box.y+72,184,11,13,2,'#f3e7ff',true);
  wrappedText(ctx,next.description,box.x+78,box.y+103,184,7.2,9.5,3,'#a99fbc');

  drawMenuCard(ctx,box.x+18,box.y+132,box.w-36,54,false,'#6c7d87','rgba(8,18,24,.95)');
  text(ctx,'ACTUAL',box.x+32,box.y+149,5,'#72858c','left',true,false);
  drawItemIcon(ctx,box.x+32,box.y+154,current.id,24);
  wrappedText(ctx,current.name,box.x+68,box.y+171,180,8,10,1,'#dfcf9f',true);

  drawMouseButton(ctx,'CAMBIAR',box.confirm.x,box.confirm.y,box.confirm.w,box.confirm.h,inside(engine.mouseX,engine.mouseY,box.confirm),'#c98cff');
  drawMouseButton(ctx,'CANCELAR',box.cancel.x,box.cancel.y,box.cancel.w,box.cancel.h,inside(engine.mouseX,engine.mouseY,box.cancel),'#6c7d87');
}

const isFull = (p: GameEngine['player']) => p.weapons.every(w => w !== null);

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
function renderDangerEventHUD(engine: GameEngine) {
  const room=currentRoomOf(engine),content=getContentOf(engine);
  if(room.type!==RoomType.EVENT || content.cafe || !content.dangerEventActive) return;
  const ctx=engine.ui!;
  const enemies=Math.max(0,content.enemies.length);
  const timer=Math.max(0,content.dangerEventTimer ?? 0);
  const total=Math.max(1,content.dangerEventTotal ?? 1);
  const seconds=(timer/60).toFixed(1);
  const pulse=.55+.45*Math.sin(engine.frame*.13);
  const x=CANVAS_WIDTH/2-148,y=27,w=296,h=61;
  ctx.save();
  ctx.fillStyle='rgba(14,8,10,.90)';ctx.fillRect(x,y,w,h);
  ctx.strokeStyle=`rgba(255,79,67,${.7+pulse*.3})`;ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);
  ctx.fillStyle='rgba(255,79,67,.16)';ctx.fillRect(x+5,y+5,w-10,11);
  text(ctx,'EVENTO DE ALTO RIESGO',CANVAS_WIDTH/2,y+13,7.2,'#ff786b','center',true);
  if(timer>0) titleText(ctx,`SOBREVIVE ${seconds} s`,CANVAS_WIDTH/2,y+36,13.5,'#fff0c2');
  else titleText(ctx,'ELIMINA A LOS RESTANTES',CANVAS_WIDTH/2,y+36,11.5,'#fff0c2');
  text(ctx,`SEGURIDAD RESTANTE: ${enemies}`,CANVAS_WIDTH/2,y+49,6.8,enemies>0?'#ffb36b':'#86e3a0','center',true);
  ctx.fillStyle='rgba(255,255,255,.10)';ctx.fillRect(x+14,y+54,w-28,4);
  ctx.fillStyle=timer>0?'#e75c4c':'#d7ae4b';ctx.fillRect(x+14,y+54,(w-28)*(timer>0?timer/total:Math.min(1,enemies?0:1)),4);
  ctx.restore();
}

function hudPlate(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,accent='#ffd45e',alpha=.66){
  // Placa kawaii: ciruela translúcida, contorno grueso, sombra sólida y cinta de color.
  ctx.save();
  const a=Math.max(.82,alpha+.22);
  const path=(xx:number,yy:number,ww:number,hh:number,r:number)=>{ctx.beginPath();ctx.roundRect(xx,yy,ww,hh,r);};
  ctx.fillStyle='rgba(11,8,24,.5)';path(x,y+3,w,h,6);ctx.fill();
  ctx.fillStyle='#130f24';path(x-1,y-1,w+2,h+2,7);ctx.fill();
  ctx.fillStyle=`rgba(42,34,71,${a})`;path(x+1,y+1,w-2,h-2,5);ctx.fill();
  ctx.globalAlpha=.13;ctx.fillStyle='#ffffff';path(x+3,y+2,w-6,Math.min(7,h/3),4);ctx.fill();
  ctx.globalAlpha=.95;ctx.fillStyle=accent;path(x+7,y,Math.min(w-14,Math.max(22,w*.32)),2,1);ctx.fill();
  ctx.restore();
}

function drawResourceHud(
  ctx:CanvasRenderingContext2D,x:number,y:number,w:number,
  rows:Array<{kind:'crumb'|'coin'|'key';label:string;value:string;accent:string;flash?:boolean}>,
  frame:number,
){
  const rowH=17,h=rows.length*rowH+6;
  ctx.save();

  hudPlate(ctx,x,y,w,h,'#ffd45e',.9);

  rows.forEach((row,i)=>{
    const top=y+3+i*rowH,mid=top+rowH/2;
    if(i>0){ctx.fillStyle='rgba(200,180,255,.16)';ctx.fillRect(x+6,top,w-12,1);}

    // Área de icono + separador.


    if(row.kind==='crumb')drawCrumbCluster(ctx,x+8,top+2,frame,12,false);
    else if(row.kind==='coin'){
      ctx.save();ctx.translate(x+14,mid);ctx.scale(.78,.78);drawCoin(ctx,0,0,frame,true,false);ctx.restore();
    }else drawBankKey(ctx,x+7,top+1,frame,14,false);

    text(ctx,row.label,x+30,top+10.5,4.25,row.kind==='coin'?'#ffe08a':'#c9bfe8','left',row.kind==='coin',false);

    // Cápsula numérica independiente.
    const boxW=31,boxX=x+w-boxW-5,boxY=top+3;
    ctx.fillStyle=row.flash?'#fff0a3':'#1b1533';ctx.beginPath();ctx.roundRect(boxX,boxY,boxW,rowH-5,4);ctx.fill();
    text(ctx,row.value,boxX+boxW-4,top+11.5,row.kind==='coin'?6.5:6.1,row.flash?'#130f24':row.kind==='coin'?'#ffd45e':'#fff1d6','right',true,false);
  });

  ctx.restore();
}

function hudMeter(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,value:number,accent:string){
  ctx.fillStyle='#1b1533';ctx.beginPath();ctx.roundRect(x-1,y-1,w+2,5,2);ctx.fill();
  ctx.fillStyle=accent;ctx.beginPath();ctx.roundRect(x,y,Math.max(1,Math.round(w*clamp(value,0,1))),3,1.5);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(x+1,y,Math.max(0,Math.round(w*clamp(value,0,1))-2),1);
}

function drawHUD(engine: GameEngine) {
  const ctx=engine.ui!;
  const safe=visibleCanvasRect(6),safeLeft=safe.x,safeRight=safe.x+safe.w;
  const p=engine.player;

  // Estado del ladrón: vida, valor numérico y protección en una sola placa.
  const shieldTotal=p.shield+p.contactShield+(p.helmetShield?1:0);
  const heartCols=Math.min(p.maxHp,10),heartRows=Math.ceil(p.maxHp/10);
  const statusW=Math.max(94,heartCols*13+14),statusH=(heartRows>1?35:25)+(shieldTotal>0?10:0);
  const hpCritical=p.hp<=Math.max(1,Math.ceil(p.maxHp*.3));
  const hpAccent=hpCritical?'#ff6b7f':'#ffd45e';
  const hpValue=Number.isInteger(p.hp)?String(p.hp):p.hp.toFixed(1);
  hudPlate(ctx,safeLeft+4,4,statusW,statusH,hpAccent,.61);
  const hudSkin=getSkin(engine.equippedSkin);
  ctx.save();ctx.globalAlpha=.74;ctx.fillStyle=hudSkin.accent;ctx.fillRect(safeLeft+10,8,22,1);ctx.restore();
  text(ctx,'LADRÓN',safeLeft+11,12,4.1,'#b3a9d6','left',true,false);
  text(ctx,`${hpValue}/${p.maxHp} HP`,safeLeft+statusW-5,12,4.1,hpCritical?'#ff8d84':'#d8d0f0','right',true,false);
  for(let i=0;i<p.maxHp;i++) {
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(safeLeft+9+(i%10)*13,13+Math.floor(i/10)*13);
    if(hpCritical&&i===0)ctx.globalAlpha=.72+Math.sin(engine.frame*.09)*.26;
    drawHeart(ctx,0,0,i<p.hp,p.hp>i&&p.hp<i+1);
    if(p.healFlash>0&&i<p.hp){ctx.globalAlpha=p.healFlash/36;ctx.fillStyle='#badba4';ctx.fillRect(1,13,10,1);}
    ctx.restore();
  }
  if(hpCritical){
    ctx.save();
    ctx.globalAlpha=.22+.16*(.5+.5*Math.sin(engine.frame*.09));
    ctx.strokeStyle='#ff6c63';ctx.lineWidth=1;
    ctx.strokeRect(safeLeft+2.5,2.5,statusW+3,statusH+3);
    ctx.restore();
  }
  if(p.hurtTimer>0){
    const hurtA=clamp(p.hurtTimer/22,0,1);
    ctx.save();ctx.globalAlpha=.2+.30*hurtA;ctx.strokeStyle='#ff6c63';ctx.lineWidth=1;
    ctx.strokeRect(safeLeft+2.5,2.5,statusW+3,statusH+3);ctx.restore();
  }
  if(shieldTotal>0){
    const shieldY=4+(heartRows>1?35:25),pipCount=Math.min(6,shieldTotal);
    ctx.fillStyle='rgba(110,199,211,.09)';ctx.fillRect(safeLeft+8,shieldY,statusW-8,8);
    text(ctx,'PROTECCIÓN',safeLeft+11,shieldY+6,3.7,'#9fe8f0','left',true,false);
    const pipStart=safeLeft+statusW-8-pipCount*8;
    for(let i=0;i<pipCount;i++){
      ctx.fillStyle=i===pipCount-1?'#a7e6ea':'#73c2cb';
      ctx.fillRect(pipStart+i*8,shieldY+2,6,4);
      ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(pipStart+i*8+1,shieldY+2,4,1);
    }
    if(shieldTotal>6)text(ctx,`+${shieldTotal-6}`,pipStart-3,shieldY+6,3.7,'#a7e6ea','right',true,false);
  }

  // Expediente de ubicación: reemplaza texto flotante por un único foco central.
  const modeAccent=engine.gameMode==='endless'?'#d86b58':engine.gameMode==='daily'?'#c98cff':'#ffd45e';
  const locW=engine.gameMode==='endless'?132:126,locX=CANVAS_WIDTH/2-locW/2;
  if(engine.touchMode){
    // Celular: sólo una ficha corta, para no tapar la puerta de arriba.
    const label=engine.gameMode==='endless'?`RONDA ${Math.max(1,engine.endless.round)}`:`PISO ${engine.map.floorIndex+1}/${TOTAL_FLOORS}`;
    hudPlate(ctx,CANVAS_WIDTH/2-34,4,68,15,modeAccent,.55);
    text(ctx,label,CANVAS_WIDTH/2,14,5,modeAccent,'center',true,false);
  }else{
  hudPlate(ctx,locX,4,locW,25,modeAccent,.58);
  if(engine.gameMode==='endless'){
    text(ctx,'ATRACO SIN FIN',CANVAS_WIDTH/2,13,5.3,modeAccent,'center',true,false);
    text(ctx,`R${Math.max(1,engine.endless.round)} · ${endlessStage(Math.max(1,engine.endless.round))}`,CANVAS_WIDTH/2,23,4.6,'#c9bfe8','center',true,false);
  }else{
    text(ctx,`PISO ${engine.map.floorIndex+1} / ${TOTAL_FLOORS}`,CANVAS_WIDTH/2,13,5.3,modeAccent,'center',true,false);
    text(ctx,FLOOR_NAMES_ES[engine.map.floorIndex],CANVAS_WIDTH/2,23,4.7,'#c9bfe8','center',true,false);
  }
  }

  const touch=!!engine.touchMode;
  // Móvil: columna izquierda (vida → recursos → objetos → alerta); abajo queda libre para los pulgares.
  let colY=4+statusH+4;
  TOUCH_HUD.pause=null;TOUCH_HUD.map=null;

  // Recursos: panel compacto inspirado en caja de seguridad bancaria.
  const economyW=112,economyX=safeRight-economyW;
  const resourceRows:Array<{kind:'crumb'|'coin'|'key';label:string;value:string;accent:string;flash?:boolean}>=[
    {kind:'crumb',label:engine.gameMode==='endless'?'MIGAS':'MIGAJAS',value:String(Math.floor(p.crumbs)),accent:'#d79a4c'},
    {kind:'coin',label:engine.gameMode==='endless'?'DORADAS':'MONEDAS',value:String(engine.totalGoldenCrumbs),accent:'#ffd45e'},
  ];
  if(engine.gameMode!=='endless')resourceRows.push({kind:'key',label:'LLAVES',value:String(p.bankKeys),accent:'#d2ad52',flash:p.keyFlash>0});
  if(touch){
    // Una sola fila: ícono + número, debajo de la vida.
    const cellW=38,rowW=resourceRows.length*cellW+6,rx=safeLeft+4;
    hudPlate(ctx,rx,colY,rowW,17,'#ffd45e',.62);
    resourceRows.forEach((row,i)=>{
      const x=rx+5+i*cellW,top=colY+2;
      if(row.kind==='crumb')drawCrumbCluster(ctx,x,top+1,engine.frame,11,false);
      else if(row.kind==='coin'){ctx.save();ctx.translate(x+6,top+6.5);ctx.scale(.62,.62);drawCoin(ctx,0,0,engine.frame,true,false);ctx.restore();}
      else drawBankKey(ctx,x,top,engine.frame,12,false);
      text(ctx,row.value,x+15,top+10,5.8,row.flash?'#fff0a3':row.kind==='coin'?'#ffd45e':'#fff1d6','left',true,false);
    });
    colY+=21;
    // Pausa en la esquina y el minimapa a su lado (tocar el minimapa abre el mapa).
    const pr={x:safeRight-26,y:4,w:26,h:24};
    hudPlate(ctx,pr.x,pr.y,pr.w,pr.h,'#fff1d6',.7);
    ctx.fillStyle='#130f24';ctx.fillRect(pr.x+8,pr.y+6,5,13);ctx.fillRect(pr.x+14,pr.y+6,5,13);
    ctx.fillStyle='#fff1d6';ctx.fillRect(pr.x+9,pr.y+7,3,11);ctx.fillRect(pr.x+15,pr.y+7,3,11);
    TOUCH_HUD.pause={x:pr.x-8,y:0,w:pr.w+14,h:pr.h+12};
    if(engine.gameMode!=='endless'){
      const r=drawMinimap(engine,4,32);
      if(r)TOUCH_HUD.map={x:r.x-4,y:0,w:r.w+6,h:r.y+r.h+6};
    }
  }else{
    drawResourceHud(ctx,economyX,4,economyW,resourceRows,engine.frame);

    // El mapa ocupa su propia columna debajo de los recursos. Nunca comparte
    // espacio con monedas/llaves ni invade el loadout inferior.
    if(engine.gameMode!=='endless'){
      const resourceH=resourceRows.length*17+6;
      drawMinimap(engine,4+resourceH+8);
    }
  }

  drawBossBar(engine);

  if(touch&&p.items.length){
    // Objetos pasivos: fila corta en la columna izquierda.
    const maxShown=7,n=Math.min(p.items.length,maxShown),w=n*14+(p.items.length>maxShown?22:8);
    hudPlate(ctx,safeLeft+4,colY,w,16,'#6d8589',.46);
    for(let i=0;i<n;i++)drawItemIcon(ctx,safeLeft+8+i*14,colY+2,p.items[i],12);
    if(p.items.length>maxShown)text(ctx,`+${p.items.length-maxShown}`,safeLeft+w,colY+11,4.6,'#ffd45e','right',true,false);
    colY+=20;
  }
  if(engine.alert>=5){
    const alert=Math.round(engine.alert),danger=alert>60,ay=touch?colY-4:statusH+5;
    hudPlate(ctx,safeLeft+5,ay+4,72,19,danger?'#dc6159':'#c99b66',.56);
    text(ctx,`ALERTA ${alert}`,safeLeft+12,ay+15,4.8,danger?'#ff8f7f':'#d8b985','left',true,false);
    hudMeter(ctx,safeLeft+12,ay+19,57,engine.alert/100,danger?'#e45b4f':'#c78868');
    if(touch)colY+=23;
  }

  // Arsenal: dos ranuras compactas pero con jerarquía clara del arma activa.
  // (En celular el arma, el objeto activo y el esquive viven en sus botones.)
  const slotW=94,slotH=27,baseX=safeLeft+5,baseY=CANVAS_HEIGHT-slotH-5;
  if(!touch)for(let i=0;i<2;i++){
    const weapon=p.weapons[i],active=p.activeWeapon===i,x=baseX+i*(slotW+5),y=baseY-(active?2:0);
    hudPlate(ctx,x,y,slotW,slotH,active?'#ffd45e':'#49626a',active?.74:.48);
    ctx.fillStyle=active?'#ffd45e':'#53686e';ctx.globalAlpha=active?.9:.42;ctx.fillRect(x,y,3,slotH);ctx.globalAlpha=1;

    const slide=active&&p.switchAnim>0?(1-p.switchAnim/12)*4-4:0;
    ctx.save();ctx.translate(x+8+slide,y+7);ctx.scale(active?1.05:.90,active?1.05:.90);ctx.globalAlpha=active?1:.48;
    if(weapon)drawWeaponIcon(ctx,0,0,weapon.id);else{ctx.fillStyle='#202735';ctx.fillRect(3,6,11,4);ctx.fillStyle='#39414f';ctx.fillRect(5,10,3,3);}ctx.restore();

    text(ctx,String(i+1),x+8,y+8,4,'#6f8588','center',true,false);
    wrappedText(ctx,weapon?weapon.name:T.empty,x+28,y+11,slotW-34,5.45,6,2,weapon?(active?'#f0dfab':'#819195'):'#526066',active);
    if(weapon&&active){
      const activeW=activeWeapon(p);
      if(activeW.id==='feather_gun'){
        const heat=clamp(p.heat/100,0,1);
        hudMeter(ctx,x+28,y+21,57,heat,p.overheat>0?'#dc6159':heat>.7?'#e6a04e':'#79b9d2');
        text(ctx,p.overheat>0?'SOBRECALENTADO':'CALOR',x+85,y+23,3.8,p.overheat>0?'#dc6159':'#71878b','right',true,false);
      }else if(activeW.id==='plasma_baker'||activeW.id==='golden_egg_revolver'||activeW.id==='baguette_sniper'){
        const charge=clamp(p.charge/70,0,1);
        hudMeter(ctx,x+28,y+21,57,charge,charge>.72?'#78c99a':'#ffd45e');
        if(charge>.05)text(ctx,charge>.72?'ESTABLE':'APUNTANDO',x+85,y+23,3.8,charge>.72?'#78c99a':'#8b9691','right',true,false);
      }else{
        const ready=1-p.fireCooldown/Math.max(1,activeW.fireRate);
        hudMeter(ctx,x+28,y+21,57,ready,ready>=1?'#72c796':'#ffd45e');
      }
    }
  }

  // Objeto activo como tercer bloque del loadout, alineado a la derecha.
  if(p.activeItem&&!touch){
    const x=safeRight-91,y=CANVAS_HEIGHT-32,ready=p.activeItemCooldown<=0,flash=p.quackReadyFlash>0;
    hudPlate(ctx,x,y,91,27,flash?'#f7dda0':ready?'#72c796':'#58696f',.60);
    ctx.save();ctx.translate(x+8,y+7);ctx.scale(ready?1.05:.92,ready?1.05:.92);ctx.globalAlpha=ready?1:.50;drawItem(ctx,0,0,p.activeItem,engine.frame);ctx.restore();
    const def=ACTIVE_ITEMS[p.activeItem];
    wrappedText(ctx,def?.name??'',x+28,y+11,56,5.25,6,2,ready?'#e8e0bd':'#7d8c90',true);
    if(ready) text(ctx,flash?'¡LISTO!':'LISTO',x+84,y+23,4.9,flash?'#f7dda0':'#72c796','right',true,false);
    else{
      const ratio=1-p.activeItemCooldown/p.activeItemMaxCooldown;
      hudMeter(ctx,x+29,y+22,46,ratio,'#ffd45e');
      text(ctx,`${(p.activeItemCooldown/(60*getBuild(p).cooldownRate)).toFixed(1)}s`,x+85,y+23,4.5,'#77888c','right',false,false);
    }
  }

  // Esquive centrado: icono funcional, no una tercera tarjeta.
  const dashReady=p.dashCooldown<=0,dashFlash=p.dashReadyFlash>0,dashW=54,dashX=CANVAS_WIDTH/2-dashW/2;
  if(!touch)hudMeter(ctx,dashX,CANVAS_HEIGHT-13,dashW,1-p.dashCooldown/(45*getBuild(p).dashCooldown),dashFlash?'#a3f0c2':dashReady?'#72c796':'#516168');
  if(!touch)text(ctx,engine.lastInput==='gamepad'&&!engine.touchMode?'B · ESQUIVE':'ESQUIVE',CANVAS_WIDTH/2,CANVAS_HEIGHT-4,4.8,dashReady?'#83d8a6':'#6d7d82','center',dashFlash,false);

  if(p.items.length&&!touch){
    const maxShown=10,n=Math.min(p.items.length,maxShown);
    const w=Math.min(slotW*2+5,n*14+30);
    const x=safeLeft+5,y=baseY-20;
    hudPlate(ctx,x,y,w,16,'#6d8589',.46);
    text(ctx,'OBJ',x+7,y+11,3.8,'#73888d','left',true,false);
    for(let i=0;i<n;i++)drawItemIcon(ctx,x+25+i*14,y+2,p.items[i],12);
    if(p.items.length>maxShown)text(ctx,`+${p.items.length-maxShown}`,x+w-5,y+11,4.6,'#ffd45e','right',true,false);
  }

  renderDangerEventHUD(engine);
  if(engine.gameMode==='endless'){
    const e=engine.endless;
    const pressureColor=e.pressure>=75?'#e55f55':e.pressure>=50?'#e6a04e':'#78b99a';
    const ey=touch?colY:56;
    hudPlate(ctx,safeLeft+6,ey,116,42,pressureColor,.64);
    text(ctx,`RONDA ${Math.max(1,e.round)}`,safeLeft+14,ey+12,6.2,'#f0d88d','left',true,false);
    text(ctx,`${e.threatRank} · ALERTA ${e.alert}`,safeLeft+14,ey+23,4.6,'#9badab','left',false,false);
    hudMeter(ctx,safeLeft+14,ey+28,96,e.pressure/100,pressureColor);
    const pressureState=e.pressure>=75?'CRÍTICO':e.pressure>=50?'PELIGRO':e.pressure>=25?'ALERTA':'CONTROL';
    text(ctx,`PRESIÓN ${Math.round(e.pressure)}% · ${pressureState}`,safeLeft+14,ey+39,4.2,e.pressure>=75?'#ef8278':'#829698','left',e.pressure>=75,false);
    if(e.compositionLabel&&e.roundActive&&e.roundKind!=='boss'&&e.roundKind!=='subboss'&&e.roundKind!=='miniboss')text(ctx,e.compositionLabel,safeLeft+14,ey+49,4.3,'#7f9992','left',true,false);
    if(e.milestone)text(ctx,e.milestone,CANVAS_WIDTH/2,36,5.8,e.round>=100?'#ff6c66':'#ffd45e','center',true,false);
  }
  renderDailyHUD(engine);
}

function drawBossBar(engine: GameEngine) {
  const ctx=engine.ui!;
  const content=getContentOf(engine);
  const boss=content.enemies.find((e:Enemy)=>e.isBoss);
  if(!boss) return;
  const isFloorBoss=!!BOSSES[boss.bossType];
  const isSubBoss=!!SUBBOSSES[boss.bossType];
  const def=BOSSES[boss.bossType]??SUBBOSSES[boss.bossType]??MINIBOSSES[boss.bossType];
  const phaseCount=isFloorBoss?3:isSubBoss?2:1;
  const phase=Math.max(0,boss.bossPhase);
  const safe=visibleCanvasRect(18);
  const w=isFloorBoss?Math.min(330,safe.w-40):isSubBoss?Math.min(278,safe.w-54):Math.min(214,safe.w-70);
  const x=safe.x+(safe.w-w)/2,y=isFloorBoss?35:isSubBoss?36:37;
  const accent=isFloorBoss?(phase>=2?'#ff5d58':phase===1?'#ef8c63':'#e6a16f'):isSubBoss?(phase>=1?'#ef7667':'#d99a68'):(phase>=1?'#ffd861':'#c9a84d');
  const tier=isFloorBoss?'JEFE DE PISO':isSubBoss?'SUBJEFE':'MINIJEFE';
  const phaseText=isFloorBoss?`F${phase+1}/3`:isSubBoss?`F${phase+1}/2`:(phase>=1?'ENRAGE':'');
  const pct=clamp(boss.hp/boss.maxHp,0,1)*clamp(1-boss.spawnAnim/30,0,1);

  hudPlate(ctx,x,y,w,31,accent,.76);
  const combatState=(boss.phaseTransition??0)>0?'CAMBIO DE FASE':
    boss.telegraph>.55?'ATAQUE ENTRANTE':
    (boss.bossAttackRecovery??0)>0?'RECUPERANDO':'';
  text(ctx,tier,x+10,y+10,4.1,'#718589','left',true,false);
  if(phaseText)text(ctx,phaseText,x+w-10,y+10,4.2,accent,'right',true,false);
  if(combatState&&w>=260)text(ctx,combatState,x+w/2,y+10,3.55,combatState==='ATAQUE ENTRANTE'?'#ff9a87':'#8ea0a2','center',true,false);
  titleText(ctx,def?.name??'',x+w/2,y+20,isFloorBoss?8.7:isSubBoss?8.1:7.5,'#efe4c8','center',false);
  ctx.save();
  ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.globalAlpha=.38;
  const bk=6;
  ctx.beginPath();
  ctx.moveTo(x+2,y+bk);ctx.lineTo(x+2,y+2);ctx.lineTo(x+2+bk,y+2);
  ctx.moveTo(x+w-2-bk,y+2);ctx.lineTo(x+w-2,y+2);ctx.lineTo(x+w-2,y+bk);
  ctx.moveTo(x+2,y+31-bk);ctx.lineTo(x+2,y+29);ctx.lineTo(x+2+bk,y+29);
  ctx.moveTo(x+w-2-bk,y+29);ctx.lineTo(x+w-2,y+29);ctx.lineTo(x+w-2,y+31-bk);
  ctx.stroke();
  if(boss.telegraph>.05){
    ctx.globalAlpha=.10+.16*boss.telegraph;ctx.fillStyle=accent;
    ctx.fillRect(x+6,y+22,w-12,1);
  }
  ctx.restore();

  ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(x+9,y+24,w-18,5);
  const g=ctx.createLinearGradient(x+9,0,x+w-9,0);
  g.addColorStop(0,isFloorBoss?'#8d2930':isSubBoss?'#9a4c3b':'#7f672c');g.addColorStop(1,accent);
  ctx.fillStyle=g;ctx.fillRect(x+9,y+24,(w-18)*pct,5);
  ctx.fillStyle='rgba(255,255,255,.28)';ctx.fillRect(x+9,y+24,(w-18)*pct,1);

  for(let i=1;i<phaseCount;i++){
    const sx=x+9+((w-18)/phaseCount)*i;
    ctx.fillStyle='rgba(3,9,12,.96)';ctx.fillRect(sx,y+23,2,7);
  }

  // Módulos destructibles se resumen como nodos, sin añadir otra barra completa.
  if(boss.bossParts?.length){
    const live=boss.bossParts.filter(p=>!p.destroyed&&phase>=(p.exposedPhase??0));
    const exposed=boss.bossParts.filter(p=>phase>=(p.exposedPhase??0));
    const nodeX=x+w-10-exposed.length*5;
    exposed.forEach((part,i)=>{
      ctx.fillStyle=part.destroyed?'#4c3334':part.hp<part.maxHp?'#d79558':'#6fa38b';
      ctx.fillRect(nodeX+i*5,y+6,3,3);
    });
    if(exposed.length)text(ctx,`MÓDULOS ${live.length}/${exposed.length}`,x+w-10,y+18,3.7,'#718589','right',false,false);
  }
  if(engine.gameMode==='endless'&&boss.mutation)text(ctx,`MUTACIÓN · ${boss.mutation}`,x+10,y+18,3.8,boss.mutation==='TORMENTA'?'#8ecfff':boss.mutation==='BLINDADO'?'#b6c3ce':'#f2a66f','left',true,false);
}
function drawMinimap(engine: GameEngine, topY=68, rightInset=0):{x:number;y:number;w:number;h:number}|null {
  const ctx = engine.ui!;
  const visible=visibleRoomKeys(engine);
  const rooms=[...visible].map(id=>engine.map.rooms.get(id)!);
  if (!rooms.length) return null;

  const minX=Math.min(...rooms.map(r=>r.gx)),maxX=Math.max(...rooms.map(r=>r.gx));
  const minY=Math.min(...rooms.map(r=>r.gy)),maxY=Math.max(...rooms.map(r=>r.gy));
  const cols=maxX-minX+1,rows=maxY-minY+1;

  // El minimapa se comprime si la run se extiende. Antes crecía sin límite y
  // terminaba montándose sobre inventario/recursos en layouts compactos.
  const maxPanelW=136,maxPanelH=112;
  const gridMaxW=maxPanelW-12,gridMaxH=maxPanelH-28;
  const step=Math.max(5,Math.min(12,Math.floor(gridMaxW/Math.max(1,cols)),Math.floor(gridMaxH/Math.max(1,rows))));
  const cell=Math.max(4,step-2);
  const gap=step-cell;
  const gridW=cols*step-gap,gridH=rows*step-gap;
  const w=gridW+12,h=gridH+28;

  const safe=visibleCanvasRect(6);
  const ox=safe.x+safe.w-w-rightInset;
  const maxBottom=CANVAS_HEIGHT-70;
  const oy=engine.touchMode?topY:Math.max(34,Math.min(topY,maxBottom-h));

  hudPlate(ctx,ox,oy,w,h,'#79b9d2',.66);
  text(ctx,'MAPA',ox+7,oy+10,4.2,'#78999e','left',true,false);
  if(!engine.touchMode)text(ctx,actionPrompt(engine,'map'),ox+w-7,oy+10,4.3,'#96b9bd','right',true,false);

  const gx0=ox+6,gy0=oy+15;
  for (const room of rooms) {
    const x=gx0+(room.gx-minX)*step;
    const y=gy0+(room.gy-minY)*step;
    const cur=`${room.gx},${room.gy}`===engine.currentKey;

    ctx.fillStyle='rgba(180,190,210,.34)';
    for (const d of room.doors) {
      const v=DIR_VECTORS[d];
      if(!visible.has(`${room.gx+v.x},${room.gy+v.y}`))continue;
      const cx=x+cell/2,cy=y+cell/2;
      if(v.x!==0)ctx.fillRect(cx+(v.x>0?cell/2:-gap-1),cy,Math.max(2,gap+2),1);
      else ctx.fillRect(cx,cy+(v.y>0?cell/2:-gap-1),1,Math.max(2,gap+2));
    }

    ctx.fillStyle=room.visited&&room.cleared?'#182b33':'#223e48';
    ctx.fillRect(x,y,cell,cell);
    drawRoomSymbol(ctx,room,x+cell/2,y+cell/2,Math.max(4,cell-2),!!engine.contents.get(`${room.gx},${room.gy}`)?.stairs);
    if(cur){
      ctx.strokeStyle='#f3f7f7';ctx.lineWidth=1;
      ctx.strokeRect(x-1,y-1,cell+2,cell+2);
    }
  }

  if(engine.touchMode&&w<58)text(ctx,'TOCA',ox+w/2,oy+h-5,3.8,'#769aa0','center',true,false);
  else{
    text(ctx,`${rooms.length} SALAS`,ox+7,oy+h-5,3.8,'#667f84','left',true,false);
    text(ctx,engine.touchMode?'TOCA':'M · ABRIR',ox+w-7,oy+h-5,3.8,'#769aa0','right',true,false);
  }
  return {x:ox,y:oy,w,h};
}

// ---------------------------------------------------------------------------
// PANTALLAS (sólo UI)
// ---------------------------------------------------------------------------
export const MENU_ITEMS = [
  { label: T.menuStart }, { label: 'ATRACO SIN FIN' }, { label: 'DESAFÍO DIARIO' }, { label: T.menuUpgrades },
  { label: T.menuWardrobe }, { label: 'COLECCIÓN' }, { label: T.menuHowTo }, { label: T.menuSettings },
];

export const MENU_META = [
  {eyebrow:'ATRACO PRINCIPAL',title:'EL BANCO DEL PAN',desc:'Entra, arma tu build y roba los seis pisos antes de que la seguridad te cierre el paso.',tag:'6 PISOS · ROGUELITE',accent:'#e6c56f'},
  {eyebrow:'MODO SUPERVIVENCIA',title:'ATRACO SIN FIN',desc:'La misma arena. Rondas cada vez más duras, jefes periódicos y presión que no deja de subir.',tag:'RÉCORD · PRESIÓN · JEFES',accent:'#d86b58'},
  {eyebrow:'EXPEDIENTE DEL DÍA',title:'DESAFÍO DIARIO',desc:'Una seed compartida por día, tres modificadores y reglas estandarizadas sin mejoras permanentes.',tag:'SEED FIJA · SCORE · MEDALLAS',accent:'#c98cff'},
  {eyebrow:'PROGRESIÓN PERMANENTE',title:'MEJORAS',desc:'Invierte monedas doradas en ventajas persistentes para futuras incursiones.',tag:'META · PERMANENTE',accent:'#78c99a'},
  {eyebrow:'IDENTIDAD DEL PATO',title:'ARMARIO',desc:'Compra y equipa aspectos desbloqueables sin alterar las reglas del atraco.',tag:'COSMÉTICOS · ASPECTOS',accent:'#79b9d2'},
  {eyebrow:'ARCHIVO DEL BANCO',title:'COLECCIÓN',desc:'Consulta armas, objetos, enemigos, jefes, aspectos y sinergias descubiertos durante tus runs.',tag:'DESCUBRIMIENTOS · FICHAS',accent:'#9abf9f'},
  {eyebrow:'MANUAL DEL LADRÓN',title:'CÓMO JUGAR',desc:'Controles esenciales y reglas de supervivencia en una sola vista.',tag:'CONTROLES · OBJETIVO',accent:'#d7b56c'},
  {eyebrow:'SISTEMA',title:'AJUSTES',desc:'Audio, imagen, vibración, accesibilidad visual y comportamiento de pantalla.',tag:'AUDIO · VIDEO · ACCESO',accent:'#8fb7c8'},
] as const;

function drawDifficultySkull(ctx:CanvasRenderingContext2D,x:number,y:number,color:string) {
  ctx.save();ctx.fillStyle=color;ctx.fillRect(x+1,y,6,1);ctx.fillRect(x,y+1,8,4);ctx.fillRect(x+2,y+5,4,2);
  ctx.fillStyle='#10151c';ctx.fillRect(x+1,y+2,2,2);ctx.fillRect(x+5,y+2,2,2);ctx.fillRect(x+3,y+4,2,1);ctx.fillRect(x+3,y+6,1,1);ctx.fillRect(x+5,y+6,1,1);ctx.restore();
}

function drawDifficultyLock(ctx:CanvasRenderingContext2D,x:number,y:number,color:string) {
  ctx.save();ctx.fillStyle=color;ctx.fillRect(x+1,y+4,9,7);ctx.fillRect(x+3,y+1,5,1);ctx.fillRect(x+2,y+2,2,3);ctx.fillRect(x+7,y+2,2,3);
  ctx.fillStyle='#11151c';ctx.fillRect(x+5,y+6,1,3);ctx.restore();
}

function renderDifficultyUI(engine:GameEngine) {
  const ctx=engine.ui!,accent=engine.pendingMode==='endless'?'#d86b58':'#e6c56f';
  drawMenuBackdrop(ctx,menuFrame(engine),.9,accent);
  drawMenuHeader(
    ctx,
    engine.pendingMode==='endless'?'DIFICULTAD · SIN FIN':'NIVEL DE SEGURIDAD',
    'Elige una opción y después inicia la partida.',
    engine.frame,accent,'PLANIFICACIÓN DEL ATRACO',
  );
  DIFFICULTY_MODES.forEach((mode,i)=>{
    const def=DIFFICULTIES[mode],box=difficultyRect(i),selected=engine.difficultyIndex===i,hover=inside(engine.mouseX,engine.mouseY,box),locked=mode==='mad'&&!engine.madUnlocked;
    const color=locked?'#8f6671':mode==='easy'?'#78c99a':mode==='normal'?'#e6c56f':mode==='hard'?'#e89a58':'#e55f59';
    drawMenuCard(ctx,box.x,box.y,box.w,box.h,selected||hover,color,selected?'rgba(31,31,25,.97)':hover?'rgba(23,31,31,.97)':'rgba(10,22,28,.94)');
    if(locked) drawDifficultyLock(ctx,box.x+14,box.y+13,color);
    titleText(ctx,def.label,box.x+(locked?32:14),box.y+24,9,color,'left',false);
    for(let n=0;n<i+1;n++) drawDifficultySkull(ctx,box.x+14+n*12,box.y+34,color);
    wrappedText(ctx,locked?'Completa un atraco para desbloquear este nivel.':def.desc,box.x+14,box.y+53,box.w-28,5.1,6.2,2,locked?'#8a6870':'#9cafaf');
    text(ctx,locked?'BLOQUEADO':selected?'ELEGIDO':hover?CLIC()+' PARA ELEGIR':'DISPONIBLE',box.x+box.w-12,box.y+20,4.7,locked?'#a76f79':selected||hover?color:'#60747b','right',true,false);
  });
  if(engine.pendingMode==='heist'){
    const active=engine.seedEditing,hover=inside(engine.mouseX,engine.mouseY,SEED_INPUT);
    drawMenuCard(ctx,SEED_INPUT.x,SEED_INPUT.y,SEED_INPUT.w,SEED_INPUT.h,active||hover,active?'#ff9f43':'#667b80',active?'rgba(43,28,18,.98)':'rgba(8,20,26,.94)');
    text(ctx,'SEED',SEED_INPUT.x+10,SEED_INPUT.y+11,4.4,active?'#ffb766':'#73888d','left',true,false);
    const shown=engine.seedInput||(active?'ESCRIBE UNA SEED':'ALEATORIA');
    text(ctx,shown+(active&&Math.floor(engine.frame/24)%2===0?'_':''),SEED_INPUT.x+10,SEED_INPUT.y+22,6.1,engine.seedInput?'#f2dfaa':'#829397','left',true,false);
    drawMouseButton(ctx,'ALEATORIA',SEED_RANDOM.x,SEED_RANDOM.y,SEED_RANDOM.w,SEED_RANDOM.h,inside(engine.mouseX,engine.mouseY,SEED_RANDOM),'#78c99a');
  }else{
    drawMenuCard(ctx,46,270,388,28,false,'#526970','rgba(8,20,26,.9)');
    text(ctx,'SIN FIN usa su propia secuencia de rondas.',240,287,5.1,'#7f9296','center',false,false);
  }
  drawMouseButton(ctx,'← VOLVER',BACK_BUTTON.x,BACK_BUTTON.y,BACK_BUTTON.w,BACK_BUTTON.h,inside(engine.mouseX,engine.mouseY,BACK_BUTTON),accent);
  const locked=engine.difficulty==='mad'&&!engine.madUnlocked;
  drawMouseButton(ctx,engine.pendingMode==='endless'?'INICIAR SIN FIN':'INICIAR ATRACO',DIFFICULTY_START.x,DIFFICULTY_START.y,DIFFICULTY_START.w,DIFFICULTY_START.h,inside(engine.mouseX,engine.mouseY,DIFFICULTY_START),accent,false,locked);
}

function drawMenuHeroVisual(
  ctx:CanvasRenderingContext2D,engine:GameEngine,index:number,
  x:number,y:number,w:number,h:number,accent:string,frame:number,
){
  const cx=x+w-58,cy=y+92,pulse=.5+.5*Math.sin(frame*.055);
  ctx.save();
  const g=ctx.createRadialGradient(cx,cy,8,cx,cy,58);
  g.addColorStop(0,accent+'34');g.addColorStop(.55,accent+'12');g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(cx-62,cy-62,124,124);
  ctx.globalAlpha=.55;ctx.strokeStyle=accent;ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(cx,cy,35+pulse*2,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=.24;ctx.beginPath();ctx.arc(cx,cy,48-pulse*2,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+frame*.004,r=43;
    ctx.globalAlpha=.32;ctx.fillStyle=accent;
    ctx.fillRect(Math.round(cx+Math.cos(a)*r)-1,Math.round(cy+Math.sin(a)*r)-1,3,3);
  }
  ctx.globalAlpha=1;

  if(index===0||index===1||index===2||index===4){
    ctx.save();ctx.translate(cx,cy+4);ctx.scale(index===4?4.5:4.1,index===4?4.5:4.1);
    const dirs=['down','right','up','left'] as const;
    const dir=dirs[Math.floor((frame%720)/180)];
    drawDuckSkin(ctx,-8,-8,frame,engine.equippedSkin,dir,index===1,false,false,false,false,true);
    ctx.restore();
  }else{
    const ids=['golden_crumb','golden_crumb','golden_crumb','golden_crumb','golden_crumb','stolen_helmet','baguette','toaster'];
    const id=ids[index]??'golden_crumb';
    drawItemIcon(ctx,cx-31,cy-31,id,62);
  }

  ctx.globalAlpha=.5;ctx.fillStyle=accent;ctx.fillRect(cx-30,y+h-39,60,2);
  text(ctx,['ATRACO','SIN FIN','DIARIO','MEJORAS','ARMARIO','ARCHIVO','MANUAL','SISTEMA'][index]??'OPERACIÓN',cx,y+h-26,4.6,accent,'center',true,false);
  ctx.restore();
}

function renderMenuUI(engine: GameEngine,wide=false) {
  const ctx=engine.ui!,meta=MENU_META[engine.menuIndex]??MENU_META[0],mf=menuFrame(engine);
  const safe=visibleCanvasRect(wide?10:0);
  const viewW=wide?safe.w:UI_BASE_WIDTH;
  const viewX=wide?safe.x:0;

  ctx.save();
  ctx.fillStyle='rgba(3,8,12,.24)';
  ctx.fillRect(viewX,0,viewW,CANVAS_HEIGHT);
  if(wide){
    const ambient=ctx.createRadialGradient(viewX+viewW*.72,88,16,viewX+viewW*.72,88,300);
    ambient.addColorStop(0,meta.accent+'20');
    ambient.addColorStop(.55,'rgba(0,0,0,0)');
    ambient.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=ambient;ctx.fillRect(viewX,0,viewW,CANVAS_HEIGHT);
    ctx.globalAlpha=.06;ctx.fillStyle=meta.accent;
    for(let x=viewX+18;x<viewX+viewW;x+=48)ctx.fillRect(x,26,1,CANVAS_HEIGHT-52);
    ctx.globalAlpha=1;
  }
  ctx.restore();

  // El logo conserva la versión que funcionaba mejor visualmente, pero queda
  // centrado dentro de la zona realmente visible en fullscreen.
  ctx.save();
  if(wide){
    const visibleCenter=safe.x+safe.w/2;
    ctx.translate(visibleCenter-UI_BASE_WIDTH/2,0);
  }
  drawTitleLogo(ctx,UI_BASE_WIDTH/2,58,mf);
  ctx.restore();

  const first=mainMenuRect(0,wide);
  drawSectionLabel(ctx,'OPERACIONES',first.x,70,meta.accent);

  MENU_ITEMS.forEach((item,i)=>{
    const groupLabel=i===3?'PROGRESIÓN':i===5?'ARCHIVO':i===7?'SISTEMA':'';
    if(groupLabel){
      const groupBox=mainMenuRect(i,wide);
      ctx.fillStyle='rgba(138,160,157,.13)';
      ctx.fillRect(groupBox.x,groupBox.y-7,groupBox.w,1);
      text(ctx,groupLabel,groupBox.x+groupBox.w,groupBox.y-3,3.55,'#657c7e','right',true,false);
    }
    const on=i===engine.menuIndex,box=mainMenuRect(i,wide),hover=inside(engine.mouseX,engine.mouseY,box);
    const heistCheckpoint=i===0&&engine.heistCheckpointFloor>0;
    const endlessCheckpoint=i===1&&engine.endlessCheckpointRound>0;
    const hasCheckpoint=heistCheckpoint||endlessCheckpoint;
    const label=heistCheckpoint?'CONTINUAR ATRACO':endlessCheckpoint?'CONTINUAR SIN FIN':item.label;
    const desc=heistCheckpoint?'PISO '+engine.heistCheckpointFloor+' · GUARDADO':endlessCheckpoint?'R'+engine.endlessCheckpointRound+' GUARDADA':['Campaña','Supervivencia','Reto de hoy','Progresión','Aspectos','Archivo','Guía','Sistema'][i]??'';
    drawMenuCard(ctx,box.x,box.y,box.w,box.h,on||hover,meta.accent,on?'rgba(31,35,28,.94)':hover?'rgba(18,31,33,.95)':'rgba(9,22,28,.88)');
    text(ctx,label,box.x+11,box.y+(wide?11:10),wide?6.55:6.35,on?'#fff0bd':hover?'#dde7df':'#c5d2ce','left',true,false);
    text(ctx,desc,box.x+11,box.y+(wide?21:19),wide?4.15:4.05,on?'#bcae75':'#647a7d','left',false,false);
    if(on)text(ctx,'›',box.x+box.w-11,box.y+box.h/2+3,wide?9:8.5,meta.accent,'center',true,false);
    if(hasCheckpoint){
      const badgeColor=heistCheckpoint?'#d8b85f':'#d86b58';
      ctx.fillStyle=badgeColor;ctx.fillRect(box.x+box.w-34,box.y+3,26,6);
      text(ctx,'GUARD.',box.x+box.w-21,box.y+8,3.4,'#fff2d5','center',true,false);
    }
  });

  const px=wide?first.x+first.w+16:183;
  const py=wide?74:76;
  const safeRight=wide?safe.x+safe.w:UI_BASE_WIDTH;
  const pw=wide?Math.max(286,safeRight-px):271;
  const ph=wide?244:232;
  // Panel informativo tipo "glass": deja ver la escena del banco detrás
  // sin perder contraste en títulos, métricas ni textos secundarios.
  drawMenuCard(ctx,px,py,pw,ph,true,meta.accent,'rgba(7,18,24,.72)');
  drawSectionLabel(ctx,meta.eyebrow,px+16,py+20,meta.accent);
  titleText(ctx,meta.title,px+16,py+47,wide?14:13,'#efe3bc','left',false);
  const heroReserve=wide?132:118;
  wrappedText(ctx,meta.desc,px+16,py+69,Math.max(112,pw-heroReserve),wide?7.1:7,wide?10:10,5,'#9db0ad');
  drawMenuHeroVisual(ctx,engine,engine.menuIndex,px,py,pw,ph,meta.accent,mf);
  ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(px+16,py+120,Math.max(84,pw-heroReserve),1);
  text(ctx,meta.tag,px+16,py+138,wide?5.45:5.3,meta.accent,'left',true,false);

  const valueX=px+(wide?116:104);
  if(engine.menuIndex===0){
    const saved=engine.heistCheckpointFloor>0;
    text(ctx,saved?'PARTIDA GUARDADA':'MEJOR PISO',px+16,py+166,wide?5.4:5.2,'#71878b','left',false,false);
    text(ctx,saved?'PISO '+engine.heistCheckpointFloor:String(engine.bestFloor)+'/6',valueX,py+166,wide?7.8:7.5,'#e7d79e','left',true,false);
    text(ctx,'DIFICULTAD',px+16,py+184,wide?5.4:5.2,'#71878b','left',false,false);
    const diff=saved&&engine.heistCheckpointDifficulty?DIFFICULTIES[engine.heistCheckpointDifficulty].label:DIFFICULTIES[engine.difficulty].label;
    text(ctx,diff,valueX,py+184,wide?7.45:7.2,meta.accent,'left',true,false);
  } else if(engine.menuIndex===1){
    const rec=engine.endlessRecords[engine.difficulty];
    text(ctx,'RÉCORD',px+16,py+166,wide?5.4:5.2,'#71878b','left',false,false);
    text(ctx,'RONDA '+rec.round,valueX,py+166,wide?7.8:7.5,'#e7d79e','left',true,false);
    text(ctx,'CHECKPOINT',px+16,py+184,wide?5.4:5.2,'#71878b','left',false,false);
    text(ctx,engine.endlessCheckpointRound>0?'RONDA '+engine.endlessCheckpointRound:'SIN GUARDADO',valueX,py+184,wide?7.45:7.2,engine.endlessCheckpointRound>0?'#d86b58':'#6f8185','left',true,false);
  } else if(engine.menuIndex===2){
    const rec=engine.dailyProfile.current;
    text(ctx,'MEJOR HOY',px+16,py+166,wide?5.4:5.2,'#71878b','left',false,false);
    text(ctx,String(rec.bestScore),valueX,py+166,wide?7.8:7.5,'#efe3bc','left',true,false);
    text(ctx,'MEDALLA',px+16,py+184,wide?5.4:5.2,'#71878b','left',false,false);
    text(ctx,rec.bestMedal,valueX,py+184,wide?7.45:7.2,dailyMedalColor(rec.bestMedal),'left',true,false);
  } else if(engine.menuIndex===3||engine.menuIndex===4){
    text(ctx,'MONEDAS',px+16,py+166,wide?5.4:5.2,'#71878b','left',false,false);
    drawItemIcon(ctx,valueX-3,py+154,'golden_crumb',14);
    text(ctx,String(engine.totalGoldenCrumbs),valueX+18,py+166,wide?8.1:8,meta.accent,'left',true,false);
  } else if(engine.menuIndex===5){
    const found=Object.values(engine.discovered).reduce((a,list)=>a+list.length,0);
    text(ctx,'REGISTROS ABIERTOS',px+16,py+166,wide?5.4:5.2,'#71878b','left',false,false);
    text(ctx,String(found),px+(wide?168:154),py+166,wide?8.1:8,meta.accent,'left',true,false);
  } else {
    text(ctx,'ESTADO',px+16,py+166,wide?5.4:5.2,'#71878b','left',false,false);
    text(ctx,'LISTO',valueX,py+166,wide?7.45:7.2,meta.accent,'left',true,false);
  }

  ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(px+16,py+208,pw-32,1);
  text(ctx,'SELECCIONA UNA OPCIÓN PARA CONTINUAR',px+16,py+220,wide?4.65:4.4,'#6f8587','left',true,false);
  if(wide)text(ctx,'PERFIL · '+DIFFICULTIES[engine.difficulty].label,px+pw-16,py+220,4.55,'#6f8587','right',true,false);

  const center=wide?safe.x+safe.w/2:UI_BASE_WIDTH/2;
  const taglineY=wide?Math.min(336,safe.y+safe.h-18):329;
  text(ctx,T.tagline,center,taglineY,wide?7.65:7.5,'#dbc486','center',true,false);
  text(ctx,`${GAME_VERSION_LABEL} · ART ${ART_SCALE}X · AUTO`,wide?safe.x+safe.w-8:UI_BASE_WIDTH-8,taglineY,3.8,'#50666d','right',true,false);
}
function howToBindingLabel(raw:string,compact=false){
  const k=(raw??'').toLowerCase();
  const short:Record<string,string>={
    ' ':'ESP',space:'ESP',arrowup:'↑',arrowdown:'↓',arrowleft:'←',arrowright:'→',
    shift:compact?'SHF':'SHIFT',control:compact?'CTL':'CTRL',alt:'ALT',
    escape:'ESC',enter:compact?'ENT':'ENTER',tab:'TAB',backspace:compact?'RET':'RETRO',
  };
  const mapped=short[k]??keyLabel(k);
  if(!compact)return mapped.length>8?mapped.slice(0,7):mapped;
  return mapped.length>3?mapped.slice(0,3):mapped;
}

function drawHowToKey(ctx:CanvasRenderingContext2D,label:string,x:number,y:number,w=26,h=16,accent='#d7b56c'){
  ctx.save();
  ctx.fillStyle='rgba(9,25,31,.98)';ctx.fillRect(x,y,w,h);
  ctx.strokeStyle=accent;ctx.globalAlpha=.78;ctx.strokeRect(x+.5,y+.5,w-1,h-1);ctx.globalAlpha=1;
  ctx.fillStyle='rgba(255,255,255,.055)';ctx.fillRect(x+2,y+2,w-4,1);
  const size=label.length>6?3.7:label.length>4?4.35:5.35;
  text(ctx,label,x+w/2,y+h/2+2,size,'#f2dea1','center',true,false);
  ctx.restore();
}

function drawHowToMouse(ctx:CanvasRenderingContext2D,x:number,y:number,mode:'left'|'right'|'wheel',accent='#d7b56c'){
  ctx.save();
  ctx.strokeStyle=accent;ctx.lineWidth=1;
  ctx.fillStyle='rgba(9,25,31,.98)';
  ctx.beginPath();ctx.roundRect(x+.5,y+.5,17,22,7);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+8.5,y+1);ctx.lineTo(x+8.5,y+8);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+1,y+8);ctx.lineTo(x+17,y+8);ctx.stroke();
  if(mode==='left'){ctx.fillStyle=accent;ctx.globalAlpha=.88;ctx.fillRect(x+2,y+2,5,5);}
  if(mode==='right'){ctx.fillStyle=accent;ctx.globalAlpha=.88;ctx.fillRect(x+10,y+2,5,5);}
  if(mode==='wheel'){ctx.fillStyle=accent;ctx.globalAlpha=.92;ctx.fillRect(x+7.5,y+2,2,5);}
  ctx.globalAlpha=1;ctx.restore();
}

function drawHowToDpad(
  ctx:CanvasRenderingContext2D,x:number,y:number,
  up:string,left:string,down:string,right:string,accent='#d7b56c'
){
  const w=15,h=10,g=1;
  drawHowToKey(ctx,up,x+w+g,y,w,h,accent);
  drawHowToKey(ctx,left,x,y+h+g,w,h,accent);
  drawHowToKey(ctx,down,x+w+g,y+h+g,w,h,accent);
  drawHowToKey(ctx,right,x+(w+g)*2,y+h+g,w,h,accent);
}

function renderHowToPlayUI(engine: GameEngine) {
  const ctx=engine.ui!;
  drawMenuBackdrop(ctx,menuFrame(engine),.92,'#d7b56c');
  drawMenuHeader(ctx,'MANUAL DEL LADRÓN','Controles del atraco y reglas que sí importan.',menuFrame(engine),'#d7b56c','PROTOCOLO DE CAMPO');

  // El manual consume engine.bindings en cada render. Cualquier cambio hecho en
  // Configuración → Controles aparece aquí sin duplicar ni almacenar etiquetas.
  const bind=(id:keyof GameEngine['bindings'],compact=false)=>howToBindingLabel(engine.bindings[id],compact);

  // CONTROLES: ahora ocupan todo el ancho disponible para que mouse, D-pad y
  // teclas remapeadas nunca tengan que compartir una tarjeta demasiado estrecha.
  drawMenuCard(ctx,28,72,424,160,false,'#d7b56c','rgba(8,20,26,.95)');
  drawSectionLabel(ctx,'CONTROLES DE JUEGO',44,92,'#d7b56c');

  const cellW=198,cellH=27,gapX=8,gapY=6,startX=38,startY=104;
  const cell=(i:number)=>{
    const col=i%2,row=Math.floor(i/2);
    return{x:startX+col*(cellW+gapX),y:startY+row*(cellH+gapY),w:cellW,h:cellH};
  };
  const drawCell=(i:number,label:string,draw:(x:number,y:number)=>void,accent='#d7b56c')=>{
    const r=cell(i);
    drawMenuCard(ctx,r.x,r.y,r.w,r.h,false,accent,'rgba(7,18,23,.86)');
    draw(r.x,r.y);
    text(ctx,label,r.x+101,r.y+17,5.35,'#d7e0dc','left',true,false);
  };

  drawCell(0,'MOVERSE',(x,y)=>{
    drawHowToDpad(ctx,x+22,y+3,bind('moveUp',true),bind('moveLeft',true),bind('moveDown',true),bind('moveRight',true),'#79b9d2');
  },'#79b9d2');

  drawCell(1,'DISPARAR',(x,y)=>{
    drawHowToMouse(ctx,x+12,y+3,'left','#d86b58');
    drawHowToDpad(ctx,x+40,y+3,bind('shootUp',true),bind('shootLeft',true),bind('shootDown',true),bind('shootRight',true),'#d86b58');
  },'#d86b58');

  drawCell(2,'ESQUIVAR',(x,y)=>{
    drawHowToMouse(ctx,x+14,y+3,'right','#e6c56f');
    drawHowToKey(ctx,bind('dash'),x+45,y+6,44,16,'#e6c56f');
  },'#e6c56f');

  drawCell(3,'INTERACTUAR',(x,y)=>{
    drawHowToKey(ctx,bind('interact'),x+28,y+5,54,17,'#78c99a');
  },'#78c99a');

  drawCell(4,'OBJETO ACTIVO',(x,y)=>{
    drawHowToKey(ctx,bind('active'),x+20,y+5,70,17,'#b992d8');
  },'#b992d8');

  drawCell(5,'CAMBIAR ARMA',(x,y)=>{
    drawHowToMouse(ctx,x+12,y+3,'wheel','#8fb7c8');
    drawHowToKey(ctx,bind('weapon1'),x+43,y+6,22,16,'#8fb7c8');
    drawHowToKey(ctx,bind('weapon2'),x+69,y+6,22,16,'#8fb7c8');
  },'#8fb7c8');

  drawCell(6,'MAPA',(x,y)=>{
    drawHowToKey(ctx,bind('map'),x+28,y+5,54,17,'#79b9d2');
  },'#79b9d2');

  drawCell(7,'PAUSA',(x,y)=>{
    drawHowToKey(ctx,bind('pause'),x+24,y+5,62,17,'#d7b56c');
  },'#d7b56c');

  // PLAN: secundario y compacto. Mantiene la información sin competir con los controles.
  drawMenuCard(ctx,28,240,424,69,false,'#78c99a','rgba(8,20,26,.95)');
  drawSectionLabel(ctx,'PLAN DEL ATRACO',44,259,'#78c99a');
  const tips=[
    ['LIMPIA','Abre puertas'],
    ['ARMA','Combina equipo'],
    ['CUIDA','Usa el pan'],
    ['ROBA','Jefe y piso'],
    ['MAPA','Planea la ruta'],
  ];
  const tipW=72,gap=8,tipStart=44;
  tips.forEach(([t,d],i)=>{
    const x=tipStart+i*(tipW+gap);
    if(i>0){ctx.fillStyle='rgba(120,201,154,.12)';ctx.fillRect(x-5,267,1,28);}
    text(ctx,String(i+1).padStart(2,'0'),x,276,4.1,'#5e8974','left',true,false);
    text(ctx,t,x,286,5.1,'#e2e8dd','left',true,false);
    text(ctx,d,x,296,4.25,'#82989a','left',false,false);
  });

  drawMouseButton(ctx,'← VOLVER',BACK_BUTTON.x,BACK_BUTTON.y,BACK_BUTTON.w,BACK_BUTTON.h,inside(engine.mouseX,engine.mouseY,BACK_BUTTON),'#d7b56c');
}

function renderSettingsUI(engine: GameEngine) {
  const ctx=engine.ui!,mf=menuFrame(engine);
  drawMenuBackdrop(ctx,mf,.93,'#8fb7c8');
  drawMenuHeader(ctx,'AJUSTES','Audio, pantalla, accesibilidad y controles en bloques claros.',mf,'#8fb7c8','SISTEMA DEL ATRACO');

  text(ctx,'AUDIO / FEEDBACK',34,75,4.2,'#7f9597','left',true,false);
  text(ctx,'VIDEO / ACCESIBILIDAD',244,75,4.2,'#7f9597','left',true,false);

  SETTING_ROWS.forEach((row,i)=>{
    const box=settingsRect(i),on=i===engine.settingsIndex;
    const groupColor=row.group==='AUDIO'?'#d4b96e':row.group==='FEEDBACK'?'#d98069':row.group==='ACCESIBILIDAD'?'#b992d8':row.group==='VIDEO'?'#8fb7c8':row.group==='CONTROLES'?'#79b9d2':'#78c99a';
    drawMenuCard(ctx,box.x,box.y,box.w,box.h,on,groupColor,on?'rgba(25,40,47,.98)':'rgba(10,24,30,.9)');

    const v=settingValue(engine,i);
    const isStepper=row.kind==='vol'||row.kind==='shake'||row.kind==='brightness';
    const labelRight=isStepper?box.x+box.w-84:box.x+box.w-94;
    const fontSize=row.label.length>18?4.25:row.label.length>14?4.65:5.05;
    ctx.save();
    ctx.beginPath();ctx.rect(box.x+7,box.y+3,Math.max(58,labelRight-box.x-12),box.h-6);ctx.clip();
    text(ctx,row.label,box.x+10,box.y+16,fontSize,on?'#eef6f2':'#a9b7b6','left',on,false);
    ctx.restore();

    if(isStepper){
      const minus=settingsMinusRect(i),plus=settingsPlusRect(i);
      drawMouseButton(ctx,'−',minus.x,minus.y,minus.w,minus.h,inside(engine.mouseX,engine.mouseY,minus),groupColor);
      drawMouseButton(ctx,'+',plus.x,plus.y,plus.w,plus.h,inside(engine.mouseX,engine.mouseY,plus),groupColor);
      const label=row.kind==='vol'?Math.round(v*100)+'%':String(v);
      text(ctx,label,box.x+box.w-39,box.y+17,5.4,on?'#dbeef1':'#8da0a3','center',true,false);
    }else{
      const action=settingsActionRect(i);
      const label=row.key==='controls'?'ABRIR':row.key==='accessPreset'?'APLICAR':row.key==='muted'?(v>.5?'MUTEADO':'CON SONIDO'):v>.5?'ACTIVO':'APAGADO';
      const actionColor=row.key==='muted'?(v>.5?'#d85d58':'#78c99a'):groupColor;
      drawMouseButton(ctx,label,action.x,action.y,action.w,action.h,inside(engine.mouseX,engine.mouseY,action),actionColor,false,false);
    }
  });

  const selected=SETTING_ROWS[engine.settingsIndex]??SETTING_ROWS[0];
  drawMenuCard(ctx,126,292,326,23,false,'#526b72','rgba(7,18,24,.96)');
  wrappedText(ctx,selected.group+' · '+selected.description,138,303,300,4.35,5.2,2,'#9fb1b0');
  drawMouseButton(ctx,'← VOLVER',BACK_BUTTON.x,BACK_BUTTON.y,BACK_BUTTON.w,BACK_BUTTON.h,inside(engine.mouseX,engine.mouseY,BACK_BUTTON),'#8fb7c8');
}
function renderWardrobeUI(engine: GameEngine) {
  const ctx = engine.ui!;
  drawMenuBackdrop(ctx,menuFrame(engine),.93,'#79b9d2');
  drawMenuHeader(ctx,'ARMARIO','Aspectos del ladrón. Cero ventajas ocultas.',menuFrame(engine),'#79b9d2','IDENTIDAD DEL PATO');
  text(ctx,'ASPECTOS '+engine.unlockedSkins.length+' / '+SKINS.length,446,64,5.6,'#8aa2a4','right',true,false);
  drawItemIcon(ctx,334,51,'golden_crumb',13);
  text(ctx,String(engine.totalGoldenCrumbs)+' MONEDAS',354,63,5.8,'#ddc77f','left',true,false);

  // --- PANEL IZQUIERDO (PREVIEW GRANDE FIJO) ---
  const sel = engine.wardrobeIndex;
  const skin = SKINS[sel] ?? SKINS[0];
  const pvx = 26, pvy = 62, pw = 164, ph = 240;

  drawMenuCard(ctx,pvx,pvy,pw,ph,true,'#79b9d2','rgba(8,20,27,.96)');
  drawSectionLabel(ctx,'VISTA PREVIA',pvx+12,pvy+18,'#79b9d2');

  // Preview integrado en el mismo tono del panel: sin "isla" de otro color
  // ni rectángulo alrededor del personaje.
  const g = ctx.createRadialGradient(pvx + pw / 2, pvy + 54, 4, pvx + pw / 2, pvy + 62, 62);
  g.addColorStop(0, 'rgba(121,185,210,0.09)');
  g.addColorStop(.55, 'rgba(121,185,210,0.035)');
  g.addColorStop(1, 'rgba(121,185,210,0)');
  ctx.fillStyle = g;
  ctx.fillRect(pvx + 10, pvy + 10, pw - 20, 116);

  ctx.save();
  ctx.translate(pvx + pw / 2, pvy + 77+Math.round(Math.sin(engine.frame*.04)));
  ctx.scale(4,4);
  // La vitrina rota por las cuatro direcciones para enseñar capa, mochila,
  // perfiles y accesorios; así ninguna skin se juzga sólo por el frontal.
  const previewDirs=['down','right','up','left'] as const;
  const previewDir=previewDirs[Math.floor((engine.frame%960)/240)];
  const previewMoving=(engine.frame%240)>165;
  drawDuckSkin(ctx,-8,-8,engine.frame,skin.id,previewDir,previewMoving,false,false,false,false,true);
  ctx.restore();

  // Nombre y descripción cómica
  wrappedText(ctx,skin.name,pvx+14,pvy+147,pw-28,10,13,2,'#ead8a0',true);
  wrappedText(ctx,`“${skin.description}”`,pvx+14,pvy+177,pw-28,8,10,3,'#92aaa3');

  // Botón EQUIPAR / COMPRAR / EQUIPADO
  const unlocked = engine.unlockedSkins.includes(skin.id);
  const equipped = engine.equippedSkin === skin.id;
  const affordable = engine.totalGoldenCrumbs >= skin.cost;
  const bx = WARDROBE_ACTION.x+WARDROBE_ACTION.w/2, by = WARDROBE_ACTION.y+14;

  if (equipped) {
    ctx.fillStyle = '#1c5c33';
    ctx.fillRect(bx - 56, by - 14, 112, 24);
    ctx.fillStyle = '#39d353';
    ctx.fillRect(bx - 56, by - 14, 112, 1);
    ctx.fillRect(bx - 56, by + 9, 112, 1);
    titleText(ctx, `✓ ${T.equipped}`, bx, by + 4, 11, '#39d353', 'center');
  } else if (unlocked) {
    ctx.save();
    ctx.shadowColor = '#f4d03f';
    ctx.shadowBlur = 8;
    ctx.fillStyle = 'rgba(244,208,63,0.2)';
    ctx.fillRect(bx - 56, by - 14, 112, 24);
    ctx.fillStyle = '#f4d03f';
    ctx.fillRect(bx - 56, by - 14, 112, 1);
    ctx.fillRect(bx - 56, by + 9, 112, 1);
    text(ctx,'EQUIPAR ASPECTO',bx,by+4,8,'#f4d03f','center',true);
    ctx.restore();
  } else {
    ctx.fillStyle = affordable ? 'rgba(244,208,63,0.12)' : 'rgba(255,255,255,0.03)';
    ctx.fillRect(bx - 56, by - 14, 112, 24);
    ctx.fillStyle = affordable ? '#f4d03f' : '#4a5262';
    ctx.fillRect(bx - 56, by - 14, 112, 1);
    ctx.fillRect(bx - 56, by + 9, 112, 1);
    text(ctx,`COMPRAR ASPECTO · ${skin.cost}`,bx,by+4,6.8,affordable?'#f4d03f':'#ff5b4f','center',true);
  }

  // --- PANEL DERECHO: CUADRÍCULA SCROLLABLE (3 COLUMNAS X MÚLTIPLES FILAS) ---
  const cols=WARDROBE.cols,cellW=WARDROBE.cellW,cellH=WARDROBE.cellH,gridX=WARDROBE.x,gridY=WARDROBE.y;
  const totalRows=Math.ceil(SKINS.length/cols);
  const maxScroll=Math.max(0,totalRows*(cellH+WARDROBE.gap)-WARDROBE.gap-WARDROBE.h);
  const scroll=engine.wardrobeScroll;

  // La cuadrícula comparte fondo con el menú; sin un perímetro contrastante extra.
  drawMenuCard(ctx,gridX-5,gridY-4,WARDROBE.w+4,WARDROBE.h+8,false,'#334c53','rgba(7,18,24,.88)');

  // Scrollbar sutil
  if (maxScroll>0) {
    const sbX=gridX+WARDROBE.w-7,sbY=gridY,sbH=WARDROBE.h;
    ctx.fillStyle = '#1a1f2c';
    ctx.fillRect(sbX, sbY, 4, sbH);
    const thumbH=sbH*sbH/(maxScroll+sbH);
    const thumbY=sbY+scroll/maxScroll*(sbH-thumbH);
    ctx.fillStyle = '#f4d03f';
    ctx.fillRect(sbX, thumbY, 4, thumbH);
  }
  ctx.save();ctx.beginPath();ctx.rect(gridX-1,gridY,WARDROBE.w-12,WARDROBE.h);ctx.clip();
  SKINS.forEach((s, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const cx=gridX+c*(cellW+WARDROBE.gap);
    const cy=gridY+r*(cellH+WARDROBE.gap)-scroll;
    if(cy+cellH<gridY || cy>gridY+WARDROBE.h) return;
    const on = i === sel;
    const isUnlocked = engine.unlockedSkins.includes(s.id);
    const isEq = engine.equippedSkin === s.id;

    drawMenuCard(ctx,cx,cy,cellW,cellH,on,on?'#79b9d2':'#405960',on?'rgba(18,37,45,.98)':'rgba(10,24,30,.9)');

    // Pato pequeño animado
    ctx.save();
    ctx.translate(cx+cellW/2,cy+30);
    ctx.scale(2,2);
    ctx.globalAlpha=isUnlocked?1:.63;
    drawDuckSkin(ctx, -8, -8, engine.frame + i * 7, s.id, 'down', false, false, false);
    ctx.restore();

    // Nombre de skin
    wrappedText(ctx,s.name,cx+7,cy+60,cellW-14,7.4,9,2,isUnlocked?'#e3dfbb':'#91a29c',true);

    // Estado / precio
    if (isEq) {
      text(ctx,'✓ EQUIPADO',cx+cellW/2,cy+86,6.5,'#70bc93','center',true);
    } else if (isUnlocked) {
      text(ctx,'DISPONIBLE',cx+cellW/2,cy+86,6.5,'#8da59f');
    } else {
      drawItemIcon(ctx,cx+13,cy+76,'golden_crumb',13);
      text(ctx,`${s.cost}`,cx+38,cy+86,8,'#cfb875','left',true);
    }
  });
  ctx.restore();

  drawMouseButton(ctx,'← VOLVER',BACK_BUTTON.x,BACK_BUTTON.y,BACK_BUTTON.w,BACK_BUTTON.h,inside(engine.mouseX,engine.mouseY,BACK_BUTTON),'#79b9d2');
  text(ctx,equipped?'ASPECTO EQUIPADO':unlocked?'LISTO PARA EQUIPAR':affordable?'COMPRA DISPONIBLE':'FALTAN MONEDAS',452,332,4.8,equipped?'#78c99a':'#8ba0a2','right',true,false);
}

function renderUpgradesUI(engine: GameEngine) {
  const ctx=engine.ui!;
  drawMenuBackdrop(ctx,menuFrame(engine),.93,'#78c99a');
  drawMenuHeader(ctx,'MEJORAS PERMANENTES','Selecciona una mejora y compra desde su botón.',menuFrame(engine),'#78c99a','TALLER CLANDESTINO');
  drawItemIcon(ctx,352,29,'golden_crumb',14);text(ctx,String(engine.totalGoldenCrumbs)+' MONEDAS',372,41,6.2,'#e4cf88','left',true,false);

  META_UPGRADES.forEach((up,i)=>{
    const box=upgradeRect(i),lvl=engine.metaLevels[up.id]??0,maxed=lvl>=up.maxLevel,cost=up.cost*(lvl+1),sel=i===engine.upgradeIndex;
    const affordable=engine.totalGoldenCrumbs>=cost,accent=maxed?'#78c99a':sel?'#e6c56f':'#5d7277';
    drawMenuCard(ctx,box.x,box.y,box.w,box.h,sel,accent,sel?'rgba(32,36,28,.97)':'rgba(9,22,28,.94)');
    titleText(ctx,up.name,box.x+14,box.y+20,8.5,maxed?'#8ed3a6':sel?'#f3dfaa':'#d0dad4','left',false);
    wrappedText(ctx,up.description,box.x+14,box.y+35,230,5.2,6.2,2,'#81969a');
    for(let l=0;l<up.maxLevel;l++){ctx.fillStyle=l<lvl?'#78c99a':'#263b42';ctx.fillRect(box.x+248+l*13,box.y+12,9,6);}
    const action=upgradeActionRect(i);
    drawMouseButton(ctx,maxed?'AL MÁXIMO':'MEJORAR · '+cost,action.x,action.y,action.w,action.h,inside(engine.mouseX,engine.mouseY,action),maxed?'#78c99a':'#e6c56f',false,maxed||!affordable);
  });
  drawMouseButton(ctx,'← VOLVER',BACK_BUTTON.x,BACK_BUTTON.y,BACK_BUTTON.w,BACK_BUTTON.h,inside(engine.mouseX,engine.mouseY,BACK_BUTTON),'#78c99a');
  text(ctx,'Las mejoras se aplican a Atraco y Sin Fin. El Desafío Diario usa reglas estandarizadas.',136,332,4.4,'#72888a','left',false,false);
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

function renderPausedUI(engine: GameEngine) {
  const ctx=engine.ui!,mf=menuFrame(engine);
  drawMenuBackdrop(ctx,mf,.86,'#e6c56f');
  drawMenuHeader(ctx,'ATRACO EN PAUSA','Primero continúa; después consulta, configura o abandona.',mf,'#e6c56f','ESTADO DE LA OPERACIÓN');

  const items=[
    T.resume,
    engine.gameMode==='endless'?'RENDIMIENTO':'MAPA',
    engine.gameMode==='endless'?'BUILD ACTUAL':'INFO DE RUN',
    T.menuSettings,
    T.menuHowTo,
    T.restartRun,
    T.backToMenu,
  ];

  items.forEach((label,i)=>{
    const box=pauseRect(i),on=i===engine.pauseIndex,dangerous=i>=5,accent=dangerous?'#d85d58':'#e6c56f';
    drawMenuCard(ctx,box.x,box.y,box.w,box.h,on,accent,on?(dangerous?'rgba(48,25,27,.97)':'rgba(36,34,25,.97)'):'rgba(9,22,28,.94)');
    const primary=i===0;
    text(ctx,label,box.x+14,box.y+21,primary?7.6:6.8,on?(dangerous?'#ffd5d1':'#fff0bc'):'#c7d3ce','left',true,false);
    const helper=primary?'VOLVER AL ATRACO':dangerous?'REQUIERE CONFIRMACIÓN':'ABRIR';
    text(ctx,helper,box.x+box.w-12,box.y+21,4.05,on?accent:'#61757a','right',false,false);
  });

  drawMenuCard(ctx,44,247,388,61,false,'#52666d','rgba(7,17,23,.95)');
  drawSectionLabel(ctx,'EQUIPO Y RESUMEN',58,261,'#8fa8a7');

  // Mini loadout: la pausa permite reconocer la skin y el equipo de un vistazo.
  ctx.save();ctx.translate(65,282);ctx.scale(1.35,1.35);
  drawDuckSkin(ctx,-8,-8,mf,engine.equippedSkin,'down',false,false,false,false,false,true);ctx.restore();
  const loadoutWeapons=engine.player.weapons;
  loadoutWeapons.forEach((w,i)=>{
    const ix=92+i*31,iy=271;
    ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(ix-3,iy-3,27,27);
    ctx.strokeStyle=i===engine.player.activeWeapon?'#e6c56f':'rgba(111,137,140,.30)';ctx.strokeRect(ix-2.5,iy-2.5,26,26);
    if(w)drawItemIcon(ctx,ix,iy,w.id,21);
  });
  if(engine.player.activeItem){
    const ix=154,iy=271;
    ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(ix-3,iy-3,27,27);
    ctx.strokeStyle=engine.player.activeItemCooldown<=0?'#78c99a':'rgba(111,137,140,.30)';ctx.strokeRect(ix-2.5,iy-2.5,26,26);
    drawItemIcon(ctx,ix,iy,engine.player.activeItem,21);
  }
  ctx.fillStyle='rgba(255,255,255,.06)';ctx.fillRect(191,264,1,34);

  text(ctx,'DIFICULTAD',204,276,4.2,'#61777c','left',false,false);text(ctx,difficultyLabel(engine),204,290,6.1,'#e6c56f','left',true,false);
  text(ctx,engine.gameMode==='endless'?'RONDA':'PISO',280,276,4.2,'#61777c','left',false,false);text(ctx,engine.gameMode==='endless'?String(engine.endless.round):String(engine.map.floorIndex+1)+'/6',280,290,6.1,'#d8e1db','left',true,false);
  text(ctx,'OBJETOS',344,276,4.2,'#61777c','left',false,false);text(ctx,String(engine.player.items.length),344,290,6.1,'#d8c57d','left',true,false);
  text(ctx,engine.gameMode==='endless'?'PRESIÓN '+Math.round(engine.endless.pressure)+'%':'SEMILLA · '+engine.run.seed,424,299,4.05,'#75898d','right',true,false);
}
function renderRunInfoUI(engine:GameEngine) {
  const ctx=engine.ui!,mf=menuFrame(engine),p=engine.player,r=engine.run,s2=engine.stats;
  drawMenuBackdrop(ctx,mf,.95,'#79b9d2');
  drawMenuHeader(ctx,'INFO DE RUN',TOUCH_UI?'Toca una pestaña para cambiar de vista.':'Haz clic en una pestaña para cambiar de vista.',mf,'#79b9d2','DOSSIER EN CURSO');
  const tabs=[{label:'BUILD',x:42,w:190},{label:engine.gameMode==='endless'?'ARENA / RENDIMIENTO':'RENDIMIENTO',x:248,w:190}];
  tabs.forEach((tab,i)=>{const on=engine.runInfoTab===i,hover=inside(engine.mouseX,engine.mouseY,{x:tab.x,y:70,w:tab.w,h:24});drawMenuCard(ctx,tab.x,70,tab.w,24,on||hover,on?'#79b9d2':'#52676e',on?'rgba(22,39,46,.98)':hover?'rgba(16,30,36,.98)':'rgba(8,21,27,.94)');text(ctx,tab.label,tab.x+tab.w/2,86,6.6,on?'#eaf7f5':hover?'#cad9d7':'#8ca0a1','center',true,false);});

  if(engine.runInfoTab===0){
    drawMenuCard(ctx,34,106,202,190,false,'#e6c56f','rgba(8,20,26,.96)');drawSectionLabel(ctx,'ARMAS',50,125,'#e6c56f');
    p.weapons.forEach((w,i)=>{const y=140+i*58;if(!w){text(ctx,'SLOT '+(i+1)+' · VACÍO',50,y+20,6,'#65777c','left',true,false);return;}drawItemIcon(ctx,52,y+4,w.id,24);text(ctx,'SLOT '+(i+1),84,y+13,4.6,'#6d8185','left',true,false);wrappedText(ctx,w.name,84,y+27,130,7,8,1,RARITY_COLORS[w.rarity],true);wrappedText(ctx,w.special,50,y+43,166,5.2,6.2,2,'#8fa1a2');});
    const active=p.activeItem?ACTIVE_ITEMS[p.activeItem]:null;text(ctx,'OBJETO ACTIVO',50,267,4.8,'#6d8185','left',true,false);if(active){drawItemIcon(ctx,52,274,active.id,18);text(ctx,active.name,78,286,6,'#cfa7e8','left',true,false);}else text(ctx,'NINGUNO',50,286,6,'#6d8185','left',true,false);
    drawMenuCard(ctx,248,106,198,190,false,'#78c99a','rgba(8,20,26,.96)');drawSectionLabel(ctx,'OBJETOS PASIVOS',264,125,'#78c99a');
    const shown=p.items.slice(0,12);shown.forEach((id,i)=>{const def=ITEMS[id],col=i%4,row=Math.floor(i/4),x=270+col*41,y=139+row*45;drawMenuCard(ctx,x,y,34,38,false,def?RARITY_COLORS[def.rarity]:'#4d6268','rgba(10,25,30,.94)');drawItemIcon(ctx,x+8,y+7,id,18);});
    if(!shown.length)text(ctx,'AÚN NO HAY OBJETOS',347,174,6,'#71868a','center',true,false);text(ctx,'TOTAL · '+p.items.length,264,286,5.2,'#8ca39e','left',true,false);if(p.items.length>12)text(ctx,'+'+(p.items.length-12)+' MÁS',430,286,5.2,'#78c99a','right',true,false);
  }else{
    drawMenuCard(ctx,34,106,412,190,false,'#79b9d2','rgba(8,20,26,.96)');
    const metrics:[string,string,string][]=[
      [engine.gameMode==='endless'?'RONDA':'PISO',engine.gameMode==='endless'?String(engine.endless.round):String(r.floorReached)+'/'+TOTAL_FLOORS,'#e6c56f'],
      ['SALAS',String(s2.roomsCleared),'#dce5de'],['ENEMIGOS',String(s2.enemiesDefeated),'#dce5de'],['JEFES',String(r.bosses),'#dce5de'],
      ['DAÑO HECHO',String(Math.round(r.dmgDealt)),'#78c99a'],['DAÑO RECIBIDO',String(Math.round(r.dmgTaken*10)/10),'#d85d58'],[engine.gameMode==='endless'?'MIGAS':'MIGAJAS',String(Math.floor(p.crumbs)),'#d8c57d'],['PAN ROBADO',String(s2.breadStolen),'#d8c57d'],['TIEMPO',fmtTime(r.time),'#79b9d2'],
    ];
    metrics.forEach(([k,v,col],i)=>{const x=56+(i%3)*132,y=137+Math.floor(i/3)*53;text(ctx,k,x,y,4.7,'#64797d','left',false,false);text(ctx,v,x,y+18,9,col,'left',true,false);});
    if(engine.gameMode==='endless'){ctx.fillStyle='rgba(216,93,88,.13)';ctx.fillRect(50,264,380,22);text(ctx,'ALERTA '+engine.endless.alert+' · PRESIÓN '+Math.round(engine.endless.pressure)+'% · '+engine.endless.threatRank,240,279,5.5,engine.endless.pressure>=75?'#e0766f':'#a9b8b3','center',true,false);}else text(ctx,'SEMILLA · '+r.seed,240,279,5.2,'#71888c','center',true,false);
  }
  drawMouseButton(ctx,'← VOLVER A PAUSA',BACK_BUTTON.x,BACK_BUTTON.y,126,BACK_BUTTON.h,inside(engine.mouseX,engine.mouseY,{...BACK_BUTTON,w:126}),'#79b9d2');
}

function renderConfirmUI(engine:GameEngine) {
  const ctx=engine.ui!,mf=menuFrame(engine),kind=engine.confirmKind;
  const title=kind==='restart'?'¿REINICIAR ATRACO?':kind==='new_endless'?'¿NUEVO ATRACO SIN FIN?':kind==='new_heist'?'¿NUEVO ATRACO?':'¿ABANDONAR ATRACO?';
  const body=kind==='restart'?'Se perderá el progreso no guardado de esta run y comenzarás de nuevo.':kind==='new_endless'?'El checkpoint actual será reemplazado cuando comience la nueva partida.':kind==='new_heist'?'La partida guardada del Atraco principal será reemplazada al comenzar la nueva operación.':kind==='quit'&&engine.gameMode==='heist'&&engine.heistCheckpointFloor>0?'Volverás al menú. Podrás continuar desde el inicio del piso guardado.':'Volverás al menú principal y la run actual terminará.';
  const detail=kind==='new_endless'&&engine.endlessCheckpointRound>0?'CHECKPOINT ACTUAL · RONDA '+engine.endlessCheckpointRound:kind==='new_heist'&&engine.heistCheckpointFloor>0?'CHECKPOINT ACTUAL · PISO '+engine.heistCheckpointFloor:kind==='quit'&&engine.gameMode==='heist'&&engine.heistCheckpointFloor>0?'GUARDADO · PISO '+engine.heistCheckpointFloor:'ESTA ACCIÓN NO SE PUEDE DESHACER';
  drawMenuBackdrop(ctx,mf,.97,'#d85d58');drawMenuHeader(ctx,title,'Revisa la acción antes de continuar.',mf,'#d85d58','PROTOCOLO DE SEGURIDAD');
  drawMenuCard(ctx,78,91,324,112,true,'#d85d58','rgba(27,16,20,.98)');text(ctx,'!',104,126,24,'#d85d58','center',true,false);wrappedText(ctx,body,134,116,242,7.2,10,4,'#d8ded8',true);text(ctx,detail,240,185,5.2,'#b27b76','center',true,false);
  const confirm=CONFIRM_RECTS[0],cancel=CONFIRM_RECTS[1];
  drawMouseButton(ctx,'CANCELAR',cancel.x,cancel.y,cancel.w,cancel.h,inside(engine.mouseX,engine.mouseY,cancel),'#78c99a');
  drawMouseButton(ctx,'SÍ, CONFIRMAR',confirm.x,confirm.y,confirm.w,confirm.h,inside(engine.mouseX,engine.mouseY,confirm),'#d85d58',true);
  text(ctx,'Las acciones destructivas siempre requieren este segundo clic.',240,289,4.9,'#77898a','center',false,false);
}

function renderSwapUI(engine: GameEngine) {
  const ctx = engine.ui!;
  const req = engine.swap!;
  const p = engine.player;
  const newW = WEAPONS[req.itemId];
  const x=35,y=51,w=410;

  drawMenuBackdrop(ctx,menuFrame(engine),.92,'#ff9f43');
  drawMenuHeader(ctx,'INVENTARIO LLENO','Compara antes de soltar un arma.',menuFrame(engine),'#ff9f43','CAMBIO DE EQUIPO');

  drawMenuCard(ctx,x+16,y+12,w-32,52,true,'#ff9f43','rgba(35,25,18,.97)');
  text(ctx,'EN EL SUELO',x+28,y+30,5,'#a58162','left',true,false);
  ctx.save();ctx.translate(x+30,y+35);ctx.scale(1.2,1.2);drawWeaponIcon(ctx,0,0,newW.id);ctx.restore();
  wrappedText(ctx,newW.name,x+64,y+38,w-112,9,11,1,RARITY_COLORS[newW.rarity],true);
  wrappedText(ctx,newW.special,x+64,y+53,w-112,5.8,7,1,'#aeb9b4');

  text(ctx,'ELIGE QUÉ ARMA SOLTAR',x+16,y+91,5.4,'#73878b','left',true,false);

  for (let i = 0; i < 2; i++) {
    const w2 = p.weapons[i]!;
    const bw = 185;
    const bx = x + 16 + i * (bw + 8);
    const by = 171;
    const sel = engine.swapSel === i;

    drawMenuCard(ctx,bx,by,bw,84,sel,'#ff9f43',sel?'rgba(42,31,21,.98)':'rgba(10,23,29,.96)');
    text(ctx,'SLOT '+(i+1),bx+10,by+14,4.8,sel?'#ff9f43':'#65797e','left',true,false);
    text(ctx,RARITY_NAMES[w2.rarity],bx+bw-10,by+14,4.8,RARITY_COLORS[w2.rarity],'right',true,false);
    ctx.save();ctx.translate(bx+9,by+21);ctx.scale(1.15,1.15);ctx.globalAlpha=sel?1:.72;drawWeaponIcon(ctx,0,0,w2.id);ctx.restore();
    wrappedText(ctx,w2.name,bx+38,by+28,bw-50,7.5,9,1,sel?'#fff0c2':'#c7d1cc',true);

    const statsComp:[string,number,number][]=[
      [T.statDmg,newW.bars.dmg,w2.bars.dmg],
      [T.statRate,newW.bars.rate,w2.bars.rate],
      [T.statRange,newW.bars.range,w2.bars.range],
      [T.statSpeed,newW.bars.speed,w2.bars.speed],
    ];
    statsComp.forEach(([label,newV,curV],si)=>{
      const sy=by+40+si*9,diff=newV-curV;
      text(ctx,label,bx+9,sy+3,4.7,'#7f9397','left',false,false);
      for(let b=0;b<5;b++){
        ctx.fillStyle=b<newV?(diff>0?'#78c99a':diff<0?'#d85d58':'#e6c56f'):'rgba(255,255,255,.1)';
        ctx.fillRect(bx+91+b*9,sy-3,7,5);
      }
      text(ctx,diff>0?'+'+diff:diff<0?String(diff):'=',bx+bw-8,sy+3,6,diff>0?'#78c99a':diff<0?'#d85d58':'#788d91','right',true,false);
    });
    if(sel) text(ctx,'REEMPLAZAR',bx+bw/2,by+79,5.2,'#ffb465','center',true,false);
  }

  const old=p.weapons[engine.swapSel];
  text(ctx,'ACTUAL · '+(old?.description ?? ''),240,271,5.4,'#839799','center',false,false);
  text(ctx,TOUCH_UI?'Toca el arma que quieres reemplazar.':'Haz clic en el arma que quieres reemplazar.',240,292,5.1,'#9aa9a5','center',false,false);
  drawMouseButton(ctx,'CANCELAR',SWAP_CANCEL.x,SWAP_CANCEL.y,SWAP_CANCEL.w,SWAP_CANCEL.h,inside(engine.mouseX,engine.mouseY,SWAP_CANCEL),'#ff9f43');
}

function renderEndlessResumeUI(engine:GameEngine) {
  const ctx=engine.ui!,heist=engine.pendingMode==='heist';
  const accent=heist?'#e6c56f':'#d86b58';
  const difficulty=heist?engine.heistCheckpointDifficulty:engine.endlessCheckpointDifficulty;
  const diff=difficulty?DIFFICULTIES[difficulty].label:'';
  const title=heist?'ATRACO PRINCIPAL':'ATRACO SIN FIN';
  const checkpoint=heist?'PISO '+engine.heistCheckpointFloor:'RONDA '+engine.endlessCheckpointRound;
  drawMenuBackdrop(ctx,menuFrame(engine),.94,accent);
  drawMenuHeader(ctx,title,'Hay una operación guardada.',menuFrame(engine),accent,'PUNTO DE REINGRESO');
  drawMenuCard(ctx,72,78,336,60,false,accent,'rgba(10,22,28,.95)');
  drawSectionLabel(ctx,'PARTIDA GUARDADA',88,97,accent);
  titleText(ctx,checkpoint,88,124,14,'#f0dfb0','left',false);
  text(ctx,diff,390,122,6.2,'#8ea1a5','right',true,false);
  ['CONTINUAR ATRACO','EMPEZAR DE NUEVO'].forEach((label,i)=>{
    const box=endlessResumeRect(i),on=i===engine.endlessResumeIndex;
    drawMenuCard(ctx,box.x,box.y,box.w,box.h,on,accent,on?(heist?'rgba(45,40,24,.98)':'rgba(54,31,29,.98)'):'rgba(9,22,28,.94)');
    text(ctx,label,box.x+16,box.y+25,8,on?'#fff0d4':'#c7d3cd','left',true,false);
    text(ctx,i===0?'RETOMAR CHECKPOINT':'REEMPLAZAR GUARDADO',box.x+box.w-14,box.y+25,4.4,on?accent:'#64787c','right',true,false);
  });
  drawMenuCard(ctx,92,260,296,38,false,'#4e656c','rgba(7,18,24,.94)');
  text(ctx,heist?'GUARDADO EXACTO · '+(engine.heistCheckpointSeed||'SEED DESCONOCIDA'):'El guardado se actualiza entre rondas.',240,276,5.3,heist?'#d8c27b':'#93a4a3','center',true,false);
  text(ctx,heist?'Continúa en la misma sala, con el mismo estado de la run.':'Empezar de nuevo pedirá confirmación.',240,289,4.8,'#6f8387','center',false,false);
  drawMouseButton(ctx,'← VOLVER',BACK_BUTTON.x,BACK_BUTTON.y,BACK_BUTTON.w,BACK_BUTTON.h,inside(engine.mouseX,engine.mouseY,BACK_BUTTON),accent);
}


type EndlessCardVisualKind='item'|'weapon'|'heal'|'crumbs'|'shield'|'boost';

function drawEndlessCornerBrackets(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string,strong=false){
  ctx.save();
  ctx.strokeStyle=color;ctx.lineWidth=strong?1.6:1;
  ctx.globalAlpha=strong?.95:.68;
  const l=7;
  for(const [sx,sy,dx,dy] of [
    [x+2,y+2,1,1],[x+w-2,y+2,-1,1],[x+2,y+h-2,1,-1],[x+w-2,y+h-2,-1,-1],
  ] as const){
    ctx.beginPath();ctx.moveTo(sx+dx*l,sy);ctx.lineTo(sx,sy);ctx.lineTo(sx,sy+dy*l);ctx.stroke();
  }
  ctx.restore();
}

function drawEndlessCategoryGlyph(
  ctx:CanvasRenderingContext2D,cx:number,cy:number,kind:EndlessCardVisualKind,color:string,
){
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.2;ctx.globalAlpha=.96;
  if(kind==='item'){
    ctx.strokeRect(cx-4,cy-4,8,8);ctx.beginPath();ctx.moveTo(cx-4,cy-4);ctx.lineTo(cx,cy-7);ctx.lineTo(cx+4,cy-4);ctx.moveTo(cx,cy-7);ctx.lineTo(cx,cy+4);ctx.stroke();
  }else if(kind==='weapon'){
    for(let i=-1;i<=1;i++){ctx.fillRect(cx+i*3-1,cy-5,2,8);ctx.fillRect(cx+i*3-1,cy+3,2,2);}
  }else if(kind==='heal'){
    ctx.beginPath();ctx.moveTo(cx,cy+5);ctx.bezierCurveTo(cx-8,cy,cx-5,cy-6,cx,cy-2);ctx.bezierCurveTo(cx+5,cy-6,cx+8,cy,cx,cy+5);ctx.fill();
  }else if(kind==='crumbs'){
    ctx.beginPath();ctx.arc(cx-3,cy+1,2.3,0,Math.PI*2);ctx.arc(cx+2,cy-2,2.5,0,Math.PI*2);ctx.arc(cx+4,cy+3,2,0,Math.PI*2);ctx.fill();
  }else if(kind==='shield'){
    ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+6,cy-3);ctx.lineTo(cx+5,cy+3);ctx.lineTo(cx,cy+7);ctx.lineTo(cx-5,cy+3);ctx.lineTo(cx-6,cy-3);ctx.closePath();ctx.stroke();
  }else{
    ctx.beginPath();
    for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2===0?6:2.7;const px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

function drawEndlessHealArt(ctx:CanvasRenderingContext2D,cx:number,cy:number,color:string){
  ctx.save();
  ctx.globalAlpha=.12;ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,26,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.45;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,20,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  ctx.fillStyle='#d6edf0';ctx.fillRect(cx-19,cy+1,38,10);ctx.fillRect(cx-16,cy-4,32,8);
  ctx.fillStyle='#82b9c3';ctx.fillRect(cx-17,cy+7,34,4);
  ctx.strokeStyle='#071318';ctx.lineWidth=1;
  for(let i=-10;i<=10;i+=7){ctx.beginPath();ctx.moveTo(cx+i,cy-3);ctx.lineTo(cx+i+4,cy+2);ctx.stroke();}
  ctx.fillStyle=color;ctx.fillRect(cx+10,cy-18,5,17);ctx.fillRect(cx+4,cy-12,17,5);
  ctx.restore();
}

function drawEndlessCrumbArt(ctx:CanvasRenderingContext2D,cx:number,cy:number,color:string){
  ctx.save();
  ctx.globalAlpha=.11;ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,27,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(cx-12,cy-10);ctx.quadraticCurveTo(cx,cy-19,cx+12,cy-10);ctx.lineTo(cx+16,cy+14);ctx.lineTo(cx-16,cy+14);ctx.closePath();ctx.stroke();
  ctx.fillStyle='rgba(160,216,222,.16)';ctx.fillRect(cx-14,cy-7,28,18);
  // Firma Duck Heist en la bolsa.
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx-2,cy+2,5,0,Math.PI*2);ctx.fill();
  ctx.fillRect(cx+2,cy+2,8,3);ctx.fillRect(cx-6,cy+6,7,3);
  ctx.beginPath();ctx.arc(cx+20,cy+10,3,0,Math.PI*2);ctx.arc(cx+25,cy+6,2.4,0,Math.PI*2);ctx.arc(cx+27,cy+12,2.1,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

function drawEndlessShieldArt(ctx:CanvasRenderingContext2D,cx:number,cy:number,color:string){
  ctx.save();ctx.globalAlpha=.12;ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,27,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(cx,cy-21);ctx.lineTo(cx+18,cy-13);ctx.lineTo(cx+15,cy+9);ctx.quadraticCurveTo(cx,cy+23,cx-15,cy+9);ctx.lineTo(cx-18,cy-13);ctx.closePath();ctx.stroke();
  ctx.globalAlpha=.25;ctx.fillStyle=color;ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle='#d8eef0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(cx,cy-14);ctx.lineTo(cx,cy+14);ctx.moveTo(cx-10,cy-7);ctx.lineTo(cx+10,cy-7);ctx.stroke();
  ctx.restore();
}

function drawEndlessBoostArt(ctx:CanvasRenderingContext2D,cx:number,cy:number,color:string){
  ctx.save();ctx.globalAlpha=.12;ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,27,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  drawEndlessCategoryGlyph(ctx,cx-4,cy+1,'boost',color);
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx+8,cy+12);ctx.lineTo(cx+20,cy);ctx.lineTo(cx+14,cy);ctx.moveTo(cx+20,cy);ctx.lineTo(cx+20,cy+6);ctx.stroke();
  ctx.restore();
}

function drawEndlessRewardMainArt(
  ctx:CanvasRenderingContext2D,opt:EndlessRewardOption,cx:number,cy:number,color:string,
){
  if((opt.kind==='item'||opt.kind==='weapon')&&opt.itemId){
    ctx.save();
    ctx.globalAlpha=.10;ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,27,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.35;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,21,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    drawItemIcon(ctx,cx-24,cy-24,opt.itemId,48);
    ctx.restore();
  }else if(opt.kind==='heal')drawEndlessHealArt(ctx,cx,cy,color);
  else drawEndlessCrumbArt(ctx,cx,cy,color);
}

function endlessRewardMeta(opt:EndlessRewardOption){
  if(opt.kind==='weapon')return{kind:'weapon' as const,label:'ARMA'};
  if(opt.kind==='item')return{kind:'item' as const,label:'OBJETO'};
  if(opt.kind==='heal')return{kind:'heal' as const,label:'CURACIÓN'};
  return{kind:'crumbs' as const,label:'BOTÍN'};
}

function drawEndlessRewardCard(
  ctx:CanvasRenderingContext2D,opt:EndlessRewardOption,index:number,on:boolean,frame:number,
){
  const x=ENDLESS_REWARD_LAYOUT.startX+index*(ENDLESS_REWARD_LAYOUT.w+ENDLESS_REWARD_LAYOUT.gap),y=ENDLESS_REWARD_LAYOUT.y;
  const w=ENDLESS_REWARD_LAYOUT.w,h=ENDLESS_REWARD_LAYOUT.h;
  const meta=endlessRewardMeta(opt),base=on?'#e6c56f':'#73b9c6',soft=on?'#fff1bc':'#d9e9e7';
  drawMenuCard(ctx,x,y,w,h,on,base,on?'rgba(52,44,24,.985)':'rgba(7,22,29,.97)');
  if(on){
    const pulse=.5+.5*Math.sin(frame*.075);
    ctx.save();ctx.globalAlpha=.08+.06*pulse;ctx.fillStyle=base;ctx.fillRect(x+3,y+3,w-6,h-6);ctx.restore();
  }
  drawEndlessCornerBrackets(ctx,x,y,w,h,base,on);

  // Etiqueta de categoría con pictograma, común a todas las recompensas.
  ctx.save();ctx.globalAlpha=.16;ctx.fillStyle=base;ctx.fillRect(x+w-50,y+7,42,14);ctx.restore();
  drawEndlessCategoryGlyph(ctx,x+w-43,y+14,meta.kind,base);
  text(ctx,meta.label,x+w-34,y+16,4.1,on?base:'#86a4a8','left',true,false);

  // Micro-retícula y círculo técnico detrás del arte.
  ctx.save();ctx.globalAlpha=.12;ctx.strokeStyle=base;ctx.lineWidth=.7;
  ctx.beginPath();ctx.arc(x+w/2,y+55,29,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+12,y+55);ctx.lineTo(x+w-12,y+55);ctx.moveTo(x+w/2,y+27);ctx.lineTo(x+w/2,y+80);ctx.stroke();
  ctx.restore();
  drawEndlessRewardMainArt(ctx,opt,x+w/2,y+55,base);

  const def=opt.itemId?(opt.kind==='weapon'?WEAPONS[opt.itemId]:ITEMS[opt.itemId]):undefined;
  if(def){
    const rc=RARITY_COLORS[def.rarity]??base,rn=RARITY_NAMES[def.rarity]??'';
    ctx.fillStyle=rc;ctx.fillRect(x+9,y+83,3,3);
    text(ctx,rn,x+16,y+87,3.7,rc,'left',true,false);
  }

  wrappedText(ctx,opt.label,x+10,y+94,w-20,6.9,8.1,2,soft,true);
  ctx.save();ctx.globalAlpha=.72;ctx.fillStyle=base;ctx.fillRect(x+10,y+116,w-20,1);ctx.restore();

  drawEndlessCategoryGlyph(ctx,x+16,y+131,meta.kind,base);
  wrappedText(ctx,opt.description,x+26,y+126,w-35,4.75,5.8,4,on?'#cdd9d2':'#8fa5a6',false);
  if(on)text(ctx,CLIC()+' PARA TOMAR',x+w/2,y+h-7,4.2,base,'center',true,false);
}

type EndlessMarketVisual={id:'heal'|'shield'|'boost';label:string;description:string;cost:number};
function drawEndlessMarketCard(
  ctx:CanvasRenderingContext2D,opt:EndlessMarketVisual,index:number,on:boolean,frame:number,
){
  const x=ENDLESS_REWARD_LAYOUT.startX+index*(ENDLESS_REWARD_LAYOUT.w+ENDLESS_REWARD_LAYOUT.gap),y=ENDLESS_REWARD_LAYOUT.y;
  const w=ENDLESS_REWARD_LAYOUT.w,h=ENDLESS_REWARD_LAYOUT.h,base=on?'#78c99a':'#73b9c6';
  const kind:EndlessCardVisualKind=opt.id==='heal'?'heal':opt.id==='shield'?'shield':'boost';
  const category=opt.id==='heal'?'CURACIÓN':opt.id==='shield'?'DEFENSA':'PASIVA';
  drawMenuCard(ctx,x,y,w,h,on,base,on?'rgba(22,49,38,.985)':'rgba(7,22,29,.97)');
  if(on){const pulse=.5+.5*Math.sin(frame*.075);ctx.save();ctx.globalAlpha=.07+.05*pulse;ctx.fillStyle=base;ctx.fillRect(x+3,y+3,w-6,h-6);ctx.restore();}
  drawEndlessCornerBrackets(ctx,x,y,w,h,base,on);
  ctx.save();ctx.globalAlpha=.16;ctx.fillStyle=base;ctx.fillRect(x+w-52,y+7,44,14);ctx.restore();
  drawEndlessCategoryGlyph(ctx,x+w-45,y+14,kind,base);text(ctx,category,x+w-36,y+16,4,on?base:'#86a4a8','left',true,false);

  const cx=x+w/2,cy=y+55;
  ctx.save();ctx.globalAlpha=.12;ctx.strokeStyle=base;ctx.beginPath();ctx.arc(cx,cy,29,0,Math.PI*2);ctx.stroke();ctx.restore();
  if(opt.id==='heal')drawEndlessHealArt(ctx,cx,cy,base);
  else if(opt.id==='shield')drawEndlessShieldArt(ctx,cx,cy,base);
  else drawEndlessBoostArt(ctx,cx,cy,base);

  text(ctx,String(opt.cost)+' MIGAS',x+10,y+87,4.1,on?'#e7f6e9':'#91a9a4','left',true,false);
  wrappedText(ctx,opt.label,x+10,y+94,w-20,6.7,8,2,on?'#eef9ef':'#d9e9e7',true);
  ctx.save();ctx.globalAlpha=.72;ctx.fillStyle=base;ctx.fillRect(x+10,y+116,w-20,1);ctx.restore();
  drawEndlessCategoryGlyph(ctx,x+16,y+131,kind,base);
  wrappedText(ctx,opt.description,x+26,y+126,w-35,4.65,5.8,4,on?'#c9ddd2':'#8fa5a6',false);
  if(on)text(ctx,CLIC()+' PARA COMPRAR',x+w/2,y+h-7,4.1,base,'center',true,false);
}

function drawEndlessRecycleIcon(ctx:CanvasRenderingContext2D,cx:number,cy:number,color:string){
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.4;
  for(let i=0;i<3;i++){
    const a=-Math.PI/2+i*Math.PI*2/3,b=a+.95;
    ctx.beginPath();ctx.arc(cx,cy,7,a,b);ctx.stroke();
    const ex=cx+Math.cos(b)*7,ey=cy+Math.sin(b)*7;
    ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-Math.cos(b-.8)*4,ey-Math.sin(b-.8)*4);ctx.lineTo(ex-Math.cos(b+.8)*4,ey-Math.sin(b+.8)*4);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

function drawEndlessPressureIcon(ctx:CanvasRenderingContext2D,cx:number,cy:number,color:string){
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(cx,cy-6);ctx.lineTo(cx+7,cy+6);ctx.lineTo(cx-7,cy+6);ctx.closePath();ctx.stroke();
  ctx.fillRect(cx-1,cy-2,2,5);ctx.fillRect(cx-1,cy+4,2,2);ctx.restore();
}

function renderEndlessRewardUI(engine:GameEngine) {
  const ctx=engine.ui!,e=engine.endless,accent=e.marketOpen?'#78c99a':'#e6c56f';
  drawMenuBackdrop(ctx,menuFrame(engine),.9,accent);
  drawMenuHeader(
    ctx,
    e.marketOpen?'MERCADO DE RESPIRO':'RECOMPENSA DE RONDA',
    'RONDA '+Math.max(1,e.round)+' · ALERTA '+e.alert+' · '+endlessStage(Math.max(1,e.round)),
    engine.frame,accent,'ATRACO SIN FIN',
  );

  if(e.marketOpen){
    const opts=endlessMarketOptions(engine);
    opts.forEach((opt,i)=>drawEndlessMarketCard(ctx,opt,i,i===e.marketIndex,engine.frame));
    drawMenuCard(ctx,78,258,324,10,false,accent,'rgba(7,18,24,.76)');
    text(ctx,'MIGAS '+Math.floor(engine.player.crumbs)+' · MONEDA DE ESTA PARTIDA',240,266,4.4,'#91a9a4','center',true,false);
    drawMouseButton(
      ctx,'CONSERVAR MIGAS · SIGUIENTE RONDA',
      ENDLESS_SECONDARY.x,ENDLESS_SECONDARY.y,ENDLESS_SECONDARY.w,ENDLESS_SECONDARY.h,
      inside(engine.mouseX,engine.mouseY,ENDLESS_SECONDARY),accent,
    );
    drawEndlessCategoryGlyph(ctx,ENDLESS_SECONDARY.x+22,ENDLESS_SECONDARY.y+14,'crumbs',accent);
  }else if(e.awaitingReward&&e.rewardOptions.length){
    e.rewardOptions.forEach((opt,i)=>drawEndlessRewardCard(ctx,opt,i,i===e.rewardIndex,engine.frame));
    const amount=10+e.alert*4;
    drawMouseButton(
      ctx,'RECICLAR TODO · +'+amount+' MIGAS',
      ENDLESS_SECONDARY.x,ENDLESS_SECONDARY.y,ENDLESS_SECONDARY.w,ENDLESS_SECONDARY.h,
      inside(engine.mouseX,engine.mouseY,ENDLESS_SECONDARY),'#73b9c6',
    );
    drawEndlessRecycleIcon(ctx,ENDLESS_SECONDARY.x+23,ENDLESS_SECONDARY.y+14,'#b9e2e7');
  }

  const pressureColor=e.pressure>=75?'#d86b58':e.pressure>=50?'#e6a04e':'#81969a';
  drawMenuCard(ctx,128,316,224,18,false,pressureColor,'rgba(7,18,24,.92)');
  drawEndlessPressureIcon(ctx,151,325,pressureColor);
  text(ctx,'PRESIÓN '+Math.round(e.pressure)+'% · '+e.threatRank,247,329,5.2,pressureColor,'center',true,false);
}

function renderEndActions(engine:GameEngine,accent:string){
  const ctx=engine.ui!;
  ['OTRO INTENTO','MENÚ PRINCIPAL'].forEach((label,i)=>{
    const box=endActionRect(i);
    drawMouseButton(ctx,label,box.x,box.y,box.w,box.h,inside(engine.mouseX,engine.mouseY,box),i===0?accent:'#6f8588');
  });
}

function renderGameOverUI(engine: GameEngine) {
  const ctx=engine.ui!;
  if(engine.gameMode==='daily'){renderDailyResult(engine);return;}
  if(engine.gameMode==='endless'){
    const e=engine.endless,rec=engine.endlessRecords[engine.difficulty];
    drawMenuBackdrop(ctx,menuFrame(engine),.96,'#d85d58');
    drawMenuHeader(ctx,'ATRACO TERMINADO','La arena ganó esta vez.',engine.frame,'#d85d58','INFORME · ATRACO SIN FIN');

    drawMenuCard(ctx,36,74,408,190,false,'#d85d58','rgba(12,18,23,.96)');
    titleText(ctx,'RONDA '+e.round,56,105,17,'#f0d7a6','left',false);
    text(ctx,'ALERTA '+e.alert+' · '+endlessStage(Math.max(1,e.round)),56,122,6,'#a8917e','left',true,false);
    text(ctx,'RÉCORD · RONDA '+rec.round,420,103,6.2,rec.round<=e.round?'#e6c56f':'#8aa0a0','right',true,false);

    const rows:[string,string][]=[
      ['PUNTUACIÓN',String(Math.round(e.score))],['ENEMIGOS',String(engine.stats.enemiesDefeated)],
      ['JEFES',String(engine.run.bosses)],['RONDAS PERFECTAS',String(e.perfectRounds)],
      ['MEJOR RACHA',String(e.maxPerfectStreak)],['DAÑO HECHO',String(Math.round(engine.run.dmgDealt))],
      ['DAÑO RECIBIDO',String(Math.round(engine.run.dmgTaken*10)/10)],['PROYECTILES',String(Math.round(e.damageBySource.projectile))],
      ['CONTACTO',String(Math.round(e.damageBySource.contact))],
    ];
    rows.forEach(([k,v],i)=>{
      const col=i%3,row=Math.floor(i/3),x=56+col*127,y=145+row*34;
      text(ctx,k,x,y,4.7,'#64787e','left',false,false);
      text(ctx,v,x,y+13,8.2,'#e1e8df','left',true,false);
    });
    const threat=e.damageBySource.projectile>=e.damageBySource.contact?'PROYECTILES':'CONTACTO';
    text(ctx,'MAYOR AMENAZA · '+threat,240,250,5.4,'#c9857d','center',true,false);
    renderEndActions(engine,'#d85d58');
    return;
  }

  drawMenuBackdrop(ctx,menuFrame(engine),.96,'#d85d58');
  drawMenuHeader(ctx,T.gameOver,'El banco conserva lo que no pudiste robar.',engine.frame,'#d85d58','INFORME DE OPERACIÓN');

  const r=engine.run,s2=engine.stats;
  drawMenuCard(ctx,34,74,138,190,false,'#d85d58','rgba(12,18,23,.96)');
  ctx.save();
  const failPulse=.5+.5*Math.sin(engine.frame*.06);
  ctx.globalAlpha=.18;ctx.strokeStyle='#d85d58';ctx.beginPath();ctx.ellipse(103,136,32+failPulse*3,8+failPulse,0,0,Math.PI*2);ctx.stroke();
  ctx.globalAlpha=1;ctx.translate(103,118);ctx.rotate(-.72);ctx.scale(2.45,1.3);
  drawDuckSkin(ctx,-8,-8,engine.frame,engine.equippedSkin,'right',false,true,false,false,true);
  ctx.restore();
  ctx.save();ctx.globalAlpha=.26;ctx.fillStyle='#f0e7cf';
  for(const [ox,oy] of [[-24,-5],[-16,-12],[19,-8],[27,1]] as const)ctx.fillRect(103+ox,124+oy,2,1);
  ctx.restore();
  text(ctx,engine.newRecord?'NUEVO RÉCORD':'MEJOR PISO',103,160,5.2,engine.newRecord?'#e6c56f':'#7f9195','center',true,false);
  text(ctx,engine.newRecord?'PISO '+r.floorReached+'/6':'PISO '+engine.bestFloor+'/6',103,178,10,engine.newRecord?'#e6c56f':'#e2e7df','center',true,false);
  text(ctx,'DIFICULTAD',103,205,4.8,'#5f747a','center',false,false);
  text(ctx,difficultyLabel(engine),103,219,6.4,'#d8c27d','center',true,false);

  drawMenuCard(ctx,184,74,262,190,false,'#52666d','rgba(9,21,27,.96)');
  drawSectionLabel(ctx,'RESUMEN',200,94,'#7e9598');
  const lines:[string,string][]=[
    [T.statRooms,String(s2.roomsCleared)],[T.statEnemies,String(s2.enemiesDefeated)],[T.statBosses,String(r.bosses)],
    [T.statItems,String(r.items)],[T.statWeapons,String(r.weaponsFound)],[T.statDealt,String(Math.round(r.dmgDealt))],
    [T.statTaken,String(Math.round(r.dmgTaken*10)/10)],[T.statBread,String(s2.breadStolen)],[T.statGolden,String(s2.goldenCrumbs)],
    [T.statTime,fmtTime(r.time)],
  ];
  lines.forEach(([k,v],i)=>{
    const col=i%2,row=Math.floor(i/2),x=202+col*116,y=116+row*26;
    text(ctx,k,x,y,4.6,'#62777c','left',false,false);
    text(ctx,v,x,y+11,7.2,'#dce5de','left',true,false);
  });
  const tally=Math.min(1,(engine.frame-engine.endFrame)/70);
  text(ctx,'+'+Math.floor(r.goldenEarned*tally)+' MONEDAS GUARDADAS · TOTAL '+engine.totalGoldenCrumbs,315,249,5.4,'#d4bd73','center',true,false);

  renderEndActions(engine,'#d85d58');
}

function renderVictoryUI(engine: GameEngine) {
  const ctx=engine.ui!;
  if(engine.gameMode==='daily'){renderDailyResult(engine);return;}
  drawMenuBackdrop(ctx,menuFrame(engine),.94,'#78c99a');
  drawMenuHeader(ctx,T.victory,T.victorySub,engine.frame,'#78c99a','OPERACIÓN COMPLETADA');

  const r=engine.run,s=engine.stats;
  drawMenuCard(ctx,34,74,150,188,true,'#78c99a','rgba(13,28,24,.96)');
  ctx.save();ctx.translate(109,112+Math.sin(engine.frame*.08)*1.5);ctx.scale(2.7,2.7);
  // La victoria muestra exactamente la skin con la que terminó el atraco.
  drawDuckSkin(ctx,-8,-8,engine.frame,engine.equippedSkin,'down',false,false,false,false,false,true);ctx.restore();
  text(ctx,'BANCO DEL PAN',109,171,5.1,'#6f8a82','center',true,false);
  titleText(ctx,'LIMPIO',109,191,13,'#8bd3a4','center',false);
  text(ctx,'DIFICULTAD',109,218,4.8,'#5d7470','center',false,false);
  text(ctx,difficultyLabel(engine),109,232,6.5,'#e2ce86','center',true,false);

  drawMenuCard(ctx,196,74,250,188,false,'#e6c56f','rgba(9,21,27,.96)');
  drawSectionLabel(ctx,'BOTÍN E INFORME',212,94,'#e6c56f');
  const lines:[string,string][]=[
    [T.statRooms,String(s.roomsCleared)],[T.statEnemies,String(s.enemiesDefeated)],[T.statBosses,String(r.bosses)],
    [T.statBread,String(s.breadStolen)],[T.statGolden,String(s.goldenCrumbs)],[T.statTime,fmtTime(r.time)],
  ];
  lines.forEach(([k,v],i)=>{
    const col=i%2,row=Math.floor(i/2),x=214+col*112,y=120+row*39;
    text(ctx,k,x,y,4.8,'#647a7d','left',false,false);
    text(ctx,v,x,y+14,8.7,'#e4e9e0','left',true,false);
  });
  text(ctx,'ATRACO COMPLETADO',321,242,6.1,'#78c99a','center',true,false);

  renderEndActions(engine,'#78c99a');
}

export function fmtTime(frames: number) {
  const sec = Math.floor(frames / 60);
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

export { drawMenuScene };
