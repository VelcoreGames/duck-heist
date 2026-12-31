// El pollito con su ropa y sus compañeros. Los dibujos vienen de ropaData.ts (tools/ropa_gen.py) y bandaData.ts (tools/banda_gen.py); los ojos se pintan aparte
// para poder parpadear, poner cara de daño o de mareo sin repetir cuadros.
import { LETRAS, ROPA, type Ojo, type Vista } from './ropaData';
import { BANDA_ROPA } from './bandaData';
import { corona } from '../rosca/corona';

export type KawaiiDuckPose='down'|'down-right'|'right'|'up-right'|'up'|'up-left'|'left'|'down-left';
export type KawaiiFace='open'|'blink'|'hurt'|'dizzy';
/** La caja donde cabe el pollito sin sombrero. Las posiciones de todo el juego se miden con ella. */
export const KAWAII_DUCK_SIZE=30;
/** Lo que el cuadro sobresale de esa caja: a los lados y hacia arriba, para capas y sombreros. */
const DX=3,DY=12,W=KAWAII_DUCK_SIZE+DX*2,H=KAWAII_DUCK_SIZE+DY;
const INK='#20172b';
const ESPEJO:Partial<Record<KawaiiDuckPose,Vista>>={left:'right','down-left':'down-right','up-left':'up-right'};
/** Reposo y cuatro pasos. El cuarto se ve igual que el segundo. */
const CUADRO=[0,1,2,3,2];

export interface CuadroPato { lienzo:HTMLCanvasElement; ojos:readonly Ojo[]; dx:number; dy:number }
const cache=new Map<string,CuadroPato|null>();
export const ropaDe=(aspecto:string)=>ROPA[aspecto]??BANDA_ROPA[aspecto]??ROPA.robber;

/** Renglón de la caja donde empieza lo más alto de un aspecto: negativo si trae sombrero. */
export const altoPato=(aspecto:string)=>{const ropa=ropaDe(aspecto),filas=ropa.filas.split('|');return ropa.poses.down!.f[0].findIndex(n=>filas[n]!=='')-DY;};

/** El dibujo de un aspecto en una dirección y un paso, listo para copiarse. */
export function cuadroPato(aspecto:string,pose:KawaiiDuckPose,paso:number):CuadroPato|null {
  const key=`${aspecto}|${pose}|${CUADRO[paso]}`,ya=cache.get(key);
  if(ya!==undefined)return ya;
  let cuadro:CuadroPato|null=null;
  try{
    const ropa=ropaDe(aspecto),espejo=ESPEJO[pose],propia=ropa.poses[pose as Vista],vista=propia??ropa.poses[espejo!]!;
    const lienzo=document.createElement('canvas'),c=lienzo.getContext('2d');
    lienzo.width=W;lienzo.height=H;
    if(!c)throw new Error('sin contexto 2d');
    const colores=ropa.colores.split(' '),filas=ropa.filas.split('|');
    vista.f[CUADRO[paso]].forEach((n,y)=>{
      const fila=filas[n];
      for(let x=0;x<fila.length;x++){
        if(fila[x]==='.')continue;
        c.fillStyle='#'+colores[LETRAS.indexOf(fila[x])];
        c.fillRect(espejo?W-1-x:x,y,1,1);
      }
    });
    const ojos=vista.o[CUADRO[paso]];
    cuadro={lienzo,dx:DX,dy:DY,ojos:espejo?ojos.map(([x,y,l])=>[KAWAII_DUCK_SIZE-2-x,y,l==='L'?'R':'L'] as const):ojos};
  }catch{/* sin lienzo no se dibuja */}
  cache.set(key,cuadro);
  return cuadro;
}

