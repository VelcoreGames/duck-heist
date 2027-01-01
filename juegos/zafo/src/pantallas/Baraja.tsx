import { useEffect, useRef, useState } from 'react';
import { conFichas } from '../baraja';
import { confeti, estalla, quieto, sacude } from '../efectos';
import { useEfectosMesa } from '../efectosMesa';
import { cierre, fichasDe, ganaron, quedaron, sinFichas, type DeMesa } from '../mesas';
import { codigoDe } from '../nube';
import { Arriba, Pestanas } from '../piezas/Arriba';
import { useAvisos } from '../piezas/Avisos';
import { CartaDe, Cuantas } from '../piezas/Baraja';
import { Carta } from '../piezas/Carta';
import { Cara } from '../piezas/Persona';
import { Tira } from '../piezas/Tira';
import { Reparte } from '../piezas/Tragos';
import { useCuenta, useDespierto } from '../reloj';
import { suena } from '../sonidos';
import type { Estado, Mesa } from '../tipos';
import { R, T, U, lista, mensajeError, modoDe } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';
import { J, esMesaNueva } from '../textosMesas';
import { useTic, type Conexion } from '../useSala';
import { Marcador } from './Marcador';
import { Caballos } from './MesaCaballos';
import { Casa, Escalera } from './MesaCasino';
import { Loteria, TablaGanadora } from './MesaLoteria';
import { Burro, Mentirosa } from './MesaManos';
import { Poker } from './MesaPoker';
import { Favores, Memorama } from './MesaMemorama';
import { Conquian, Presidente } from './MesaNaipes';
import { Papelitos } from './MesaPapelitos';
import { Autobus, Dudo, Piramide, Pirinola, TodosLosDados } from './MesaPeda';
import { ElRey } from './MesaRey';

const JUEGOS = { veintiuna: Casa, siete: Casa, mayor: Escalera, poker: Poker, caballos: Caballos, mentirosa: Mentirosa, burro: Burro, loteria: Loteria, rey: ElRey, piramide: Piramide, autobus: Autobus, pirinola: Pirinola, presidente: Presidente, dudo: Dudo, conquian: Conquian, memorama: Memorama, papelitos: Papelitos };

