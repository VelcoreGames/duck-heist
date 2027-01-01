import { useEffect, useState } from 'react';
import { salir, sincroniza, useCuenta } from '../cuenta';
import { CARAS } from '../dibujos/caras';
import { cambiaGustos, gustos } from '../gustos';
import { historial, totales } from '../marcas';
import { Cara, DibujoCara } from '../piezas/Cara';
import { EntrarGoogle } from '../piezas/Google';
import { Hoja } from '../piezas/Hoja';
import { Atras } from '../piezas/Renglon';
import { IconoJuego } from '../piezas/IconoJuego';
import { dichoOp, grupoDe, juegoDe, medida } from '../textos';
import { P, T } from '../textosApp';

const n = (x: number) => x.toLocaleString('es-MX');
/** "hace 5 min", "ayer", "3 de marzo". */
function hace(seg: number) {
  const ya = new Date(), d = new Date(seg * 1000), m = Math.floor((ya.getTime() - d.getTime()) / 60000), dias = Math.round((new Date(ya.getFullYear(), ya.getMonth(), ya.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5);
  return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : dias <= 0 ? `hace ${Math.floor(m / 60)} h` : dias === 1 ? 'ayer' : dias < 7 ? `hace ${dias} días` : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
}

/** Tu perfil: la cuenta, cómo te ha ido en total y lo último que jugaste. Sirve igual sin cuenta. */
export function Perfil({ alVolver, escoge }: { alVolver: () => void; escoge: (id: string) => void }) {
  const c = useCuenta(), [fuera, setFuera] = useState(false), t = totales(), l = historial(), mas = Object.entries(t.por).filter(([id]) => juegoDe(id)).sort((a, b) => b[1].j - a[1].j);
  const [cara, setCara] = useState(gustos().cara ?? ''), ponCara = (k: string) => { cambiaGustos({ cara: k }); setCara(k); void sincroniza(); };
  useEffect(() => { void sincroniza(); }, []);
  return (
    <main className="pantalla clara perfil">
      <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{T.perfil}</h1></header>
      <section className="tu-cuenta" data-dentro={c.quien ? '' : undefined} aria-label={c.quien ? T.conSesion : T.sinSesion}>
        {c.quien ? <>
          <div className="quien"><Cara nombre={c.nombre} /><p><b>{c.nombre}</b><small>{c.correo}</small></p></div>
          <p className="suave" role="status">{c.va === 'guardando' ? T.guardando : c.va === 'sin_red' ? T.sinInternet : c.va === 'lista' ? `${T.conSesionSub} ${T.ultimaVez(hace(c.cuando / 1000))}` : T.conSesionSub}</p>
          <button type="button" className="enlace" onClick={() => setFuera(true)}>{T.salirCuenta}</button>
        </> : <><h2 className="subtitulo">{T.guarda}</h2><p>{T.sinSesionSub}</p><EntrarGoogle /></>}
      </section>
      <section aria-label={P.cara}><h2 className="subtitulo">{P.cara}</h2><div className="caras">{c.quien && <button type="button" data-suena="escoge" aria-label={P.letra} aria-pressed={!cara} onClick={() => ponCara('')}>{c.nombre.slice(0, 1).toUpperCase()}</button>}{Object.entries(CARAS).map(([k, x]) => <button key={k} type="button" data-suena="escoge" aria-label={x.t} aria-pressed={cara === k} onClick={() => ponCara(cara === k ? '' : k)}><DibujoCara de={k} /></button>)}</div></section>
      <dl className="totales">{([[T.jugadas, t.j], [T.ganadas, t.g], [T.racha, t.mr], [T.juegosProbados, mas.length]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{n(v)}</dd></div>)}</dl>
      {mas.length > 1 && <section><h2 className="subtitulo">{T.masJugados}</h2><div className="mas-jugados">{mas.slice(0, 3).map(([id, x]) => <button key={id} type="button" className={`losa g-${grupoDe(id)}`} onClick={() => escoge(id)}><IconoJuego de={id} /><b>{juegoDe(id)!.t}</b><small>{n(x.j)} {x.j === 1 ? 'partida' : 'partidas'}</small></button>)}</div></section>}
      <section><h2 className="subtitulo">{T.historial}</h2>
        {l.length ? <ul className="historial">{l.map((x, i) => { const j = juegoDe(x.i); return j && (
          <li key={`${x.c}-${i}`}><button type="button" onClick={() => escoge(j.id)}><span className={`modo-icono g-${grupoDe(j.id)}`}><IconoJuego de={j.id} /></span><span className="hi-que"><b>{j.t}</b><small>{[dichoOp(j, x.o), hace(x.c), x.lejos ? T.otroAparato : ''].filter(Boolean).join(' · ')}</small></span><span className="hi-como" data-g={x.g}><b>{x.g === 1 ? T.gano : x.g === 0 ? T.perdio : j.mide ? T.termino : T.empato}</b>{j.mide && x.m !== undefined && <small>{medida(j.mide, x.m)}</small>}</span></button></li>
        ); })}</ul> : <p className="suave">{T.vacio}</p>}
      </section>
      {fuera && <Hoja titulo={T.salirSeguro} alCerrar={() => setFuera(false)}><p>{T.salirSub}</p><div className="opciones"><button type="button" className="boton amarillo" onClick={() => setFuera(false)}>{T.meQuedo}</button><button type="button" className="boton rojo" onClick={() => void salir().then(() => setFuera(false))}>{T.siSalir}</button></div></Hoja>}
    </main>
  );
}
