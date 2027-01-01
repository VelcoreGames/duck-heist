// Pixel art sprite renderer using canvas
// All sprites are drawn procedurally - no external assets needed

import { pintaBalaTren } from '../tren/pinta/gente';
import { esDeJefe, pintaBalaNueva } from '../jefes/pinta/balas';
import { pintaBalaJefe } from '../tren/pinta/jefes';
import { pintaPluma } from '../atraco/pintaGuardias';
import { dibujaPan, esPan } from './balasPan';
import { TILE_SIZE, ART_SCALE, ART_PIXEL } from './constants';
import { drawItemIcon } from './itemArt';
import { drawKawaiiEnemy } from './kawaiiEnemies';
import { drawKawaiiObstacle, drawKawaiiExtra } from './kawaiiProps';
import { drawKawaiiDuck, ropaDe, type KawaiiFace } from './kawaiiDuck';

type Ctx = CanvasRenderingContext2D;

// Todas las figuras procedurales pueden colocarse ahora en una rejilla de
// cuarto de píxel lógico. Con el backing canvas 4x cada paso equivale a un
// píxel físico real y no altera ninguna coordenada de gameplay.
const artSnap=(v:number)=>Math.round(v*ART_SCALE)/ART_SCALE;
const artSize=(v:number)=>Math.max(ART_PIXEL,Math.round(v*ART_SCALE)/ART_SCALE);
function px(ctx: Ctx, x: number, y: number, color: string, s: number = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(artSnap(x), artSnap(y), artSize(s), artSize(s));
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(artSnap(x), artSnap(y), artSize(w), artSize(h));
}

function microRect(ctx:Ctx,x:number,y:number,w:number,h:number,color:string){
  ctx.fillStyle=color;
  ctx.fillRect(artSnap(x),artSnap(y),artSize(w),artSize(h));
}

/**
 * Rejilla HD de personaje: 1 unidad = 1/2 píxel lógico.
 * Con ART_SCALE 6 cada unidad se convierte en 3 píxeles físicos exactos.
 * Permite sprites de ~36x44 celdas artísticas sin modificar hitboxes.
 */
function hdRect(ctx:Ctx,bx:number,by:number,x:number,y:number,w:number,h:number,color:string){
  microRect(ctx,bx+x*.5,by+y*.5,w*.5,h*.5,color);
}
function hdPx(ctx:Ctx,bx:number,by:number,x:number,y:number,color:string,s=1){
  hdRect(ctx,bx,by,x,y,s,s,color);
}


/** Colores de las alitas que sostienen el arma: las plumas de cada aspecto, con el contorno del pollito. */
export function kawaiiHandColors(skinId:string){
  const [shine,hand,shade]=ropaDe(skinId).pluma;
  return {hand,shade,outline:'#5b2e2a',outlineLight:'#b8622f',shine};
}


export type DuckDir = 'up' | 'down' | 'left' | 'right';
export type DuckVisualPose = DuckDir | 'down-left' | 'down-right' | 'up-left' | 'up-right';

function duckVisualPose(angle:number|undefined,fallback:DuckDir):DuckVisualPose{
  if(angle===undefined||!Number.isFinite(angle)) return fallback;
  const tau=Math.PI*2;
  const a=((angle%tau)+tau)%tau;
  const oct=Math.round(a/(Math.PI/4))%8;
  return (['right','down-right','down','down-left','left','up-left','up','up-right'] as DuckVisualPose[])[oct];
}

function duckBlinking(frame:number){
  const p=((Math.floor(frame)%240)+240)%240;
  return p<5||(p>=11&&p<14);
}

/** Estrellitas que giran sobre la cabeza (mareo). cx, cy en píxeles lógicos. */
export function drawDizzyStars(ctx:Ctx,cx:number,cy:number,frame:number,radius=7,count=3){
  for(let i=0;i<count;i++){
    const t=frame*.09+i*(Math.PI*2/count);
    const x=cx+Math.cos(t)*radius,y=cy+Math.sin(t)*radius*.38;
    const near=Math.sin(t)>0;
    const s=near?1.6:1.1;
    ctx.save();ctx.globalAlpha*=near?1:.7;
    ctx.fillStyle=i%2?'#ffd6e4':'#fff1a8';
    ctx.fillRect(x-s*.5,y-s*1.6,s,s*3.2);ctx.fillRect(x-s*1.6,y-s*.5,s*3.2,s);
    ctx.fillStyle='#ffffff';ctx.fillRect(x-s*.5,y-s*.5,s,s);
    ctx.restore();
  }
}

/**
 * CORAZÓN PIXEL ART INTENCIONAL (12x11 píxeles)
 * Renderizado nítido con outline oscuro, brillo superior y volumen.
 */
export function drawHeart(ctx: Ctx, x: number, y: number, filled: boolean, half = false) {
  // Corazón kawaii 11x10 con contorno oscuro, brillo y sombra.
  {
    const rows=['.OOO...OOO.','OrrrO.OrrrO','OrhrrOrrrrO','OhrrrrrrrsO','OrrrrrrrssO','.OrrrrrrsO.','..OrrrrsO..','...OrrsO...','....OsO....','.....O.....'];
    const bx=Math.floor(x),by=Math.floor(y)+1;
    ctx.save();
    for(let j=0;j<rows.length;j++)for(let i=0;i<11;i++){
      const ch=rows[j][i];if(ch==='.')continue;
      let c=ch==='O'?'#25203a':ch==='h'?'#ffd6de':ch==='s'?'#d9455c':'#ff6b7f';
      const full=filled&&!half,leftHalf=half&&i<=5;
      if(ch!=='O'&&!(full||leftHalf))c=ch==='h'?'#5a4f88':'#3a3060';
      ctx.fillStyle=c;ctx.fillRect(bx+i,by+j,1,1);
    }
    ctx.restore();
    return;
  }
  const bx = Math.floor(x);
  const by = Math.floor(y);
  ctx.save();

  if (filled) {
    // Sombra proyectada
    rect(ctx, bx + 2, by + 11, 8, 1, 'rgba(0,0,0,0.3)');

    // Contorno oscuro
    rect(ctx, bx + 1, by + 1, 4, 1, '#4a0a14');
    rect(ctx, bx + 7, by + 1, 4, 1, '#4a0a14');
    rect(ctx, bx, by + 2, 1, 4, '#4a0a14');
    rect(ctx, bx + 11, by + 2, 1, 4, '#4a0a14');
    rect(ctx, bx + 5, by + 2, 2, 2, '#4a0a14');
    rect(ctx, bx + 1, by + 6, 1, 2, '#4a0a14');
    rect(ctx, bx + 10, by + 6, 1, 2, '#4a0a14');
    rect(ctx, bx + 2, by + 8, 1, 1, '#4a0a14');
    rect(ctx, bx + 9, by + 8, 1, 1, '#4a0a14');
    rect(ctx, bx + 3, by + 9, 2, 1, '#4a0a14');
    rect(ctx, bx + 7, by + 9, 2, 1, '#4a0a14');
    rect(ctx, bx + 5, by + 10, 2, 1, '#4a0a14');

    // Relleno rojo brillante
    rect(ctx, bx + 1, by + 2, 4, 4, '#ff2e4d');
    rect(ctx, bx + 7, by + 2, 4, 4, '#ff2e4d');
    rect(ctx, bx + 1, by + 4, 10, 2, '#ff2e4d');
    rect(ctx, bx + 2, by + 6, 8, 2, '#e01b38');
    rect(ctx, bx + 3, by + 8, 6, 1, '#c0142e');
    rect(ctx, bx + 4, by + 9, 4, 1, '#a01026');
    rect(ctx, bx + 5, by + 10, 2, 1, '#800c1e');

    // Brillo blanco en lóbulo superior izquierdo
    rect(ctx, bx + 2, by + 2, 2, 1, '#ffffff');
    rect(ctx, bx + 1, by + 3, 1, 2, '#ffffff');
    rect(ctx, bx + 2, by + 3, 1, 1, '#ffccd4');
  } else {
    // Corazón vacío (desaturado / fondo oscuro de contorno)
    rect(ctx, bx + 1, by + 1, 4, 1, '#242833');
    rect(ctx, bx + 7, by + 1, 4, 1, '#242833');
    rect(ctx, bx, by + 2, 12, 4, '#12151c');
    rect(ctx, bx + 1, by + 6, 10, 2, '#12151c');
    rect(ctx, bx + 2, by + 8, 8, 1, '#12151c');
    rect(ctx, bx + 3, by + 9, 6, 1, '#12151c');
    rect(ctx, bx + 5, by + 10, 2, 1, '#12151c');

    // Contorno interior tenue
    rect(ctx, bx + 1, by + 1, 4, 1, '#3b4354');
    rect(ctx, bx + 7, by + 1, 4, 1, '#3b4354');
    rect(ctx, bx, by + 2, 1, 4, '#3b4354');
    rect(ctx, bx + 11, by + 2, 1, 4, '#3b4354');
    rect(ctx, bx + 5, by + 2, 2, 2, '#3b4354');
    rect(ctx, bx + 3, by + 4, 2, 2, '#202530');
    rect(ctx, bx + 7, by + 4, 2, 2, '#202530');
  }

  if (half) {
    rect(ctx, bx + 6, by + 1, 6, 10, 'rgba(10,12,18,0.7)');
  }

  ctx.restore();
}

/** Comida curativa (píxel) */
export function drawFood(ctx: Ctx, x: number, y: number, kind: string, frame: number) {
  const bx = Math.floor(x);
  const by = Math.floor(y);
  const bob = Math.sin(frame * 0.08) * 1;
  ctx.save();
  ctx.translate(0, bob);
  switch (kind) {
    case 'sandwich':
      rect(ctx, bx, by + 8, 16, 3, '#e8c99b');
      rect(ctx, bx + 1, by + 6, 14, 2, '#27ae60');
      rect(ctx, bx + 1, by + 4, 14, 2, '#d4a574');
      rect(ctx, bx + 2, by + 2, 12, 2, '#f4d03f');
      rect(ctx, bx, by, 16, 2, '#e8c99b');
      break;
    case 'baguette':
      rect(ctx, bx + 1, by + 6, 14, 4, '#d4a574');
      rect(ctx, bx + 2, by + 5, 12, 2, '#e8c99b');
      rect(ctx, bx + 3, by + 8, 10, 1, '#a67c52');
      rect(ctx, bx + 4, by + 3, 2, 2, '#a67c52');
      rect(ctx, bx + 10, by + 10, 2, 2, '#a67c52');
      break;
    case 'croissant':
      ctx.fillStyle = '#d4a574';
      ctx.beginPath();
      ctx.arc(bx + 8, by + 7, 6, 0.3, Math.PI - 0.3);
      ctx.lineTo(bx + 4, by + 10);
      ctx.arc(bx + 8, by + 10, 4, Math.PI, 0, true);
      ctx.lineTo(bx + 12, by + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a67c52';
      ctx.fillRect(bx + 4, by + 8, 8, 1);
      break;
    case 'torta':
      rect(ctx, bx + 1, by + 6, 14, 5, '#e8c99b');
      rect(ctx, bx, by + 4, 16, 3, '#f4d03f');
      rect(ctx, bx + 2, by + 8, 3, 2, '#e74c3c');
      rect(ctx, bx + 7, by + 8, 3, 2, '#27ae60');
      rect(ctx, bx + 12, by + 8, 3, 2, '#9b59b6');
      rect(ctx, bx + 5, by, 2, 3, '#fff3b0');
      break;
    case 'pan_dorado':
      rect(ctx, bx, by + 5, 16, 7, '#ffd95e');
      rect(ctx, bx + 1, by + 4, 14, 2, '#fff3b0');
      rect(ctx, bx + 2, by + 7, 12, 3, '#f0c33c');
      rect(ctx, bx + 6, by + 1, 4, 4, '#fff');
      ctx.fillStyle = 'rgba(255,240,150,0.6)';
      ctx.fillRect(bx - 2, by - 2, 20, 14);
      break;
    default: // rebanada (hp)
      rect(ctx, bx + 2, by + 3, 12, 2, '#d4a574');
      rect(ctx, bx + 1, by + 5, 14, 8, '#e8c99b');
      rect(ctx, bx + 2, by + 13, 12, 2, '#d4a574');
      rect(ctx, bx + 1, by + 5, 1, 8, '#a67c52');
      rect(ctx, bx + 14, by + 5, 1, 8, '#a67c52');
      break;
  }
  ctx.restore();
}

/** El pollito con su aspecto y su estado: reposo, paso, golpe, esquive o mareo. */
export function drawDuckSkin(
  ctx: Ctx, x: number, y: number, frame: number,
  skinId: string, dir: DuckDir = 'down', moving = false, hurt = false,
  dashing = false, _shooting = false, dead = false, _aiming = false, facingAngle?: number, corona = false,
) {
  // La caja de 30×30 va centrada en bx+7, con las patas donde siempre han estado.
  const bx=Math.floor(x),by=Math.floor(y),ox=bx-8,oy=by-6;
  if(dead){
    drawKawaiiDuck(ctx,ox,oy,frame,'down',{face:'dizzy',aspecto:skinId,corona});
    drawDizzyStars(ctx,bx+7,by-4,frame,8);
    return;
  }
  const face:KawaiiFace=hurt?'hurt':duckBlinking(frame)?'blink':'open';
  ctx.save();
  if(hurt&&Math.floor(frame*.5)%2===0)ctx.globalAlpha*=.55;
  else if(dashing)ctx.globalAlpha*=.88;
  drawKawaiiDuck(ctx,ox,oy,frame,duckVisualPose(facingAngle,dir),{moving,face,aspecto:skinId,corona});
  ctx.restore();
}

export function drawBreadHP(ctx: Ctx, x: number, y: number, filled: boolean) {
  const bx = Math.floor(x);
  const by = Math.floor(y);
  
  if (filled) {
    // Bread slice
    rect(ctx, bx + 1, by, 10, 2, '#d4a574');
    rect(ctx, bx, by + 2, 12, 8, '#e8c99b');
    rect(ctx, bx + 1, by + 10, 10, 2, '#d4a574');
    // Crust
    rect(ctx, bx, by + 2, 1, 8, '#a67c52');
    rect(ctx, bx + 11, by + 2, 1, 8, '#a67c52');
    // Inner bread texture
    rect(ctx, bx + 3, by + 4, 2, 1, '#d4a574');
    rect(ctx, bx + 7, by + 6, 2, 1, '#d4a574');
  } else {
    // Empty bread (darker, crumbly)
    rect(ctx, bx + 1, by, 10, 2, '#3a3a3a');
    rect(ctx, bx, by + 2, 12, 8, '#4a4a4a');
    rect(ctx, bx + 1, by + 10, 10, 2, '#3a3a3a');
    rect(ctx, bx, by + 2, 1, 8, '#2a2a2a');
    rect(ctx, bx + 11, by + 2, 1, 8, '#2a2a2a');
  }
}

function enemyShadow(ctx:Ctx,cx:number,y:number,rx:number,alpha=.34){
  ctx.fillStyle=`rgba(0,0,0,${alpha})`;
  ctx.beginPath();ctx.ellipse(cx,y,rx,Math.max(2,Math.round(rx*.28)),0,0,Math.PI*2);ctx.fill();
}
function enemyEye(ctx:Ctx,x:number,y:number,alert=false){
  px(ctx,x,y,alert?'#ff574d':'#10151c',2);
  if(alert){
    ctx.globalAlpha=.28;ctx.fillStyle='#ff574d';ctx.fillRect(x-2,y-2,6,6);ctx.globalAlpha=1;
    microRect(ctx,x+.25,y+.25,.5,.5,'#fff1dc');
  }else microRect(ctx,x+.25,y+.25,.5,.5,'rgba(220,238,240,.62)');
}
function metalEdge(ctx:Ctx,x:number,y:number,w:number,h:number,base:string,hi:string,lo:string){
  rect(ctx,x,y,w,h,base);rect(ctx,x+1,y+1,w-2,1,hi);rect(ctx,x+1,y+h-2,w-2,1,lo);
  if(w>=5&&h>=4){
    ctx.globalAlpha=.42;microRect(ctx,x+1.2,y+1.2,Math.max(.6,w-2.4),.2,'rgba(255,255,255,.44)');
    microRect(ctx,x+w-1.4,y+1.4,.2,Math.max(.6,h-2.8),'rgba(0,0,0,.42)');
    if(w>=8){
      microRect(ctx,x+1.4,y+h-1.8,.4,.4,'rgba(218,230,233,.55)');
      microRect(ctx,x+w-1.8,y+h-1.8,.4,.4,'rgba(16,23,28,.62)');
    }
    ctx.globalAlpha=1;
  }
}
function crownMark(ctx:Ctx,x:number,y:number,color='#e5bd45'){
  px(ctx,x,y+2,color,2);px(ctx,x+3,y,color,2);px(ctx,x+6,y+2,color,2);rect(ctx,x,y+4,8,2,color);
}

/** PALOMA DE SEGURIDAD — silueta de tirador, visera y arma siempre legibles. */
export function drawSecurityPigeon(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean) {
  if(drawKawaiiEnemy(ctx,'security_pigeon',x,y,16,frame,hurt,1))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.16)),pulse=.5+.5*Math.sin(frame*.11);
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+8,by+19,7.5,.31);

  // Paloma táctica: pecho angosto, alas marcadas y cola escalonada.
  rect(ctx,bx-2,by+11+bob,4,6,'#61758a');rect(ctx,bx-4,by+13+bob,3,4,'#7e91a4');
  rect(ctx,bx+3,by+7+bob,10,10,'#7f8e9e');
  rect(ctx,bx+2,by+10+bob,12,7,'#243646');
  rect(ctx,bx+4,by+11+bob,8,5,'#16232e');
  microRect(ctx,bx+4.25,by+11.25+bob,.5,4,'#66859a');
  policeBadge(ctx,bx+6,by+12+bob);

  // Cuello iridiscente y cabeza más aviar.
  rect(ctx,bx+4,by+3+bob,8,5,'#a6afb3');
  rect(ctx,bx+4,by+6+bob,8,3,'#4b7a7e');
  microRect(ctx,bx+5,by+6.25+bob,6,.5,'#7fb0a7');
  enemyEye(ctx,bx+9,by+4+bob,true);
  rect(ctx,bx+12,by+6+bob,6,2,'#ec8b29');px(ctx,bx+17,by+6+bob,'#c85f18',1);

  // Visera bancaria con insignia.
  rect(ctx,bx+2,by+bob,12,3,'#1c3147');
  rect(ctx,bx+4,by-2+bob,8,3,'#2c4c68');
  rect(ctx,bx+10,by+2+bob,6,1,'#0c161f');
  crownMark(ctx,bx+6,by-2+bob,POL_GOLD);

  // Carabina compacta con mira activa.
  rect(ctx,bx+10,by+10+bob,10,3,'#1d2832');
  rect(ctx,bx+14,by+9+bob,4,2,'#536b79');
  rect(ctx,bx+8,by+12+bob,4,2,'#344b5c');
  ctx.globalAlpha=.55+.35*pulse;px(ctx,bx+19,by+10+bob,'#ff5a4f',1);ctx.globalAlpha=1;

  rect(ctx,bx+4,by+17,3,2,'#df7625');rect(ctx,bx+10,by+17,3,2,'#df7625');
  ctx.restore();ctx.globalAlpha=1;
}

