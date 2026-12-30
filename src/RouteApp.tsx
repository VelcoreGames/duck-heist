import { lazy, Suspense } from 'react';
import App from './App';
import GamePortal from './GamePortal';
import AccountGate from './cloud/AccountGate';
import TouchNotice, { isTouchOnly } from './TouchNotice';
import Instalar from './movil/Instalar';
import { prepararMovil } from './movil/instalar';

function normalizePath(pathname:string){
  const clean=pathname.replace(/\/{2,}/g,'/').replace(/\/$/,'')||'/';
  return clean.toLowerCase();
}

// En velcoregames.com /eca y la página de "no encontrada" salen de sitio/; esto solo se ve al desarrollar.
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

export default function RouteApp(){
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
