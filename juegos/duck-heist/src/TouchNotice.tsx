import { useState, type ReactNode } from 'react';
import AccountFrame from './cloud/AccountFrame';

// /duck-heist es la versión de computadora (teclado y mouse o control). En celulares
// y tabletas sin puntero fino ofrecemos Duck Heist Móvil (/duck-heist-movil), que es
// el mismo juego con controles táctiles.
const DISMISS_KEY='vg_touch_notice_dismissed';
const GAME_LINK='https://velcoregames.com/duck-heist';

export function isTouchOnly(){
  try{
    const coarse=window.matchMedia('(pointer: coarse)').matches;
    const fine=window.matchMedia('(any-pointer: fine)').matches;
    return coarse&&!fine;
  }catch{return false;}
}
function wasDismissed(){try{return sessionStorage.getItem(DISMISS_KEY)==='1';}catch{return false;}}

export default function TouchNotice({children}:{children:ReactNode}){
  const [show,setShow]=useState(()=>isTouchOnly()&&!wasDismissed()&&!new URLSearchParams(window.location.search).has('auditoria'));
  const [status,setStatus]=useState('');
  if(!show)return <>{children}</>;

  const share=async()=>{
    try{
      if(navigator.share){await navigator.share({title:'Duck Heist · Velcore Games',text:'Juega Duck Heist en tu computadora:',url:GAME_LINK});return;}
      await navigator.clipboard.writeText(GAME_LINK);setStatus('Enlace copiado. Ábrelo en tu computadora.');
    }catch{setStatus(GAME_LINK);}
  };
  const playAnyway=()=>{try{sessionStorage.setItem(DISMISS_KEY,'1');}catch{/* opcional */}setShow(false);};

  return <AccountFrame title="Juega la versión móvil" subtitle="Esta es la de computadora. En tu celular el atraco es el mismo, con palanca y botones en la pantalla. Tu cuenta y tu partida también son las mismas.">
    <a className="vg-account-primary vg-touch-link" href="/duck-heist-movil">Jugar en mi celular</a>
    <button type="button" className="vg-account-secondary" onClick={()=>void share()}>Mandar el enlace a mi computadora</button>
    {status&&<p className="vg-account-message" role="status">{status}</p>}
    <button type="button" className="vg-account-link" onClick={playAnyway}>Abrir la de computadora de todos modos</button>
  </AccountFrame>;
}
