// Los guardias se dibujan en src/guardias/. Aquí queda la paloma que atiende la tienda, con sus cuadros de tools/enemigos_gen.py,
// y la entrada que usan los menús y la Colección para pedir a cualquiera por su nombre.
import { KAWAII_ENEMIES, KAWAII_ENEMY_CHARS, KAWAII_ENEMY_GROUND, KAWAII_ENEMY_PALETTE, KAWAII_ENEMY_SIZE } from './kawaiiEnemyData';
import { pintaChico } from '../guardias/chico';
import { casaDe, DIBUJOS, MOMENTO } from '../guardias/quien';

const INK='#20172b';
const cuadros=new Map<number,HTMLCanvasElement|null>();
const oscuro=(h:string)=>[1,3,5].reduce((n,i)=>n+parseInt(h.slice(i,i+2),16),0)<330;
export function hasKawaiiEnemy(type:string){const q=MOMENTO[type]?.[0]??type;return !!KAWAII_ENEMIES[q]||!!DIBUJOS[casaDe(q)][q];}

function cuadro(index:number){
  if(cuadros.has(index))return cuadros.get(index)??null;
  const rows=KAWAII_ENEMIES.shop_pigeon.frames[index],img=document.createElement('canvas');img.width=img.height=KAWAII_ENEMY_SIZE;const a=img.getContext('2d');
  if(a){
    const vacio=(x:number,y:number)=>(rows[y]?.[x]??'.')==='.';
    rows.forEach((row,y)=>{for(let x=0;x<row.length;x++){
      const ch=row[x];if(ch==='.')continue;
      // La orilla de afuera va en tinta para despegarse de cualquier suelo; lo claro se respeta.
      const color=KAWAII_ENEMY_PALETTE[KAWAII_ENEMY_CHARS.indexOf(ch)],orilla=vacio(x-1,y)||vacio(x+1,y)||vacio(x,y-1)||vacio(x,y+1);
      a.fillStyle=orilla&&oscuro(color)?INK:color;a.fillRect(x,y,1,1);
    }});
  }
  cuadros.set(index,a?img:null);return a?img:null;
}
function tendero(ctx:CanvasRenderingContext2D,ax:number,ay:number,f:number,dirX:number){
  const step=Math.floor(f*.045)%2,img=cuadro(step);if(!img)return false;
  const p=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  ctx.save();ctx.translate(Math.round(ax),Math.round(ay));if(dirX<0)ctx.scale(-1,1);ctx.translate(-16,-KAWAII_ENEMY_GROUND);ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0);
  const cierra=f%210<7;for(const [x,y] of KAWAII_ENEMIES.shop_pigeon.eyes[step]){if(cierra)p(x,y+1,2,1,INK);else{p(x,y,2,2,INK);p(x,y,1,1,'#ffffff');p(x-1,y+2,1,1,'rgba(255,140,170,.75)');}}
  ctx.restore();return true;
}

export type KawaiiEnemyOpts={
  moving?:boolean; telegraph?:number; seed?:number;
  /** Sin corriente: en gris y con los ojos apagados. */
  apagada?:boolean;
  /** Con el estilo de qué lugar viste; sin decirlo, el de su casa. */
  estilo?:string;
  /** Qué tan grande, si no va a su tamaño. */
  escala?:number; sinSombra?:boolean; silueta?:string;
};
/** Dibuja a un guardia con la base de su caja (x,y,size) como apoyo. */
export function drawKawaiiEnemy(ctx:CanvasRenderingContext2D,type:string,x:number,y:number,size:number,f:number,
  hurt:boolean,dirX:number,opts:KawaiiEnemyOpts={}){
  if(type==='shop_pigeon')return tendero(ctx,x+size/2,y+size+1,f,dirX);
  return pintaChico(ctx,type,x+size/2,y+size+1,{t:f/34+(opts.seed??0)*.37,camina:opts.moving&&!opts.apagada,mira:dirX,estilo:opts.estilo,escala:opts.escala,apunta:opts.telegraph,golpe:hurt&&Math.floor(f*.5)%2===0?.7:0,gris:opts.apagada,sinSombra:opts.sinSombra,silueta:opts.silueta});
}
