import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { codigoDe } from '../nube';
import { Arriba, Pestanas } from '../piezas/Arriba';
import { useAvisos } from '../piezas/Avisos';
import { Carta } from '../piezas/Carta';
import { Hoja } from '../piezas/Hoja';
import { Dorso, Figura, Naipe } from '../piezas/Naipe';
import { Cara } from '../piezas/Persona';
import { useArrastre } from '../arrastra';
import { deDonde, soltar, yaCayo } from '../sueltas';
import { aro, brinca, chorro, coloresDe, confeti, daVuelta, estalla, grita, llega, sacude, trae, useAcomodo, vuela, type Lugar } from '../efectos';
import { viajes } from '../movimientos';
import { PALOS, daDe, nombreNaipe, ordenar, paloDe, sePuede, sigueEn, valorDe } from '../naipes';
import { useDespierto } from '../reloj';
import { Reparte } from '../piezas/Tragos';
import type { Estado, Ultima as Mesa } from '../tipos';
import { R, T, U, cronicaUltima, mensajeError, modoDe } from '../textos';
import { useTic, type Conexion } from '../useSala';
import { Marcador } from './Marcador';

type Accion = 'jugar' | 'tomar' | 'pasar' | 'cantar' | 'cachar' | 'saltar' | 'siguiente';

