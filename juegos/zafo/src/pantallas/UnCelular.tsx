import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { CARTAS } from '../cartas';
import { LISTA, palabrasDe } from '../tarjetas';
import { temporadaDe } from '../temporada';
import { DE_UNO, MAXIMO_CEL, aSenalar, acabo, adivina, avance, conEquipos, confiesan, cuantas, cumple, empezar, esDeUno, esPorTurno, minimoCel, otraPalabra, pide, podioCel, prepara, sale, salieron, senalan, vanEquipos, yaVio, type DeTodos, type DeUno, type Mazos, type Partida, type Sale } from '../celular';
import { CARAS } from '../dibujos/caras';
import { aro, coloresDe, estalla } from '../efectos';
import { anotar } from '../cuentas';
import { caraGuardada, colorGuardado, esFamiliar, guardarLargo, largoGuardado, nombreGuardado } from '../gustos';
import { leeCelular, seLee } from '../lectura';
import { lasQueNo } from '../noGusta';
import { BotonCara } from '../piezas/Caras';
import { Carta } from '../piezas/Carta';
import { EquiposCel, Personas, TablaCel, Tarjeta, arribaDe, deGrupo } from '../piezas/Celular';
import { Equipo } from '../piezas/Equipo';
import { LlaveFamiliar } from '../piezas/Familiar';
import { NoGusta } from '../piezas/NoGusta';
import { IconoModo, Reverso } from '../piezas/Trazos';
import { Falla } from '../piezas/Falla';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { Cara, GenteDeSala, comoSeVen, useColores } from '../piezas/Persona';
import { Largos } from '../piezas/Largo';
import { TuOpinion } from '../piezas/Opinion';
import { Podio, useFiesta } from '../piezas/Podio';
import { Presumir } from '../piezas/Presumir';
import { Atras, Renglones } from '../piezas/Renglon';
import { Repite, Voz, seOye, useLee } from '../piezas/Voz';
import { propiasGuardadas } from '../propias';
import { useDespierto } from '../reloj';
import { suena } from '../sonidos';
import { R, T, modoDe } from '../textos';
import { F } from '../textosFamilia';
import { H } from '../textosNoche';
import { N } from '../textosNuevos';
import type { Largo, MazoPropio, Tarjeta as Datos, Tipo } from '../tipos';
import { letras } from '../utiles';
import { PorTurnos } from './CelularTurnos';

const leer = <V,>(clave: string, si: V): V => { try { return (JSON.parse(localStorage.getItem(clave) ?? 'null') as V | null) ?? si; } catch { return si; } };
const guardar = (clave: string, v: unknown) => { try { if (v === null) localStorage.removeItem(clave); else localStorage.setItem(clave, JSON.stringify(v)); } catch { /* modo privado */ } };
const GENTE = 'mdu_cel_gente', PARTIDA = 'mdu_cel_partida', VISTAS = 'mdu_cel_vistas';
type Persona = { nombre: string; cara: number; /** Si juegan por equipos, el suyo. */ equipo?: number };

const guardada = (): Partida | null => { const p = leer<Partida | null>(PARTIDA, null); return p && esDeUno(p.juego) && Array.isArray(p.gente) && !acabo(p) ? p : null; };
/** Con qué cara y color sale cada quien. El color que se escoge en los ajustes es de quien trae el celular. */
const seVen = (gente: Persona[]) => { const mio = nombreGuardado(), yo = mio ? gente.findIndex(q => q.nombre.trim() === mio) : -1; return comoSeVen(gente.map((q, i) => ({ cara: q.cara, color: i === yo ? colorGuardado() : null }))); };
/** La gente de la última vez. Si no hay, empieza quien trae el celular y los lugares que faltan. */
function genteGuardada(): Persona[] {
  const g = leer<Persona[]>(GENTE, []);
  if (Array.isArray(g) && g.length > 1) return g;
  const yo = caraGuardada();
  return [nombreGuardado(), '', ''].map((nombre, i) => ({ nombre, cara: (yo + i) % CARAS.length }));
}

