// Las pantallas de antes de jugar: inicio, mapas, panaderos, amigos, ajustes y cuenta.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { enPc, lugar, plataforma } from '../lugar.ts';
import { LEMA } from '../casa.ts';
import { instalar, useInstalacion, yaInstalada } from '../instalar.ts';
import { BIOMA } from '../motor/biomas.ts';
import { carta } from '../motor/carta.ts';
import { PISTAS } from '../motor/datos.ts';
import { semillaEscrita } from '../motor/azar.ts';
import { alAzar, clave, type Aspecto, type Entero, completa } from '../motor/aspecto.ts';
import type { Panadero } from '../motor/tipos.ts';
import { ajenos, borraMapa, borraPanadero, CABEN_MAPAS, CABEN_PANADEROS, creaMapa, creaPanadero, mapas, nombraMapa, olvidaAjeno, oyeCaja, panaderos, ponPanadero, semillaAlAzar, ultimo, vezCaja, type Ficha } from '../nube/caja.ts';
import { entrarGoogle, entrarUsuario, estadoCuenta, hayGoogle, oyeCuenta, salir, sincroniza } from '../nube/cuenta.ts';
import { limpiaNombre } from '../nube/junta.ts';
import { bajaPorNombre, nombreDe, subePorNombre } from '../nube/nombre.ts';
import { limpiaCodigo } from '../red/codigo.ts';
import { logo, ponProtagonista, type NombreEscena } from '../pinta/escenas.ts';
import { Boton, Cara, Figura, Hoja, Icono, Pregunta, Retrato } from '../piezas/Piezas.tsx';
import { Creador } from '../piezas/Creador.tsx';
import { Escena } from '../piezas/Escena.tsx';
import { useAtras } from '../piezas/atras.ts';
import { useMedida } from '../piezas/medida.ts';
import { Ajustes } from '../partida/Ajustes.tsx';
import { suena } from '../sonido/sonido.ts';
import { apkPublicado, enlaceApk, VERSION, type DatosApp } from '../version.ts';
import { campamento } from './campamento.ts';

export type Entra = { panadero: Panadero; donde: { mapa: string } | { codigo: string } };
type Que = null | 'mapas' | 'nuevo' | 'panaderos' | 'amigos' | 'ajustes' | 'cuenta';
const useCaja = () => useSyncExternalStore(oyeCaja, vezCaja); export const useCuenta = () => useSyncExternalStore(oyeCuenta, estadoCuenta);
/** Quien sale en el fondo mientras no hay panadero. */
const NADIE: Aspecto = { piel: 0, pelo: 1, ropa: 0 };
const MAPA_NUEVO = 'Mi isla', nombreLibre = () => { const ya = new Set(mapas().map(m => m.nombre)); if (!ya.has(MAPA_NUEVO)) return MAPA_NUEVO; for (let k = 2; ; k++) if (!ya.has(`${MAPA_NUEVO} ${k}`)) return `${MAPA_NUEVO} ${k}`; };
const may = (t: string) => t[0].toUpperCase() + t.slice(1);
const hace = (t: number) => { const s = (Date.now() - t) / 1000; return s < 90 ? 'hace un momento' : s < 3600 ? `hace ${Math.round(s / 60)} min` : s < 86400 ? `hace ${Math.round(s / 3600)} h` : s < 86400 * 2 ? 'ayer' : `hace ${Math.round(s / 86400)} días`; };