/** Los juegos de baraja y de casino. Aquí va lo que comparten; lo de cada juego está en su archivo Mesa*.tsx. */
export function Baraja({ estado, mesa: m, conexion, alSalir }: { estado: Estado; mesa: Mesa; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const { accion, ahora } = conexion;
  useTic(1000);
  useDespierto();
  const [marcador, setMarcador] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [avisar, avisos] = useAvisos(marcador);
  const marco = useRef<HTMLElement>(null);
  const saltar = new Date(m.saltar).getTime();
  const corre = useCuenta(m.fase === 'correr' ? saltar : 0, ahora) > 0;
  const cerrada = m.fase === 'resultado' || (m.fase === 'correr' && !corre);
  const mio = m.asientos.find(a => a.id === yo.id) ?? null, Juego = JUEGOS[m.juego];

  useEffect(() => { if (cerrada) window.scrollTo(0, 0); }, [cerrada, m.mano]);
  useEfectosMesa(marco, m, yo.id, marcador, sala.tragos);

  const nombre = (id: string | null | undefined) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const d: DeMesa = {
    estado, m, mio, ocupado, ahora, nombre, tu: id => (id === yo.id ? 'tú' : nombre(id)), indice: id => jugadores.findIndex(j => j.id === id),
    hacer: async (que, valor) => {
      if (ocupado) return false;
      setOcupado(true);
      try { await accion('mesa', { p_sala: sala.id, p_paso: m.paso, p_accion: que, p_valor: valor ?? null }); return true; }
      catch (e) { if (!['mano_cerrada', 'ya_jugaste'].includes(codigoDe(e))) { avisar({ texto: mensajeError(codigoDe(e)), malo: true }); sacude(marco.current?.querySelector('.mandos'), 7); } return false; }
      finally { setOcupado(false); }
    },
  };
  const faltan = m.faltan.filter(id => id !== yo.id);
  // En la Lotería las cartas salen con el reloj, sin que la base avise: cuando se acaban puede cerrar cualquiera.
  const seguir = saltar <= ahora() && (m.juego === 'loteria' || faltan.length > 0);

  return (
    <main className="pantalla mesa">
      <Arriba estado={estado} conexion={conexion} alSalir={alSalir} sub={m.fase === 'correr' && corre ? B.carrera(m.mano) : (B.va[m.juego] ?? U.mano)(m.mano, m.de)} fichas={conFichas(m.juego) && mio ? fichasDe(m, mio, corre) : undefined} />
      <Pestanas va={marcador ? 'marcador' : 'juego'} ir={p => setMarcador(p === 'marcador')} de={[{ id: 'juego', t: T.juego, icono: 'cartas' }, { id: 'marcador', t: T.marcador, icono: 'copa' }]} />
      {marcador ? <Marcador estado={estado} conexion={conexion} /> : (
        <section ref={marco} className={`baraja f-${modoDe(m.juego).color}`} data-juego={m.juego} aria-label={T.juego}>
          <Tira d={d} corre={corre} />
          {cerrada ? <FinDeMesa key={m.mano} d={d} /> : <>
            <Juego key={m.mano} d={d} />
            <Reparte estado={estado} />
            {seguir && <button type="button" className="enlace" disabled={ocupado} onClick={() => d.hacer('seguir')}>{m.juego === 'loteria' ? B.cerrar : R.seguirSin(faltan.map(nombre))}</button>}
          </>}
        </section>
      )}
      {avisos}
    </main>
  );
}

/** Lo que pasó en la mano y, en la última, cuántos puntos valieron las fichas y quién le debe a quién. */
function FinDeMesa({ d }: { d: DeMesa }) {
  const { m, estado: { yo, sala }, tu, nombre, indice } = d, c = cierre(m, yo.id, tu, sala.tragos), ultima = conFichas(m.juego) && m.mano >= m.de;
  const arriba = ganaron(m), cero = sinFichas(m).filter(id => d.estado.jugadores.find(j => j.id === id)?.activo);
  const gane = conFichas(m.juego) ? (d.mio?.gana ?? 0) > 0 : m.juego === 'papelitos' ? m.puntos[yo.id] === 5 : m.gano === yo.id, Q = (id: string) => (id === yo.id ? 'Tú' : nombre(id));
  // La carrera la termina cada celular con su reloj, así que el resultado suena aquí.
  useEffect(() => { if (m.fase === 'correr' && d.mio?.gana) suena(gane ? 'bien' : 'mal'); }, []);
  useEffect(() => { if (gane && !quieto()) { confeti(ultima || !conFichas(m.juego) ? 80 : 34, 0.25); estalla(document.querySelector('.cierre h1'), undefined, 18, 0.25); } }, []);
  return (
    <div className="ronda cierre">
      <div className="ronda-titulo entra" role="status"><h1>{c.titulo}</h1>{c.sub && <p className="suave">{c.sub}</p>}
        {ultima && cero.length > 0 && <p><strong>{B.sinFichas(lista(cero.map(tu)), cero.length > 1)} {arriba.length > 1 ? R.empatan(arriba.map(tu)) : m.gano === yo.id ? R.ganaste : m.gano ? R.gana(nombre(m.gano)) : B.empatados}.</strong></p>}</div>
      {(m.juego === 'veintiuna' || m.juego === 'siete') && m.mesa.length > 0 && <div className="pano chico-pano"><b>{B.casa}</b><span className="cartas">{m.mesa.map((n, i) => <span key={i} data-c={`casa ${i} ${n}`}><CartaDe juego={m.juego} n={n} /></span>)}</span></div>}
      {m.juego === 'poker' && m.mesa.length > 0 && <div className="pano chico-pano"><span className="cartas">{m.mesa.map((n, i) => <span key={i} data-c={`mesa ${i} ${n}`}><CartaDe juego={m.juego} n={n} /></span>)}</span></div>}
      {m.juego === 'mentirosa' && m.ultimo && <p className="centrado parejo">{cronicaMesa(m.juego, m.ultimo, yo.id, nombre)}</p>}
      {m.juego === 'loteria' && m.gano && <TablaGanadora m={m} />}
      {esMesaNueva(m.juego) && m.juego !== 'memorama' && m.ultimo && <p className="centrado parejo">{cronicaMesa(m.juego, m.ultimo, yo.id, nombre, sala.tragos)}</p>}
      {m.juego === 'dudo' && m.dato.abierto && <div className="pano dudo-pano"><b>{J.hubo(m.dato.abierto.hubo, m.dato.abierto.cara)}</b><TodosLosDados d={d} /></div>}
      {!conFichas(m.juego) && (m.puntos[yo.id] ?? 0) > 0 && <p className="sumaste">{R.sumaste(m.puntos[yo.id])}</p>}
      {c.filas.length > 0 && <ul className="filas" data-muchas={c.filas.length > 6 || undefined}>{c.filas.map((f, i) => (
        <li key={f.id} data-marca={f.marca || undefined} style={{ animationDelay: `${0.08 * i}s` }}>
          <Cara nombre={nombre(f.id)} i={indice(f.id)} /><span className="fila-texto"><b>{Q(f.id)}</b><small>{f.detalle}</small></span>
          {f.cartas.length > 0 && <span className="cartas fila-cartas">{f.cartas.map((n, k) => <CartaDe key={k} juego={m.juego} n={n} chica />)}</span>}
          {f.n && <span className="fila-n">{f.n}</span>}
        </li>
      ))}</ul>}
      {m.juego === 'memorama' && <Favores d={d} />}
      {ultima && <>
        <h2 className="subtitulo centrado">{arriba.length > 1 ? R.empatan(arriba.map(tu)) : m.gano ? B.ganoMesa(tu(m.gano)) : B.empatados}</h2>
        {(m.puntos[yo.id] ?? 0) > 0 && <p className="sumaste">{R.sumaste(m.puntos[yo.id])}</p>}
        <ul className="filas" aria-label={B.acabo}>{quedaron(m).map(x => (
          <li key={x.id} data-marca={arriba.includes(x.id) || undefined}><Cara nombre={nombre(x.id)} i={indice(x.id)} /><span className="fila-texto"><b>{Q(x.id)}</b><small><Cuantas n={x.n} /></small></span>{x.puntos > 0 && <span className="fila-n">{B.mas(x.puntos)}</span>}</li>
        ))}</ul>
      </>}
      {m.debe && m.prenda !== null && m.gano && <>
        <p className="centrado parejo"><strong>{B.leDebe(tu(m.debe), tu(m.gano))}</strong></p>
        <div className="prenda brillo"><Carta num={m.prenda} /></div>
      </>}
      <Reparte estado={d.estado} />
      <div className="crece" />
      {conFichas(m.juego) && m.mano === m.de - 1 && <p className="suave centrado">{B.yaCasi}</p>}
      <button type="button" className="boton amarillo pegado" disabled={d.ocupado} onClick={() => d.hacer('siguiente')}>{m.mano < m.de ? (m.juego === 'caballos' ? B.otraCarrera : m.juego === 'loteria' ? B.otraTabla : J.sigue[m.juego] ?? B.siguiente) : R.verGanador}</button>
    </div>
  );
}