/** Los mazos sin nada caliente, porque aquí el celular lo ve quien sea; sin lo que ya no quieren ver, y con las de temporada solo en su fecha. En modo familiar tampoco salen las de grandes ni las que escribe el grupo. */
function mazosPara(juego: DeUno, son: number, equipos: number[] | null, largo: Largo): Mazos {
  const vistas = new Set(leer<string[]>(VISTAS, [])), n = cuantas(juego, son, equipos, largo), hoy = temporadaDe(), familiar = esFamiliar(), noT = lasQueNo('tarjeta'), noC = lasQueNo('carta');
  const va = (c: Pick<Datos, 'temporada' | 'picante' | 'grandes'> & { modo?: string }) => !c.picante && !(familiar && c.grandes) && (!c.temporada || c.temporada === hoy) && (!c.modo || c.modo === 'todos' || c.modo === (son === 2 && !familiar ? 'pareja' : 'amigos'));
  const suyas = (m: MazoPropio, num?: number): Sale[] => (familiar ? [] : propiasGuardadas(m).map(texto => ({ clave: `g ${texto}`, texto, num })));
  const turno = (f: 'pregunta' | 'reto') => { const l = Object.values(CARTAS).filter(c => c.mazo === 'turno' && c.familia === f && va(c) && !noC.has(c.num)); return prepara(l.map(c => ({ clave: String(c.num), texto: c.texto, num: c.num, fiesta: !!c.temporada })), suyas(f, l[0]?.num), vistas, Math.ceil(n / 2)); };
  const tarjetas = (m: Datos['mazo'], grupo?: string): Sale[] => LISTA.filter(c => c.mazo === m && va(c) && !noT.has(c.num) && (!grupo || c.grupo === grupo)).map(c => ({ clave: String(c.num), texto: c.nombre, tema: c.grupo, fiesta: !!c.temporada, opciones: c.opciones }));
  const mazo = (): Sale[] => {
    switch (juego) {
      case 'verdad': case 'impostor': return [];
      // De las ligeras a las profundas: las mismas de cada una.
      case 'fondo': return ['1', '2', '3'].flatMap(g => prepara(tarjetas('fondo', g), g === '2' ? suyas('fondo') : [], vistas, n / 3).slice(0, n / 3));
      default: return prepara(tarjetas(juego), juego === 'nunca' || juego === 'probable' ? suyas(juego) : [], vistas, n);
    }
  };
  return { frases: mazo(), palabras: juego === 'impostor' ? prepara(tarjetas('palabra'), [], vistas, n) : [], pregunta: juego === 'verdad' ? turno('pregunta') : [], reto: juego === 'verdad' ? turno('reto') : [] };
}

