import { useEffect, useRef, useState } from 'react';
import { codigoDe } from '../nube';
import { Arriba, Pestanas } from '../piezas/Arriba';
import { useAvisos } from '../piezas/Avisos';
import { Carta } from '../piezas/Carta';
import { Hoja } from '../piezas/Hoja';
import { Dorso, Figura, Naipe } from '../piezas/Naipe';
import { Cara } from '../piezas/Persona';
import { PALOS, nombreNaipe, ordenar, sePuede, sigueEn, valorDe } from '../naipes';
import { useDespierto } from '../reloj';
import type { Estado, Ultima as Mesa } from '../tipos';
import { R, T, U, cronicaUltima, mensajeError } from '../textos';
import { useTic, type Conexion } from '../useSala';
import { Marcador } from './Marcador';

type Accion = 'jugar' | 'tomar' | 'pasar' | 'cantar' | 'cachar' | 'saltar' | 'siguiente';

/** Última carta: por turnos, igualar color o número hasta quedarse sin cartas. */
export function Ultima({ estado, ultima: u, conexion, alSalir }: { estado: Estado; ultima: Mesa; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const { accion, ahora } = conexion;
  useTic(1000);
  useDespierto();
  const [marcador, setMarcador] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [avisar, avisos] = useAvisos(marcador);
  // Las que van con todo primero piden un color, y "Me debes una" también a quién.
  const [pide, setPide] = useState<{ naipe: number; color: number | null } | null>(null);
  const tira = useRef<HTMLOListElement>(null);

  const nombre = (id: string | null) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const tu = (id: string | null) => (id === yo.id ? 'tú' : nombre(id));
  const mio = u.turno === yo.id && u.fase === 'jugar', entreDos = u.orden.length === 2;
  const pasado = (t: string) => new Date(t).getTime() <= ahora();
  const sirve = (n: number) => mio && (u.robada === null || u.robada === n) && sePuede(u, n);
  const hayQueTomar = mio && u.robada === null && !u.mias.some(sirve);

  useEffect(() => { setPide(null); }, [u.mano, u.turno, u.fase]);
  useEffect(() => { if (u.fase === 'resultado') window.scrollTo(0, 0); }, [u.fase, u.mano]);
  // Con mucha gente la tira se recorre sola para que se vea a quién le toca.
  useEffect(() => { tira.current?.querySelector('[data-turno]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [u.turno]);

  const hacer = async (que: Accion, { naipe = null, color = null, para = null }: { naipe?: number | null; color?: number | null; para?: string | null } = {}) => {
    if (ocupado) return;
    setOcupado(true); setPide(null);
    try { await accion('ultima', { p_sala: sala.id, p_paso: u.paso, p_accion: que, p_naipe: naipe, p_color: color, p_para: para }); }
    catch (e) { avisar({ texto: mensajeError(codigoDe(e)), malo: true }); }
    finally { setOcupado(false); }
  };
  const otros = u.orden.filter(id => id !== yo.id);
  const jugar = (naipe: number, color: number | null = null, para: string | null = null) => {
    if (valorDe(naipe) < 13) return void hacer('jugar', { naipe });
    if (color === null || (valorDe(naipe) === 14 && !para && otros.length > 1)) return setPide({ naipe, color });
    void hacer('jugar', { naipe, color, para: valorDe(naipe) === 14 ? para ?? otros[0] : null });
  };

  const sub = !u.voy ? U.entras : !mio ? U.sigue(tu(sigueEn(u, u.turno))) : u.robada !== null ? U.teSalio(nombreNaipe(u.robada)) : hayQueTomar ? U.noTienes : U.escoge;
  const olvido = u.callado && u.callado !== yo.id && pasado(u.cachar) ? u.callado : null;

  return (
    <main className="pantalla mesa">
      <Arriba estado={estado} conexion={conexion} alSalir={alSalir} sub={U.mano(u.mano, u.de)} />
      <Pestanas va={marcador ? 'marcador' : 'juego'} ir={p => setMarcador(p === 'marcador')} de={[{ id: 'juego', t: T.juego, icono: 'cartas' }, { id: 'marcador', t: T.marcador, icono: 'copa' }]} />

      {marcador ? <Marcador estado={estado} conexion={conexion} /> : u.fase === 'resultado' ? <FinDeMano u={u} estado={estado} ocupado={ocupado} seguir={() => hacer('siguiente')} /> : (
        <section className="ultima" aria-label={T.juego}>
          <ol ref={tira} className="tira" aria-label={U.jugadores}>{u.orden.map(id => (
            <li key={id} data-turno={u.turno === id || undefined} aria-label={U.quedan(id === yo.id ? T.tu(yo.nombre) : nombre(id), u.cuantas[id] ?? 0)}>
              <span className="tira-cara"><Cara nombre={nombre(id)} i={jugadores.findIndex(j => j.id === id)} /><span className="tira-n" data-una={u.cuantas[id] === 1 || undefined}>{u.cuantas[id] ?? 0}</span></span>
              <span className="tira-nombre">{id === yo.id ? 'Tú' : nombre(id)}</span>
            </li>
          ))}</ol>

          <div className="ronda-titulo" aria-live="polite">
            <h1>{mio ? U.teToca : U.leToca(nombre(u.turno))}</h1>
            <p className="suave">{sub}</p>
          </div>

          <div className="ultima-mesa" role="group" aria-label={U.mesa}>
            <button type="button" className="monton" data-suena="saca" data-llama={hayQueTomar || undefined} disabled={!mio || u.robada !== null || ocupado} aria-label={U.monton(u.monton)} onClick={() => hacer('tomar')}><Dorso /><span className="monton-t">{U.tomar}</span></button>
            <div className="descarte">{u.mesa.map((n, i) => <span key={`${u.paso - (u.mesa.length - 1 - i)} ${n}`} data-lugar={u.mesa.length - 1 - i} aria-hidden={i < u.mesa.length - 1 || undefined}><Naipe n={n} /></span>)}</div>
            <div className={`va-color f-${PALOS[u.color].color}`} role="img" aria-label={U.va(PALOS[u.color].t)}><Figura palo={u.color} /><b>{PALOS[u.color].t}</b></div>
          </div>

          <p className="ultima-paso" role="status">{u.ultimo ? cronicaUltima(u.ultimo, yo.id, nombre, entreDos) : ''}</p>
          {u.callado === yo.id && <button type="button" className="boton amarillo cantar" data-suena="verde" disabled={ocupado} onClick={() => hacer('cantar')}>{U.ultima}</button>}
          {olvido && u.voy && <button type="button" className="boton rojo" data-suena="vencida" disabled={ocupado} onClick={() => hacer('cachar')}>{U.noCanto(nombre(olvido))} {U.cachar}</button>}
          {u.robada !== null && mio && <button type="button" className="enlace" data-suena="paso" disabled={ocupado} onClick={() => hacer('pasar')}>{U.quedarmela}</button>}
          {!mio && pasado(u.saltar) && <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('saltar')}>{U.saltar(nombre(u.turno))}</button>}
          <div className="crece" />
          {u.voy && <div className="manita" role="group" aria-label={U.tuMano} data-turno={mio || undefined} data-n={u.mias.length > 18 ? 'muchas' : u.mias.length > 10 ? 'varias' : undefined}>{ordenar(u.mias).map(n => (
            <button key={n} type="button" data-suena="lanza" data-sirve={sirve(n) || undefined} disabled={!sirve(n) || ocupado} onClick={() => jugar(n)}><Naipe n={n} /></button>
          ))}</div>}
        </section>
      )}

      {pide && (pide.color === null
        ? <Hoja titulo={U.queColor} alCerrar={() => setPide(null)}><div className="colores">{PALOS.map((p, i) => <button key={p.t} type="button" data-suena="escoge" className={`f-${p.color}`} onClick={() => jugar(pide.naipe, i)}><Figura palo={i} /><b>{p.t}</b></button>)}</div></Hoja>
        : <Hoja titulo={U.quienToma} alCerrar={() => setPide(null)}><div className="personas">{otros.map(id => <button key={id} type="button" className="persona" data-suena="lanza" onClick={() => jugar(pide.naipe, pide.color, id)}><Cara nombre={nombre(id)} i={jugadores.findIndex(j => j.id === id)} /><span className="nombre">{nombre(id)}</span><small className="persona-n">{T.cartasMano(u.cuantas[id] ?? 0)}</small></button>)}</div></Hoja>)}
      {avisos}
    </main>
  );
}

/** Quién ganó la mano, con cuántas cartas se quedó cada quien y el favor que sale debiendo quien acabó con más. */
function FinDeMano({ u, estado: { yo, jugadores }, ocupado, seguir }: { u: Mesa; estado: Estado; ocupado: boolean; seguir: () => void }) {
  const nombre = (id: string | null) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const filas = Object.entries(u.quedan).sort((a, b) => a[1] - b[1]);
  return (
    <section className="ronda f-ultima" aria-label={T.juego}>
      <div className="ronda-titulo entra" role="status"><h1>{u.gano === yo.id ? U.ganasteMano : U.ganoMano(nombre(u.gano))}</h1></div>
      {(u.puntos[yo.id] ?? 0) > 0 && <p className="sumaste">{R.sumaste(u.puntos[yo.id])}</p>}
      {u.debe && u.prenda !== null && <>
        <p className="centrado parejo"><strong>{u.debe === yo.id ? U.debes(nombre(u.gano)) : u.gano === yo.id ? U.teDebe(nombre(u.debe)) : U.leDebe(nombre(u.debe), nombre(u.gano))}</strong></p>
        <div className="prenda"><Carta num={u.prenda} /></div>
      </>}
      <ul className="filas">{filas.map(([id, n], i) => (
        <li key={id} data-marca={id === u.gano || undefined} style={{ animationDelay: `${0.12 * i}s` }}>
          <Cara nombre={nombre(id)} i={jugadores.findIndex(j => j.id === id)} /><span className="fila-texto"><b>{id === yo.id ? 'Tú' : nombre(id)}</b><small>{n ? T.cartasMano(n) : U.sinCartas(id === yo.id)}</small></span>{(u.puntos[id] ?? 0) > 0 && <span className="fila-n">{U.mas(u.puntos[id])}</span>}
        </li>
      ))}</ul>
      <div className="crece" />
      <button type="button" className="boton amarillo pegado" disabled={ocupado} onClick={seguir}>{u.mano < u.de ? U.siguiente : R.verGanador}</button>
    </section>
  );
}