export function Menus({ alEntrar, codigo, mar, otro }: { alEntrar: (e: Entra) => void; /** Vino de una invitación. */ codigo: string; /** Una semilla que alguien le pasó. */ mar: string; /** Acaba de perder su mapa y quiere otro. */ otro: boolean }) {
  useCaja(); const cuenta = useCuenta(), lista = mapas(), pan = panaderos(), u = ultimo(), [yo, setYo] = useState(() => u?.panadero ?? ''), quien = pan.find(p => p.id === yo) ?? pan[0] ?? null, mapaU = lista.find(m => m.id === u?.mapa) ?? lista[0] ?? null;
  const [que, setQue] = useState<Que>(codigo ? 'amigos' : mar ? 'nuevo' : null), [crea, setCrea] = useState<null | ((p: Panadero) => void)>(null), [cuento, setCuento] = useState<null | (() => void)>(null), [cod, setCod] = useState(codigo);
  /** Hace algo con un panadero; si no hay ninguno, primero se crea. */
  const con = (f: (p: Panadero) => void) => { if (quien) f(quien); else setCrea(() => (p: Panadero) => { setCrea(null); setYo(p.id); f(p); }); };
  const estrena = (nombre?: string, semilla?: number) => con(p => { const va = () => alEntrar({ panadero: p, donde: { mapa: creaMapa(nombre || nombreLibre(), semilla) } }); if (lista.length || pan.length && quien) return va(); ponProtagonista(p.aspecto); setCuento(() => va); });
  const entra = (m: Ficha) => con(p => alEntrar({ panadero: p, donde: { mapa: m.id } })), visita = (c: string) => con(p => alEntrar({ panadero: p, donde: { codigo: c } }));
  const hecho = useRef(false); useEffect(() => { if (otro && !hecho.current) { hecho.current = true; estrena(); } }); // de "Empezar otro mapa", directo
  if (cuento) return <Historia alAcabar={cuento} />;
  const v = { mar, quien, entra, visita, estrena, cierra: () => setQue(null), a: setQue };
  return <div className="menu"><Fondo aspecto={quien?.aspecto ?? NADIE} />
    <main className="inicio"><header><h1><Logo /><span className="oculto">Migajas</span></h1><p className="lema">{LEMA}</p></header>
      <nav className="i-botones">{mapaU ? <Boton color="oro" grande className="principal" onClick={() => entra(mapaU)}><b>Seguir</b><small>{mapaU.nombre} · Día {mapaU.dia}</small></Boton> : <Boton color="oro" grande className="principal" onClick={() => estrena()}><b>Empezar</b></Boton>}
        <span className="par"><Boton color="madera" icono="signo:mapa" onClick={() => setQue('mapas')}>Mapas</Boton><Boton color="madera" icono="signo:amigos" onClick={() => setQue('amigos')}>Con amigos</Boton></span><span className="par"><Boton color="madera" icono="signo:ajustes" onClick={() => setQue('ajustes')}>Ajustes</Boton><Boton color="madera" icono="signo:cuenta" onClick={() => setQue('cuenta')}>{cuenta.quien ? 'Mi cuenta' : 'Entrar'}</Boton></span><Descarga /></nav></main>
    {quien && <button type="button" className="placa i-panadero" onClick={() => { suena('toca'); setQue('panaderos'); }} aria-label={`Panadero: ${quien.nombre}. Cambiar`}><Cara aspecto={quien.aspecto} alto={2.6} /><span><b>{quien.nombre}</b><small>Cambiar</small></span></button>}
    <footer className="i-pie"><span>{cuenta.quien ? <Guardado /> : 'Se guarda en este aparato'}</span><span>{VERSION}</span><a href="/">Velcore Games</a></footer>
    {que === 'mapas' && <Mapas {...v} />}{que === 'nuevo' && <Nuevo {...v} />}{que === 'panaderos' && <Panaderos yo={quien} pon={p => { setYo(p); setQue(null); }} cierra={v.cierra} nuevo={() => setCrea(() => (p: Panadero) => { setCrea(null); setYo(p.id); setQue(null); })} />}{que === 'amigos' && <Amigos {...v} cod={cod} pon={setCod} invitado={!!codigo} />}{que === 'ajustes' && <Ajustes alCerrar={v.cierra} />}{que === 'cuenta' && <Cuenta cierra={v.cierra} />}
    {crea && <CreaPanadero alCerrar={() => setCrea(null)} alHacer={crea} primero={!pan.length} />}
  </div>;
}