/** Jugar con un solo celular: se escoge el juego, se apunta la gente y se lo van pasando. No necesita sala ni internet. */
export function UnCelular({ tipo, escoger, alVolver }: { tipo: Tipo | null; escoger: (t: Tipo) => void; alVolver: () => void }) {
  const [partida, setPartida] = useState<Partida | null>(null), [vieja, setVieja] = useState(guardada), [familiar, setFamiliar] = useState(esFamiliar);
  const poner = (p: Partida | null) => { setPartida(p); guardar(PARTIDA, p && !acabo(p) ? p : null); };
  // Se cuentan las que empiezan, las que llegan al final y las que se dejan, sin decir de quién son.
  const cuenta = (p: Partida, q: 'empezo' | 'acabo' | 'dejo') => anotar({ t: p.juego, l: p.largo ?? 0, q, g: p.gente.length, p: q === 'dejo' ? avance(p) : 0 });
  const empieza = (juego: DeUno, g: Omit<Persona, 'equipo'>[], equipos: number[] | null, largo: Largo) => {
    const sin = guardada(); // la que dejaron a medias ya no se va a seguir
    if (sin) cuenta(sin, 'dejo');
    const p = empezar(juego, g, mazosPara(juego, g.length, equipos, largo), Math.random, equipos, largo);
    setVieja(null); cuenta(p, 'empezo'); poner(p);
  };
  const avanza = (p: Partida) => { if (acabo(p)) cuenta(p, 'acabo'); poner(p); }, corta = (p: Partida) => { cuenta(p, 'dejo'); poner({ ...p, va: p.de + 1 }); };
  const dejar = () => { setPartida(null); setVieja(guardada()); };
  if (partida) return <GenteDeSala value={seVen(partida.gente)}><Jugando key={`${partida.juego} ${acabo(partida)}`} p={partida} poner={avanza} terminar={() => corta(partida)} dejar={dejar} otra={() => empieza(partida.juego, partida.gente, partida.equipos ?? null, partida.largo ?? 0)} otroJuego={() => { dejar(); if (tipo) alVolver(); }} /></GenteDeSala>;
  if (!tipo || !esDeUno(tipo)) return (
    <main className="pantalla">
      <div className="columna crece cascada">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{H.unoTitulo}</h1></header>
        <p className="suave">{H.unoComo}</p>
        {vieja && <button type="button" className={`seguir f-${modoDe(vieja.juego).color}`} onClick={() => setPartida(vieja)}><IconoModo tipo={vieja.juego} /><span><b>{H.seguir}</b><small>{modoDe(vieja.juego).t}, {H.llevan(vieja.va, vieja.de)}</small></span><Icono de="sigue" /></button>}
        <LlaveFamiliar va={familiar} cambiar={setFamiliar} />
        <div className="columna-corta">{DE_UNO.map(j => <button key={j} type="button" className={`de-uno f-${modoDe(j).color}`} onClick={() => escoger(j)}><IconoModo tipo={j} /><span><b>{modoDe(j).t}</b><small>{H.reglas[j]}</small></span></button>)}</div>
      </div>
    </main>
  );
  return <Gente key={tipo} juego={tipo} alVolver={alVolver} jugar={(g, equipos, largo) => { guardar(GENTE, g); empieza(tipo, g, equipos, largo); }} />;
}

function Gente({ juego, alVolver, jugar }: { juego: DeUno; alVolver: () => void; jugar: (g: Persona[], equipos: number[] | null, largo: Largo) => void }) {
  const [gente, setGente] = useState(genteGuardada), [error, setError] = useState(''), [equipos, setEquipos] = useState(false), [largo, setLargo] = useState(largoGuardado);
  const sePuede = conEquipos(juego) && gente.length > 3, porEquipos = sePuede && equipos, son = gente.filter(q => q.nombre.trim()).length, suyo = (q: Persona, i: number) => q.equipo ?? i % 2;
  const poner = (i: number, q: Partial<Persona>) => { setError(''); setGente(g => g.map((x, k) => (k === i ? { ...x, ...q } : x))); };
  const agregar = () => setGente(g => [...g, { nombre: '', cara: CARAS.findIndex((_, n) => !g.some(q => q.cara === n)) }]);
  const empezarYa = () => {
    // Los lugares en blanco no cuentan.
    const van = gente.map((q, i) => ({ ...q, nombre: q.nombre.trim(), equipo: suyo(q, i) })).filter(q => q.nombre), luna = van.filter(q => q.equipo).length;
    if (van.length < minimoCel(juego)) return setError(H.faltan(minimoCel(juego)));
    if (new Set(van.map(q => q.nombre.toLocaleLowerCase('es'))).size < van.length) return setError(H.repetido);
    if (porEquipos && (luna < 2 || van.length - luna < 2)) return setError(H.unEquipo);
    guardarLargo(largo);
    jugar(van, porEquipos ? van.map(q => q.equipo) : null, largo);
  };
  return (
    <main className="pantalla">
      <form className="columna crece" noValidate onSubmit={e => { e.preventDefault(); empezarYa(); }}>
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><div className={`modo-escogido f-${modoDe(juego).color}`}><h1>{modoDe(juego).t}</h1><IconoModo tipo={juego} /></div></header>
        <p className="suave">{H.reglas[juego]}</p>
        <h2 className="subtitulo">{H.quienesJuegan}</h2>
        <GenteDeSala value={seVen(gente)}><ul className="apuntados">{gente.map((q, i) => (
          <li key={i}>
            <BotonCara va={q.cara} i={i} ocupadas={gente.filter((_, k) => k !== i).map(x => x.cara)} escoger={cara => poner(i, { cara })} />
            <input className="campo" aria-label={H.persona(i + 1)} placeholder={H.persona(i + 1)} value={q.nombre} maxLength={16} autoComplete="off" enterKeyHint="next" onChange={e => poner(i, { nombre: e.target.value })}
              onKeyDown={e => { if (e.key !== 'Enter') return; const sig = e.currentTarget.closest('li')?.nextElementSibling?.querySelector('input'); if (sig) { e.preventDefault(); sig.focus(); } }} />
            {porEquipos && <button type="button" className="redondo" data-suena="voto" aria-label={H.equipoDe(q.nombre || H.persona(i + 1), F.nombre(suyo(q, i)))} onClick={() => poner(i, { equipo: 1 - suyo(q, i) })}><Equipo de={suyo(q, i)} /></button>}
            {gente.length > minimoCel(juego) && <button type="button" className="redondo" data-suena="paso" aria-label={H.quitarA(q.nombre || H.persona(i + 1))} onClick={() => { setError(''); setGente(g => g.filter((_, k) => k !== i)); }}><Icono de="cerrar" tam={18} /></button>}
          </li>
        ))}</ul></GenteDeSala>
        {gente.length < MAXIMO_CEL && <button type="button" className="boton oscuro con-icono" onClick={agregar}><Icono de="mas" />{H.otraPersona}</button>}
        {sePuede && <label className="panel interruptor de-familia"><span className="con-icono al-lado"><Icono de="equipos" tam={26} /><span><strong>{H.conEquipos}</strong><small>{equipos ? H.conEquiposSub : H.tuEquipo}</small></span></span><input type="checkbox" role="switch" checked={equipos} onChange={e => { setError(''); setEquipos(e.target.checked); }} /></label>}
        <Largos va={largo} tipo={juego} de={[-1, 0, 1].map(n => cuantas(juego, Math.max(minimoCel(juego), son), porEquipos ? gente.filter(q => q.nombre.trim()).map(suyo) : null, n as Largo))} poner={setLargo} />
        {seLee(juego) && <Renglones><Voz solo /></Renglones>}
        <div className="pie en-columna">{error && <Falla>{error}</Falla>}<button type="submit" className="boton verde">{H.empezar}</button></div>
      </form>
    </main>
  );
}

