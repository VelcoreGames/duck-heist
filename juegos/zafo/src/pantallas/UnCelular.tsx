import { useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { CARTAS } from '../cartas';
import { LISTA, TARJETAS, palabrasDe } from '../tarjetas';
import { temporadaDe } from '../temporada';
import { G } from '../textosGente';
import { DE_UNO, MAXIMO_CEL, aSenalar, acabo, adivina, confiesan, cuantas, cumple, empezar, esDeUno, minimoCel, otraPalabra, pide, podioCel, prepara, sale, senalan, yaVio, type DeUno, type Mazos, type Partida, type Sale } from '../celular';
import { CARAS } from '../dibujos/caras';
import { aro, coloresDe, estalla } from '../efectos';
import { caraGuardada, nombreGuardado } from '../gustos';
import { BotonCara } from '../piezas/Caras';
import { Carta } from '../piezas/Carta';
import { IconoModo, Reverso } from '../piezas/Trazos';
import { Falla } from '../piezas/Falla';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { Cara, CarasDeSala } from '../piezas/Persona';
import { Podio, useFiesta } from '../piezas/Podio';
import { Presumir } from '../piezas/Presumir';
import { Atras } from '../piezas/Renglon';
import { propiasGuardadas } from '../propias';
import { useDespierto } from '../reloj';
import { suena } from '../sonidos';
import { R, T, modoDe } from '../textos';
import { H } from '../textosNoche';
import type { Tarjeta as Datos, Tipo } from '../tipos';
import { colorDe, letras } from '../utiles';

const leer = <V,>(clave: string, si: V): V => { try { return (JSON.parse(localStorage.getItem(clave) ?? 'null') as V | null) ?? si; } catch { return si; } };
const guardar = (clave: string, v: unknown) => { try { if (v === null) localStorage.removeItem(clave); else localStorage.setItem(clave, JSON.stringify(v)); } catch { /* modo privado */ } };
const GENTE = 'mdu_cel_gente', PARTIDA = 'mdu_cel_partida', VISTAS = 'mdu_cel_vistas';
type Persona = { nombre: string; cara: number };

const guardada = (): Partida | null => { const p = leer<Partida | null>(PARTIDA, null); return p && esDeUno(p.juego) && Array.isArray(p.gente) && !acabo(p) ? p : null; };
/** La gente de la última vez. Si no hay, empieza quien trae el celular y los lugares que faltan. */
function genteGuardada(): Persona[] {
  const g = leer<Persona[]>(GENTE, []);
  if (Array.isArray(g) && g.length > 1) return g;
  const yo = caraGuardada();
  return [nombreGuardado(), '', ''].map((nombre, i) => ({ nombre, cara: (yo + i) % CARAS.length }));
}

/** Los mazos sin nada caliente, porque aquí el celular lo ve quien sea, y con las de temporada solo en su fecha. */
function mazosPara(juego: DeUno, son: number): Mazos {
  const vistas = new Set(leer<string[]>(VISTAS, [])), n = cuantas(juego, son), hoy = temporadaDe(), va = (c: Pick<Datos, 'temporada' | 'picante'> & { modo?: string }) => !c.picante && (!c.temporada || c.temporada === hoy) && (!c.modo || c.modo === 'todos' || c.modo === (son === 2 ? 'pareja' : 'amigos'));
  const suyas = (m: 'nunca' | 'pregunta' | 'reto', num?: number): Sale[] => propiasGuardadas(m).map(texto => ({ clave: `g ${texto}`, texto, num }));
  const turno = (f: 'pregunta' | 'reto') => { const l = Object.values(CARTAS).filter(c => c.mazo === 'turno' && c.familia === f && va(c)); return prepara(l.map(c => ({ clave: String(c.num), texto: c.texto, num: c.num, fiesta: !!c.temporada })), suyas(f, l[0]?.num), vistas, Math.ceil(n / 2)); };
  const tarjetas = (m: Datos['mazo']) => LISTA.filter(c => c.mazo === m && va(c)).map(c => ({ clave: String(c.num), texto: c.nombre, tema: c.grupo, fiesta: !!c.temporada }));
  return {
    frases: juego === 'nunca' ? prepara(tarjetas('nunca'), suyas('nunca'), vistas, n) : [], palabras: juego === 'impostor' ? prepara(tarjetas('palabra'), [], vistas, n) : [],
    pregunta: juego === 'verdad' ? turno('pregunta') : [], reto: juego === 'verdad' ? turno('reto') : [],
  };
}

/** Jugar con un solo celular: se escoge el juego, se apunta la gente y se lo van pasando. No necesita sala ni internet. */
export function UnCelular({ tipo, escoger, alVolver }: { tipo: Tipo | null; escoger: (t: Tipo) => void; alVolver: () => void }) {
  const [partida, setPartida] = useState<Partida | null>(null), [vieja, setVieja] = useState(guardada);
  const poner = (p: Partida | null) => { setPartida(p); guardar(PARTIDA, p && !acabo(p) ? p : null); };
  const dejar = () => { setPartida(null); setVieja(guardada()); };
  if (partida) return <CarasDeSala value={partida.gente.map(q => q.cara)}><Jugando key={`${partida.juego} ${acabo(partida)}`} p={partida} poner={poner} dejar={dejar} otra={() => poner(empezar(partida.juego, partida.gente, mazosPara(partida.juego, partida.gente.length)))} otroJuego={() => { dejar(); if (tipo) alVolver(); }} /></CarasDeSala>;
  if (!tipo || !esDeUno(tipo)) return (
    <main className="pantalla">
      <div className="columna crece cascada">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{H.unoTitulo}</h1></header>
        <p className="suave">{H.unoComo}</p>
        {vieja && <button type="button" className={`seguir f-${modoDe(vieja.juego).color}`} onClick={() => setPartida(vieja)}><IconoModo tipo={vieja.juego} /><span><b>{H.seguir}</b><small>{modoDe(vieja.juego).t}, {H.llevan(vieja.va, vieja.de)}</small></span><Icono de="sigue" /></button>}
        <div className="columna-corta">{DE_UNO.map(j => <button key={j} type="button" className={`de-uno f-${modoDe(j).color}`} onClick={() => escoger(j)}><IconoModo tipo={j} /><span><b>{modoDe(j).t}</b><small>{H.reglas[j]}</small></span></button>)}</div>
      </div>
    </main>
  );
  return <Gente key={tipo} juego={tipo} alVolver={alVolver} jugar={g => { guardar(GENTE, g); setVieja(null); poner(empezar(tipo, g, mazosPara(tipo, g.length))); }} />;
}

function Gente({ juego, alVolver, jugar }: { juego: DeUno; alVolver: () => void; jugar: (g: Persona[]) => void }) {
  const [gente, setGente] = useState(genteGuardada), [error, setError] = useState('');
  const poner = (i: number, q: Partial<Persona>) => { setError(''); setGente(g => g.map((x, k) => (k === i ? { ...x, ...q } : x))); };
  const agregar = () => setGente(g => [...g, { nombre: '', cara: CARAS.findIndex((_, n) => !g.some(q => q.cara === n)) }]);
  const empezarYa = () => {
    // Los lugares en blanco no cuentan.
    const van = gente.map(q => ({ ...q, nombre: q.nombre.trim() })).filter(q => q.nombre);
    if (van.length < minimoCel(juego)) return setError(H.faltan(minimoCel(juego)));
    if (new Set(van.map(q => q.nombre.toLocaleLowerCase('es'))).size < van.length) return setError(H.repetido);
    jugar(van);
  };
  return (
    <main className="pantalla">
      <form className="columna crece" noValidate onSubmit={e => { e.preventDefault(); empezarYa(); }}>
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><div className={`modo-escogido f-${modoDe(juego).color}`}><h1>{modoDe(juego).t}</h1><IconoModo tipo={juego} /></div></header>
        <p className="suave">{H.reglas[juego]}</p>
        <h2 className="subtitulo">{H.quienesJuegan}</h2>
        <ul className="apuntados">{gente.map((q, i) => (
          <li key={i}>
            <BotonCara va={q.cara} i={i} ocupadas={gente.filter((_, k) => k !== i).map(x => x.cara)} escoger={cara => poner(i, { cara })} />
            <input className="campo" aria-label={H.persona(i + 1)} placeholder={H.persona(i + 1)} value={q.nombre} maxLength={16} autoComplete="off" enterKeyHint="next" onChange={e => poner(i, { nombre: e.target.value })}
              onKeyDown={e => { if (e.key !== 'Enter') return; const sig = e.currentTarget.closest('li')?.nextElementSibling?.querySelector('input'); if (sig) { e.preventDefault(); sig.focus(); } }} />
            {gente.length > minimoCel(juego) && <button type="button" className="redondo" data-suena="paso" aria-label={H.quitarA(q.nombre || H.persona(i + 1))} onClick={() => { setError(''); setGente(g => g.filter((_, k) => k !== i)); }}><Icono de="cerrar" tam={18} /></button>}
          </li>
        ))}</ul>
        {gente.length < MAXIMO_CEL && <button type="button" className="boton oscuro con-icono" onClick={agregar}><Icono de="mas" />{H.otraPersona}</button>}
        <div className="pie en-columna">{error && <Falla>{error}</Falla>}<button type="submit" className="boton verde">{H.empezar}</button></div>
      </form>
    </main>
  );
}

function Jugando({ p, poner, dejar, otra, otroJuego }: { p: Partida; poner: (p: Partida) => void; dejar: () => void; otra: () => void; otroJuego: () => void }) {
  useDespierto();
  const [hoja, setHoja] = useState<'dejar' | 'tabla' | null>(null), cerrar = () => setHoja(null), va = sale(p), modo = modoDe(p.juego);
  // Lo que ya salió se apunta, para que otro día salgan otras.
  useEffect(() => { if (va) { const l = leer<string[]>(VISTAS, []); if (!l.includes(va.clave)) guardar(VISTAS, [...l, va.clave].slice(-1200)); } }, [va?.clave]);
  useEffect(() => { window.scrollTo(0, 0); }, [p.va]);
  if (acabo(p)) return <Ganador p={p} otra={otra} otroJuego={otroJuego} />;
  return (
    <main className="pantalla mesa">
      <header className="mesa-arriba">
        <Atras nombre={T.volver} alTocar={() => setHoja('dejar')} />
        <span className="mesa-sala"><b>{modo.t}</b><span>{H.llevan(p.va, p.de)}</span></span>
        <button type="button" className="redondo" aria-label={H.vaAsi} aria-haspopup="dialog" onClick={() => setHoja('tabla')}><Icono de="copa" /></button>
      </header>
      {p.juego === 'nunca' ? <Nunca key={p.va} p={p} va={va} poner={poner} /> : p.juego === 'verdad' ? <Verdad p={p} va={va} poner={poner} /> : <Impostor p={p} va={va!} poner={poner} />}
      {hoja === 'tabla' && <Hoja titulo={H.vaAsi} alCerrar={cerrar}><ol className="tabla-noche">{podioCel(p.gente).map(q => <li key={q.i}><span className="lugar">{T.lugar(q.lugar)}</span><Cara i={q.i} /><span className="nombre">{q.nombre}</span><b>{q.puntos}</b></li>)}</ol></Hoja>}
      {hoja === 'dejar' && <Hoja titulo={H.dejar} alCerrar={cerrar}>
        <p>{H.dejarSub}</p>
        <div className="opciones"><button type="button" className="boton amarillo" onClick={cerrar}>{T.seguimos}</button><button type="button" className="boton oscuro" onClick={dejar}>{H.salirSin}</button></div>
        {p.va > 1 && <button type="button" className="enlace" onClick={() => { cerrar(); poner({ ...p, va: p.de + 1 }); }}>{H.terminarYa}</button>}
      </Hoja>}
    </main>
  );
}

const Tarjeta = ({ juego, arriba, children, chica }: { juego: DeUno; arriba: string; children: string; chica?: boolean }) => <div className="tarjeta" data-chica={chica || undefined}><div className="tarjeta-marco"><div className="tarjeta-arriba"><span>{arriba}</span><IconoModo tipo={juego} /></div><p className="tarjeta-texto">{children}</p></div></div>;
const Personas = ({ gente, van, tocar, grandes }: { gente: Partida['gente']; van?: number[]; grandes: boolean; tocar: (i: number) => void }) => <div className="personas" data-grandes={grandes || undefined}>{gente.map((q, i) => <button key={i} type="button" className="persona" data-suena="voto" aria-pressed={van?.includes(i)} onClick={e => { estalla(e.currentTarget, coloresDe(e.currentTarget), 9); tocar(i); }}><Cara i={i} /><span className="nombre">{q.nombre}</span></button>)}</div>;
/** Las del grupo no dicen quién las escribió. */
const deGrupo = (s: Sale | null) => !!s?.clave.startsWith('g ');

function Nunca({ p, va, poner }: { p: Partida; va: Sale | null; poner: (p: Partida) => void }) {
  const [si, setSi] = useState<number[]>([]);
  return (
    <section className="ronda f-verde">
      <Tarjeta juego="nunca" arriba={deGrupo(va) ? H.delGrupo : va?.fiesta ? G.temporadas[TARJETAS[Number(va.clave)].temporada!] : modoDe('nunca').t}>{va?.texto ?? ''}</Tarjeta>
      <div className="ronda-titulo"><h1>{H.quienesSi}</h1><p className="suave">{H.quienesSiSub}</p></div>
      <div className="ronda-cuerpo"><Personas gente={p.gente} van={si} grandes={p.gente.length < 5} tocar={i => setSi(l => (l.includes(i) ? l.filter(x => x !== i) : [...l, i]))} /></div>
      <div className="crece" />
      <button type="button" className="boton amarillo pegado" data-suena={si.length ? 'puntos' : 'carta'} onClick={() => poner(confiesan(p, si))}>{si.length ? H.siguiente : H.nadie}</button>
    </section>
  );
}

function Verdad({ p, va, poner }: { p: Partida & { juego: 'verdad' }; va: Sale | null; poner: (p: Partida) => void }) {
  const q = p.gente[p.turno];
  return (
    <section className="turno" aria-label={T.juego}>
      <div key={p.va} className="turno-quien entra" aria-live="polite"><Cara i={p.turno} grande /><h1>{T.leToca(q.nombre)}</h1></div>
      {va ? <>
        <div className="escena"><i className={`rayos f-${p.carta}`} aria-hidden="true" /><div className="tapete"><div key={p.va} className="voltea nueva" onAnimationEnd={e => { if (e.animationName === 'voltea') { const c = e.currentTarget.querySelector('.carta'); aro(c, coloresDe(c)[0], 190); } }}><div className="cara-carta"><Carta num={va.num!} propia={deGrupo(va) ? va.texto : null} /></div><div className="cara-reverso"><Reverso /></div></div></div></div>
        <div className="columna turno-abajo">
          <button type="button" className="boton amarillo" data-suena="puntos" onClick={e => { estalla(e.currentTarget); poner(cumple(p, true)); }}>{p.carta === 'pregunta' ? T.yaConteste : T.yaLoHice} ({T.masPuntos(p.carta === 'pregunta' ? 1 : 2)})</button>
          <button type="button" className="enlace" data-suena="paso" onClick={() => poner(cumple(p, false))}>{T.paso}</button>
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
      <ol className="tabla-noche">{p.gente.map((q, i) => <li key={i}><Cara i={i} /><span className="nombre">{q.nombre}</span>{p.sumo[i] > 0 && <span className="gano">{H.mas(p.sumo[i])}</span>}<b>{q.puntos}</b></li>)}</ol>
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
  const orden = podioCel(p.gente), primeros = orden.filter(q => q.lugar === 1), titulo = primeros.length > 1 ? T.empate : T.gano(primeros[0].nombre);
  useFiesta(true);
  return (
    <main className="pantalla final">
      <i className="rayos de-podio f-favor" aria-hidden="true" />
      <div className="columna crece">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={otroJuego} /><p>{modoDe(p.juego).t}</p><span className="hueco-boton" /></header>
        <h1 className="titulo centrado asoma">{titulo}</h1>
        <Podio orden={orden.map(q => ({ id: String(q.i), nombre: q.nombre, i: q.i, puntos: q.puntos, lugar: q.lugar }))} chico={p.gente.length > 3} />
        <div className="pie en-columna">
          <button type="button" className="boton amarillo" onClick={otra}>{H.misma}</button>
          <div className="opciones"><button type="button" className="boton oscuro" onClick={otroJuego}>{H.otroJuego}</button><Presumir clase="boton oscuro" que={{ tipo: p.juego, titulo, gente: orden.map(q => ({ nombre: q.nombre, puntos: q.puntos, lugar: q.lugar, color: colorDe(q.i), cara: q.cara })) }} /></div>
        </div>
      </div>
    </main>
  );
}