/** Cuánto se encaja la corona en cada cabeza, en renglones. Lo que no está aquí, cinco. */
const ENCAJA:Record<string,number>={robber:8,radio:10,tupper:6,rosca:11};
const coronas=new Map<string,readonly [number,number]>();
/** Dónde va la corona en la caja de 30×30: sobre lo más alto de ese cuadro, centrada en la cabeza, así que sube y baja con el paso. */
export function lugarCorona(aspecto:string,pose:KawaiiDuckPose,paso:number):readonly [number,number] {
  const key=`${aspecto}|${pose}|${CUADRO[paso]}`,ya=coronas.get(key);if(ya)return ya;
  const cuadro=cuadroPato(aspecto,pose,paso);let q:readonly [number,number]=[7,-6];
  if(cuadro){
    const d=cuadro.lienzo.getContext('2d')!.getImageData(0,0,W,H).data,fila=(y:number)=>{let a=W,b=-1;for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]){a=Math.min(a,x);b=Math.max(b,x);}return [a,b] as const;};
    let alto=0;while(alto<H-1&&fila(alto)[1]<0)alto++;
    const encaja=ENCAJA[aspecto]??5,[a,b]=fila(Math.min(H-1,alto+encaja));q=[Math.round((a+b+1)/2-8.5)-DX,alto-DY-11+encaja];
  }
  coronas.set(key,q);return q;
}

function drawEye(ctx:CanvasRenderingContext2D,x:number,y:number,mira:'L'|'R',face:KawaiiFace){
  ctx.fillStyle=INK;
  switch(face){
    case 'blink':
      ctx.fillRect(x,y+2,2,1);
      break;
    case 'hurt':
      // ">" para el ojo de la izquierda de la pantalla y "<" para el de la derecha.
      if(mira==='L'){ctx.fillRect(x,y,1,1);ctx.fillRect(x+1,y+1,1,1);ctx.fillRect(x,y+2,1,1);}
      else{ctx.fillRect(x+1,y,1,1);ctx.fillRect(x,y+1,1,1);ctx.fillRect(x+1,y+2,1,1);}
      break;
    case 'dizzy':
      ctx.fillRect(x-.5,y,1,1);ctx.fillRect(x+1.5,y,1,1);ctx.fillRect(x+.5,y+1,1,1);
      ctx.fillRect(x-.5,y+2,1,1);ctx.fillRect(x+1.5,y+2,1,1);
      break;
    default:
      ctx.fillRect(x,y,2,3);
      ctx.fillStyle='#ffffff';ctx.fillRect(x,y,1,1);
      ctx.globalAlpha*=.75;ctx.fillRect(x+1,y+2,.5,.5);
  }
}

export interface KawaiiDuckDrawOptions{
  moving?:boolean;
  face?:KawaiiFace;
  /** Id del aspecto que lleva puesto. Sin él, el Pato ladrón. */
  aspecto?:string;
  /** Le salió el muñequito: corona de papel encima de lo que traiga. */
  corona?:boolean;
}

/**
 * Dibuja al pato con la esquina superior izquierda de su caja de 30×30 en (x, y).
 * El ciclo de caminata va al mismo ritmo que el resto del juego (frame * 0.38).
 */
export function drawKawaiiDuck(ctx:CanvasRenderingContext2D,x:number,y:number,frame:number,pose:KawaiiDuckPose,opts:KawaiiDuckDrawOptions={}){
  const aspecto=opts.aspecto??'robber',face=opts.face??'open';
  const paso=opts.moving?1+(((Math.floor(frame*.38/(Math.PI/2))%4)+4)%4):0;
  const cuadro=cuadroPato(aspecto,pose,paso);
  if(!cuadro)return;
  ctx.save();
  const smooth=ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(cuadro.lienzo,x-DX,y-DY,W,H);
  ctx.imageSmoothingEnabled=smooth;
  ctx.translate(x,y);
  // Con visor los ojos solo se asoman cuando le pegan o se marea.
  if(!ropaDe(aspecto).visor||face==='hurt'||face==='dizzy')for(const [ex,ey,lado] of cuadro.ojos){
    ctx.save();
    drawEye(ctx,ex,ey,lado,face);
    ctx.restore();
  }
  if(opts.corona){const [cx,cy]=lugarCorona(aspecto,pose,paso);ctx.imageSmoothingEnabled=false;ctx.drawImage(corona(),cx,cy);ctx.imageSmoothingEnabled=smooth;}
  ctx.restore();
}