function Jugando({ p, poner, terminar, dejar, otra, otroJuego }: { p: Partida; poner: (p: Partida) => void; /** Ya no siguen, pero quieren ver quién ganó. */ terminar: () => void; dejar: () => void; otra: () => void; otroJuego: () => void }) {
  useDespierto();
  const [hoja, setHoja] = useState<'dejar' | 'tabla' | null>(null), cerrar = () => setHoja(null), va = sale(p), modo = modoDe(p.juego);
  // Lo que ya salió se apunta, para que otro día salgan otras.
  const ya = salieron(p).map(s => s.clave), fase = 'fase' in p ? p.fase : '', turnos = esPorTurno(p) ? p : null;
  useEffect(() => { const l = leer<string[]>(VISTAS, []), nuevas = ya.filter(k => !l.includes(k)); if (nuevas.length) guardar(VISTAS, [...l, ...nuevas].slice(-1600)); }, [ya.join()]);
  useEffect(() => { window.scrollTo(0, 0); }, [p.va, fase]);
  useLee(leeCelular(p, va));
  if (acabo(p)) return <Ganador p={p} otra={otra} otroJuego={otroJuego} />;
  // Mientras corre el minuto o la bomba, la pantalla es toda de eso.
  if (turnos?.fase === 'corre' && turnos.juego !== 'tres') return <main className="pantalla mesa"><PorTurnos p={turnos} va={va!} poner={poner} /></main>;
  return (
    <main className="pantalla mesa">
      <header className="mesa-arriba">
        <Atras nombre={T.volver} alTocar={() => setHoja('dejar')} />
        <span className="mesa-sala"><b>{modo.t}</b><span>{H.llevan(p.va, p.de)}</span></span>
        <button type="button" className="redondo" aria-label={H.vaAsi} aria-haspopup="dialog" onClick={() => setHoja('tabla')}><Icono de="copa" /></button>
      </header>
      {turnos ? <PorTurnos p={turnos} va={va!} poner={poner} /> : 'frases' in p ? <Todos key={p.va} p={p} va={va} poner={poner} /> : p.juego === 'verdad' ? <Verdad p={p} va={va} poner={poner} /> : p.juego === 'impostor' && <Impostor p={p} va={va!} poner={poner} />}
      {hoja === 'tabla' && <Hoja titulo={H.vaAsi} alCerrar={cerrar}><TablaCel p={p} conLugar /></Hoja>}
      {hoja === 'dejar' && <Hoja titulo={H.dejar} alCerrar={cerrar}>
        <p>{H.dejarSub}</p>
        <div className="opciones"><button type="button" className="boton amarillo" onClick={cerrar}>{T.seguimos}</button><button type="button" className="boton oscuro" onClick={dejar}>{H.salirSin}</button></div>
        {(p.va > 1 || p.gente.some(q => q.puntos > 0)) && <button type="button" className="enlace" onClick={() => { cerrar(); terminar(); }}>{H.terminarYa}</button>}
      </Hoja>}
    </main>
  );
}

