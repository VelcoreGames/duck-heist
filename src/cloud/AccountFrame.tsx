import { useEffect, useRef, type ReactNode } from 'react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, ROOM_HEIGHT, ROOM_WIDTH, RoomType } from '../game/constants';
import { drawKawaiiDuck } from '../game/kawaiiDuck';
import { drawKawaiiEnemy } from '../game/kawaiiEnemies';
import { pintaFondo } from '../game/sala/suelo';
import { pintaPared } from '../game/sala/pared';
import { GAME_VERSION_LABEL } from '../game/version';
import './acceso.css';

const quieto=()=>{try{return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{return false;}};

/** Fondo de las pantallas de acceso: la entrada del banco con dos policías haciendo ronda. */
function Lobby(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const cv=ref.current,ctx=cv?.getContext('2d');
    if(!cv||!ctx)return;
    const S=3;cv.width=CANVAS_WIDTH*S;cv.height=CANVAS_HEIGHT*S;
    const room=document.createElement('canvas');room.width=CANVAS_WIDTH;room.height=CANVAS_HEIGHT;
    const rc=room.getContext('2d');
    if(rc){
      const layout=Array.from({length:ROOM_HEIGHT},(_,y)=>Array.from({length:ROOM_WIDTH},(_,x)=>x===0||y===0||x===ROOM_WIDTH-1||y===ROOM_HEIGHT-1?1:0));
      const sala={layout,piso:0,semilla:3,tipo:RoomType.COMBAT};
      pintaFondo(rc,sala);pintaPared(rc,sala,0,false);
    }
    let id=0,f=0,last=0;
    const guardia=(tipo:string,vel:number,y:number,fase:number)=>{
      const largo=CANVAS_WIDTH-120,t=(f*vel+fase)%(largo*2),ida=t<largo;
      drawKawaiiEnemy(ctx,tipo,44+(ida?t:largo*2-t),y,32,f,false,ida?1:-1,{moving:true});
    };
    const pinta=()=>{
      ctx.setTransform(S,0,0,S,0,0);ctx.imageSmoothingEnabled=false;
      ctx.drawImage(room,0,0);
      guardia('policia_rapido',.55,58,90);guardia('policia_pato',.42,CANVAS_HEIGHT-84,300);
    };
    pinta();
    if(quieto())return;
    const ciclo=(ts:number)=>{id=requestAnimationFrame(ciclo);if(ts-last<32)return;f+=Math.min(6,(ts-last)/16.7);last=ts;pinta();};
    id=requestAnimationFrame(ts=>{last=ts;ciclo(ts);});
    return ()=>cancelAnimationFrame(id);
  },[]);
  return <canvas ref={ref} className="vg-account-lobby" aria-hidden="true" />;
}

/** El pollito asomado sobre la tarjeta; parpadea de vez en cuando. */
function Pollito(){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const cv=ref.current,ctx=cv?.getContext('2d');
    if(!cv||!ctx)return;
    const pinta=(face:'open'|'blink')=>{ctx.setTransform(4,0,0,4,0,0);ctx.clearRect(0,0,30,30);drawKawaiiDuck(ctx,0,0,0,'down',{face});};
    pinta('open');
    if(quieto())return;
    let cierra=0;
    const id=window.setInterval(()=>{pinta('blink');cierra=window.setTimeout(()=>pinta('open'),130);},3200);
    return ()=>{window.clearInterval(id);window.clearTimeout(cierra);};
  },[]);
  return <canvas ref={ref} width={120} height={120} className="vg-account-pollito" aria-hidden="true" />;
}

/** Marco común de las pantallas de cuenta y del aviso para celulares. */
export default function AccountFrame({title,subtitle,children}:{title:string;subtitle:ReactNode;children:ReactNode}){
  return <main className="vg-account-page">
    <Lobby />
    <section className="vg-account-card">
      <Pollito />
      <header><a className="vg-account-brand" href="/" aria-label="Volver a Velcore Games"><b>Duck Heist</b><small>Velcore Games</small></a>
      <h1>{title}</h1><p className="vg-account-sub">{subtitle}</p></header>
      <div className="vg-account-body">{children}</div>
      <p className="vg-account-version">Duck Heist {GAME_VERSION_LABEL}</p>
    </section>
  </main>;
}