/** El logo, lo más grande que quepa en su caja sin salir chueco. */
function Logo() { const r = useRef<HTMLSpanElement>(null), m = useMedida(), [k, setK] = useState(0); useEffect(() => { const o = new ResizeObserver(() => setK(Math.max(1, Math.floor(r.current!.clientWidth * m.dpr / ANCHO_LOGO)))); o.observe(r.current!); return () => o.disconnect(); }, [m.dpr]); return <span ref={r} className="logo">{k > 0 && <Figura clave="logo" f={() => logo()} alto={ALTO_LOGO * k / m.dpr / m.rem} />}</span>; }
const L0 = logo(), ANCHO_LOGO = L0.w, ALTO_LOGO = L0.h;
function Fondo({ aspecto }: { aspecto: Aspecto }) { const z = useRef<HTMLDivElement>(null), a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), k = clave(aspecto); useEffect(() => campamento(z.current!, a.current!, b.current!, aspecto), [k]); return <div className="fondo" ref={z} aria-hidden="true"><canvas ref={a} className="mundo" /><canvas ref={b} className="letras" /></div>; }
function Guardado() { const c = useCuenta(); return <>{c.va === 'guardando' ? 'Guardando en tu cuenta…' : c.va === 'sin_red' ? 'Sin internet: se guarda al volver' : c.va === 'llena' ? 'Tu cuenta está llena: borra un mapa viejo' : `Guardado en la cuenta de ${c.nombre}`}</>; }
/** La app de Android solo se ofrece en el navegador de un Android; en la computadora, instalar la página si el navegador deja. */
function Descarga() {
  const e = useInstalacion(), [apk, setApk] = useState<DatosApp | null>(null); useEffect(() => { if (lugar === 'cel' && plataforma === 'android') void apkPublicado().then(setApk); }, []); if (yaInstalada()) return null;
  if (apk) return <a className="boton b-mar descarga" href={enlaceApk(apk)} download><Icono q="signo:control" t={1.5} /><span>Descargar la app</span></a>; if (enPc && e) return <Boton color="mar" icono="signo:ver" onClick={() => void instalar(e)}>Instalar en esta computadora</Boton>; return lugar === 'cel' && plataforma === 'iphone' ? <p className="nota clara">Para tenerlo como app: Compartir › Agregar a inicio</p> : null;
}