/** Lo que se dice debajo de la carta en los que son para todos a la vez. */
const PARA_TODOS: Record<DeTodos, { t: string; sub: string; nadie: string }> = {
  nunca: { t: H.quienesSi, sub: H.quienesSiSub, nadie: H.nadie }, probable: { t: H.aQuienSenalaron, sub: H.aQuienSenalaronSub, nadie: H.sinAcuerdo },
  piensen: { t: H.digan, sub: H.diganSub, nadie: H.nadieIgual }, fondo: { t: N.platiquenTodos, sub: N.platiquenSub, nadie: H.yaPlaticaron },
};
function Todos({ p, va, poner }: { p: Partida & { juego: DeTodos }; va: Sale | null; poner: (p: Partida) => void }) {
  const [si, setSi] = useState<number[]>([]), d = PARA_TODOS[p.juego], platica = p.juego === 'fondo';
  return (
    <section className={`ronda f-${modoDe(p.juego).color}`}>
      <Tarjeta juego={p.juego} arriba={platica && !deGrupo(va) ? N.etapas[Number(va?.tema ?? 1) - 1] : arribaDe(p.juego, va)} lee={leeCelular(p, va)}>{va?.texto ?? ''}</Tarjeta>
      <div className="ronda-titulo"><h1>{d.t}</h1><p className="suave">{d.sub}</p></div>
      {!platica && <div className="ronda-cuerpo"><Personas gente={p.gente} van={si} grandes={p.gente.length < 5} tocar={i => setSi(l => (l.includes(i) ? l.filter(x => x !== i) : [...l, i]))} /></div>}
      <div className="crece" />
      {va && !deGrupo(va) && <NoGusta de="tarjeta" num={Number(va.clave)} />}
      <button type="button" className="boton amarillo pegado" data-suena={si.length ? 'puntos' : 'carta'} onClick={() => poner(confiesan(p, si))}>{si.length ? H.siguiente : d.nadie}</button>
    </section>
  );
}

function Verdad({ p, va, poner }: { p: Partida & { juego: 'verdad' }; va: Sale | null; poner: (p: Partida) => void }) {
  const q = p.gente[p.turno];
  return (
    <section className="turno" aria-label={T.juego}>
      <div key={p.va} className="turno-quien entra" aria-live="polite"><Cara i={p.turno} grande /><h1>{T.leToca(q.nombre)}</h1></div>
      {va ? <>
        <div className="escena">{seOye(va.texto) && <Repite suelta texto={leeCelular(p, va)} />}<i className={`rayos f-${p.carta}`} aria-hidden="true" /><div className="tapete"><div key={p.va} className="voltea nueva" onAnimationEnd={e => { if (e.animationName === 'voltea') { const c = e.currentTarget.querySelector('.carta'); aro(c, coloresDe(c)[0], 190); } }}><div className="cara-carta"><Carta num={va.num!} propia={deGrupo(va) ? va.texto : null} /></div><div className="cara-reverso"><Reverso /></div></div></div></div>
        <div className="columna turno-abajo">
          <button type="button" className="boton amarillo" data-suena="puntos" onClick={e => { estalla(e.currentTarget); poner(cumple(p, true)); }}>{p.carta === 'pregunta' ? T.yaConteste : T.yaLoHice} ({T.masPuntos(p.carta === 'pregunta' ? 1 : 2)})</button>
          <div className="enlaces"><button type="button" className="enlace" data-suena="paso" onClick={() => poner(cumple(p, false))}>{T.paso}</button>{!deGrupo(va) && <NoGusta key={va.clave} de="carta" num={va.num!} />}</div>
        </div>
      </> : <div key={p.va} className="elegir entra">
        <button type="button" className="elige f-pregunta" data-suena="carta" onClick={() => poner(pide(p, 'pregunta'))}><IconoModo tipo="verdad" /><b>{T.pregunta}</b><span>{T.masPuntos(1)}</span></button>
        <button type="button" className="elige f-reto" data-suena="carta" onClick={() => poner(pide(p, 'reto'))}><IconoModo tipo="turbo" /><b>{T.reto}</b><span>{T.masPuntos(2)}</span></button>
      </div>}
    </section>
  );
}