/** GANSO GUARDIA — bruto de contacto con casco, porra y hombreras anchas. */
export function drawGuardGoose(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean) {
  if(drawKawaiiEnemy(ctx,'guard_goose',x,y,20,frame,hurt,1))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.13));
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+10,by+24,10,.39);

  // Cuerpo de ganso grande, con hombros blindados claramente separados.
  rect(ctx,bx+4,by+9+bob,13,11,'#ece9df');
  rect(ctx,bx+2,by+12+bob,17,8,'#273441');
  rect(ctx,bx,by+12+bob,5,7,'#465565');rect(ctx,bx+17,by+12+bob,5,7,'#465565');
  rect(ctx,bx+5,by+13+bob,11,6,'#16212a');
  rect(ctx,bx+7,by+14+bob,7,2,'#3d5465');policeBadge(ctx,bx+9,by+15+bob);

  // Cuello alto y cabeza adelantada para distinguirlo del pato policía.
  rect(ctx,bx+8,by+4+bob,6,9,'#f1eee4');
  rect(ctx,bx+6,by+1+bob,9,6,'#f1eee4');
  microRect(ctx,bx+7,by+2+bob,6,.5,'#ffffff');
  enemyEye(ctx,bx+12,by+3+bob,true);
  rect(ctx,bx+14,by+5+bob,7,3,'#e98529');rect(ctx,bx+16,by+7+bob,4,1,'#bd5b18');

  // Casco más pesado, con luz frontal.
  rect(ctx,bx+5,by-1+bob,11,3,'#303b47');
  rect(ctx,bx+7,by-3+bob,8,3,'#516170');
  rect(ctx,bx+13,by+1+bob,5,2,'#121a22');
  px(ctx,bx+9,by-2+bob,POL_GOLD,2);

  // Porra telescópica en diagonal.
  ctx.save();ctx.translate(bx+3,by+12+bob);ctx.rotate(-.50);
  rect(ctx,-2,-1,4,12,'#20272e');rect(ctx,-1,-7,2,8,'#788792');rect(ctx,-2,-8,4,2,'#141a20');
  microRect(ctx,-.5,-6.5,.5,6,'#c0ccd0');ctx.restore();

  rect(ctx,bx+5,by+20,4,3,'#d87325');rect(ctx,bx+13,by+20,4,3,'#d87325');
  rect(ctx,bx+4,by+22,6,1,'#5f422c');rect(ctx,bx+12,by+22,6,1,'#5f422c');
  ctx.restore();ctx.globalAlpha=1;
}

/** TORRETA TOSTADORA — máquina de cocina militarizada con núcleo/cañón claramente frontal. */
export function drawToasterTurret(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean) {
  if(drawKawaiiEnemy(ctx,'toaster_turret',x,y,18,frame,hurt,1))return;
  const bx=Math.floor(x),by=Math.floor(y),pulse=.55+.45*Math.sin(frame*.17);
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+10,by+22,10,.40);

  // Base de defensa bancaria: ancha y anclada.
  metalEdge(ctx,bx+2,by+16,18,6,'#35424c','#7e919b','#1c242a');
  rect(ctx,bx+5,by+21,12,2,'#11171c');
  rect(ctx,bx+3,by+18,3,3,'#1e2930');rect(ctx,bx+16,by+18,3,3,'#1e2930');

  // Carcasa tipo tostadora industrial, menos rectangular gracias a los hombros laterales.
  metalEdge(ctx,bx+3,by+5,15,12,'#7f8f99','#dce3e5','#49565e');
  rect(ctx,bx+1,by+8,3,7,'#566672');rect(ctx,bx+17,by+8,3,7,'#566672');
  for(let i=0;i<4;i++)rect(ctx,bx+4+i*3,by+14,2,2,i%2?'#23292f':'#e0aa42');

  // Pan emergente como rasgo cómico principal.
  rect(ctx,bx+6,by,8,5,'#c98c4d');rect(ctx,bx+7,by-2,6,4,'#efbd72');
  rect(ctx,bx+8,by-1,4,1,'#ffe0a2');rect(ctx,bx+8,by+2,4,2,'#e5c08c');

  // Núcleo óptico rojo.
  rect(ctx,bx+5,by+8,10,5,'#23292f');
  ctx.globalAlpha=.50+.42*pulse;
  ctx.fillStyle='#ff5c50';ctx.beginPath();ctx.arc(bx+10,by+10,2.8,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.22;ctx.fillRect(bx+6,by+7,8,7);ctx.globalAlpha=1;
  px(ctx,bx+9,by+9,'#fff0da',1);

  // Cañón frontal con boca luminosa.
  rect(ctx,bx+15,by+9,8,4,'#29343d');
  rect(ctx,bx+20,by+8,4,6,'#1b2228');
  rect(ctx,bx+23,by+9,3,4,'#566873');
  if(frame%14<4){ctx.globalAlpha=.28+.35*pulse;rect(ctx,bx+25,by+8,4,6,'#ff714f');ctx.globalAlpha=1;}

  // Indicador térmico.
  rect(ctx,bx+3,by+6,2,6,'#222b31');
  rect(ctx,bx+3,by+6,2,Math.max(1,Math.round(5*pulse)),pulse>.7?'#ff624f':'#e2bd49');
  ctx.restore();ctx.globalAlpha=1;
}

/** ROSQUILLA RODANTE — rueda blindada de pan con pinchos y rostro central. */
export function drawRollingBagel(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean) {
  if(drawKawaiiEnemy(ctx,'rolling_bagel',x,y,14,frame,hurt,1))return;
  const bx=Math.floor(x),by=Math.floor(y),rot=frame*.16;
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+8,by+18,8.5,.30);
  ctx.translate(bx+8,by+8);ctx.rotate(rot);

  // Dona blindada con aro exterior irregular y centro oscuro profundo.
  ctx.fillStyle='#6b412d';ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#b8743e';ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e2a75c';ctx.beginPath();ctx.arc(-1,-1,6.6,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#f3c985';ctx.beginPath();ctx.arc(-2,-2,3.7,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#231b18';ctx.beginPath();ctx.arc(0,0,3.1,0,Math.PI*2);ctx.fill();

  // Seis placas/pinchos metálicos, más legibles que simples rectángulos.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;ctx.save();ctx.rotate(a);
    rect(ctx,6,-1,4,3,'#46535d');rect(ctx,9,0,3,1,'#9cabb2');px(ctx,11,0,'#d8e0e2',1);
    ctx.restore();
  }
  for(let i=0;i<5;i++){const a=i*1.25+.3;px(ctx,Math.cos(a)*5-1,Math.sin(a)*5-1,'#f6deb0',1);}

  // Ojos dentro del hueco: pequeño rostro amenazante.
  rect(ctx,-2,-2,2,2,'#ff574d');rect(ctx,1,-2,2,2,'#ff574d');
  microRect(ctx,-1.5,-1.5,.5,.5,'#fff2db');microRect(ctx,1.5,-1.5,.5,.5,'#fff2db');
  ctx.restore();ctx.globalAlpha=1;
}