// ---- mapas
interface V { /** La semilla que venía en la dirección. */ mar: string; quien: Panadero | null; entra: (m: Ficha) => void; visita: (c: string) => void; estrena: (n?: string, s?: number) => void; cierra: () => void; a: (q: Que) => void }
function Mapas({ entra, cierra, a, quien }: V) {
  const l = mapas(), [edita, setEdita] = useState<Ficha | null>(null), [borra, setBorra] = useState<Ficha | null>(null), [sube, setSube] = useState<Ficha | null>(null), [trae, setTrae] = useState(false), lleno = l.length >= CABEN_MAPAS;
  return <><Hoja titulo="Tus mapas" icono="signo:mapa" alCerrar={cierra} pie={<><Boton icono="signo:nube" onClick={() => setTrae(true)}>Traer de la nube</Boton><Boton color="oro" no={lleno ? `Caben ${CABEN_MAPAS} mapas. Borra uno para hacer otro` : null} onClick={() => a('nuevo')}>Mapa nuevo</Boton></>}>
    {l.length > 0 ? quien && <p className="nota">Entras con {quien.nombre}, sus cosas y sus herramientas.</p> : <div className="vacio"><Icono q="signo:mapa" t={4} /><p>Todavía no tienes mapas.</p></div>}
    <ul className="filas">{l.map(m => <li key={m.id} className="fila mapa-fila"><button type="button" className="f-principal" onClick={() => { suena('toca'); entra(m); }}><Icono q={m.vencio ? 'cosa:pan' : 'signo:mapa'} t={2.6} /><span className="d-texto"><b>{m.nombre}</b><small>Día {m.dia} · {m.lugar ?? 'Isla del Naufragio'} · {m.vencio ? 'Receta recuperada' : `${m.pistas} de ${PISTAS} hojas`}</small><small>{may(hace(m.cuando))}{nombreDe(m.id) && ` · En la nube como “${nombreDe(m.id)!.nombre}”`}</small></span><span className="boton b-oro" aria-hidden="true">Jugar</span></button>
      <span className="f-acciones"><button type="button" className="redondo" aria-label={`Guardar ${m.nombre} en la nube`} title="Guardar en la nube" onClick={() => { suena('toca'); setSube(m); }}><Icono q="signo:nube" t={1.5} /></button><button type="button" className="redondo" aria-label={`Cambiar el nombre de ${m.nombre}`} title="Cambiar el nombre" onClick={() => { suena('toca'); setEdita(m); }}><Icono q="signo:lapiz" t={1.5} /></button><button type="button" className="redondo" aria-label={`Borrar ${m.nombre}`} title="Borrar" onClick={() => { suena('toca'); setBorra(m); }}><Icono q="signo:quitar" t={1.5} /></button></span></li>)}</ul></Hoja>
    {edita && <Renombra m={edita} cierra={() => setEdita(null)} />}{sube && <Sube m={sube} quien={quien} cierra={() => setSube(null)} />}{trae && <Trae cierra={() => setTrae(false)} />}
    {borra && <Pregunta titulo={`¿Borrar ${borra.nombre}?`} si="Borrar" malo alNo={() => setBorra(null)} alSi={() => { borraMapa(borra.id); setBorra(null); }}><p>Se borra todo lo construido y lo que hay en sus cofres{estadoCuenta().quien ? ', también de tu cuenta' : ''}. Tu panadero se queda con lo que trae.</p></Pregunta>}</>;
}
const Campo = ({ titulo, va, pon, ...x }: { titulo: string; va: string; pon: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) => <label className="campo"><span>{titulo}</span><input {...x} value={va} autoComplete={x.autoComplete ?? 'off'} spellCheck={false} onChange={e => pon(e.target.value)} /></label>;
function Renombra({ m, cierra }: { m: Ficha; cierra: () => void }) { const [n, setN] = useState(m.nombre), ya = () => { const q = n.trim(); if (q) { nombraMapa(m.id, q); cierra(); } }; return <Hoja titulo="Nombre del mapa" mide="chica" alCerrar={cierra} pie={<Boton color="oro" no={n.trim() ? null : 'Escribe un nombre'} onClick={ya}>Guardar</Boton>}><form onSubmit={e => { e.preventDefault(); ya(); }}><Campo titulo="Nombre" va={n} pon={v => setN(limpiaNombre(v, 20))} autoFocus={enPc} /></form></Hoja>; }
function Nuevo({ estrena, a, mar: pedido }: V) {
  const [n, setN] = useState(nombreLibre), [s, setS] = useState(() => pedido || `${semillaAlAzar()}`), semilla = semillaEscrita(s), mar = useMemo(() => semilla ? carta(semilla) : null, [semilla]), casa = mar?.de.naufragio, ya = () => estrena(n.trim(), semilla || undefined);
  return <Hoja titulo="Mapa nuevo" icono="signo:mapa" alCerrar={() => a('mapas')} pie={<Boton color="oro" grande onClick={ya}>Crear y jugar</Boton>}><form className="forma" onSubmit={e => { e.preventDefault(); ya(); }}><div className="parejo"><Campo titulo="Nombre" va={n} pon={v => setN(limpiaNombre(v, 20))} /><div className="semilla"><Campo titulo="Semilla" va={s} pon={v => setS(v.slice(0, 20))} placeholder="Al azar" /><button type="button" className="redondo" aria-label="Otra semilla" title="Otra semilla" onClick={() => { suena('toca'); setS(`${semillaAlAzar()}`); }}><Icono q="signo:azar" t={1.9} /></button></div></div>
    {casa && <div className="adelanto" style={{ '--b': BIOMA[casa.bioma].tinta } as React.CSSProperties}><Icono q="signo:semilla" t={2} /><span><b>Naufragas en: {BIOMA[casa.bioma].nombre.toLowerCase()}</b><small>Hay {mar!.l.length - 2} islas más, cada una con su clima, y un puerto escondido</small></span></div>}
    <p className="nota">De la semilla salen las islas, su clima, los pueblos y toda su gente. Con la misma sale el mismo mundo: pásala a quien quieras.</p></form></Hoja>;
}
/** Subir un mapa con nombre y clave: para quien no quiere cuenta. */
function Sube({ m, quien, cierra }: { m: Ficha; quien: Panadero | null; cierra: () => void }) {
  const ya = nombreDe(m.id), [n, setN] = useState(ya?.nombre ?? limpiaNombre(m.nombre, 24)), [c, setC] = useState(''), [va, setVa] = useState(''), [mal, setMal] = useState(''), [choque, setChoque] = useState(0);
  const manda = async (encima = false) => { setMal(''); setVa('Guardando…'); const r = await subePorNombre(m.id, quien?.id ?? '', n, c, encima); setVa(''); if ('bien' in r) setVa('listo'); else if ('choque' in r) setChoque(r.choque || Date.now()); else setMal(r.mal); };
  if (va === 'listo') return <Hoja titulo="Guardado en la nube" icono="signo:nube" mide="chica" alCerrar={cierra} pie={<Boton color="oro" onClick={cierra}>Listo</Boton>}><div className="texto"><p>En el otro aparato abre Mapas › Traer de la nube y escribe:</p><output className="codigo largo">{n.trim()}</output><p>y la clave que acabas de poner. No la podemos recuperar: apúntala.</p></div></Hoja>;
  return <><Hoja titulo="Guardar en la nube" icono="signo:nube" mide="chica" alCerrar={cierra} pie={<Boton color="oro" no={va || (n.trim().length < 3 ? 'El nombre lleva al menos 3 letras' : c.length < 4 ? 'La clave lleva al menos 4 letras o números' : null)} alNo={setMal} onClick={() => void manda()}>{va || 'Guardar'}</Boton>}><form className="forma" onSubmit={e => { e.preventDefault(); if (!va && n.trim().length > 2 && c.length > 3) void manda(); }}><p className="nota">Guarda {m.nombre}{quien ? ` y a ${quien.nombre}` : ''} para seguir en otro aparato sin tener cuenta.</p><Campo titulo="Nombre de la partida" va={n} pon={v => setN(limpiaNombre(v, 24))} /><Campo titulo="Clave" type="password" autoComplete="new-password" va={c} pon={v => setC(v.slice(0, 64))} />{mal && <p className="nota malo" role="alert">{mal}</p>}</form></Hoja>
    {choque > 0 && <Pregunta titulo="Ya hay algo guardado" si="Reemplazar" malo alNo={() => setChoque(0)} alSi={() => { setChoque(0); void manda(true); }}><p>Con ese nombre hay una partida guardada {hace(choque)} que este aparato no ha visto. Si la reemplazas, se pierde.</p></Pregunta>}</>;
}
function Trae({ cierra }: { cierra: () => void }) {
  const [n, setN] = useState(''), [c, setC] = useState(''), [va, setVa] = useState(false), [mal, setMal] = useState(''), ya = async () => { if (va || n.trim().length < 3 || !c) return; setVa(true); setMal(''); const r = await bajaPorNombre(n, c); setVa(false); if ('mal' in r) setMal(r.mal); else { suena('bien'); cierra(); } };
  return <Hoja titulo="Traer de la nube" icono="signo:nube" mide="chica" alCerrar={cierra} pie={<Boton color="oro" no={va ? 'Ya casi' : n.trim().length < 3 || !c ? 'Escribe el nombre y la clave' : null} alNo={setMal} onClick={() => void ya()}>{va ? 'Buscando…' : 'Traer'}</Boton>}><form className="forma" onSubmit={e => { e.preventDefault(); void ya(); }}><Campo titulo="Nombre de la partida" va={n} pon={v => setN(limpiaNombre(v, 24))} /><Campo titulo="Clave" type="password" autoComplete="current-password" va={c} pon={v => setC(v.slice(0, 64))} />{mal && <p className="nota malo" role="alert">{mal}</p>}<button type="submit" hidden /></form></Hoja>;
}

// ---- amigos
function Amigos({ visita, cierra, a, cod, pon, invitado, quien }: V & { cod: string; pon: (c: string) => void; invitado: boolean }) {
  const l = ajenos(), c = limpiaCodigo(cod); return <Hoja titulo="Jugar con amigos" icono="signo:amigos" clase="con-amigos" alCerrar={cierra}>
    <div className="parejo"><section className="entrada"><h3>{invitado && c ? 'Te invitaron a un mapa' : 'Entra al mapa de un amigo'}</h3><form onSubmit={e => { e.preventDefault(); if (c) { suena('toca'); visita(c); } }}><input className="codigo" value={cod} aria-label="Código del mapa" placeholder="CÓDIGO" maxLength={7} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={e => pon(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))} /><Boton color="oro" grande no={c ? null : 'Son cinco letras y números'} type="submit">Entrar</Boton></form><p className="nota">{quien ? `Entras con ${quien.nombre} y te llevas lo que juntes.` : 'Primero harás a tu panadero.'} Tu amigo tiene que estar en su mapa.</p></section>
    <section className="invita"><h3>Invítalos al tuyo</h3><p className="texto">Entra a uno de tus mapas, abre <b>{enPc ? 'Pausa (Esc)' : 'Pausa'} › Invitar amigos</b> y comparte el código. Caben hasta 4.</p><Boton icono="signo:mapa" onClick={() => a('mapas')}>Ver mis mapas</Boton></section></div>
    {l.length > 0 && <section><h3>Mapas que visitaste</h3><ul className="filas">{l.map(x => <li key={x.codigo} className="fila mapa-fila"><button type="button" className="f-principal" onClick={() => { suena('toca'); visita(x.codigo); }}><Icono q="signo:amigos" t={2.2} /><span className="d-texto"><b>{x.nombre}</b><small>De {x.de} · {x.codigo} · {hace(x.cuando)}</small></span></button><span className="f-acciones"><button type="button" className="redondo" aria-label={`Quitar ${x.nombre} de la lista`} onClick={() => olvidaAjeno(x.codigo)}><Icono q="signo:cierra" t={1.4} /></button></span></li>)}</ul></section>}</Hoja>;
}