function Impostor({ p, va, poner }: { p: Partida & { juego: 'impostor' }; va: Sale; poner: (p: Partida) => void }) {
  const quien = p.gente[p.impostor].nombre, opciones = useMemo(() => palabrasDe(va.tema ?? null), [va.tema]);
  if (p.fase === 'pasar') return <Secreta key={`${p.va} ${p.ve}`} p={p} va={va} ya={() => poner(yaVio(p))} />;
  if (p.fase === 'pistas') return (
    <section className="ronda f-impostor">
      <div className="turno-quien entra"><Cara i={p.empieza} grande /><h1>{H.empiezaAlguien(p.gente[p.empieza].nombre)}</h1></div>
      <div className="escena"><div className="tapete"><div className="baila"><div className="reverso-solo"><Reverso /></div></div></div></div>
      <div className="ronda-titulo"><p>{R.pistas}</p></div>
      <div className="crece" />
      <button type="button" className="boton amarillo" onClick={() => poner(aSenalar(p))}>{H.aSenalar}</button>
    </section>
  );
  if (p.fase === 'senalar') return (
    <section className="ronda f-impostor">
      <div className="ronda-titulo"><h1>{H.senalen}</h1><p className="suave">{H.senalenSub}</p></div>
      <div className="ronda-cuerpo"><Personas gente={p.gente} grandes={p.gente.length < 7} tocar={i => { suena(i === p.impostor ? 'bien' : 'escapa', { cuando: 0.25 }); poner(senalan(p, i)); }} /></div>
      <div className="crece" />
      <button type="button" className="enlace" data-suena="escapa" onClick={() => poner(senalan(p, null))}>{H.sinAcuerdo}</button>
    </section>
  );
  if (p.fase === 'adivinar') return (
    <section className="ronda f-impostor">
      <div className="ronda-titulo"><h1>{H.atraparon(quien)}</h1><p className="suave">{H.adivinaCel}</p></div>
      <div className="ronda-cuerpo"><div className="palabras">{opciones.map(o => <button key={o.num} type="button" className="respuesta" data-suena="" onClick={() => { suena(o.nombre === va.texto ? 'bien' : 'mal'); poner(adivina(p, o.nombre === va.texto)); }}>{o.nombre}</button>)}</div></div>
    </section>
  );
  return (
    <section className="ronda f-impostor">
      <Tarjeta juego="impostor" arriba={H.eraPalabra} chica>{va.texto}</Tarjeta>
      <div className="ronda-titulo" role="status"><h1>{!p.atrapado ? H.escapo(quien) : p.atino ? H.loSupo(quien) : H.noSupo(quien)}</h1><p className="suave">{R.eraImpostor(quien)}</p></div>
      <TablaCel p={p} sumo={p.sumo} />
      <div className="crece" />
      <button type="button" className="boton amarillo" data-suena="carta" onClick={() => poner(otraPalabra(p))}>{p.va < p.de ? H.otraPalabra : H.verGanador}</button>
    </section>
  );
}

