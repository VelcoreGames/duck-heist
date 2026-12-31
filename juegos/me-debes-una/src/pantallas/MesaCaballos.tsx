import { useEffect, useRef, useState } from 'react';
import { PALOS_ES, carrera, paloEspanol } from '../baraja';
import { ESPANOLES, META, FIGURAS_ESPANOLAS } from '../dibujos';
import { brinca, chorro, coloresDe } from '../efectos';
import type { DeMesa } from '../mesas';
import { CartaDe, Titulo } from '../piezas/Baraja';
import { Trazos } from '../piezas/Carta';
import { Cara } from '../piezas/Persona';
import { suena } from '../sonidos';
import type { DatoCaballos } from '../tipos';
import { B } from '../textosBaraja';
import { useTic } from '../useSala';
import { Apostar } from './MesaCasino';

const Caballo = ({ palo }: { palo: number }) => <span className="caballo"><Trazos d={FIGURAS_ESPANOLAS[1]} /><i><Trazos d={ESPANOLES[palo]} /></i></span>;

/** Carrera de caballos: cada quien le va a un palo y las cartas los van moviendo. */
export function Caballos({ d }: { d: DeMesa }) {
  const { m, mio, hacer, ocupado } = d;
  const [palo, setPalo] = useState<number | null>(() => (mio?.jugada ? Number(mio.jugada) : null));
  if (m.fase === 'correr') return <Pista d={d} />;
  const escoge = (i: number) => { setPalo(i); if (mio?.listo && mio.jugada !== `${i}`) void hacer('apostar', { n: mio.apuesta, palo: i }); };
  return <Apostar d={d} valor={{ palo }} puede={palo !== null} titulo={B.caballo} nota={B.pagoTriple} arriba={
    <div className="caballos-escoge" role="group" aria-label={B.caballo}>{PALOS_ES.map((p, i) => (
      <button key={p.t} type="button" data-suena="escoge" className={`f-${p.color}`} aria-pressed={palo === i} aria-label={B.elCaballo(p.t.toLowerCase())} disabled={!mio?.juega || ocupado} onClick={() => escoge(i)}><Caballo palo={i} /><b>{p.t}</b></button>
    ))}</div>
  } />;
}

/** La carrera ya está decidida; cada celular la enseña con el mismo reloj. */
function Pista({ d }: { d: DeMesa }) {
  const { m, mio, ahora, nombre, indice } = d, dato = m.dato as DatoCaballos;
  useTic(120);
  const c = carrera(dato, (ahora() - new Date(m.desde).getTime()) / 1000), pista = useRef<HTMLDivElement>(null), antes = useRef(c.van);
  const [ultima, k] = c.ultima ?? [-1, 1], cual = ultima < 0 ? null : paloEspanol(ultima), nom = cual === null ? '' : PALOS_ES[cual].t.toLowerCase();
  useEffect(() => {
    if (c.van === antes.current) return;
    antes.current = c.van;
    if (c.van % 3 === 1) suena('galope', { db: -5 });
    if (k < 0) suena('paso', { db: -4 });
    const e = pista.current?.querySelector(`[data-palo="${cual}"] .caballo`);
    if (k < 0) brinca(e, 0.8); else chorro(e, { cuantos: 4, colores: ['#d9c7a0', '#b89f70'], formas: ['humo'], fuerza: [20, 90], g: -30, roce: 3, tam: [5, 10], crece: 14 });
    if (c.van === dato.pasos.length) chorro(e, { cuantos: 26, colores: coloresDe(e), fuerza: [160, 420] });
  }, [c.van]);
  const van = m.asientos.filter(a => a.jugada !== null && a.apuesta > 0);
  return (
    <>
      <div className="pista-arriba">
        <span className="pista-carta" key={c.van}><CartaDe juego={m.juego} n={ultima} /></span>
        <Titulo t={cual === null ? B.arrancan : c.van === dato.pasos.length ? B.ganoCaballo(nom) : k < 0 ? B.seRegresa(nom) : B.avanza(nom)} sub={mio?.jugada ? B.leVas(PALOS_ES[Number(mio.jugada)].t.toLowerCase()) : undefined} />
      </div>
      <div ref={pista} className="pista" role="img" aria-label={B.pista}>
        <div className="pista-lados"><span />{m.mesa.map((n, i) => <span key={i} data-ya={i < c.lados || undefined}><CartaDe juego={m.juego} n={i < c.lados ? n : -1} chica /></span>)}<span className="pista-meta"><Trazos d={META} /></span></div>
        {PALOS_ES.map((p, i) => (
          <div key={p.t} className={`carril f-${p.color}`} data-palo={i} data-mio={mio?.jugada === `${i}` || undefined}>
            <span className="carril-van">{van.filter(a => a.jugada === `${i}`).map(a => <Cara key={a.id} nombre={nombre(a.id)} i={indice(a.id)} />)}</span>
            <span className="carril-anda" style={{ transform: `translateX(${c.donde[i] * 100}%)` }}><Caballo palo={i} /></span>
          </div>
        ))}
      </div>
    </>
  );
}