// ---- panaderos
const NOMBRES = ['Bolillo', 'Concha', 'Telera', 'Oreja', 'Campechana', 'Cuerno', 'Polvorón', 'Semita', 'Trenza', 'Chapata'];
function Panaderos({ yo, pon, cierra, nuevo }: { yo: Panadero | null; pon: (id: string) => void; cierra: () => void; nuevo: () => void }) {
  const l = panaderos(), [edita, setEdita] = useState<Panadero | null>(null), [borra, setBorra] = useState<Panadero | null>(null); return <><Hoja titulo="Tus panaderos" icono="signo:cuenta" alCerrar={cierra} pie={<Boton color="oro" no={l.length >= CABEN_PANADEROS ? `Caben ${CABEN_PANADEROS} panaderos` : null} onClick={nuevo}>Panadero nuevo</Boton>}><p className="nota">Cada panadero lleva su mochila y sus herramientas a cualquier mapa, tuyo o de un amigo.</p><ul className="filas">{l.map(p => { const n = Object.values(p.niv).filter(Boolean).length, c = Object.values(p.bolsa).reduce((a, b) => a + (b ?? 0), 0); return <li key={p.id} className={`fila mapa-fila ${p.id === yo?.id ? 'elegida' : ''}`}><button type="button" className="f-principal" onClick={() => { suena('toca'); pon(p.id); }}><Retrato aspecto={p.aspecto} coraza={p.niv.armadura} alto={4} /><span className="d-texto"><b>{p.nombre}</b><small>{n === 1 ? '1 herramienta' : `${n} herramientas`} · {c} cosas en la mochila</small>{p.gano && <small>Recuperó su receta</small>}</span></button><span className="f-acciones"><button type="button" className="redondo" aria-label={`Cambiar a ${p.nombre}`} title="Cambiar" onClick={() => { suena('toca'); setEdita(p); }}><Icono q="signo:lapiz" t={1.5} /></button>{l.length > 1 && <button type="button" className="redondo" aria-label={`Borrar a ${p.nombre}`} title="Borrar" onClick={() => { suena('toca'); setBorra(p); }}><Icono q="signo:quitar" t={1.5} /></button>}</span></li>; })}</ul></Hoja>
    {edita && <CreaPanadero de={edita} alCerrar={() => setEdita(null)} alHacer={() => setEdita(null)} />}{borra && <Pregunta titulo={`¿Borrar a ${borra.nombre}?`} si="Borrar" malo alNo={() => setBorra(null)} alSi={() => { borraPanadero(borra.id); setBorra(null); }}><p>Se pierden sus herramientas y lo que trae en la mochila. Tus mapas se quedan.</p></Pregunta>}</>;
}
function CreaPanadero({ de, alHacer, alCerrar, primero }: { de?: Panadero; alHacer: (p: Panadero) => void; alCerrar: () => void; primero?: boolean }) {
  const [n, setN] = useState(de?.nombre ?? ''), [a, setA] = useState<Entero>(() => de ? completa(de.aspecto) : { ...alAzar(Math.random), gorro: 1, mandil: 1 }), [idea] = useState(() => NOMBRES[Math.floor(Math.random() * NOMBRES.length)]);
  const ya = () => { const q = n.trim() || idea; if (de) { const p = { ...de, nombre: q, aspecto: a, cuando: Date.now() }; ponPanadero(p); alHacer(p); } else alHacer(creaPanadero(q, a)); };
  return <Creador titulo={de ? 'Cambiar panadero' : '¿Quién eres?'} alCerrar={alCerrar} aspecto={a} pon={setA} boton={de ? 'Guardar' : primero ? 'Empezar' : 'Crear'} alHacer={ya} extra={<form onSubmit={e => { e.preventDefault(); ya(); }}><Campo titulo="Nombre" va={n} pon={v => setN(limpiaNombre(v))} placeholder={idea} /></form>} />;
}