/** La carta secreta solo se ve mientras se mantiene apretada: al soltarla ya se puede pasar el celular. */
function Secreta({ p, va, ya }: { p: Partida & { juego: 'impostor' }; va: Sale; ya: () => void }) {
  const [vista, setVista] = useState(false), [vio, setVio] = useState(false);
  const es = p.ve === p.impostor, palabra = es ? R.eresImpostor : va.texto;
  const abre = (e: PointerEvent | KeyboardEvent) => { if ('key' in e ? e.repeat || (e.key !== ' ' && e.key !== 'Enter') : e.button) return; e.preventDefault(); if (!vista) suena('voltea'); setVista(true); }, tapa = () => { if (vista) { setVista(false); setVio(true); } };
  return (
    <section className="ronda f-impostor">
      <div className="turno-quien entra" aria-live="polite"><Cara i={p.ve} grande /><h1>{H.pasalo(p.gente[p.ve].nombre)}</h1></div>
      <button type="button" className="escena secreta apretar" data-suena="" aria-label={vista ? palabra : H.manten} onPointerDown={abre} onPointerUp={tapa} onPointerCancel={tapa} onPointerLeave={tapa} onKeyDown={abre} onKeyUp={tapa} onBlur={tapa} onContextMenu={e => e.preventDefault()}>
        <span className="tapete"><span className="voltea" data-abajo={!vista || undefined}>
          <span className="cara-carta tarjeta alta"><span className="tarjeta-marco">
            <span className="tarjeta-arriba"><span>{vista ? va.tema : ''}</span></span><IconoModo tipo="impostor" />
            <span className="tarjeta-texto" style={{ '--letras': letras(palabra) } as CSSProperties}>{vista ? palabra : ''}</span>{vista && es && <span className="tarjeta-sub">{R.disimula(va.tema ?? '')}</span>}
          </span></span>
          <span className="cara-reverso"><Reverso /></span>
        </span></span>
      </button>
      <div className="ronda-abajo">
        <p className="suave centrado">{vista ? H.suelta : vio ? H.queNadie : H.manten}</p>
        <button type="button" className="boton amarillo" disabled={!vio || vista} onClick={ya}>{H.yaLaVi}</button>
      </div>
    </section>
  );
}

function Ganador({ p, otra, otroJuego }: { p: Partida; otra: () => void; otroJuego: () => void }) {
  const color = useColores();
  const orden = podioCel(p.gente), primeros = orden.filter(q => q.lugar === 1), van = vanEquipos(p), gana = !p.equipos || van[0] === van[1] ? undefined : van[0] > van[1] ? 0 : 1, platica = p.juego === 'fondo';
  const titulo = platica ? H.platicaron : p.equipos ? (gana === undefined ? F.empate : F.gano(gana)) : primeros.length > 1 ? T.empate : T.gano(primeros[0].nombre);
  useFiesta(true);
  return (
    <main className="pantalla final">
      <i className="rayos de-podio f-favor" aria-hidden="true" />
      <div className="columna crece">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={otroJuego} /><p>{modoDe(p.juego).t}</p><span className="hueco-boton" /></header>
        <h1 className="titulo centrado asoma">{titulo}</h1>
        {platica ? <><p className="suave centrado">{H.platicaronSub}</p><ul className="platicaron">{p.gente.map((q, i) => <li key={i}><Cara i={i} grande /><b className="nombre">{q.nombre}</b></li>)}</ul></>
          : p.equipos ? <EquiposCel p={p} gana={gana ?? -1} /> : <Podio orden={orden.map(q => ({ id: String(q.i), nombre: q.nombre, i: q.i, puntos: q.puntos, lugar: q.lugar }))} chico={p.gente.length > 3} />}
        <Renglones><TuOpinion deJuego tipo={p.juego} /></Renglones>
        <div className="pie en-columna">
          <button type="button" className="boton amarillo" onClick={otra}>{H.misma}</button>
          <div className="opciones"><button type="button" className="boton oscuro" onClick={otroJuego}>{H.otroJuego}</button>{!platica && <Presumir clase="boton oscuro" que={{ tipo: p.juego, titulo, gente: orden.map(q => ({ nombre: q.nombre, puntos: q.puntos, lugar: q.lugar, color: color(q.i), cara: q.cara })) }} />}</div>
        </div>
      </div>
    </main>
  );
}