/** Última carta y Sin piedad: por turnos, igualar color o número hasta quedarse sin cartas. */
export function Ultima({ estado, ultima: u, conexion, alSalir }: { estado: Estado; ultima: Mesa; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const { accion, ahora } = conexion;
  useTic(1000);
  useDespierto();
  const [marcador, setMarcador] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [avisar, avisos] = useAvisos(marcador);
  // Las que van con todo primero piden un color. "Me debes una" y el 7 de Sin piedad piden a quién.
  const [pide, setPide] = useState<{ naipe: number; color: number | null } | null>(null);
  const tira = useRef<HTMLOListElement>(null), mesa = useRef<HTMLDivElement>(null), manita = useRef<HTMLDivElement>(null);
  const antes = useRef<Mesa | null>(null);
  // Mientras escoge color o a quién, la carta que trajo con el dedo espera en la mesa.
  const espera = useRef<((bien: boolean) => void) | null>(null), contesta = (bien: boolean) => { espera.current?.(bien); espera.current = null; };
  const [voy, setVoy] = useState<number | null>(null);

  const nombre = (id: string | null) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const tu = (id: string | null) => (id === yo.id ? 'tú' : nombre(id));
  const mio = u.turno === yo.id && u.fase === 'jugar', entreDos = u.orden.length === 2, piedad = sala.tipo === 'piedad', estoyFuera = u.fuera?.includes(yo.id);
  const pasado = (t: string) => new Date(t).getTime() <= ahora();
  const sirve = (n: number) => mio && (u.robada === null || u.robada === n) && sePuede(u, n);
  // Sin ayuda se puede tocar cualquiera, y el juego no dice si ya no queda más que tomar.
  const toca = (n: number) => (sala.ayuda ? sirve(n) : mio && (u.robada === null || u.robada === n));
  const hayQueTomar = sala.ayuda && mio && u.robada === null && !u.mias.some(sirve);

  const dejar = () => { setPide(null); contesta(false); };
  useEffect(dejar, [u.mano, u.turno, u.fase]);
  useEffect(() => { if (u.fase === 'resultado') window.scrollTo(0, 0); }, [u.fase, u.mano]);
  // Con mucha gente la tira se recorre sola para que se vea a quién le toca.
  useEffect(() => { tira.current?.querySelector('[data-turno]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [u.turno]);

  useAcomodo(manita, u.mias.join());
  // Las cartas viajan: de la mano de quien juega a la mesa, y del montón a quien toma.
  useLayoutEffect(() => {
    const a = antes.current;
    antes.current = u;
    const v = viajes(a, u), q = (s: string) => mesa.current?.querySelector(s), monton = q('.monton .naipe');
    const cara = (id: string | null): Element | null | undefined => tira.current?.querySelector(`[data-j="${id}"] .cara`);
    const mia = (n: number) => manita.current?.querySelector(`[data-k="${n}"] .naipe`);
    if (v.reparte) { [...u.mias].sort((x, y) => x - y).forEach((n, i) => trae(mia(n), monton, monton, (document.querySelector('.cortina') ? 400 : 120) + Math.min(i, 12) * 65)); return; }
    let cae = 0;
    const especiales = ['canto', 'fuera', 'pila'], conFuerza = !!v.puso && !!v.grita && !especiales.includes(v.grita.que);
    if (v.puso) {
      const arriba = q("[data-lugar='0']"), mio = v.puso.quien === yo.id;
      const s = mio ? deDonde(v.puso.naipe) : null, de: Lugar = s?.r ?? cara(v.puso.quien) ?? tira.current;
      cae = s?.dedo ? 210 : 400;
      llega(arriba, de, { dura: cae, alto: s?.dedo ? 6 : mio ? 40 : 10, giro: s?.dedo ? 0 : mio ? -24 : 60, alLlegar: () => {
        const c = arriba?.querySelector('.naipe'), especial = conFuerza;
        aro(c, coloresDe(c)[0], especial ? 150 : 60);
        if (especial) { sacude(mesa.current, v.grita!.que === 'debes' ? 13 : 7); estalla(c, coloresDe(c), v.grita!.que === 'debes' ? 34 : 18); }
        else chorro(c, { cuantos: 7, colores: coloresDe(c), fuerza: [110, 260], g: 500, tam: [6, 10] });
      } });
    }
    for (const { quien, n } of v.tomaron) if (quien !== yo.id) for (let i = 0; i < Math.min(n, 4); i++) vuela(monton, monton, cara(quien), { espera: cae + 80 + i * 130, dura: 420, giro: 90, alLlegar: () => brinca(cara(quien)) });
    for (const [de, a] of v.cambian) for (let i = 0; i < Math.min(3, u.cuantas[a] ?? 0); i++) vuela(monton, cara(de), cara(a), { espera: cae + 120 + i * 90, dura: 620, alto: 60, giro: 180, alLlegar: i ? undefined : () => brinca(cara(a)) });
    const mano = v.cambian.find(([, a]) => a === yo.id);
    const tapada = deDonde(-1);
    yaCayo();
    v.mias.slice(0, 12).forEach((n, i) => (tapada && !i ? trae(mia(n), monton, tapada.r) : trae(mia(n), monton, mano ? cara(mano[0]) : monton, cae + (mano ? 260 + i * 45 : 60 + i * 130))));
    const t = v.grita && setTimeout(() => {
      const { quien, que, n } = v.grita!;
      if (que === 'voltea') { daVuelta(q('.descarte'), u.sentido); for (const c of tira.current?.querySelectorAll('.cara') ?? []) brinca(c, 1.18); }
      if (que === 'color' || que === 'debes') { const c = q('.va-color'); brinca(c, 1.3); estalla(c, coloresDe(c), 14); }
      if (que === 'cacho' || que === 'salta' || que === 'toma' || que === 'debes' || que === 'fuera') sacude(cara(quien), que === 'fuera' ? 14 : 6);
      if (que === 'fuera') chorro(cara(quien), { cuantos: 10, colores: ['#6b5a77', '#8b7a96'], formas: ['humo'], fuerza: [40, 190], g: -60, roce: 3, tam: [8, 16], crece: 22 });
      if (que === 'canto' || que === 'todos') estalla(cara(quien), ['#ffc42e', '#fff'], 16);
      // Sobre la carta cuando es para todos: arriba taparía de quién es el turno.
      const pila = q('.descarte')?.getBoundingClientRect();
      grita(quien === null ? pila && new DOMRect(pila.x, pila.y + pila.height / 2 + 24, pila.width, 0) : cara(quien), que === 'toma' ? U.mas(n ?? 2) : que === 'debes' ? U.mas(n ?? 3) : U.gritos[que], que === 'canto' || que === 'todos' ? 'feliz' : ['voltea', 'color', 'cambio', 'pasan', 'tira'].includes(que) ? 'neutro' : 'malo');
    }, cae + 40);
    return () => { if (t) clearTimeout(t); };
  }, [u.mano, u.paso, u.fase]);

  const hacer = async (que: Accion, { naipe = null, color = null, para = null }: { naipe?: number | null; color?: number | null; para?: string | null } = {}) => {
    if (ocupado) return false;
    setOcupado(true); setPide(null);
    try { await accion('ultima', { p_sala: sala.id, p_paso: u.paso, p_accion: que, p_naipe: naipe, p_color: color, p_para: para }); return true; }
    catch (e) { avisar({ texto: mensajeError(codigoDe(e)), malo: true }); return false; }
    finally { setOcupado(false); setVoy(null); }
  };
  const otros = u.orden.filter(id => id !== yo.id);
  /** Dice si se pudo. Cuando falta escoger algo, contesta hasta que lo escogen. */
  const jugar = (naipe: number, color: number | null = null, para: string | null = null): boolean | Promise<boolean> => {
    const c = manita.current?.querySelector(`[data-k="${naipe}"]`);
    if (!sePuede(u, naipe)) { avisar({ texto: mensajeError(u.pila > 0 ? 'no_alcanza' : 'no_se_puede'), malo: true }); sacude(c, 7); return false; }
    soltar(c);
    const aAlguien = valorDe(naipe) === 14 || (piedad && valorDe(naipe) === 7 && u.mias.length > 1);
    if ((paloDe(naipe) === null && color === null) || (aAlguien && !para && otros.length > 1)) { setPide({ naipe, color }); return new Promise(r => { espera.current ??= r; }); }
    if (paloDe(naipe) !== null) setVoy(naipe);
    return hacer('jugar', { naipe, color, para: aAlguien ? para ?? otros[0] : null }).then(bien => { contesta(bien); return bien; });
  };
  useArrastre([
    { de: '.manita button', a: '.descarte', si: mio && !ocupado && !pide, suelta: n => jugar(n) },
    { de: '.monton', a: '.manita', si: mio && u.robada === null && !ocupado && !pide, nueva: true, suena: 'saca', suelta: () => hacer('tomar') },
  ]);

  const debo = mio && u.pila > 0;
  const sub = estoyFuera ? U.estasFuera : !u.voy ? U.entras : debo ? (hayQueTomar ? U.sinContestar(u.pila) : U.contesta(daDe(u.mesa[u.mesa.length - 1]), u.pila)) : !mio ? U.sigue(tu(sigueEn(u, u.turno))) : u.robada !== null ? U.teSalio(nombreNaipe(u.robada)) : hayQueTomar ? (piedad ? U.tomarHasta : U.noTienes) : sala.ayuda ? U.escoge : U.ponOToma;
  const olvido = u.callado && u.callado !== yo.id && pasado(u.cachar) ? u.callado : null;

  return (
    <main className="pantalla mesa">
      <Arriba estado={estado} conexion={conexion} alSalir={alSalir} sub={U.mano(u.mano, u.de)} />
      <Pestanas va={marcador ? 'marcador' : 'juego'} ir={p => setMarcador(p === 'marcador')} de={[{ id: 'juego', t: T.juego, icono: 'cartas' }, { id: 'marcador', t: T.marcador, icono: 'copa' }]} />

      {marcador ? <Marcador estado={estado} conexion={conexion} /> : u.fase === 'resultado' ? <FinDeMano u={u} estado={estado} ocupado={ocupado} seguir={() => hacer('siguiente')} /> : (
        <section className="ultima" aria-label={T.juego}>
          <ol ref={tira} className="tira" aria-label={U.jugadores}>{u.orden.map(id => (
            <li key={id} data-j={id} data-turno={u.turno === id || undefined} aria-label={U.quedan(id === yo.id ? T.tu(yo.nombre) : nombre(id), u.cuantas[id] ?? 0)}>
              <span className="tira-cara"><Cara i={jugadores.findIndex(j => j.id === id)} /><span className="tira-n" data-una={u.cuantas[id] === 1 || undefined}>{u.cuantas[id] ?? 0}</span></span>
              <span className="tira-nombre">{id === yo.id ? 'Tú' : nombre(id)}</span>
            </li>
          ))}{u.fuera?.map(id => <li key={id} data-j={id} data-fuera aria-label={`${nombre(id)}: ${U.quedoFuera}`}><span className="tira-cara"><Cara i={jugadores.findIndex(j => j.id === id)} /></span><span className="tira-nombre">{U.fuera}</span></li>)}</ol>

          <div className="ronda-titulo" aria-live="polite">
            <h1 key={u.turno} className="asoma">{mio ? U.teToca : U.leToca(nombre(u.turno))}</h1>
            <p className="suave">{sub}</p>
          </div>

          <div ref={mesa} className="ultima-mesa" role="group" aria-label={U.mesa}>
            <button type="button" className="monton" data-suena="saca" data-llama={hayQueTomar || undefined} disabled={!mio || u.robada !== null || ocupado} aria-label={debo ? U.tomarPila(u.pila) : U.monton(u.monton)} onClick={() => hacer('tomar')}><Dorso /><span className="monton-t">{debo ? U.tomarPila(u.pila) : U.tomar}</span></button>
            <div className="descarte">{u.mesa.map((n, i) => <span key={`${u.paso - (u.mesa.length - 1 - i)} ${n}`} data-lugar={u.mesa.length - 1 - i} aria-hidden={i < u.mesa.length - 1 || undefined}><Naipe n={n} /></span>)}{u.pila > 0 && <b key={u.pila} className="pila" role="img" aria-label={U.seJuntan(u.pila)}>{U.mas(u.pila)}</b>}</div>
            <div className={`va-color f-${PALOS[u.color].color}`} role="img" aria-label={U.va(PALOS[u.color].t)}><Figura palo={u.color} /><b>{PALOS[u.color].t}</b></div>
          </div>

          <p className="ultima-paso" role="status">{u.ultimo ? cronicaUltima(u.ultimo, yo.id, nombre, entreDos, piedad) : ''}</p>
          {u.callado === yo.id && <button type="button" className="boton amarillo cantar" data-suena="verde" disabled={ocupado} onClick={() => hacer('cantar')}>{U.ultima}</button>}
          {olvido && u.voy && <button type="button" className="boton rojo" data-suena="vencida" disabled={ocupado} onClick={() => hacer('cachar')}>{U.noCanto(nombre(olvido))} {U.cachar}</button>}
          {u.robada !== null && mio && !piedad && <button type="button" className="enlace" data-suena="paso" disabled={ocupado} onClick={() => hacer('pasar')}>{U.quedarmela}</button>}
          {!mio && pasado(u.saltar) && <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('saltar')}>{U.saltar(nombre(u.turno))}</button>}
          <div className="crece" />
          {u.voy && <div ref={manita} className="manita" role="group" aria-label={U.tuMano} data-turno={mio || undefined} data-n={piedad && u.mias.length > 21 ? 'todas' : u.mias.length > 18 ? 'muchas' : u.mias.length > 10 ? 'varias' : undefined}>{ordenar(u.mias).map((n, i) => (
            <button key={n} type="button" data-suena="lanza" data-k={n} data-voy={voy === n || undefined} style={{ '--i': i } as CSSProperties} data-sirve={toca(n) || undefined} disabled={!toca(n) || ocupado} onClick={() => void jugar(n)}><Naipe n={n} /></button>
          ))}</div>}
        </section>
      )}

      {pide && (pide.color === null && paloDe(pide.naipe) === null
        ? <Hoja titulo={U.queColor} alCerrar={dejar}><div className="colores">{PALOS.map((p, i) => <button key={p.t} type="button" data-suena="escoge" className={`f-${p.color}`} onClick={() => void jugar(pide.naipe, i)}><Figura palo={i} /><b>{p.t}</b></button>)}</div></Hoja>
        : <Hoja titulo={valorDe(pide.naipe) === 7 ? U.conQuien : U.quienToma} alCerrar={dejar}><div className="personas">{otros.map(id => <button key={id} type="button" className="persona" data-suena="lanza" onClick={() => void jugar(pide.naipe, pide.color, id)}><Cara i={jugadores.findIndex(j => j.id === id)} /><span className="nombre">{nombre(id)}</span><small className="persona-n">{T.cartasMano(u.cuantas[id] ?? 0)}</small></button>)}</div></Hoja>)}
      {avisos}
    </main>
  );
}

/** Quién ganó la mano, con cuántas cartas se quedó cada quien y el favor que sale debiendo quien acabó con más. */
function FinDeMano({ u, estado, ocupado, seguir }: { u: Mesa; estado: Estado; ocupado: boolean; seguir: () => void }) {
  const { sala, yo, jugadores } = estado;
  const nombre = (id: string | null) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const filas = Object.entries(u.quedan).sort((a, b) => a[1] - b[1]);
  useEffect(() => { if (u.gano === yo.id) confeti(70, 0.25); }, []);
  return (
    <section className={`ronda f-${modoDe(sala.tipo).color}`} aria-label={T.juego}>
      <div className="ronda-titulo entra" role="status"><h1>{u.gano === yo.id ? U.ganasteMano : U.ganoMano(nombre(u.gano))}</h1></div>
      {(u.puntos[yo.id] ?? 0) > 0 && <p className="sumaste">{R.sumaste(u.puntos[yo.id])}</p>}
      {u.debe && u.prenda !== null && <>
        <p className="centrado parejo"><strong>{u.debe === yo.id ? U.debes(nombre(u.gano)) : u.gano === yo.id ? U.teDebe(nombre(u.debe)) : U.leDebe(nombre(u.debe), nombre(u.gano))}</strong></p>
        <div className="prenda brillo"><Carta num={u.prenda} /></div>
      </>}
      <ul className="filas">{filas.map(([id, n], i) => (
        <li key={id} data-marca={id === u.gano || undefined} style={{ animationDelay: `${0.12 * i}s` }}>
          <Cara i={jugadores.findIndex(j => j.id === id)} /><span className="fila-texto"><b>{id === yo.id ? 'Tú' : nombre(id)}</b><small>{u.fuera?.includes(id) ? U.quedoFuera : n ? T.cartasMano(n) : U.sinCartas(id === yo.id)}</small></span>{(u.puntos[id] ?? 0) > 0 && <span className="fila-n">{U.mas(u.puntos[id])}</span>}
        </li>
      ))}</ul>
      <div className="crece" />
      <Reparte estado={estado} />
      <button type="button" className="boton amarillo pegado" disabled={ocupado} onClick={seguir}>{u.mano < u.de ? U.siguiente : R.verGanador}</button>
    </section>
  );
}
