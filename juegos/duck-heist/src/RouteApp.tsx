import { lazy, Suspense } from 'react';
import App from './App';
import GamePortal from './GamePortal';
import AccountGate from './cloud/AccountGate';
import TouchNotice, { isTouchOnly } from './TouchNotice';
import Instalar from './movil/Instalar';
import { prepararMovil } from './movil/instalar';
import { abreEnlace } from './amigos/amigos';

function normalizePath(pathname:string){
  const clean=pathname.replace(/\/{2,}/g,'/').replace(/\/$/,'')||'/';
  return clean.toLowerCase();
}

// En velcoregames.com la página de "no encontrada" sale de sitio/; esto solo se ve al desarrollar.
function NotFound(){
  return (
    <main className="vg-page vg-coming">
      <section className="vg-coming-card">
        <div className="vg-kicker">RUTA NO ENCONTRADA</div>
        <h1>ESTE JUEGO AÚN NO EXISTE</h1>
        <p>Vuelve al catálogo de Velcore Games.</p>
        <a className="vg-primary-link" href="/">IR AL CATÁLOGO</a>
      </section>
    </main>
  );
}

const path=normalizePath(window.location.pathname);
if(path==='/duck-heist-movil')prepararMovil();

// PRUEBA de jugar juntos: ?juntos en la dirección, en PC y en celular. Un solo enlace sirve para los dos:
// en el celular se abre la versión de dedos y en la computadora la de teclado.
const juntos=(path==='/duck-heist'||path==='/duck-heist-movil')&&new URLSearchParams(location.search).has('juntos');
const Juntos=lazy(()=>import('./juntos/Juntos'));
const otraVersion=juntos&&(path==='/duck-heist'?isTouchOnly()&&'/duck-heist-movil/':!navigator.maxTouchPoints&&matchMedia('(pointer: fine)').matches&&'/duck-heist');
if(otraVersion)location.replace(otraVersion+location.search);

// El enlace para que alguien te agregue: se guarda y se quita de la dirección, y en el celular sigue en la versión de dedos.
const enlace=(path==='/duck-heist'||path==='/duck-heist-movil')&&!juntos?new URLSearchParams(location.search):null;
const aDedos=!!enlace?.has('amigo')&&path==='/duck-heist'&&isTouchOnly();
if((enlace?.has('amigo')||enlace?.has('amigos'))&&!aDedos){abreEnlace(enlace.get('amigo'));enlace.delete('amigo');enlace.delete('amigos');history.replaceState(history.state,'',location.pathname+(enlace.size?'?'+enlace:'')+location.hash);}
if(aDedos)location.replace('/duck-heist-movil/'+location.search);

export default function RouteApp(){
  if(aDedos)return null;
  if(juntos){
    document.title='Jugar con amigos · Duck Heist';
    return otraVersion?null:<Suspense fallback={null}><Juntos movil={path==='/duck-heist-movil'} /></Suspense>;
  }
  if(path==='/duck-heist'){
    document.title='DUCK HEIST · Velcore Games';
    return <TouchNotice><AccountGate><App /></AccountGate></TouchNotice>;
  }
  if(path==='/duck-heist-movil'){
    // Mismo juego, mismo motor y misma cuenta; sólo cambian los controles.
    document.title='Duck Heist Móvil · Velcore Games';
    return <Instalar><AccountGate><App mobile /></AccountGate></Instalar>;
  }
  if(path==='/'){
    document.title='Velcore Games';
    return <GamePortal />;
  }
  return <NotFound />;
}