export function drawProjectile(ctx: Ctx, x: number, y: number, type: string, frame: number) {
  if(esPan(type)){dibujaPan(ctx,x,y,type);return;}
  if(esDeJefe(type)){ctx.save();ctx.translate(Math.round(x),Math.round(y));pintaBalaNueva(ctx,type,frame);ctx.restore();return;}
  if(type==='carta'||type==='plato'||type==='pluma_buho'){ctx.save();ctx.translate(Math.round(x),Math.round(y));pintaBalaTren(ctx,type,frame);ctx.restore();return;}
  if(type==='boleto'||type==='carbon'||type==='palanca'){ctx.save();ctx.translate(Math.round(x),Math.round(y));pintaBalaJefe(ctx,type,frame);ctx.restore();return;}
  if(type==='pluma_cisne'){ctx.save();ctx.translate(Math.round(x),Math.round(y));pintaPluma(ctx);ctx.restore();return;}
  // Balas enemigas kawaii: cometita redonda con contorno, brillo y estela.
  if(type==='pistol'||type==='enemy_bullet'||type==='buckshot'||type==='drone_shot'){
    const small=type==='buckshot',drone=type==='drone_shot';
    const core=drone?'#8fd6ff':small?'#ffb070':'#ff6b7f',light=drone?'#dff6ff':small?'#ffe0bf':'#ffd6de',deep=drone?'#4a8cc2':small?'#e07a36':'#c23a52';
    const r=small?2:3,bx=Math.floor(x),by=Math.floor(y);
    ctx.save();
    ctx.globalAlpha=.55;ctx.fillStyle=light;ctx.fillRect(bx-r-6,by-1,4,2);
    ctx.globalAlpha=.8;ctx.fillStyle=core;ctx.fillRect(bx-r-3,by-1,3,2);
    ctx.globalAlpha=1;
    // Aro de color y centro casi blanco: es la seña de lo que lastima.
    ctx.fillStyle=deep;ctx.beginPath();ctx.arc(bx,by,r+.6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=core;ctx.beginPath();ctx.arc(bx-.2,by-.2,r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff4f0';ctx.beginPath();ctx.arc(bx,by,small?1.2:1.9,0,Math.PI*2);ctx.fill();
    ctx.restore();
    return;
  }
  const bx = Math.floor(x);
  const by = Math.floor(y);

  switch (type) {
    case 'quack': case 'quack_power': {
      const big = type === 'quack_power';
      ctx.fillStyle = 'rgba(249,229,71,.25)';
      ctx.beginPath(); ctx.arc(bx, by, big ? 6 : 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = big ? '#fff3b0' : '#f9e547';
      ctx.beginPath(); ctx.arc(bx, by, big ? 4 : 3, 0, Math.PI * 2); ctx.fill();
      px(ctx, bx - 1, by - 1, '#fff', 2);
      break;
    }
    case 'breadcrumb': {
      rect(ctx, bx - 2, by - 1, 4, 3, '#a67c52');
      rect(ctx, bx - 1, by - 1, 3, 2, '#e8c99b');
      px(ctx, bx, by, '#fff0c8', 1);
      break;
    }
    case 'egg_shell': case 'yolk': {
      ctx.fillStyle = type === 'yolk' ? '#f4d03f' : '#f5e6ca';
      ctx.beginPath(); ctx.ellipse(bx, by, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'coin_proj': {
      ctx.fillStyle = '#f4d03f';
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
      px(ctx, bx - 1, by - 1, '#d4a017', 2);
      break;
    }
    case 'toast': {
      rect(ctx, bx - 3, by - 3, 7, 7, '#b8703a');
      rect(ctx, bx - 2, by - 2, 5, 5, '#ffe2b0'); rect(ctx, bx - 1, by, 3, 2, '#efb566');
      // Fire effect
      if (frame % 3 === 0) {
        px(ctx, bx - 2, by - 4, '#e74c3c', 2);
        px(ctx, bx + 1, by - 3, '#f39c12', 2);
      }
      break;
    }
    case 'briefcase': {
      rect(ctx, bx - 5, by - 3, 10, 7, '#a86a3c');
      rect(ctx, bx - 5, by - 3, 10, 2, '#ffd9a0'); rect(ctx, bx - 2, by - 4, 4, 1, '#ffd9a0');
      rect(ctx, bx - 1, by - 1, 2, 3, '#fff0b0');
      break;
    }
    case 'dough_ball': {
      ctx.fillStyle = '#e8c99b';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4a574';
      ctx.beginPath();
      ctx.arc(bx + 1, by + 1, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawCrumbCluster(ctx:Ctx,x:number,y:number,frame:number,size=16,animated=true){
  const scale=Math.max(8,size)/16,bx=Math.floor(x),by=Math.floor(y);
  const bob=animated?Math.round(Math.sin(frame*.075+x*.02)):0;
  ctx.save();ctx.translate(bx,by+bob);ctx.scale(scale,scale);

  // Sombra/halo controlado.
  ctx.globalAlpha=.24;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(8,14,7,2.4,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=animated?.10+.04*Math.sin(frame*.09):.08;ctx.fillStyle='#e79a45';ctx.beginPath();ctx.ellipse(8,9,10,5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;

  // Cinco migajas legibles, con volumen y borde cálido.
  const pieces=[
    [2,8,4,3],[7,3,4,4],[11,9,4,4],[6,12,4,3],[12,1,3,3],
  ] as const;
  for(const [pxx,pyy,w,h] of pieces){
    rect(ctx,pxx+1,pyy+1,w,h,'#7d451b');
    rect(ctx,pxx,pyy,w,h,'#e89537');
    rect(ctx,pxx,pyy,Math.max(1,w-2),1,'#ffd17b');
  }
  px(ctx,1,4,'#ffe6a8',1);px(ctx,14,6,'#ffe6a8',1);
  if(animated&&frame%28<7){px(ctx,10,-1,'#fff2bd',1);px(ctx,10,1,'#fff2bd',1);}
  ctx.restore();
}

export function drawBankKey(ctx:Ctx,x:number,y:number,frame:number,size=16,animated=true) {
  const scale=Math.max(8,size)/16,bx=Math.floor(x),by=Math.floor(y);
  const bob=animated?Math.round(Math.sin(frame*.07+x*.02)):0;
  ctx.save();ctx.translate(bx,by+bob);ctx.scale(scale,scale);

  ctx.globalAlpha=.25;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(8,14,8,2.5,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=animated?.12+.05*Math.sin(frame*.09):.10;ctx.fillStyle='#e3bd59';ctx.beginPath();ctx.ellipse(8,9,11,5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;

  // Cabeza robusta con aro negro/dorado como en el nuevo HUD.
  ctx.fillStyle='#25203a';ctx.beginPath();ctx.arc(4.5,6.5,5.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d49b2e';ctx.beginPath();ctx.arc(4.5,6.5,4.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#f2c85f';ctx.beginPath();ctx.arc(4,6,3.3,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#302515';ctx.beginPath();ctx.arc(4,6,2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffe59a';ctx.beginPath();ctx.arc(3,5,1.1,0,Math.PI*2);ctx.fill();

  // Vástago horizontal ancho, mucho más reconocible.
  rect(ctx,8,3,8,7,'#25203a');rect(ctx,8,5,7,4,'#9a671f');
  rect(ctx,8,4,7,3,'#e0aa3d');
  rect(ctx,9,4,6,1,'#ffe28a');
  rect(ctx,12,8,3,3,'#b97f29');
  rect(ctx,11,8,6,6,'#25203a');rect(ctx,14,8,2,5,'#8d5d1c');
  rect(ctx,10,8,2,2,'#e0aa3d');

  if(animated&&frame%32<6){px(ctx,13,1,'#fff1b4',1);px(ctx,15,3,'#fff1b4',1);}
  ctx.restore();
}

export function drawCoin(ctx:Ctx,x:number,y:number,frame:number,golden=false,animated=true){
  const bx=Math.floor(x),by=Math.floor(y);
  const bob=animated?Math.round(Math.sin(frame*.075+x*.018)):0;
  const cy=by+bob;
  const r=golden?6:5;

  ctx.save();
  ctx.globalAlpha=.25;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(bx,by+5,r+2,2.3,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=animated?.14+.05*Math.sin(frame*.10):.10;ctx.fillStyle=golden?'#f4c63f':'#c58a4a';ctx.beginPath();ctx.ellipse(bx,cy+1,r+5,4,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;

  // Contorno y bisel.
  ctx.fillStyle='#25203a';ctx.beginPath();ctx.arc(bx,cy,r+1,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=golden?'#f09b1f':'#c68b55';ctx.beginPath();ctx.arc(bx,cy,r,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=golden?'#ffd249':'#e1b47b';ctx.beginPath();ctx.arc(bx-1,cy-1,r-1,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=golden?'#efa125':'#bc7c4c';ctx.beginPath();ctx.arc(bx,cy,r-2,0,Math.PI*2);ctx.fill();

  // Banda vertical central, firma del nuevo diseño.
  rect(ctx,bx-1,cy-r+2,3,r*2-3,golden?'#ffe77e':'#f2d2aa');
  rect(ctx,bx,cy-r+2,1,r*2-3,golden?'#fff3b0':'#fff0d7');
  if(golden){
    ctx.strokeStyle='#e09a2e';ctx.lineWidth=1;ctx.beginPath();ctx.arc(bx,cy,r-1,0,Math.PI*2);ctx.stroke();
    if(animated&&frame%26<6){px(ctx,bx+r+2,cy-r,'#fff7cf',1);px(ctx,bx+r+2,cy-r-2,'#fff7cf',1);}
  }
  ctx.restore();
}

export function drawChest(ctx: Ctx, x: number, y: number, opened: boolean, frame: number) {
  {
    const bx=Math.floor(x),by=Math.floor(y);
    ctx.save();ctx.globalAlpha=.28;ctx.fillStyle='#0b0f1a';ctx.beginPath();ctx.ellipse(bx+10,by+18,12,3,0,0,Math.PI*2);ctx.fill();ctx.restore();
    if(opened){ctx.save();ctx.globalAlpha=.18+.08*Math.sin(frame*.1);ctx.fillStyle='#fff0a3';ctx.beginPath();ctx.moveTo(bx+2,by+3);ctx.lineTo(bx+18,by+3);ctx.lineTo(bx+24,by-22);ctx.lineTo(bx-4,by-22);ctx.closePath();ctx.fill();ctx.restore();}
    if(drawKawaiiExtra(ctx,opened?'chest_open':'chest_closed',bx-6,by-12)){
      if(!opened&&frame%60<8){ctx.fillStyle='#ffffff';ctx.fillRect(bx+15,by-4,1,3);ctx.fillRect(bx+14,by-3,3,1);}
      return;
    }
  }
  const bx=Math.floor(x),by=Math.floor(y),pulse=.55+.45*Math.sin(frame*.08);
  ctx.save();
  ctx.globalAlpha=.34;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(bx+10,by+18,13,4,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;

  if(!opened){
    // Cofre compacto: madera, flejes, cerradura y profundidad.
    rect(ctx,bx,by+6,20,11,'#3e281f');rect(ctx,bx+2,by+7,16,9,'#885630');
    rect(ctx,bx+1,by+2,18,6,'#4b3025');rect(ctx,bx+3,by+2,14,3,'#8d603c');
    rect(ctx,bx,by+6,20,2,'#667374');rect(ctx,bx+2,by+15,16,2,'#323c3f');
    rect(ctx,bx+2,by+6,2,10,'#9aa5a1');rect(ctx,bx+16,by+6,2,10,'#9aa5a1');
    rect(ctx,bx+7,by+5,6,6,'#8f6827');rect(ctx,bx+8,by+6,4,4,'#e0bb59');px(ctx,bx+9,by+8,'#5a451c',2);
    rect(ctx,bx+3,by+9,3,1,'#d09a5f');rect(ctx,bx+14,by+9,3,1,'#d09a5f');
    px(ctx,bx+3,by+14,'#2b211d',1);px(ctx,bx+17,by+14,'#2b211d',1);
    ctx.globalAlpha=.10+.08*pulse;ctx.fillStyle='#e6c56f';ctx.beginPath();ctx.ellipse(bx+10,by+9,18,10,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    if(frame%30<7){ctx.globalAlpha=.55+.35*pulse;px(ctx,bx+20,by-1,'#fff0a0',2);px(ctx,bx+17,by+1,'#e6c56f',1);ctx.globalAlpha=1;}
  }else{
    rect(ctx,bx,by+10,20,7,'#3e281f');rect(ctx,bx+2,by+11,16,5,'#885630');
    rect(ctx,bx,by+9,20,2,'#667374');rect(ctx,bx+2,by+15,16,2,'#30393c');
    // Tapa abierta retrasada: deja claro que el cofre ya fue usado.
    rect(ctx,bx-1,by+1,22,5,'#30231e');rect(ctx,bx+1,by+2,18,2,'#765039');rect(ctx,bx,by+5,20,2,'#687676');
    px(ctx,bx+2,by+5,'#c0c9c3',2);px(ctx,bx+16,by+5,'#c0c9c3',2);
    ctx.globalAlpha=.22+.14*pulse;ctx.fillStyle='#e6c56f';ctx.beginPath();ctx.ellipse(bx+10,by+11,13,6,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    rect(ctx,bx+3,by+11,14,3,'#d2af4d');rect(ctx,bx+5,by+11,10,1,'#fff0a5');
    if(frame%18<8){px(ctx,bx+5,by+5,'#fff4c7',1);px(ctx,bx+15,by+3,'#e6c56f',1);}
  }
  ctx.restore();
}

/**
 * Puerta de banco pixel-art.
 * style: 'silver' (normal) | 'gold' (sala de objeto) | 'boss'
 * openAmount: 0 = cerrada del todo, 1 = abierta (hojas retiradas)
 */
export type DoorStyle = 'silver' | 'gold' | 'green' | 'orange' | 'boss' | 'purple';

export function drawDoor(
  ctx: Ctx, tileX: number, tileY: number, dir: 'N' | 'S' | 'E' | 'W',
  style: DoorStyle, locked: boolean, openAmount: number, frame: number,
) {
  const bx = Math.floor(tileX);
  const by = Math.floor(tileY);
  const T = TILE_SIZE;
  const horizontal = dir === 'N' || dir === 'S';

  let pal = { frame: '#3a4048', metal: '#b9c2cc', light: '#e6ecf2', dark: '#6c7684', bolt: '#dfe6ee' };
  if (style === 'gold') {
    pal = { frame: '#7a5a10', metal: '#f4d03f', light: '#fff3b0', dark: '#b8860b', bolt: '#fff8dc' };
  } else if (style === 'green') {
    pal = { frame: '#144528', metal: '#2ecc71', light: '#a3f0c2', dark: '#1b8a47', bolt: '#d4fae3' };
  } else if (style === 'orange') {
    pal = { frame: '#5e320d', metal: '#f39c12', light: '#ffd591', dark: '#b86c07', bolt: '#ffeed1' };
  } else if (style === 'boss') {
    pal = { frame: '#3a1414', metal: '#8e2323', light: '#e66060', dark: '#4a0f0f', bolt: '#ff9999' };
  } else if (style === 'purple') {
    pal = { frame: '#3a1a52', metal: '#9b59b6', light: '#e0bbf0', dark: '#693280', bolt: '#f5e8fc' };
  }

  ctx.save();

  // Hueco oscuro del marco
  rect(ctx, bx, by, T, T, '#07070f');

  // Marco de acero
  rect(ctx, bx, by, T, T, pal.frame);
  rect(ctx, bx + 3, by + 3, T - 6, T - 6, '#07070f');

  // Remaches en el marco
  for (let i = 0; i < 4; i++) {
    const p = 4 + i * 8;
    if (horizontal) {
      px(ctx, bx + p, by + 1, pal.bolt, 2);
      px(ctx, bx + p, by + T - 3, pal.bolt, 2);
    } else {
      px(ctx, bx + 1, by + p, pal.bolt, 2);
      px(ctx, bx + T - 3, by + p, pal.bolt, 2);
    }
  }

  // Hojas de la puerta (se retiran al abrirse)
  const slide = Math.round(openAmount * (T / 2 - 2));
  const leaf = (lx: number, ly: number, lw: number, lh: number) => {
    if (lw <= 0 || lh <= 0) return;
    rect(ctx, lx, ly, lw, lh, pal.metal);
    rect(ctx, lx, ly, lw, 1, pal.light);
    rect(ctx, lx, ly + lh - 1, lw, 1, pal.dark);
    // Estrías industriales
    if (horizontal) {
      for (let i = 2; i < lw - 1; i += 4) rect(ctx, lx + i, ly + 1, 1, lh - 2, pal.dark);
    } else {
      for (let i = 2; i < lh - 1; i += 4) rect(ctx, lx + 1, ly + i, lw - 2, 1, pal.dark);
    }
  };

  if (horizontal) {
    const half = T / 2 - 2;
    leaf(bx + 3, by + 4, half - slide, T - 8);
    leaf(bx + T - 3 - (half - slide), by + 4, half - slide, T - 8);
  } else {
    const half = T / 2 - 2;
    leaf(bx + 4, by + 3, T - 8, half - slide);
    leaf(bx + 4, by + T - 3 - (half - slide), T - 8, half - slide);
  }

  // Grabados y detalles por tipo de puerta
  if (openAmount < 0.5) {
    const cxp = bx + T / 2;
    const cyp = by + T / 2;
    if (style === 'gold') {
      // Hogaza de pan dorada
      rect(ctx, cxp - 4, cyp - 3, 8, 5, '#b8860b');
      rect(ctx, cxp - 3, cyp - 4, 6, 2, '#e8c99b');
      rect(ctx, cxp - 3, cyp - 1, 6, 2, '#f4d03f');
    } else if (style === 'green') {
      // Símbolo de moneda / tienda
      rect(ctx, cxp - 3, cyp - 4, 6, 8, '#1b8a47');
      rect(ctx, cxp - 2, cyp - 3, 4, 6, '#2ecc71');
      px(ctx, cxp - 1, cyp - 1, '#fff', 2);
    } else if (style === 'orange') {
      // Franjas de peligro para minijefe
      for (let i = -3; i <= 3; i += 2) {
        rect(ctx, cxp + i * 2, cyp - 3, 2, 6, '#e67e22');
      }
    } else if (style === 'boss') {
      // Bóveda pesada con calavera / ganso de seguridad
      rect(ctx, cxp - 5, cyp - 5, 10, 10, '#3a0f0f');
      rect(ctx, cxp - 4, cyp - 4, 8, 8, '#c0392b');
      px(ctx, cxp - 2, cyp - 2, '#000', 2);
      px(ctx, cxp + 1, cyp - 2, '#000', 2);
    } else if (style === 'purple') {
      // Gema mística
      rect(ctx, cxp - 3, cyp - 3, 6, 6, '#693280');
      rect(ctx, cxp - 2, cyp - 2, 4, 4, '#e0bbf0');
    }
  }

  // Luz de estado (rojo bloqueada / verde abierta)
  const pulse = locked
    ? 0.55 + Math.sin(frame * 0.18) * 0.45
    : 0.5 + Math.sin(frame * 0.08) * 0.3;
  const lightCol = locked ? '#ff3b30' : '#39d353';
  ctx.globalAlpha = pulse;
  if (horizontal) {
    rect(ctx, bx + T / 2 - 2, dir === 'N' ? by + T - 4 : by + 1, 4, 3, lightCol);
  } else {
    rect(ctx, dir === 'W' ? bx + T - 4 : bx + 1, by + T / 2 - 2, 3, 4, lightCol);
  }
  // Halo
  ctx.globalAlpha = pulse * 0.25;
  ctx.fillStyle = lightCol;
  ctx.beginPath();
  ctx.arc(bx + T / 2, by + T / 2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Umbral y mecanismo: cada puerta se siente como parte de la bóveda, no como un tile decorativo.
  ctx.globalAlpha=.55;
  if(horizontal){
    rect(ctx,bx+5,by+(dir==='N'?T-6:4),T-10,2,pal.dark);
    for(const ox of [7,T-9])px(ctx,bx+ox,by+(dir==='N'?T-5:5),pal.bolt,1);
  }else{
    rect(ctx,bx+(dir==='W'?T-6:4),by+5,2,T-10,pal.dark);
    for(const oy of [7,T-9])px(ctx,bx+(dir==='W'?T-5:5),by+oy,pal.bolt,1);
  }
  ctx.globalAlpha=1;
  if(locked&&openAmount<.2){
    const cxp=bx+T/2,cyp=by+T/2;
    ctx.fillStyle='#1a1112';ctx.fillRect(cxp-5,cyp-5,10,10);
    ctx.strokeStyle=pal.light;ctx.lineWidth=1;ctx.strokeRect(cxp-4.5,cyp-4.5,9,9);
    ctx.fillStyle=lightCol;ctx.globalAlpha=.75+.2*Math.sin(frame*.18);ctx.fillRect(cxp-1,cyp-2,3,4);ctx.globalAlpha=1;
  }

  // Partículas doradas alrededor de la puerta de objeto
  if (style === 'gold') {
    for (let i = 0; i < 3; i++) {
      const t = (frame * 0.02 + i * 0.33) % 1;
      const px2 = bx + T / 2 + Math.sin((frame * 0.05) + i * 2) * 9;
      const py2 = by + T - t * T;
      ctx.globalAlpha = (1 - t) * 0.8;
      rect(ctx, px2, py2, 2, 2, '#fff3b0');
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawPropDock(
  ctx:Ctx,bx:number,by:number,family:number,tier:number,accent:string,frame:number,
){
  const pulse=.5+.5*Math.sin(frame*.06+family*.7+tier);
  const round=[1,3,16,17].includes(family);
  const mobile=[11,15].includes(family);
  const tall=[5,8,12,19].includes(family);
  const consoleLike=[0,6,10,14,18].includes(family);

  ctx.save();
  ctx.globalAlpha=.34;ctx.fillStyle='#020609';
  ctx.beginPath();
  ctx.ellipse(bx+16,by+29,round?15:mobile?14:tall?13:16,round?4.4:3.8,0,0,Math.PI*2);
  ctx.fill();

  // Base específica por familia. El prop ya no comparte el mismo pedestal.
  if(round){
    ctx.fillStyle='#10171a';ctx.beginPath();ctx.ellipse(bx+16,by+27,14,4.8,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=accent;ctx.globalAlpha=.30+.12*pulse;ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(bx+16,by+27,11.5,2.8,0,0,Math.PI*2);ctx.stroke();
  }else if(mobile){
    rect(ctx,bx+5,by+25,22,3,'#141b1e');
    ctx.fillStyle='#080d10';ctx.beginPath();ctx.arc(bx+9,by+29,2.5,0,Math.PI*2);ctx.arc(bx+23,by+29,2.5,0,Math.PI*2);ctx.fill();
  }else if(tall){
    rect(ctx,bx+6,by+26,20,4,'#10171a');rect(ctx,bx+8,by+26,16,1,'#3c4c52');
    ctx.globalAlpha=.38;rect(ctx,bx+13,by+28,6,1,accent);
  }else if(consoleLike){
    rect(ctx,bx+2,by+25,28,5,'#0e1518');rect(ctx,bx+5,by+25,22,2,'#3b4b51');
    ctx.globalAlpha=.44;rect(ctx,bx+7,by+27,18,1,accent);
  }else{
    rect(ctx,bx+4,by+25,24,5,'#10171a');rect(ctx,bx+6,by+25,20,2,'#35444a');
    ctx.globalAlpha=.36;rect(ctx,bx+10,by+27,12,1,accent);
  }

  // Cableado sólo en maquinaria; cambia lado por familia para romper repetición.
  if([0,6,7,10,14,18,19].includes(family)){
    ctx.globalAlpha=.30;ctx.strokeStyle=tier===1?'#50c4e2':accent;ctx.lineWidth=1;
    const dir=family%2?1:-1;
    ctx.beginPath();ctx.moveTo(bx+16,by+29);ctx.lineTo(bx+16+dir*8,by+31);ctx.lineTo(bx+16+dir*12,by+31);ctx.stroke();
    ctx.globalAlpha=.62+.25*pulse;ctx.fillStyle=tier===1?'#60daf3':accent;ctx.fillRect(bx+(dir>0?27:3),by+27,2,1);
  }
  ctx.restore();
}

function drawTierPropAttachment(
  ctx:Ctx,bx:number,by:number,family:number,tier:number,accent:string,light:string,detail:string,frame:number,
){
  const pulse=.5+.5*Math.sin(frame*.07+tier*1.7+family*.3);
  ctx.save();
  if(tier===0){
    // Piso 1: utilitario, números/etiquetas y piezas expuestas.
    ctx.globalAlpha=.44;rect(ctx,bx+4,by+7,7,2,'#6d7777');rect(ctx,bx+5,by+8,3,1,'#b29a58');
  }else if(tier===1){
    // Seguridad: cian, sensores y balizas.
    ctx.globalAlpha=.38;rect(ctx,bx+2,by+11,2,11,'#2b6475');rect(ctx,bx+28,by+11,2,11,'#2b6475');
    ctx.globalAlpha=.62+.25*pulse;px(ctx,bx+3,by+9,'#5ad6f2',2);px(ctx,bx+27,by+9,'#5ad6f2',2);
  }else if(tier===2){
    // Archivo/custodia: bronce y abrazaderas robustas.
    ctx.globalAlpha=.50;rect(ctx,bx+3,by+6,8,2,accent);rect(ctx,bx+21,by+6,8,2,accent);
    rect(ctx,bx+5,by+24,4,2,detail);rect(ctx,bx+23,by+24,4,2,detail);
  }else if(tier===3){
    // Ejecutivo: remates más amplios y acabado de lujo.
    ctx.globalAlpha=.42;rect(ctx,bx+2,by+8,3,16,accent);rect(ctx,bx+27,by+8,3,16,accent);
    ctx.globalAlpha=.38;rect(ctx,bx+8,by+5,16,1,light);
  }else if(tier===4){
    // Alta seguridad: blindaje lateral y warning lights.
    ctx.globalAlpha=.72;rect(ctx,bx+1,by+10,4,15,'#1b252a');rect(ctx,bx+27,by+10,4,15,'#1b252a');
    rect(ctx,bx+2,by+12,2,9,accent);rect(ctx,bx+28,by+12,2,9,accent);
    ctx.globalAlpha=.55+.30*pulse;px(ctx,bx+2,by+8,'#ef655b',2);px(ctx,bx+28,by+8,'#ef655b',2);
  }else{
    // Cámara principal: marco dorado parcial y custodia soberana.
    ctx.globalAlpha=.72;ctx.strokeStyle='#d6b04a';ctx.lineWidth=1;
    ctx.beginPath();
    ctx.moveTo(bx+2,by+13);ctx.lineTo(bx+2,by+6);ctx.lineTo(bx+10,by+6);
    ctx.moveTo(bx+22,by+6);ctx.lineTo(bx+30,by+6);ctx.lineTo(bx+30,by+13);
    ctx.moveTo(bx+2,by+22);ctx.lineTo(bx+2,by+28);ctx.lineTo(bx+10,by+28);
    ctx.moveTo(bx+22,by+28);ctx.lineTo(bx+30,by+28);ctx.lineTo(bx+30,by+22);
    ctx.stroke();
    ctx.globalAlpha=.55+.25*pulse;px(ctx,bx+16,by+5,'#f3d36d',2);
  }
  ctx.restore();
}

function drawLuxuryPropOverride(
  ctx:Ctx,bx:number,by:number,tier:number,family:number,frame:number,accent:string,dark:string,mid:string,light:string,
){
  const pulse=.5+.5*Math.sin(frame*.06+tier*1.9+family);
  const gold=tier>=5?'#f4cf55':'#dfb741';
  const diamond='#aeeeff';
  const money='#6d9b63';

  // Piso 1: una fuente baja en el lobby para que la entrada se sienta institucional.
  if(tier===0&&family===17){
    ctx.fillStyle='rgba(0,0,0,.20)';ctx.beginPath();ctx.ellipse(bx+16,by+27,14,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#89847b';ctx.beginPath();ctx.ellipse(bx+16,by+23,13,5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#b9b4aa';ctx.beginPath();ctx.ellipse(bx+16,by+21,10,3,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#7cc9d8';ctx.globalAlpha=.55+.12*pulse;ctx.beginPath();ctx.ellipse(bx+16,by+21,8,2,0,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.62;rect(ctx,bx+15,by+9,2,11,'#9adce6');ctx.fillStyle='#9adce6';ctx.beginPath();ctx.arc(bx+16,by+9,2.5,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=1;return true;
  }

  // Piso 4: arte y hospitality comienzan a dominar sobre lo puramente técnico.
  if(tier===3&&family===2){ // pedestal de arte / escultura pequeña
    rect(ctx,bx+8,by+20,16,9,'#463a31');rect(ctx,bx+10,by+18,12,3,'#c59b58');
    ctx.fillStyle='#d8d0c2';ctx.beginPath();ctx.ellipse(bx+16,by+12,6,8,-.15,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#6b5a4d';ctx.beginPath();ctx.ellipse(bx+15,by+10,2,4,.35,0,Math.PI*2);ctx.fill();
    rect(ctx,bx+14,by+17,4,3,'#a98b62');return true;
  }
  if(tier===3&&family===17){ // fuente interior de alta dirección
    ctx.fillStyle='rgba(0,0,0,.30)';ctx.beginPath();ctx.ellipse(bx+16,by+27,15,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#8f887f';ctx.beginPath();ctx.ellipse(bx+16,by+22,14,6,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#b5ada0';ctx.beginPath();ctx.ellipse(bx+16,by+20,11,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#78c7d7';ctx.globalAlpha=.55+.15*pulse;ctx.beginPath();ctx.ellipse(bx+16,by+20,9,2.5,0,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.75;rect(ctx,bx+15,by+7,2,12,'#8ed9e7');
    ctx.fillStyle='#8ed9e7';ctx.beginPath();ctx.arc(bx+16,by+8,3,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;return true;
  }

  // Piso 5: dinero, oro y arte de colección.
  if(tier===4&&family===2){ // pintura con marco de oro sobre caballete
    rect(ctx,bx+5,by+3,22,18,'#6f531f');rect(ctx,bx+6,by+4,20,16,gold);rect(ctx,bx+8,by+6,16,12,'#263547');
    rect(ctx,bx+8,by+13,16,5,'#7c5532');ctx.globalAlpha=.75;rect(ctx,bx+11,by+8,8,1,'#e1c693');ctx.globalAlpha=1;
    rect(ctx,bx+14,by+21,4,7,'#6a5537');rect(ctx,bx+8,by+28,16,2,'#463a2b');return true;
  }
  if(tier===4&&family===3){ // fajos de dinero
    for(let i=0;i<4;i++){
      const ox=6+(i%2)*10,oy=18-Math.floor(i/2)*7;
      rect(ctx,bx+ox,by+oy,13,6,'#50734c');rect(ctx,bx+ox+1,by+oy+1,11,4,money);rect(ctx,bx+ox+5,by+oy,3,6,'#d2bd75');
    }
    return true;
  }
  if(tier===4&&family===8){ // pila grande de efectivo, asimétrica
    for(let row=0;row<3;row++)for(let col=0;col<3-row;col++){
      const ox=4+col*8+row*3,oy=24-row*6;
      rect(ctx,bx+ox,by+oy,12,5,'#496b47');rect(ctx,bx+ox+1,by+oy+1,10,3,'#79a06d');rect(ctx,bx+ox+5,by+oy,2,5,'#d6bf75');
    }
    return true;
  }
  if(tier===4&&family===9){ // lingotes de oro
    for(const [ox,oy,w] of [[4,22,13],[15,22,13],[9,16,14],[13,10,10]] as const){
      rect(ctx,bx+ox,by+oy,w,6,'#9a7319');rect(ctx,bx+ox+1,by+oy+1,w-2,4,gold);rect(ctx,bx+ox+3,by+oy+1,Math.max(2,w-7),1,'#ffe17a');
    }
    return true;
  }
  if(tier===4&&family===13){ // estatua de oro tamaño grande
    rect(ctx,bx+7,by+25,18,5,'#6c5423');rect(ctx,bx+9,by+23,14,3,gold);
    ctx.fillStyle='#c99f2f';ctx.beginPath();ctx.ellipse(bx+16,by+11,6,8,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=gold;ctx.beginPath();ctx.arc(bx+16,by+5,4,0,Math.PI*2);ctx.fill();
    rect(ctx,bx+12,by+15,3,9,gold);rect(ctx,bx+18,by+15,3,9,gold);
    ctx.globalAlpha=.65;rect(ctx,bx+13,by+7,2,8,'#ffe789');ctx.globalAlpha=1;return true;
  }
  if(tier===4&&family===16){ // escultura abstracta de oro
    rect(ctx,bx+8,by+25,16,5,'#39352d');
    ctx.strokeStyle=gold;ctx.lineWidth=4;ctx.beginPath();ctx.arc(bx+16,by+14,8,Math.PI*.15,Math.PI*1.65);ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='#ffe17a';ctx.beginPath();ctx.arc(bx+16,by+14,5,Math.PI*.7,Math.PI*2);ctx.stroke();return true;
  }
  if(tier===4&&family===17){ // fuente dorada
    ctx.fillStyle='#5f4b25';ctx.beginPath();ctx.ellipse(bx+16,by+27,15,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=gold;ctx.beginPath();ctx.ellipse(bx+16,by+22,14,6,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#82cfe2';ctx.globalAlpha=.70;ctx.beginPath();ctx.ellipse(bx+16,by+21,10,3,0,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.65+.2*pulse;rect(ctx,bx+15,by+6,2,14,'#9de8f4');
    ctx.fillStyle='#a9eef8';ctx.beginPath();ctx.arc(bx+16,by+7,3,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;return true;
  }

  // Piso 6: diamante + oro, objetos de escala y brillo extremos.
  if(tier===5&&family===2){ // obra maestra con marco joya
    rect(ctx,bx+3,by+2,26,20,'#7a5c19');rect(ctx,bx+4,by+3,24,18,gold);rect(ctx,bx+7,by+6,18,12,'#252f43');
    rect(ctx,bx+7,by+13,18,5,'#67452d');ctx.fillStyle='#d8c6a3';ctx.beginPath();ctx.ellipse(bx+17,by+10,4,5,0,0,Math.PI*2);ctx.fill();
    for(const [ox,oy] of [[4,3],[26,3],[4,19],[26,19]] as const){ctx.globalAlpha=.75+.2*pulse;rect(ctx,bx+ox,by+oy,2,2,diamond);}ctx.globalAlpha=1;
    rect(ctx,bx+14,by+22,4,6,gold);return true;
  }
  if(tier===5&&(family===3||family===8)){ // pilas de diamantes, dos escalas
    const count=family===8?11:7;
    ctx.fillStyle='rgba(90,190,220,.16)';ctx.beginPath();ctx.ellipse(bx+16,by+26,family===8?14:11,4,0,0,Math.PI*2);ctx.fill();
    for(let i=0;i<count;i++){
      const ox=5+((i*7)%22),oy=23-((i*5)%13);
      ctx.fillStyle=i%3===0?'#e9fdff':diamond;ctx.globalAlpha=.72+.2*Math.sin(frame*.08+i);
      ctx.beginPath();ctx.moveTo(bx+ox,by+oy-4);ctx.lineTo(bx+ox+4,by+oy);ctx.lineTo(bx+ox,by+oy+4);ctx.lineTo(bx+ox-4,by+oy);ctx.closePath();ctx.fill();
      ctx.globalAlpha=.7;rect(ctx,bx+ox-1,by+oy-3,1,4,'#ffffff');
    }
    ctx.globalAlpha=1;return true;
  }
  if(tier===5&&family===9){ // estuches de diamante apilados
    for(const [ox,oy] of [[4,20],[15,20],[9,13]] as const){
      rect(ctx,bx+ox,by+oy,13,8,'#2e2528');rect(ctx,bx+ox+1,by+oy+1,11,6,'#5c3040');
      ctx.fillStyle=diamond;ctx.beginPath();ctx.moveTo(bx+ox+6,by+oy+1);ctx.lineTo(bx+ox+9,by+oy+4);ctx.lineTo(bx+ox+6,by+oy+7);ctx.lineTo(bx+ox+3,by+oy+4);ctx.closePath();ctx.fill();
    }
    return true;
  }
  if(tier===5&&family===13){ // estatua monumental de oro
    rect(ctx,bx+4,by+26,24,5,'#5e4719');rect(ctx,bx+7,by+23,18,4,gold);
    ctx.fillStyle='#d9ad31';ctx.beginPath();ctx.ellipse(bx+16,by+11,7,9,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=gold;ctx.beginPath();ctx.arc(bx+16,by+3,5,0,Math.PI*2);ctx.fill();
    rect(ctx,bx+10,by+13,4,11,gold);rect(ctx,bx+19,by+13,4,11,gold);
    ctx.globalAlpha=.76;rect(ctx,bx+12,by+5,2,10,'#ffe98a');rect(ctx,bx+19,by+8,2,7,'#ffe98a');ctx.globalAlpha=1;return true;
  }
  if(tier===5&&family===16){ // escultura de cristal/diamante
    rect(ctx,bx+7,by+25,18,5,'#564822');
    ctx.fillStyle=diamond;ctx.globalAlpha=.84+.12*pulse;ctx.beginPath();
    ctx.moveTo(bx+16,by+1);ctx.lineTo(bx+26,by+15);ctx.lineTo(bx+20,by+25);ctx.lineTo(bx+11,by+23);ctx.lineTo(bx+6,by+13);ctx.closePath();ctx.fill();
    ctx.globalAlpha=.66;ctx.strokeStyle='#ffffff';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(bx+16,by+2);ctx.lineTo(bx+15,by+23);ctx.moveTo(bx+7,by+13);ctx.lineTo(bx+25,by+15);ctx.stroke();ctx.globalAlpha=1;return true;
  }
  if(tier===5&&family===17){ // fuente de diamante
    ctx.fillStyle='#6c5520';ctx.beginPath();ctx.ellipse(bx+16,by+27,15,4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=gold;ctx.beginPath();ctx.ellipse(bx+16,by+22,14,6,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#7ad9f2';ctx.globalAlpha=.78;ctx.beginPath();ctx.ellipse(bx+16,by+21,11,3,0,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.70+.2*pulse;rect(ctx,bx+15,by+5,2,15,'#b8f5ff');
    ctx.fillStyle=diamond;ctx.beginPath();ctx.moveTo(bx+16,by+2);ctx.lineTo(bx+21,by+7);ctx.lineTo(bx+16,by+12);ctx.lineTo(bx+11,by+7);ctx.closePath();ctx.fill();
    ctx.globalAlpha=1;return true;
  }
  if(tier===5&&family===18){ // muro/galería coronada
    rect(ctx,bx+1,by+8,30,20,'#11141a');rect(ctx,bx+3,by+10,26,16,'#2c2d32');
    rect(ctx,bx+5,by+12,8,10,gold);rect(ctx,bx+6,by+13,6,8,'#3b2945');
    rect(ctx,bx+19,by+12,8,10,gold);rect(ctx,bx+20,by+13,6,8,'#243c49');
    ctx.globalAlpha=.85;rect(ctx,bx+15,by+11,2,12,diamond);ctx.globalAlpha=1;return true;
  }
  return false;
}

/** Obstáculos sólidos del banco */
export function drawObstacle(ctx: Ctx, x: number, y: number, kind: number, frame: number, integrity = 1, variante = 0) {
  if(drawKawaiiObstacle(ctx,x,y,kind,frame,integrity,variante))return;
  const bx=Math.floor(x),by=Math.floor(y),T=TILE_SIZE;
  const tier=Math.max(0,Math.min(5,Math.floor(kind/20))),family=((kind%20)+20)%20;
  // Cada piso tiene un lenguaje material propio: operativo, seguridad, custodia,
  // ejecutivo, bóveda y soberano. No son simples recolores del mismo set.
  const accents=['#9f8555','#a99369','#b38c55','#c99c55','#dfb83f','#f2ca4c'];
  const darks=['#4f4b45','#47413a','#3d342e','#2e2722','#171714','#0d1016'];
  const mids=['#8b857a','#75695d','#69584a','#5c483a','#494331','#303640'];
  const lights=['#d4ccbd','#c7bca9','#c8ad84','#d6b477','#e0c565','#bcefff'];
  const details=['#736c61','#8a7865','#8e7455','#9a7547','#8d742d','#6abbd6'];
  const accent=accents[tier],dark=darks[tier],mid=mids[tier],light=lights[tier],detail=details[tier];
  const basic=tier===0,premium=tier>=3,reinforced=tier>=4,elite=tier===5;
  const pulse=.5+.5*Math.sin(frame*.055+kind*.37);

  ctx.save();
  const luxuryOverride=drawLuxuryPropOverride(ctx,bx,by,tier,family,frame,accent,dark,mid,light);
  if(!luxuryOverride)drawPropDock(ctx,bx,by,family,tier,accent,frame);
  ctx.globalAlpha=1;

  const bolt=(px0:number,py0:number)=>px(ctx,bx+px0,by+py0,light,1);
  const stripe=(yy:number)=>{rect(ctx,bx+5,by+yy,22,2,accent);rect(ctx,bx+7,by+yy,4,2,dark);rect(ctx,bx+17,by+yy,4,2,dark);};
  const feet=()=>{rect(ctx,bx+6,by+27,5,2,'#171d20');rect(ctx,bx+21,by+27,5,2,'#171d20');};

  if(!luxuryOverride) switch(family){
    case 0: { // ATM / terminal: alto, inclinado y con pantalla protagonista
      rect(ctx,bx+5,by+4,22,23,dark);rect(ctx,bx+7,by+5,18,21,mid);
      rect(ctx,bx+8,by+7,16,10,'#071318');rect(ctx,bx+9,by+8,14,8,tier===1?'#0d4154':'#173138');
      ctx.globalAlpha=.82;rect(ctx,bx+10,by+10,9,1,tier===1?'#5bddf7':light);rect(ctx,bx+10,by+13,6,1,accent);ctx.globalAlpha=1;
      rect(ctx,bx+8,by+18,16,2,detail);rect(ctx,bx+10,by+21,12,4,'#111a1e');
      rect(ctx,bx+12,by+22,8,1,light);px(ctx,bx+22,by+19,pulse>.45?'#6ce09c':'#345e48',2);
      break;
    }
    case 1: { // separador: postes altos + cinta visible y bases circulares
      ctx.fillStyle=dark;ctx.beginPath();ctx.ellipse(bx+7,by+27,5,2.5,0,0,Math.PI*2);ctx.ellipse(bx+25,by+27,5,2.5,0,0,Math.PI*2);ctx.fill();
      rect(ctx,bx+6,by+9,3,18,mid);rect(ctx,bx+24,by+9,3,18,mid);
      rect(ctx,bx+5,by+8,5,3,light);rect(ctx,bx+23,by+8,5,3,light);
      rect(ctx,bx+8,by+12,17,3,accent);rect(ctx,bx+9,by+13,15,1,'rgba(255,255,255,.22)');
      break;
    }
    case 2: { // carrusel: silueta hexagonal/rotatoria con bandejas laterales
      rect(ctx,bx+14,by+4,4,23,dark);rect(ctx,bx+15,by+5,2,21,accent);
      for(const yy of [8,14,20]){
        rect(ctx,bx+5,by+yy,22,4,mid);rect(ctx,bx+7,by+yy+1,18,2,detail);
        rect(ctx,bx+3,by+yy+1,4,2,dark);rect(ctx,bx+25,by+yy+1,4,2,dark);
        rect(ctx,bx+9+(yy%3),by+yy+1,6,1,light);
      }
      ctx.fillStyle=accent;ctx.beginPath();ctx.arc(bx+16,by+5,3,0,Math.PI*2);ctx.fill();
      break;
    }
    case 3: { // tote: bolsa/cápsula redondeada con cierre superior
      ctx.fillStyle=dark;ctx.beginPath();ctx.ellipse(bx+16,by+21,12,8,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=mid;ctx.beginPath();ctx.ellipse(bx+16,by+20,10,6,0,0,Math.PI*2);ctx.fill();
      rect(ctx,bx+9,by+17,14,3,accent);rect(ctx,bx+11,by+13,10,5,dark);rect(ctx,bx+13,by+12,6,2,light);
      rect(ctx,bx+13,by+20,6,4,'#172126');px(ctx,bx+21,by+18,light,2);
      break;
    }
    case 4: { // contenedor blindado: ancho, bajo, con esquinas cortadas
      rect(ctx,bx+1,by+11,30,16,dark);rect(ctx,bx+3,by+13,26,12,mid);
      rect(ctx,bx+1,by+14,4,8,detail);rect(ctx,bx+27,by+14,4,8,detail);
      stripe(16);rect(ctx,bx+11,by+19,10,5,'#121a1e');rect(ctx,bx+14,by+20,4,2,light);
      for(const p of [[4,12],[27,12],[4,24],[27,24]])bolt(p[0],p[1]);
      break;
    }
    case 5: { // columna/soporte: gran silueta vertical con travesaños
      rect(ctx,bx+9,by-3,14,34,dark);rect(ctx,bx+11,by-2,10,32,mid);
      rect(ctx,bx+6,by+2,20,5,detail);rect(ctx,bx+7,by+3,18,2,accent);
      rect(ctx,bx+6,by+23,20,5,detail);rect(ctx,bx+8,by+24,16,2,light);
      rect(ctx,bx+14,by,4,28,tier>=4?accent:dark);
      break;
    }
    case 6: { // biométrico: consola alta con pantalla inclinada y lector
      rect(ctx,bx+6,by+7,20,20,dark);rect(ctx,bx+8,by+8,16,18,mid);
      rect(ctx,bx+9,by+9,14,8,'#071419');rect(ctx,bx+10,by+10,12,6,tier===1?'#0f465b':'#18373d');
      ctx.globalAlpha=.84;rect(ctx,bx+11,by+12,8,1,tier===1?'#60dcf3':accent);ctx.globalAlpha=1;
      rect(ctx,bx+11,by+18,10,6,'#10181c');
      for(let yy=19;yy<=22;yy+=3)for(let xx=12;xx<=19;xx+=3)px(ctx,bx+xx,by+yy,(xx+yy)%2?detail:accent,1);
      ctx.globalAlpha=.65+.25*pulse;px(ctx,bx+24,by+11,tier===1?'#5bdbf4':'#76dc9b',2);ctx.globalAlpha=1;
      break;
    }
    case 7: { // alarma: cuerpo compacto + antenas/beacon sobresaliente
      rect(ctx,bx+8,by+15,17,12,dark);rect(ctx,bx+10,by+17,13,8,mid);
      ctx.fillStyle=tier===1?'#df514b':accent;ctx.globalAlpha=.58+.35*pulse;ctx.beginPath();ctx.arc(bx+16,by+13,4,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      ctx.strokeStyle=light;ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(bx+11,by+15);ctx.lineTo(bx+6,by+8);ctx.moveTo(bx+21,by+15);ctx.lineTo(bx+26,by+8);ctx.stroke();
      px(ctx,bx+5,by+7,light,2);px(ctx,bx+25,by+7,light,2);
      break;
    }
    case 8: { // cajonera: torre asimétrica alta y claramente archivística
      rect(ctx,bx+5,by+1,22,27,dark);rect(ctx,bx+7,by+3,18,24,mid);
      for(let yy=5;yy<=21;yy+=6){
        rect(ctx,bx+8,by+yy,16,5,detail);rect(ctx,bx+9,by+yy+1,14,1,light);rect(ctx,bx+18,by+yy+2,4,2,accent);
      }
      rect(ctx,bx+3,by+6,3,16,dark);rect(ctx,bx+26,by+10,3,12,dark);
      break;
    }
    case 9: { // hardcase: maletín bajo con asa grande y cierres
      rect(ctx,bx+4,by+16,24,12,dark);rect(ctx,bx+6,by+18,20,8,mid);
      ctx.strokeStyle=light;ctx.lineWidth=2;ctx.strokeRect(bx+12,by+11,8,6);
      rect(ctx,bx+7,by+19,4,2,accent);rect(ctx,bx+21,by+19,4,2,accent);
      rect(ctx,bx+13,by+21,6,3,'#172126');
      break;
    }
    case 10: { // contadora: cuerpo inclinado + bandeja de billetes sobresaliente
      rect(ctx,bx+4,by+17,24,11,dark);rect(ctx,bx+6,by+15,20,11,mid);
      rect(ctx,bx+8,by+17,10,6,'#101c20');rect(ctx,bx+19,by+17,5,3,accent);
      for(let n=0;n<4;n++)rect(ctx,bx+5+n*5,by+11-(n%2),6,4,'#6f9169');
      rect(ctx,bx+7,by+24,18,2,detail);
      break;
    }
    case 11: { // carro archivo: ruedas y asa alta, silueta móvil
      rect(ctx,bx+5,by+12,20,13,dark);rect(ctx,bx+7,by+13,16,11,mid);
      rect(ctx,bx+9,by+15,12,2,light);rect(ctx,bx+9,by+19,12,4,'#263238');
      rect(ctx,bx+25,by+5,3,19,accent);rect(ctx,bx+26,by+4,5,2,light);
      ctx.fillStyle='#080d10';ctx.beginPath();ctx.arc(bx+9,by+28,3,0,Math.PI*2);ctx.arc(bx+23,by+28,3,0,Math.PI*2);ctx.fill();
      break;
    }
    case 12: { // locker: módulo alto doble puerta
      rect(ctx,bx+3,by,26,29,dark);rect(ctx,bx+5,by+2,22,25,mid);
      rect(ctx,bx+15,by+3,2,23,dark);
      for(const xx of [7,18]){
        for(let yy=5;yy<=20;yy+=6){rect(ctx,bx+xx,by+yy,7,4,detail);rect(ctx,bx+xx+1,by+yy+1,5,1,light);}
        px(ctx,bx+xx+5,by+23,accent,1);
      }
      break;
    }
    case 13: { // jaula valores: barras altas + lingotes claramente visibles
      rect(ctx,bx+2,by+6,28,22,dark);
      for(let xx=4;xx<=28;xx+=5)rect(ctx,bx+xx,by+7,2,20,mid);
      for(let yy=8;yy<=25;yy+=6)rect(ctx,bx+3,by+yy,26,2,mid);
      rect(ctx,bx+8,by+18,16,7,'#705d34');rect(ctx,bx+10,by+16,12,3,'#d1ad54');rect(ctx,bx+12,by+15,8,2,'#f2d177');
      break;
    }
    case 14: { // impresora: bandejas apiladas + papel sobresaliente
      rect(ctx,bx+4,by+12,24,16,dark);rect(ctx,bx+6,by+14,20,12,mid);
      rect(ctx,bx+8,by+6,16,9,detail);rect(ctx,bx+10,by+8,12,5,'#151f23');
      rect(ctx,bx+10,by+3,12,5,'#d8d8cf');rect(ctx,bx+11,by+4,10,1,'#8f9b98');
      rect(ctx,bx+9,by+19,14,4,'#172126');ctx.globalAlpha=.7;px(ctx,bx+24,by+16,accent,2);ctx.globalAlpha=1;
      break;
    }
    case 15: { // silla: respaldo alto, brazos, cinco apoyos
      rect(ctx,bx+11,by+7,10,13,mid);rect(ctx,bx+12,by+8,8,11,detail);rect(ctx,bx+13,by+9,6,1,light);
      rect(ctx,bx+9,by+19,14,6,dark);rect(ctx,bx+7,by+18,3,7,mid);rect(ctx,bx+22,by+18,3,7,mid);
      rect(ctx,bx+15,by+24,2,4,mid);
      ctx.strokeStyle=dark;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(bx+16,by+27);ctx.lineTo(bx+7,by+30);ctx.moveTo(bx+16,by+27);ctx.lineTo(bx+25,by+30);ctx.stroke();
      px(ctx,bx+5,by+29,light,2);px(ctx,bx+25,by+29,light,2);
      break;
    }
    case 16: { // jardinera: maceta ancha y follaje sobresale bastante
      rect(ctx,bx+6,by+20,20,9,dark);rect(ctx,bx+8,by+21,16,6,mid);rect(ctx,bx+9,by+21,14,1,accent);
      const leaf=tier>=4?'#548d59':tier===1?'#45856f':'#659861';
      const leaf2=tier>=4?'#7ebd78':'#82b674';
      for(const [ox,oy,rx,ry,rot] of [[0,-5,5,10,.05],[-7,-1,4,9,-.55],[7,-1,4,9,.55],[-5,-8,4,9,-.25],[5,-9,4,10,.28],[0,-12,4,9,0]] as const){
        ctx.fillStyle=(ox+oy)%2?leaf:leaf2;ctx.beginPath();ctx.ellipse(bx+16+ox,by+18+oy,rx,ry,rot,0,Math.PI*2);ctx.fill();
      }
      break;
    }
    case 17: { // dispensador: depósito grande arriba + cuerpo estrecho
      rect(ctx,bx+9,by+12,14,16,dark);rect(ctx,bx+11,by+14,10,13,mid);
      const water=tier===1?'#61d9f7':'#8fd9e8';
      ctx.fillStyle=water;ctx.globalAlpha=.68+.18*pulse;ctx.beginPath();ctx.ellipse(bx+16,by+4,9,11,0,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.45;ctx.fillStyle='#e9fcff';ctx.beginPath();ctx.ellipse(bx+13,by,2.5,5,-.35,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      rect(ctx,bx+11,by+20,10,3,'#152126');px(ctx,bx+13,by+17,'#69bed2',2);px(ctx,bx+18,by+17,accent,2);
      break;
    }
    case 18: { // vigilancia: escritorio ancho + tres monitores elevados
      rect(ctx,bx+2,by+17,28,11,dark);rect(ctx,bx+4,by+19,24,7,mid);
      for(let i=0;i<3;i++){
        const mx=bx+3+i*9;
        rect(ctx,mx,by+6+(i===1?-2:0),8,10,'#081216');
        rect(ctx,mx+1,by+7+(i===1?-2:0),6,7,tier===1?'#0d455b':'#17343c');
        ctx.globalAlpha=.80;rect(ctx,mx+2,by+9+(i===1?-2:0),4,1,i===1?accent:'#79bbcb');ctx.globalAlpha=1;
        rect(ctx,mx+3,by+16,2,3,detail);
      }
      rect(ctx,bx+9,by+21,14,2,light);ctx.globalAlpha=.6+.25*pulse;px(ctx,bx+27,by+18,tier===1?'#ff6159':accent,2);ctx.globalAlpha=1;
      break;
    }
    case 19: { // servidor: rack muy alto, ventiladores y leds
      rect(ctx,bx+5,by-4,22,34,dark);rect(ctx,bx+7,by-2,18,31,mid);
      rect(ctx,bx+8,by,16,2,light);
      for(let yy=3;yy<=23;yy+=5){
        rect(ctx,bx+9,by+yy,14,4,'#101c21');rect(ctx,bx+10,by+yy+1,9,1,'#2e4046');
        ctx.globalAlpha=.65+.28*Math.sin(frame*.12+yy);px(ctx,bx+10,by+yy+2,tier===1?'#5bd9f3':accent,1);ctx.globalAlpha=1;
        px(ctx,bx+21,by+yy+2,yy%10===3?'#ef6159':detail,1);
      }
      // dos ventiladores hacen que el rack se reconozca incluso sin color
      for(const cy of [9,19]){
        ctx.strokeStyle='#5a676a';ctx.lineWidth=1;ctx.beginPath();ctx.arc(bx+18,by+cy,3,0,Math.PI*2);ctx.stroke();px(ctx,bx+18,by+cy,'#11191c',1);
      }
      break;
    }
    default: { rect(ctx,bx+6,by+18,20,10,dark);break; }
  }

  if(!luxuryOverride)drawTierPropAttachment(ctx,bx,by,family,tier,accent,light,detail,frame);

  // Acabado por nivel, sin envolver todos los props en el mismo rectángulo.
  if(premium&&!luxuryOverride){
    ctx.globalAlpha=.42;rect(ctx,bx+23,by+7,5,2,accent);px(ctx,bx+25,by+10,accent,1);ctx.globalAlpha=1;
  }
  if(reinforced&&!luxuryOverride){
    ctx.globalAlpha=.36;rect(ctx,bx+2,by+24,5,2,accent);rect(ctx,bx+25,by+24,5,2,accent);ctx.globalAlpha=1;
  }
  if(elite){
    ctx.globalAlpha=.65;px(ctx,bx+4,by+8,'#d9b54d',1);px(ctx,bx+27,by+8,'#d9b54d',1);ctx.globalAlpha=1;
  }
  if(basic&&!luxuryOverride){
    ctx.globalAlpha=.24;rect(ctx,bx+5,by+26,6,1,'#6c6551');ctx.globalAlpha=1;
  }

  // Firma visual única por ID: pequeñas diferencias de placa/serial evitan
  // que los 120 props se sientan como seis skins del mismo objeto.
  const sig=(kind*17+family*5)%13;
  ctx.globalAlpha=.58;ctx.fillStyle=accent;
  if(sig%3===0)px(ctx,bx+6+(sig%8),by+8+(sig%5),accent,1);
  if(sig%3===1){rect(ctx,bx+20,by+11+(sig%6),3,1,accent);px(ctx,bx+24,by+11+(sig%6),detail,1);}
  if(sig%3===2){px(ctx,bx+8,by+24,detail,1);px(ctx,bx+10+(sig%7),by+24,accent,1);}
  ctx.globalAlpha=1;

  // Daño persistente del escenario: tres etapas visibles.
  const damage=Math.max(0,Math.min(1,1-integrity));
  if(damage>.18){
    ctx.save();
    ctx.globalAlpha=.32+damage*.48;
    ctx.strokeStyle=damage>.66?'#1b1412':'#263034';
    ctx.lineWidth=damage>.66?1.5:1;
    const crackCount=damage>.72?4:damage>.42?3:2;
    for(let i=0;i<crackCount;i++){
      const sx=bx+7+((kind*11+i*7)%17),sy=by+7+((kind*5+i*9)%12);
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+(i%2?5:-4),sy+5);ctx.lineTo(sx+(i%2?2:-1),sy+10);
      if(damage>.58)ctx.lineTo(sx+(i%2?7:-6),sy+13);ctx.stroke();
    }
    if(damage>.48){ctx.fillStyle='#111719';ctx.globalAlpha=.14+damage*.22;ctx.fillRect(bx+4,by+8,T-8,T-12);}
    if(damage>.75){ctx.globalAlpha=.8;px(ctx,bx+8,by+11,'#111719',2);px(ctx,bx+22,by+19,'#111719',2);px(ctx,bx+14,by+25,'#111719',1);}
    ctx.restore();
  }

  ctx.globalAlpha=.025;ctx.fillStyle='#7f8f93';ctx.fillRect(bx+7,by+5,T-14,1);ctx.globalAlpha=1;
  ctx.restore();
}

// ---------------------------------------------------------------------------
// ENEMIGOS POLICÍA
// ---------------------------------------------------------------------------

const POL_BLUE = '#274966';
const POL_BLUE_L = '#4f7890';
const POL_BLUE_D = '#172a3a';
const POL_GOLD = '#d7b45a';

function policeBadge(ctx:Ctx,x:number,y:number){
  // Escudo pequeño en lugar de cuadrado dorado plano.
  rect(ctx,x+1,y,3,1,'#f2d684');
  rect(ctx,x,y+1,5,2,POL_GOLD);
  rect(ctx,x+1,y+3,3,2,'#b58d34');
  px(ctx,x+2,y+1,'#fff2b1',1);
}
function policeVisor(ctx:Ctx,x:number,y:number,w:number,alert=false){
  rect(ctx,x,y,w,2,alert?'#26313b':'#355064');
  microRect(ctx,x+.5,y+.25,w-1,.5,alert?'rgba(255,100,82,.68)':'rgba(164,221,232,.58)');
}
function enemyFeatherHead(ctx:Ctx,x:number,y:number,w=9,h=7){
  rect(ctx,x+1,y,w-2,h,'#e9e7df');
  rect(ctx,x,y+2,w,h-3,'#e9e7df');
  rect(ctx,x+2,y+1,w-4,1,'#f8f5ec');
  microRect(ctx,x+w-1.4,y+3,.4,2,'#b7b3aa');
  // Microplumas de 1–2 píxeles físicos sobre la nueva rejilla 5x.
  microRect(ctx,x+2.2,y+2.2,.6,.2,'rgba(255,255,255,.62)');
  microRect(ctx,x+4.8,y+1.4,.4,.2,'rgba(255,255,255,.42)');
  microRect(ctx,x+w-3.2,y+h-1.2,.6,.2,'rgba(120,118,112,.34)');
}

/** POLICÍA PATO — patrullero base, ahora con silueta más orgánica y uniforme premium. */
export function drawPoliciaPato(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean, dirX: number) {
  if(drawKawaiiEnemy(ctx,'policia_pato',x,y,16,frame,hurt,dirX))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.18)*.6);
  const faceRight=dirX>=0;
  const feather='#ece9df',featherHi='#fbf8ef',featherLo='#c7c5bd';
  const outline='#111922',navy='#243e55',navyHi='#456a82',navyLo='#162837';
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+8,by+20,10,.34);

  // Pies / postura.
  hdRect(ctx,bx,by,7,35,10,4,'#9b4c1d');hdRect(ctx,bx,by,8,34,9,4,'#e47b27');
  hdRect(ctx,bx,by,21,35,10,4,'#9b4c1d');hdRect(ctx,bx,by,21,34,9,4,'#e47b27');
  hdRect(ctx,bx,by,10,34,5,1,'#ffb65d');hdRect(ctx,bx,by,22,34,5,1,'#ffb65d');

  // Contorno plumoso del cuerpo, tamaño comparable al protagonista.
  hdRect(ctx,bx,by,6,8+bob,26,4,outline);
  hdRect(ctx,bx,by,2,11+bob,34,15,outline);
  hdRect(ctx,bx,by,0,20+bob,38,10,outline);
  hdRect(ctx,bx,by,3,29+bob,32,6,outline);
  for(const [tx,ty] of [[-2,18],[0,26],[35,17],[36,25],[5,31],[29,31]])hdRect(ctx,bx,by,tx,ty+bob,5,4,outline);

  // Plumaje visible sobre uniforme.
  hdRect(ctx,bx,by,7,9+bob,24,6,feather);
  hdRect(ctx,bx,by,4,13+bob,30,8,feather);
  hdRect(ctx,bx,by,3,19+bob,32,5,feather);
  hdRect(ctx,bx,by,6,11+bob,10,3,featherHi);
  hdRect(ctx,bx,by,28,14+bob,5,8,featherLo);

  // Uniforme con paneles y costuras finas.
  hdRect(ctx,bx,by,3,21+bob,32,11,navyLo);
  hdRect(ctx,bx,by,5,20+bob,28,10,navy);
  hdRect(ctx,bx,by,7,21+bob,8,8,navyHi);
  hdRect(ctx,bx,by,22,21+bob,8,8,POL_BLUE_D);
  hdRect(ctx,bx,by,16,21+bob,5,9,'#111b25');
  hdRect(ctx,bx,by,5,29+bob,28,2,'#0f1c26');
  hdRect(ctx,bx,by,6,22+bob,2,7,'#6f91a2');
  hdRect(ctx,bx,by,29,22+bob,2,6,'#0a131b');
  policeBadge(ctx,bx+7,by+12+bob);
  hdPx(ctx,bx,by,18,23+bob,POL_GOLD,2);

  // Alas/mangas.
  hdRect(ctx,bx,by,-1,22+bob,7,8,'#314a5c');
  hdRect(ctx,bx,by,31,22+bob,7,8,'#314a5c');
  hdRect(ctx,bx,by,0,23+bob,4,3,'#708896');
  hdRect(ctx,bx,by,33,23+bob,4,3,'#708896');

  // Cabeza de pato guardia, sin bloque grande.
  hdRect(ctx,bx,by,10,-3+bob,18,2,outline);
  hdRect(ctx,bx,by,6,-1+bob,26,4,outline);
  hdRect(ctx,bx,by,4,2+bob,30,9,outline);
  hdRect(ctx,bx,by,7,9+bob,24,4,outline);
  hdRect(ctx,bx,by,10,-1+bob,18,2,feather);
  hdRect(ctx,bx,by,7,1+bob,24,4,feather);
  hdRect(ctx,bx,by,6,4+bob,26,6,feather);
  hdRect(ctx,bx,by,8,9+bob,22,2,featherLo);
  hdRect(ctx,bx,by,8,2+bob,8,2,featherHi);

  // Gorra policial HD.
  hdRect(ctx,bx,by,6,-7+bob,25,3,'#0d1720');
  hdRect(ctx,bx,by,9,-11+bob,19,5,navy);
  hdRect(ctx,bx,by,11,-10+bob,15,2,navyHi);
  hdRect(ctx,bx,by,25,-6+bob,9,2,'#0a1016');
  hdRect(ctx,bx,by,16,-10+bob,5,4,POL_GOLD);
  hdPx(ctx,bx,by,18,-9+bob,'#fff0a1',1);

  // Ojo y pico de perfil.
  const eyeX=faceRight?25:10;
  hdRect(ctx,bx,by,eyeX,4+bob,4,4,'#11161d');
  hdRect(ctx,bx,by,eyeX+(faceRight?0:2),4+bob,2,2,'#f6f7f1');
  hdPx(ctx,bx,by,eyeX+(faceRight?1:2),5+bob,'#9fd5df',1);
  const beakX=faceRight?30:-7;
  hdRect(ctx,bx,by,beakX,8+bob,14,5,'#b95b19');
  hdRect(ctx,bx,by,beakX+(faceRight?1:0),7+bob,13,5,'#ea8728');
  hdRect(ctx,bx,by,beakX+(faceRight?3:1),7+bob,8,1,'#ffbd67');
  hdPx(ctx,bx,by,beakX+(faceRight?5:8),9+bob,'#8c4218',1);

  // SMG más rico en píxeles: receptor, cargador, mira, cañón y reflejos.
  const gx=faceRight?bx+12:bx-9;
  ctx.save();ctx.translate(gx,by+13+bob);
  if(!faceRight){ctx.translate(18,0);ctx.scale(-1,1);}
  microRect(ctx,0,0,13,3,'#111a22');
  microRect(ctx,2,-1,8,3,'#354a58');
  microRect(ctx,5,-2,4,1,'#8ca4ad');
  microRect(ctx,10,-.5,5,2,'#202b34');
  microRect(ctx,14,0,4,1,'#6f8790');
  microRect(ctx,6,2,3,4,'#1a232a');
  microRect(ctx,1,2,4,2,'#4b3428');
  microRect(ctx,3,-1,.5,.5,'#d3e1e3');
  ctx.restore();

  // Microtextura de plumas y tela.
  ctx.globalAlpha=.62;
  hdPx(ctx,bx,by,9,6+bob,'#ffffff',1);
  hdPx(ctx,bx,by,29,7+bob,'#b8b6af',1);
  hdRect(ctx,bx,by,10,17+bob,4,1,'#d9d7d0');
  hdRect(ctx,bx,by,25,18+bob,3,1,'#aaa8a2');
  hdRect(ctx,bx,by,10,25+bob,5,1,'#7896a5');
  hdRect(ctx,bx,by,23,27+bob,4,1,'#0d1822');
  ctx.globalAlpha=1;

  ctx.restore();ctx.globalAlpha=1;
}

/** POLICÍA ANTIDISTURBIOS — bloque blindado con casco y escudo de lectura inmediata. */
export function drawPoliciaAntidisturbios(
  ctx: Ctx, x: number, y: number, frame: number, hurt: boolean,
  shieldDir: { x: number; y: number }, charging: boolean, shieldDown = false,
) {
  if(drawKawaiiEnemy(ctx,'policia_antidisturbios',x,y,22,frame,hurt,shieldDir.x<0?-1:1,{shield:shieldDown?undefined:shieldDir,charging}))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.11));
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+11,by+24,10.5,.41);

  // Pato pesado dentro de una armadura modular.
  rect(ctx,bx+4,by+8+bob,14,11,'#e6e3da');
  rect(ctx,bx+2,by+10+bob,18,10,'#26323e');
  rect(ctx,bx,by+11+bob,5,7,'#455666');rect(ctx,bx+17,by+11+bob,5,7,'#455666');
  rect(ctx,bx+5,by+11+bob,12,7,'#17212a');
  rect(ctx,bx+7,by+12+bob,8,2,'#344b5c');
  policeBadge(ctx,bx+9,by+14+bob);

  enemyFeatherHead(ctx,bx+5,by+1+bob,12,8);
  rect(ctx,bx+4,by+bob,14,4,'#202b36');
  rect(ctx,bx+6,by-2+bob,10,3,'#354656');
  policeVisor(ctx,bx+6,by+4+bob,10,true);
  rect(ctx,bx+9,by+7+bob,5,2,'#e68428');

  rect(ctx,bx+5,by+20,4,3,'#d87325');rect(ctx,bx+13,by+20,4,3,'#d87325');
  rect(ctx,bx+4,by+22,6,1,'#553d2b');rect(ctx,bx+12,by+22,6,1,'#553d2b');

  const len=Math.hypot(shieldDir.x,shieldDir.y)||1;
  const sx=bx+11+(shieldDir.x/len)*12,sy=by+13+(shieldDir.y/len)*12;
  ctx.save();ctx.translate(sx,sy);ctx.rotate(Math.atan2(shieldDir.y,shieldDir.x)+Math.PI/2);
  if(shieldDown){
    ctx.globalAlpha=.45;metalEdge(ctx,-9,4,18,6,'#485764','#7c909a','#263038');
  }else{
    metalEdge(ctx,-10,-6,20,12,'#536a78','#9eb6c0','#2c3942');
    ctx.globalAlpha=.28;rect(ctx,-8,-4,16,7,'#b6d9df');ctx.globalAlpha=1;
    rect(ctx,-8,3,16,2,POL_GOLD);rect(ctx,-2,-2,4,4,'#263a47');
    px(ctx,-1,-1,'#e9d47c',2);
    if(charging){ctx.globalAlpha=.22+.30*Math.sin(frame*.5)**2;rect(ctx,-11,-7,22,14,'#ff594f');ctx.globalAlpha=1;}
  }
  ctx.restore();
  ctx.restore();ctx.globalAlpha=1;
}

/** POLICÍA ESCOPETA — artillero ancho, casco bajo y arma protagonista. */
export function drawPoliciaEscopeta(
  ctx: Ctx, x: number, y: number, frame: number, hurt: boolean, dirX: number, charge: number,
) {
  if(drawKawaiiEnemy(ctx,'policia_escopeta',x,y,18,frame,hurt,dirX,{telegraph:charge}))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.14)),faceRight=dirX>=0;
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+9,by+20,8.5,.35);

  rect(ctx,bx+3,by+8+bob,13,10,'#e8e4da');
  rect(ctx,bx+1,by+10+bob,17,7,POL_BLUE_D);
  rect(ctx,bx+3,by+11+bob,13,6,POL_BLUE);
  rect(ctx,bx-1,by+10+bob,5,6,'#4f6271');rect(ctx,bx+15,by+10+bob,5,6,'#4f6271');
  rect(ctx,bx+6,by+12+bob,7,4,'#17212a');policeBadge(ctx,bx+7,by+12+bob);

  enemyFeatherHead(ctx,bx+4,by+2+bob,10,7);
  rect(ctx,bx+3,by+bob,12,3,'#1f3245');
  rect(ctx,bx+5,by-2+bob,8,3,'#365772');
  policeVisor(ctx,bx+5,by+4+bob,8,charge>.2);
  const beakX=faceRight?bx+13:bx-2;
  rect(ctx,beakX,by+6+bob,5,2,'#e98529');

  // Escopeta más ancha, con madera y recámara claramente separadas.
  const gx=faceRight?bx+10:bx-12;
  rect(ctx,gx,by+11+bob,18,3,'#20282f');
  rect(ctx,gx+(faceRight?4:6),by+10+bob,10,2,'#6c4d39');
  rect(ctx,gx+(faceRight?11:1),by+9+bob,6,2,'#92705b');
  rect(ctx,gx+(faceRight?15:0),by+10+bob,4,5,'#303b44');
  if(charge>0){
    const mx=faceRight?gx+20:gx-2;
    ctx.globalAlpha=.20+charge*.56;ctx.fillStyle='#ff8a43';ctx.beginPath();ctx.arc(mx,by+12+bob,2+charge*5,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.80;rect(ctx,bx+2,by-6,Math.max(2,Math.round(15*charge)),2,'#ff5b4d');ctx.globalAlpha=1;
  }
  rect(ctx,bx+4,by+18,3,2,'#df7826');rect(ctx,bx+12,by+18,3,2,'#df7826');
  ctx.restore();ctx.globalAlpha=1;
}

/** POLICÍA RÁPIDO — interceptor estilizado con casco aerodinámico y piernas largas. */
export function drawPoliciaRapido(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean, dirX: number) {
  if(drawKawaiiEnemy(ctx,'policia_rapido',x,y,14,frame,hurt,dirX))return;
  const bx=Math.floor(x),by=Math.floor(y),run=Math.sin(frame*.55),bob=Math.round(run),faceRight=dirX>=0;
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+7,by+17,6,.25);

  // Piernas y zancada visibles.
  rect(ctx,bx+3,by+12,2,run>0?5:3,'#e57c27');rect(ctx,bx+9,by+12,2,run>0?3:5,'#e57c27');
  rect(ctx,bx+(run>0?2:8),by+16,4,1,'#65462d');

  // Torso triangular/ligero.
  rect(ctx,bx+4,by+6+bob,7,8,'#e8e5dc');
  rect(ctx,bx+2,by+8+bob,11,5,POL_BLUE_L);
  rect(ctx,bx+4,by+8+bob,7,5,POL_BLUE_D);
  microRect(ctx,bx+3.25,by+8.25+bob,.5,4,'#91b2c2');
  policeBadge(ctx,bx+5,by+9+bob);
  rect(ctx,bx+1,by+9+bob,2,4,'#354b5d');

  enemyFeatherHead(ctx,bx+3,by+1+bob,9,6);
  rect(ctx,bx+2,by+bob,10,3,'#24455f');
  rect(ctx,bx+4,by-1+bob,7,2,'#4f7e9a');
  policeVisor(ctx,bx+4,by+3+bob,6,false);
  rect(ctx,faceRight?bx+11:bx-2,by+5+bob,5,2,'#e98529');

  // Estela corta, menos caricaturesca.
  ctx.globalAlpha=.22;const tx=faceRight?bx-5:bx+14;
  rect(ctx,tx,by+7,5,1,'#9bd2df');rect(ctx,tx+(faceRight?1:-1),by+10,3,1,POL_GOLD);ctx.globalAlpha=1;
  ctx.restore();ctx.globalAlpha=1;
}

/** DRON POLICIAL — diseño de seguridad bancaria, compacto y con núcleo óptico. */
export function drawDronPolicial(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean) {
  if(drawKawaiiEnemy(ctx,'dron_policial',x,y,16,frame,hurt,1))return;
  const bx=Math.floor(x),by=Math.floor(y),hover=Math.sin(frame*.15)*1.5,pulse=.55+.45*Math.sin(frame*.25);
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+8,by+22,7,.20);
  const fy=by+hover;
  const spin=frame%4<2?8:5;

  ctx.globalAlpha=.42;rect(ctx,bx-5,fy,spin*2,1,'#c5d4da');rect(ctx,bx+9,fy,spin*2,1,'#c5d4da');ctx.globalAlpha=1;
  rect(ctx,bx-1,fy+2,18,3,'#26343e');
  rect(ctx,bx+2,fy+4,12,9,'#405665');
  metalEdge(ctx,bx+4,fy+5,8,6,'#5b7482','#a9bec5','#2a3942');
  rect(ctx,bx+1,fy+6,3,4,'#26343e');rect(ctx,bx+13,fy+6,3,4,'#26343e');

  ctx.globalAlpha=.50+.42*pulse;
  ctx.fillStyle='#ff5b50';ctx.beginPath();ctx.arc(bx+8,fy+8,2.6,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.30;ctx.fillRect(bx+4,fy+5,8,7);ctx.globalAlpha=1;
  px(ctx,bx+2,fy+4,frame%20<10?'#56a9db':'#ff5b50',2);
  px(ctx,bx+12,fy+4,frame%20<10?'#ff5b50':'#56a9db',2);

  rect(ctx,bx+6,fy+13,4,3,'#1f2930');
  rect(ctx,bx+7,fy+15,2,2,POL_GOLD);
  ctx.globalAlpha=.10+.07*pulse;ctx.fillStyle='#e7d98b';
  ctx.beginPath();ctx.moveTo(bx+8,fy+16);ctx.lineTo(bx,fy+25);ctx.lineTo(bx+16,fy+25);ctx.closePath();ctx.fill();
  ctx.globalAlpha=1;
  ctx.restore();ctx.globalAlpha=1;
}

/** Pedestal de la sala de objeto */
export function drawPedestal(ctx: Ctx, x: number, y: number, frame: number, taken: boolean, rarityColor='#f4d03f') {
  {
    const bx=Math.floor(x),by=Math.floor(y);
    ctx.save();ctx.globalAlpha=.3;ctx.fillStyle='#0b0f1a';ctx.beginPath();ctx.ellipse(bx+12,by+34,15,4,0,0,Math.PI*2);ctx.fill();ctx.restore();
    if(drawKawaiiExtra(ctx,'pedestal_item',bx-4,by+4)){
      if(!taken){ // aro de rareza que respira bajo el premio
        ctx.save();ctx.globalAlpha=.35+.2*Math.sin(frame*.08);ctx.strokeStyle=rarityColor;ctx.lineWidth=1.2;
        ctx.beginPath();ctx.ellipse(bx+12,by+11,10,3.2,0,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
      return;
    }
  }
  const bx=Math.floor(x),by=Math.floor(y),pulse=.5+.5*Math.sin(frame*.07);
  ctx.save();

  // La sombra y la base coinciden con la hitbox física (x-3..x+27 / y+27..y+35).
  ctx.globalAlpha=.34;ctx.fillStyle='#020609';ctx.beginPath();ctx.ellipse(bx+12,by+34,18,5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;

  if(!taken){
    const g=ctx.createRadialGradient(bx+12,by+4,2,bx+12,by+4,44);
    g.addColorStop(0,rarityColor+'66');g.addColorStop(.45,rarityColor+'22');g.addColorStop(1,rarityColor+'00');
    ctx.fillStyle=g;ctx.fillRect(bx-32,by-40,88,88);
    ctx.globalAlpha=.20+.15*pulse;ctx.strokeStyle=rarityColor;ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(bx+12,by+5,14+pulse*4,5+pulse*2,0,0,Math.PI*2);ctx.stroke();
    ctx.globalAlpha=1;
  }

  // Columna central: más estrecha que la base para comunicar por dónde rodearla.
  rect(ctx,bx+4,by+10,16,17,'#29283a');rect(ctx,bx+6,by+10,12,16,'#49435f');
  rect(ctx,bx+8,by+12,8,12,'#5e5678');rect(ctx,bx+9,by+12,2,10,'#766d94');
  // Plato superior.
  rect(ctx,bx+1,by+6,22,5,'#4d5960');rect(ctx,bx+3,by+6,18,2,'#aeb8b4');
  rect(ctx,bx+7,by+8,10,2,rarityColor);
  // Base física real.
  rect(ctx,bx-3,by+27,30,8,'#151c20');rect(ctx,bx-1,by+27,26,5,'#323c42');
  rect(ctx,bx+1,by+28,22,2,'#667477');rect(ctx,bx+5,by+32,14,2,'#20282c');
  rect(ctx,bx+8,by+29,8,2,'#a67836');rect(ctx,bx+9,by+28,6,2,'#d4a574');px(ctx,bx+10,by+28,'#f0dda9',1);
  for(const sx of [bx,bx+23]){px(ctx,sx,by+30,'#839093',2);}

  if(taken){
    ctx.globalAlpha=.42;ctx.fillStyle='#253238';ctx.fillRect(bx+6,by+8,12,2);ctx.globalAlpha=1;
  }
  ctx.restore();
}

/** Vela ambiental para la sala de objeto */
export function drawCandle(ctx: Ctx, x: number, y: number, frame: number) {
  const bx = Math.floor(x), by = Math.floor(y);
  rect(ctx, bx + 2, by + 8, 5, 8, '#e8dcc0');
  rect(ctx, bx + 2, by + 8, 2, 8, '#fff4dd');
  rect(ctx, bx + 1, by + 15, 7, 2, '#8d6e63');
  const flick = Math.sin(frame * 0.4) * 1;
  const g = ctx.createRadialGradient(bx + 4, by + 4, 1, bx + 4, by + 4, 22);
  g.addColorStop(0, 'rgba(255,190,80,0.35)');
  g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(bx - 18, by - 18, 44, 44);
  rect(ctx, bx + 3, by + 3 + flick, 3, 5, '#ff9f43');
  rect(ctx, bx + 4, by + 4 + flick, 1, 3, '#fff3b0');
}



export function drawItem(ctx: Ctx, x: number, y: number, itemId: string, frame: number) {
  drawItemIcon(ctx, x - 4, y - 4 + Math.round(Math.sin(frame * .07)), itemId, 24);
}

export function drawWeaponIcon(ctx: Ctx, x: number, y: number, weaponId: string) {
  drawItemIcon(ctx, x - 4, y - 4, weaponId, 24);
}

export function drawParticle(ctx: Ctx, x: number, y: number, type: string, life: number, color?: string) {
  const alpha=Math.max(0,life),ix=Math.floor(x),iy=Math.floor(y);
  ctx.save();ctx.globalAlpha=alpha;

  switch(type){
    case 'feather':
      ctx.fillStyle=color||'#f0f0f0';ctx.beginPath();ctx.ellipse(x,y,3.5,1.2,life*2.4,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=alpha*.35;ctx.fillRect(ix-1,iy+2,2,1);
      break;
    case 'crumb':
      ctx.fillStyle=color||'#d4a574';ctx.fillRect(ix,iy,2,2);
      if(alpha>.55){ctx.globalAlpha=alpha*.38;ctx.fillRect(ix+2,iy+1,1,1);}
      break;
    case 'coin':
      ctx.fillStyle='#f4d03f';ctx.beginPath();ctx.ellipse(x,y,2.5,1.5+.8*Math.abs(Math.sin(life*8)),0,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=alpha*.55;ctx.fillStyle='#fff0a0';ctx.fillRect(ix,iy-1,1,1);
      break;
    case 'hit':
      ctx.fillStyle=color||'#fff';ctx.fillRect(ix-1,iy-1,3,3);
      ctx.globalAlpha=alpha*.45;ctx.fillRect(ix-4,iy,2,1);ctx.fillRect(ix+3,iy,2,1);
      break;
    case 'spark': {
      const len=2+Math.round((1-alpha)*3);
      ctx.fillStyle=color||'#f4d03f';ctx.fillRect(ix,iy,len,1);ctx.fillRect(ix+1,iy-1,1,3);
      ctx.globalAlpha=alpha*.28;ctx.fillRect(ix-len,iy,Math.max(1,len-1),1);
      break;
    }
    case 'star': {
      // Destello de cuatro puntas que flota hacia arriba (impactos del pato).
      const s=.6+alpha*1.1;
      ctx.fillStyle=color||'#fff1a8';
      ctx.fillRect(x-s*.5,y-s*2,s,s*4);ctx.fillRect(x-s*2,y-s*.5,s*4,s);
      ctx.fillStyle='#ffffff';ctx.fillRect(x-s*.5,y-s*.5,s,s);
      break;
    }
    case 'smoke': {
      // Nubecita kawaii: bolita suave con brillo.
      const r=2.5+(1-alpha)*3.5;
      ctx.fillStyle=color||'#b8b0d8';ctx.globalAlpha=alpha*.6;
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=alpha*.3;ctx.beginPath();ctx.arc(x+2,y-2,r*.62,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=alpha*.45;ctx.fillStyle='#ffffff';ctx.fillRect(Math.round(x-r*.4),Math.round(y-r*.5),1,1);
      break;
    }
    default:
      ctx.fillStyle=color||'#fff';ctx.fillRect(ix,iy,2,2);
  }

  ctx.restore();
}

export function drawEvilCroissant(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean) {
  if(drawKawaiiEnemy(ctx,'evil_croissant',x,y,14,frame,hurt,1))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.24));
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+8,by+18,7.5,.30);

  // Capa asimétrica de asesino.
  ctx.fillStyle='#15171c';ctx.beginPath();
  ctx.moveTo(bx+1,by+8+bob);ctx.lineTo(bx+15,by+8+bob);ctx.lineTo(bx+12,by+18);ctx.lineTo(bx+5,by+18);ctx.closePath();ctx.fill();
  rect(ctx,bx+2,by+10+bob,2,6,'#252934');rect(ctx,bx+12,by+10+bob,2,6,'#252934');

  // Croissant con capas claras y volumen.
  ctx.fillStyle='#7b432b';ctx.beginPath();ctx.arc(bx+8,by+9+bob,8.5,.03,Math.PI-.03);ctx.lineTo(bx+3,by+13+bob);ctx.arc(bx+8,by+13+bob,5.6,Math.PI,0,true);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c8773f';ctx.beginPath();ctx.arc(bx+8,by+8+bob,7.4,.18,Math.PI-.18);ctx.lineTo(bx+4,by+12+bob);ctx.arc(bx+8,by+12+bob,4.8,Math.PI,0,true);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#eda965';ctx.lineWidth=1.5;
  for(const dx of [-4,0,4]){ctx.beginPath();ctx.arc(bx+8+dx*.35,by+9+bob,5.2-Math.abs(dx)*.12,.55,2.62);ctx.stroke();}

  // Máscara fina y ojos rojos.
  rect(ctx,bx+3,by+6+bob,10,3,'#17191f');
  enemyEye(ctx,bx+4,by+6+bob,true);enemyEye(ctx,bx+10,by+6+bob,true);

  // Boina criminal y emblema.
  rect(ctx,bx+2,by+2+bob,10,3,'#222831');rect(ctx,bx+5,by+bob,7,3,'#303743');
  crownMark(ctx,bx+6,by+bob,'#d7b45a');

  // Cuchillo con empuñadura distinguible.
  ctx.save();ctx.translate(bx+13,by+13+bob);ctx.rotate(-.55);
  rect(ctx,0,-1,8,2,'#9faeb5');rect(ctx,6,-1,3,1,'#e5ecef');
  rect(ctx,-4,-2,5,4,'#2b2423');px(ctx,-3,-1,'#b28b53',1);ctx.restore();

  if(frame%8<4){px(ctx,bx,by+15,'#d99b58',1);px(ctx,bx+15,by+13,'#e8c07b',1);}
  ctx.restore();ctx.globalAlpha=1;
}

export function drawBankerChicken(ctx: Ctx, x: number, y: number, frame: number, hurt: boolean) {
  if(drawKawaiiEnemy(ctx,'banker_chicken',x,y,18,frame,hurt,1))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.11)),pulse=.55+.45*Math.sin(frame*.18);
  ctx.save();if(hurt&&Math.floor(frame)%2===0)ctx.globalAlpha=.55;
  enemyShadow(ctx,bx+9,by+21,8.5,.34);

  // Gallina banquera: plumaje marfil, traje entallado y cola visible.
  rect(ctx,bx-1,by+10+bob,5,7,'#d8d0ba');
  rect(ctx,bx+3,by+8+bob,12,11,'#f0ead9');
  rect(ctx,bx+3,by+11+bob,12,8,'#242d38');
  rect(ctx,bx+5,by+12+bob,3,6,'#354150');rect(ctx,bx+10,by+12+bob,3,6,'#354150');
  rect(ctx,bx+8,by+11+bob,2,7,'#a94445');
  px(ctx,bx+8,by+13+bob,'#e3bd4d',2);

  // Cabeza más redondeada, monóculo y pico fino.
  enemyFeatherHead(ctx,bx+4,by+3+bob,10,7);
  enemyEye(ctx,bx+10,by+5+bob,false);
  rect(ctx,bx+13,by+7+bob,5,2,'#e78328');px(ctx,bx+17,by+7+bob,'#bf5a17',1);

  // Sombrero de copa más elegante.
  rect(ctx,bx+3,by+bob,12,3,'#171d24');
  rect(ctx,bx+5,by-5+bob,8,6,'#252d37');
  rect(ctx,bx+6,by-4+bob,6,1,'#4d5965');
  crownMark(ctx,bx+5,by-4+bob,'#e2bd4d');

  ctx.strokeStyle='#d8b84f';ctx.lineWidth=1;ctx.beginPath();ctx.arc(bx+10,by+5+bob,2.5,0,Math.PI*2);ctx.stroke();
  microRect(ctx,bx+12.5,by+6.5,.5,6,'#d8b84f');

  // Bastón de oro con remate brillante.
  rect(ctx,bx+16,by+9+bob,2,10,'#8b672c');
  ctx.fillStyle='#e5bd45';ctx.beginPath();ctx.arc(bx+17,by+8+bob,3,0,Math.PI*2);ctx.fill();
  px(ctx,bx+16,by+7+bob,'#fff1a4',1);

  // Billetes orbitales con profundidad.
  ctx.globalAlpha=.55+.25*pulse;
  for(let i=0;i<3;i++){
    const a=frame*.035+i*2.1,mx=bx+9+Math.cos(a)*12,my=by+10+bob+Math.sin(a)*8;
    rect(ctx,mx-2,my-1,5,3,'#5f9f68');rect(ctx,mx-1,my,3,1,'#d7efbd');
  }
  ctx.globalAlpha=1;
  rect(ctx,bx+5,by+19,3,2,'#df7726');rect(ctx,bx+11,by+19,3,2,'#df7726');
  ctx.restore();ctx.globalAlpha=1;
}

export function drawShopPigeon(ctx: Ctx, x: number, y: number, frame: number) {
  if(drawKawaiiEnemy(ctx,'shop_pigeon',x,y,16,frame,false,1))return;
  const bx=Math.floor(x),by=Math.floor(y),bob=Math.round(Math.sin(frame*.1)),look=Math.sin(frame*.025)>0?1:-1;
  ctx.save();
  enemyShadow(ctx,bx+9,by+20,8,.28);

  rect(ctx,bx+3,by+8+bob,12,10,'#7d8788');rect(ctx,bx+4,by+4+bob,10,7,'#a8adab');
  rect(ctx,bx+1,by+10+bob,16,9,'#493a32');rect(ctx,bx+3,by+11+bob,12,8,'#5c473a');
  rect(ctx,bx+8,by+10+bob,2,9,'#2d2724');rect(ctx,bx+2,by+9+bob,4,4,'#352c29');rect(ctx,bx+13,by+9+bob,4,4,'#352c29');

  rect(ctx,bx+1,by+2+bob,16,3,'#20282b');rect(ctx,bx+5,by-2+bob,9,5,'#2b3335');
  rect(ctx,bx+6,by-1+bob,7,1,'#59625f');
  px(ctx,bx+(look>0?11:6),by+5+bob,'#111718',2);
  px(ctx,bx+(look>0?6:11),by+5+bob,'#3d4949',1);
  rect(ctx,bx+7,by+7+bob,5,2,'#c68b4c');

  rect(ctx,bx+15,by+13+bob,7,6,'#2a3031');rect(ctx,bx+16,by+14+bob,5,4,'#6c5a3b');rect(ctx,bx+17,by+12+bob,3,2,'#8c7b56');px(ctx,bx+18,by+16+bob,'#e6c56f',1);
  rect(ctx,bx+5,by+12+bob,4,2,'#c28b50');px(ctx,bx+6,by+11+bob,'#efd69a',1);
  rect(ctx,bx+4,by+19,3,2,'#b45f58');rect(ctx,bx+11,by+19,3,2,'#b45f58');
  if(frame%90<18){ctx.globalAlpha=.6;px(ctx,bx+20,by+10+bob,'#e6c56f',1);ctx.globalAlpha=1;}
  ctx.restore();
}