// ---- cuenta
function Cuenta({ cierra }: { cierra: () => void }) {
  const c = useCuenta(), [go, setGo] = useState(false), [u, setU] = useState(''), [k, setK] = useState(''), [mal, setMal] = useState(''), [va, setVa] = useState(false); useEffect(() => { void hayGoogle().then(setGo); }, []);
  const ya = async () => { if (va || !u.trim() || !k) return; setVa(true); setMal(''); const r = await entrarUsuario(u, k); setVa(false); setK(''); if (r) setMal(r); else suena('bien'); };
  if (c.quien) return <Hoja titulo="Tu cuenta" icono="signo:cuenta" mide="chica" alCerrar={cierra} pie={<><Boton onClick={() => void salir()}>Cerrar sesión</Boton><Boton color="oro" icono="signo:nube" no={c.va === 'guardando' ? 'Ya se está guardando' : null} onClick={() => void sincroniza()}>{c.va === 'guardando' ? 'Guardando…' : 'Guardar ahora'}</Boton></>}><div className="texto"><p className="c-nombre"><b>{c.nombre}</b></p><p>Tus mapas y panaderos se guardan solos en tu cuenta. En otro {enPc ? 'aparato' : 'celular o computadora'} entra con la misma y ahí estarán.</p><p className={`nota ${c.va === 'sin_red' || c.va === 'llena' ? 'malo' : ''}`} role="status"><Guardado />{c.va === 'lista' && c.cuando ? `, ${hace(c.cuando)}` : ''}</p></div></Hoja>;
  return <Hoja titulo="Entrar" icono="signo:cuenta" clase="cuenta" alCerrar={cierra}><div className="parejo"><section><p className="texto">Con tu cuenta sigues tu partida en celular y computadora. Es la misma de Velcore Games.</p>{go && <button type="button" className="boton b-blanco grande google" onClick={() => { suena('toca'); void entrarGoogle(); }}><G /><span>Entrar con Google</span></button>}</section><form className="forma" onSubmit={e => { e.preventDefault(); void ya(); }}><Campo titulo="Usuario de Velcore Games" va={u} pon={setU} autoComplete="username" autoCapitalize="none" /><Campo titulo="Contraseña" type="password" autoComplete="current-password" va={k} pon={setK} />{mal && <p className="nota malo" role="alert">{mal}</p>}<Boton color="oro" type="submit" no={va ? 'Un momento' : null}>{va ? 'Entrando…' : 'Entrar'}</Boton></form></div></Hoja>;
}
/** El logo de Google va con sus colores y sin cambios. */
const G = () => <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9A24 24 0 0 0 2.6 13.2l8 6.2C12.5 13.7 17.8 9.5 24 9.5z" /><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" /><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.2-13.5-9.9l-8 6.2A24 24 0 0 0 24 48z" /></svg>;

// ---- la historia del principio
const CUENTO: [NombreEscena, string][] = [
  ['panaderia', 'Tu pan era el mejor del puerto. El secreto era una masa madre de cien años: lo único que te dejó tu familia, además de las deudas.'],
  ['robo', 'Don Rancio, tu socio, te invitó a navegar para festejar un trato. Brindaron. El láudano iba en tu copa, y esa noche se llevó la masa.'],
  ['abandono', 'Al amanecer te bajó en una isla que no sale en los mapas. En el puerto lloró tu muerte, cobró el seguro y se quedó con tu horno.'],
  ['despierta', 'Despertaste con arena en la boca. Toca comer, pasar las noches y dar con la gente que vive aquí. Después, un barco. Y al final, Rancio.'],
];
export function Historia({ alAcabar }: { alAcabar: () => void }) {
  const [n, setN] = useState(0), sigue = () => { suena('pagina'); if (n + 1 < CUENTO.length) setN(n + 1); else alAcabar(); }, r = useRef(sigue); r.current = sigue; useAtras(() => n > 0 ? setN(n - 1) : alAcabar());
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.code === 'Escape') alAcabar(); else if (['Space', 'Enter', 'KeyE', 'ArrowRight'].includes(e.code) && !(e.target as HTMLElement).closest?.('button')) { e.preventDefault(); r.current(); } }; if (enPc) addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [alAcabar]);
  return <div className="historia"><div className="h-escena" onClick={sigue}><Escena key={n} n={CUENTO[n][0]} /></div><div className="h-texto"><p key={n} aria-live="polite">{CUENTO[n][1]}</p><div><span className="puntos" aria-hidden="true">{CUENTO.map((_, k) => <i key={k} className={k === n ? 'va' : ''} />)}</span><Boton onClick={alAcabar}>Saltar</Boton><Boton color="oro" grande mudo onClick={sigue}>{n + 1 < CUENTO.length ? 'Seguir' : 'Empezar'}</Boton></div></div></div>;
}
