// Las ventanas de la partida: mochila, construir, horno, cofre, mapa, trueque, bitácora y Don Rancio. Cada una lee del motor y pide cosas con `p.ordena`.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { parejaDe } from '../motor/amores.ts';
import { BITACORA, C, COMIDA, COSAS, cuantas, DETALLES, EFECTOS, ENCARGO, ISLAS, N, NIVEL, NOMBRE_COSA, NOMBRE_PLANO, PIEZA, PISTAS, RECETAS, UTIL, UTILES, nombreUtil, type Bolsa, type Cosa, type Detalle as Detallito, type Encargo, type Pieza, type Receta, type Util } from '../motor/datos.ts';
import { alcanza, diceFaltan } from '../motor/motor.ts';
import type { Orden } from '../motor/tipos.ts';
import { vibra } from '../gustos.ts';
import * as gente from '../pinta/gente.ts';
import { pintaMapita } from '../pinta/mapita.ts';
import { Boton, Busto, Corre, Cuesta, Detalle, Hoja, Icono, Loseta, Pestanas, Riel } from '../piezas/Piezas.tsx';
import { useMedida } from '../piezas/medida.ts';
import { suena } from '../sonido/sonido.ts';
import { CartaMar } from './Carta.tsx';
import type { Partida } from './partida.ts';

type P = { p: Partida };
const may = (t: string) => t[0].toUpperCase() + t.slice(1);
const dura = (s: number) => s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`;
const SIRVE: Partial<Record<Cosa, string>> = { madera: 'Para construir, para el horno y para casi todas las herramientas', piedra: 'Para el horno, la fogata y las primeras herramientas', fibra: 'Para la cama, el barco y la caña', cobre: 'Para mejorar tus herramientas', hierro: 'Lo más duro que hay: para tu mejor equipo', trigo: 'Dos trigos y una madera hacen un pan', flor: 'Cinco flores hacen un ramo. También se regalan solas', perla: 'Sale al pescar, muy de vez en cuando. Con ella se forja un anillo', ramo: 'Dáselo a quien quieras que ande contigo', anillo: 'Para pedir matrimonio a tu pareja', petalo: 'De los cerezos. Con dos se hace un pan que enamora', calabaza: 'De los bosques de otoño. Con una sale un pan que da aguante', tuna: 'Del desierto. Con ellas se hornea un pan fresco', hongo: 'De los pantanos. Con ellos sale un pan para pasar sin que te vean', pinon: 'De la nieve. Con ellos se hace un pan que quita el frío', chile: 'De los volcanes. Con ellos sale un pan que pica' };
/** En qué se quedó cada ventana: al volver a abrirla sigue ahí. */
const queda: { mochila: 'cosas' | 'utiles' | 'amor' | 'hojas'; cosa: Cosa | null; util: Util; amor: Detallito; pieza: Pieza | null; /** Lo que seguía cuando se escogió esa pieza: si ya sigue otra cosa, se abre en esa. */ seguia: Pieza | null; receta: Receta | null } = { mochila: 'cosas', cosa: null, util: 'hacha', amor: 'ramo', pieza: null, seguia: null, receta: null };
function useQueda<K extends keyof typeof queda>(k: K): [typeof queda[K], (v: typeof queda[K]) => void] { const [v, setV] = useState(queda[k]); return [v, q => { queda[k] = q; setV(q); }]; }

/** Lo que hace una comida, en renglones cortos. */
function Da({ c }: { c: Cosa }) {
  const d = COMIDA[c]; if (!d) return <p>{SIRVE[c]}</p>; return <ul className="datos"><li><Icono q="signo:hambre" t={1.35} /><span>Llena {d.hambre}</span></li>{!!d.vida && <li><Icono q="signo:vida" t={1.35} /><span>Cura {d.vida}</span></li>}{d.efecto && <li><Icono q={`signo:${d.efecto}`} t={1.35} /><span><b>{EFECTOS[d.efecto].nombre}</b> por {dura(d.dura!)}: {EFECTOS[d.efecto].dice.toLowerCase()}</span></li>}</ul>;
}
/** Las casillas de una mochila o de un cofre. Las vacías completan justo los renglones que caben. */
function Casillas({ nombre, llenas, pinta }: { nombre: string; llenas: Cosa[]; pinta: (c: Cosa) => ReactNode }) {
  const caja = useRef<HTMLDivElement>(null), { rem } = useMedida(), [[cols, filas], setCabe] = useState([6, 3]); useLayoutEffect(() => { const e = caja.current!, f = () => { const q = rem * 3.8, g = rem * .3; setCabe([Math.max(3, Math.floor((e.clientWidth + g) / (q + g))), Math.max(1, Math.floor((e.clientHeight + g) / (q + g)))]); }, o = new ResizeObserver(f); f(); o.observe(e); return () => o.disconnect(); }, [rem]);
  const hay = cols * Math.max(filas, Math.ceil(llenas.length / cols)); return <Corre caja={caja} className="casillas"><div className="celdas" role="group" aria-label={nombre} style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))` }}>{llenas.map(pinta)}{Array.from({ length: hay - llenas.length }, (_, k) => <span key={k} className="celda vacia" />)}</div></Corre>;
}

// ---- mochila
export function Mochila({ p }: P) {
  const [va, setVa] = useQueda('mochila'); return <Hoja titulo="Mochila" icono="signo:mochila" mide="ancha" llena clase="mochila" alCerrar={() => p.abre(null)} tecla="I" riel={<Riel nombre="Mochila" va={va} pon={setVa} lista={[['cosas', 'Cosas', 'signo:mochila'], ['utiles', 'Herramientas', 'util:hacha:1'], ['amor', 'Regalos', 'cosa:ramo'], ['hojas', 'Bitácora', 'signo:hoja']]} />}>
    {va === 'cosas' ? <Cosas p={p} /> : va === 'utiles' ? <Utiles p={p} /> : va === 'amor' ? <Regalos p={p} /> : <Hojas p={p} />}</Hoja>;
}
function Cosas({ p }: P) {
  const j = p.yo, tengo = COSAS.filter(c => (j.bolsa[c] ?? 0) > 0), [va, setVa] = useQueda('cosa'), cual = va && (j.bolsa[va] ?? 0) > 0 ? va : tengo.find(c => COMIDA[c]) ?? tengo[0] ?? null;
  return <><Casillas nombre="Lo que traes" llenas={tengo} pinta={c => <button key={c} type="button" aria-pressed={c === cual} className={`celda ${c === cual ? 'va' : ''}`} title={may(NOMBRE_COSA[c][1])} onClick={() => { suena('toca'); vibra(6); setVa(c); }} onDoubleClick={() => COMIDA[c] && p.comer(c)}><Icono q={`cosa:${c}`} t={2.5} nombre={NOMBRE_COSA[c][1]} /><b>{j.bolsa[c]}</b></button>} />
    {cual ? <Detalle icono={`cosa:${cual}`} titulo={may(NOMBRE_COSA[cual][0])} cuantos={j.bolsa[cual]} pie={COMIDA[cual] && <Boton color="oro" grande mudo onClick={() => p.comer(cual)}>Comer</Boton>}><Da c={cual} /></Detalle> : <Detalle icono="signo:mochila" apagado titulo="No traes nada"><p>Junta troncos y piedras sueltas en la playa.</p></Detalle>}</>;
}
const Pasos = ({ va, de = 3 }: { va: number; de?: number }) => <span className="pasos" aria-hidden="true">{Array.from({ length: de }, (_, k) => <i key={k} className={k < va ? 'si' : ''} />)}</span>;
function Utiles({ p }: P) {
  const j = p.yo, m = p.motor, [u, setU] = useQueda('util'), d = UTIL[u], va = j.niv[u], tope = va >= 3, n = Math.max(d.desde, va + 1), pide = d.pide[n], no = m.noForja(j, u), lejos = no && pide && alcanza(j.bolsa, pide) ? no : d.fragua && !m.cercaDe(m.tierra(j.isla), j.x, j.y, C.fragua, 3.2) ? 'Se forja junto a la fragua' : null;
  return <><Corre className="piezas de-tres utiles">{UTILES.map(k => { const n = j.niv[k]; return <Loseta key={k} grande icono={`util:${k}:${n || UTIL[k].desde}`} nombre={UTIL[k].nombre} va={k === u} no={!!m.noForja(j, k) && n < 3} cerrada={!n} candado={false} onClick={() => { suena('toca'); vibra(6); setU(k); }}><Pasos va={n} /></Loseta>; })}</Corre>
    <Detalle icono={`util:${u}:${tope ? 3 : n}`} titulo={tope ? nombreUtil(u, 3) : nombreUtil(u, n)} pie={tope ? <p className="al-tope"><Icono q="signo:bien" t={1.6} />Ya es la mejor</p> : <Boton color="oro" grande mudo no={no} alNo={t => p.dice(t, true)} onClick={() => p.ordena({ q: 'util', u })}>{va ? 'Mejorar' : 'Hacer'}</Boton>}>
      <p>{d.sirve}{u === 'armadura' ? `. ${tope ? 'Te quita' : 'Quita'} ${(tope ? 3 : n) === 2 ? 30 : 50}% del daño` : ''}</p>{va > 0 && !tope && <p className="nota">Ahora traes la de {u === 'cana' && va === 1 ? 'madera' : NIVEL[va]}.</p>}{!tope && pide && <Cuesta pide={pide} hay={j.bolsa} />}{!tope && lejos && <p className="nota malo">{lejos}</p>}</Detalle></>;
}
/** El ramo y el anillo. */
function Regalos({ p }: P) {
  const j = p.yo, m = p.motor, [k, setK] = useQueda('amor'), d = DETALLES[k], lejos = (q: Detallito) => DETALLES[q].fragua && !m.cercaDe(m.tierra(j.isla), j.x, j.y, C.fragua, 3.2) ? 'Se forja junto a la fragua' : null, noPuede = (q: Detallito) => lejos(q) ?? (alcanza(j.bolsa, DETALLES[q].pide) ? null : diceFaltan(j.bolsa, DETALLES[q].pide)), no = noPuede(k), l = Object.keys(DETALLES) as Detallito[];
  return <><Corre className="piezas de-tres utiles">{l.map(q => <Loseta key={q} grande icono={`cosa:${q}`} nombre={DETALLES[q].nombre} va={q === k} no={!!noPuede(q) && !j.bolsa[q]} cuantos={j.bolsa[q]} onClick={() => { suena('toca'); vibra(6); setK(q); }} />)}<p className="nota a-todo">Cualquier cosa de tu mochila se puede regalar al hablar con alguien. Estos dos son para algo más serio.</p></Corre>
    <Detalle icono={`cosa:${k}`} titulo={d.nombre} cuantos={j.bolsa[k]} pie={<Boton color="oro" grande mudo no={no} alNo={t => p.dice(t, true)} onClick={() => p.ordena({ q: 'detalle', d: k })}>Hacer</Boton>}><p>{d.sirve}</p><Cuesta pide={d.pide} hay={j.bolsa} />{lejos(k) && <p className="nota malo">{lejos(k)}</p>}</Detalle></>;
}
function Hojas({ p }: P) {
  const van = p.motor.pistasLeidas(); return <div className="bitacora"><p>{van < PISTAS ? `Llevas ${van} de ${PISTAS} hojas de Don Rancio. Llegan en botellas a las playas. Con todas sabrás dónde se esconde.` : 'Ya sabes dónde está el Puerto del Traidor. Sube a tu barco y sigue la brújula.'}</p>
    <div className="hojitas">{BITACORA.map(([t], k) => { const ya = !!(p.motor.mapa.pistas >> k & 1), i = ISLAS[k]; return <button key={t} type="button" className={`hojita ${ya ? '' : 'falta'}`} disabled={!ya} onClick={() => p.abre({ q: 'hoja', n: k, texto: 'mochila' })}><Icono q={ya ? 'signo:hoja' : 'signo:candado'} t={ya ? 3 : 2.2} /><b>Hoja {k + 1}</b><small>{ya ? 'Leerla otra vez' : p.motor.vista(i) ? `Está en ${p.motor.sitio(i).nombre}` : ['Está en esta misma isla', 'Está donde haya cobre', 'Está donde haya hierro'][k]}</small></button>; })}</div></div>;
}

// ---- construir
const GRUPOS: [string, Pieza[]][] = [['Para sobrevivir', ['fogata', 'cama', 'horno', 'trigal', 'platanar']], ['Casa', ['pared', 'puerta', 'piso', 'mesa', 'silla']], ['Taller', ['banco', 'cofre', 'fragua', 'trampa', 'barco']]], TODAS = GRUPOS.flatMap(([, l]) => l);
/** Se escoge a la izquierda y se construye con el botón; picar otra vez lo escogido hace lo mismo. */
export function Construir({ p }: P) {
  const m = p.motor, j = p.yo, sigue = TODAS.find(q => q === p.meta?.id) ?? null, [va, setVa] = useState(() => sigue && sigue !== queda.seguia ? sigue : queda.pieza), q = va ?? 'fogata', d = PIEZA[q], sabe = m.noSabe(j, q), falta = (k: Pieza) => m.noSabe(j, k) ?? (alcanza(j.bolsa, PIEZA[k].pide) ? null : diceFaltan(j.bolsa, PIEZA[k].pide)), no = falta(q);
  const ve = (k: Pieza) => { suena('toca'); vibra(6); queda.pieza = k; queda.seguia = sigue; setVa(k); }, pon = (k: Pieza) => { const t = falta(k); if (t) { p.dice(t, true); return; } suena('toca'); p.empiezaA(k); };
  return <Hoja titulo="Construir" icono="signo:construir" mide="ancha" llena clase="construir" alCerrar={() => p.abre(null)} tecla="B" extra={<Boton icono="signo:quitar" className="enlinea" tecla="X" onClick={() => p.empiezaA('quitar')}>Quitar</Boton>}>
    <Corre className="grupos">{GRUPOS.map(([t, l]) => <section key={t} className="grupo"><h3>{t}</h3><div className="piezas">{l.map(k => <Loseta key={k} icono={`pieza:${k}`} nombre={PIEZA[k].nombre} va={k === q} no={!!falta(k)} cerrada={!!m.noSabe(j, k)} sello={k === sigue ? 'Sigue' : undefined} onClick={() => k === q ? pon(k) : ve(k)} />)}</div></section>)}</Corre>
    <Detalle icono={`pieza:${q}`} titulo={d.nombre} apagado={!!sabe} pie={<Boton color="oro" grande mudo no={no} alNo={t => p.dice(t, true)} onClick={() => pon(q)}>Construir</Boton>}><p>{d.sirve}</p><Cuesta pide={d.pide} hay={j.bolsa} />{sabe && <p className="nota malo">{sabe}</p>}</Detalle>
  </Hoja>;
}

// ---- órdenes a los changos
const MANDA: Encargo[] = ['sigue', 'ayuda', 'espera', 'tala', 'pica', 'junta'];
/** Se pica la orden y ya quedó. A la izquierda se escoge a quién, si hay más de uno: con «Todos» se cierra al mandar; de uno en uno se queda abierta para seguir con los demás. */
export function Ordenes({ p }: P) {
  const l = p.changos(), [a, setA] = useState(-1), uno = l.find(q => q.id === a) ?? null, va = p.encargo(uno ? [uno] : l), lejos = p.espejo ? [] : p.motor.animales.filter(q => q.tipo === 'chango' && q.dueno === p.yo.id && q.isla !== p.yo.isla && q.isla !== 'mar');
  const manda = (e: Encargo) => { suena('toca'); vibra(8); if (p.ordena({ q: 'manda', c: uno?.id ?? -1, e }) && !uno) p.abre(null); };
  return <Hoja titulo={l.length === 1 ? `Órdenes para ${l[0].nombre ?? 'tu chango'}` : 'Órdenes'} icono="signo:chango" llena clase={`ordenes ${l.length > 4 ? 'muchos' : ''}`} alCerrar={() => p.abre(null)} tecla="R" riel={l.length > 1 && <Riel nombre="A quién" va={String(uno?.id ?? -1)} pon={k => setA(+k)} lista={[['-1', 'Todos', 'signo:chango'], ...l.map((q): [string, string, string] => [String(q.id), q.nombre ?? 'Chango', ENCARGO[q.orden ?? 'sigue'].icono])]} />}>
    <div className="o-todo">{l.length ? <div className="encargos" role="group" aria-label="Qué le mandas">{MANDA.map(e => <button key={e} type="button" className={`pieza encargo ${e === va ? 'va' : ''}`} aria-pressed={e === va} onClick={() => manda(e)}><Icono q={ENCARGO[e].icono} t={2.9} /><b>{ENCARGO[e].nombre}</b><small>{ENCARGO[e].dice}</small></button>)}</div> : <p>Aquí no tienes changos.</p>}
      {lejos.length > 0 && <p className="nota">{lejos.length === 1 ? `${lejos[0].nombre} está en ${p.motor.sitio(lejos[0].isla).nombre}.` : `Tienes ${lejos.length} changos en otras islas.`}</p>}</div>
  </Hoja>;
}

// ---- horno
export function Horno({ p, i }: P & { i: number }) {
  const j = p.yo, { l, faltan } = p.recetas(), [va, setVa] = useQueda('receta'), puede = (r: Receta) => alcanza(j.bolsa, RECETAS[r].pide), r = va && l.includes(va) ? va : l.find(puede) ?? l[0], [secreto, setSecreto] = useState(false), d = RECETAS[r], no = puede(r) ? null : diceFaltan(j.bolsa, d.pide), n = Math.min(99, ...(Object.entries(d.pide) as [Cosa, number][]).map(([c, k]) => Math.floor((j.bolsa[c] ?? 0) / k)));
  const hornea = (k: number) => { for (let q = 0; q < k; q++) if (!p.ordena({ q: 'hornea', r, i })) break; };
  return <Hoja titulo="Horno" icono="pieza:horno" mide="ancha" llena clase="horno" alCerrar={() => p.abre(null)}>
    <div className="lado"><Corre className="piezas">{l.map(k => <Loseta key={k} className="receta" icono={`cosa:${k}`} nombre={RECETAS[k].nombre} va={!secreto && k === r} no={!puede(k)} cuantos={j.bolsa[k]} onClick={() => { suena('toca'); vibra(6); setSecreto(false); setVa(k); }} />)}{Array.from({ length: faltan }, (_, k) => <Loseta key={`s${k}`} icono="cosa:pan" nombre="Por descubrir" no cerrada va={secreto && !k} onClick={() => { suena('toca'); setSecreto(true); }} />)}</Corre>{p.motor.mapa.vencio && <p className="nota">Con tu masa madre de vuelta, cada horneada da el doble.</p>}</div>
    {secreto ? <Detalle icono="cosa:pan" apagado titulo="Por descubrir"><p>{faltan === 1 ? 'Te falta una receta' : `Te faltan ${faltan} recetas`}. Cada clima da algo que solo crece ahí: júntalo y sale su pan.</p></Detalle>
      : <Detalle icono={`cosa:${r}`} titulo={d.nombre} cuantos={j.bolsa[r]} pie={<><Boton color="oro" grande mudo no={no} alNo={t => p.dice(t, true)} onClick={() => hornea(1)}>Hornear</Boton>{n > 1 && <Boton grande mudo onClick={() => hornea(n)}>Hacer {n}</Boton>}</>}><Cuesta pide={d.pide} hay={j.bolsa} /><Da c={r} /></Detalle>}</Hoja>;
}

// ---- cofre
export function Cofre({ p, i }: P & { i: number }) {
  const j = p.yo, t = p.motor.tierra(j.isla), dentro = t.cofres.get(i) ?? {}, [n, setN] = useState<1 | 10 | 999>(1), todo = (b: Bolsa, q: 'guarda' | 'saca') => { for (const c of COSAS) if ((b[c] ?? 0) > 0) p.ordena({ q, i, c, n: b[c]! } as Orden, true); };
  const lado = (b: Bolsa, q: 'guarda' | 'saca', titulo: string, sub: string, icono: string) => { const l = COSAS.filter(c => (b[c] ?? 0) > 0), g = q === 'guarda'; return <section className={`lado l-${q}`}><header><Icono q={icono} t={2} /><span><h3>{titulo}</h3><small>{sub}</small></span><Boton color={g ? 'oro' : 'pan'} no={l.length ? null : g ? 'No traes nada' : 'El cofre está vacío'} alNo={t => p.dice(t, true)} onClick={() => todo(b, q)}>{g ? 'Guardar todo' : 'Sacar todo'}</Boton></header>
    <Casillas nombre={titulo} llenas={l} pinta={c => <button key={c} type="button" className="celda" title={`${g ? 'Guardar' : 'Sacar'} ${NOMBRE_COSA[c][1]}`} onClick={() => p.ordena({ q, i, c, n: Math.min(n, b[c]!) } as Orden)}><Icono q={`cosa:${c}`} t={2.5} nombre={NOMBRE_COSA[c][1]} /><b>{b[c]}</b></button>} /></section>; };
  return <Hoja titulo="Cofre" icono="pieza:cofre" mide="ancha" llena clase="cofre" alCerrar={() => p.abre(null)} extra={<span className="cantidad enlinea" role="radiogroup" aria-label="De cuánto en cuánto">{([1, 10, 999] as const).map(k => <button key={k} type="button" role="radio" aria-checked={n === k} className={n === k ? 'va' : ''} onClick={() => { suena('toca'); vibra(6); setN(k); }}>{k === 999 ? 'Todo' : `De ${k}`}</button>)}</span>}>
    {lado(j.bolsa, 'guarda', 'Tu mochila', 'Lo pierdes si mueres', 'signo:mochila')}{lado(dentro, 'saca', 'El cofre', 'Aquí está a salvo', 'pieza:cofre')}
  </Hoja>;
}

// ---- trueque
export function Trueque({ p }: P) {
  const m = p.motor, j = p.yo, d = m.marchante(j.isla), { bajo } = useMedida(); if (!d) return null; const o = d.o;
  return <Hoja titulo={d.nombre} icono="cosa:pan" mide="ancha" llena clase="trueque" alCerrar={() => p.abre(null)}>
    <div className="t-quien"><Busto clave={gente.claveDe(d)} traje={() => gente.deVecino(d)} alto={bajo ? 8.4 : 13} /><p className="globo">{m.saludo(o)}</p></div>
    <Corre className="filas">{d.tratos.map((t, n) => { const ya = !!t.plano && m.mapa.planos[t.plano], no = ya ? 'Ya lo tienes' : alcanza(j.bolsa, t.da) ? null : diceFaltan(j.bolsa, t.da);
      return <div key={n} className={`fila trato ${no ? 'apagada' : ''}`}><span className="t-da"><small>Das</small><Cuesta pide={t.da} hay={j.bolsa} /></span><Icono q="signo:sigue" t={1.3} clase="flecha" /><span className="t-recibe"><small>Recibes</small><b>{t.plano ? <><Icono q={`pieza:${t.plano}`} t={2} />{NOMBRE_PLANO[t.plano]}</> : (Object.entries(t.recibe!) as [Cosa, number][]).map(([c, k]) => <span key={c} className="dato"><Icono q={`cosa:${c}`} t={2} />{cuantas(c, k)}</span>)}</b></span>{ya ? <Icono q="signo:bien" t={1.8} nombre="Ya lo tienes" clase="ya" /> : <Boton color="oro" mudo no={no} alNo={q => p.dice(q, true)} onClick={() => p.ordena({ q: 'trueca', o, n })}>Cambiar</Boton>}</div>; })}</Corre>
  </Hoja>;
}

// ---- historia
export function HojaLeida({ p, n, de }: P & { n: number; de?: string }) {
  const [t, texto] = BITACORA[n], van = p.motor.pistasLeidas(); return <Hoja titulo={t} icono="signo:hoja" mide="chica" alCerrar={() => p.abre(de ? { q: 'mochila' } : null)} clase="carta" pie={<Boton color="oro" grande onClick={() => p.abre(de ? { q: 'mochila' } : null)}>{de ? 'Regresar' : 'Seguir'}</Boton>}>
    <blockquote>{texto}</blockquote>{!de && <p className="nota">{van >= PISTAS ? 'Ya tienes las tres hojas. Sube a tu barco: la brújula ya sabe llegar al Puerto del Traidor.' : `Llevas ${van} de ${PISTAS} hojas. Con las tres sabrás dónde se esconde.`}</p>}
  </Hoja>;
}
const Rancio = ({ vencido = false }: { vencido?: boolean }) => <Busto clave="rancio" traje={() => gente.RANCIO} gesto={vencido ? 'triste' : 'enojo'} alto={11} />;
export function Reto({ p }: P) {
  const j = p.yo, listo = j.niv.espada > 1 || j.niv.lanza > 1; return <Hoja titulo="Don Rancio" icono="util:espada:3" alCerrar={() => p.abre(null)} pie={<><Boton onClick={() => p.abre(null)}>Todavía no</Boton><Boton color="rojo" grande icono="signo:golpe" onClick={() => { p.abre(null); p.ordena({ q: 'reta' }); }}>Pelear</Boton></>}>
    <div className="platica"><Rancio /><p className="globo">Así que sigues con vida. Ya te habían llorado en el puerto. Si vienes por la masa madre, vas a tener que quitármela.</p></div>
    <p className="nota">{listo ? 'Espera a que termine de atacar: cuando se descuida es cuando le duele. Comer pan en la pelea cura.' : 'Traes muy poco para pegarle. Una espada o una lanza de cobre te ayudarían mucho.'}</p>
  </Hoja>;
}
export function Platica({ p }: P) {
  return <Hoja titulo="Don Rancio" icono="cosa:pan" alCerrar={() => p.abre(null)} pie={<Boton color="oro" onClick={() => p.abre(null)}>Dejarlo ahí</Boton>}><div className="platica"><Rancio vencido /><p className="globo">Llévatela. Conmigo nunca quiso subir. Cien años de masa madre, y en mis manos solo fue harina echada a perder.</p></div></Hoja>;
}

// ---- mapa
const SENAS: [string, string][] = [['tu', 'Tú'], ['amigo', 'Amigos'], ['barco', 'Barco'], ['cofre', 'Cofre'], ['cama', 'Cama'], ['horno', 'Horno'], ['trato', 'Trueque'], ['baul', 'Baúl'], ['vecino', 'Gente del pueblo'], ['pareja', 'Tu pareja'], ['rancio', 'Don Rancio']];
/** El mapa: la isla donde se está parado y la carta del mar. A bordo solo queda la carta. */
export function Mapa({ p }: P) {
  const enMar = p.yo.isla === 'mar', va = enMar || p.cuadro?.n === 1 ? 'mar' : 'isla', m = p.motor; return <Hoja titulo={va === 'mar' ? 'Carta de navegación' : m.sitio(p.yo.isla).nombre} icono={va === 'mar' ? 'signo:brujula' : 'signo:mapa'} mide="ancha" llena clase={`mapa m-${va}`} alCerrar={() => p.abre(null)} tecla="M" extra={enMar ? undefined : <span className="enlinea"><Pestanas va={va} pon={k => p.abre({ q: 'mapa', n: k === 'mar' ? 1 : 0 })} lista={[['isla', 'Isla', 'signo:isla'], ['mar', 'Mar', 'signo:brujula']]} /></span>}>{va === 'mar' ? <CartaMar p={p} /> : <MapaIsla p={p} />}</Hoja>;
}
function MapaIsla({ p }: P) {
  const r = useRef<HTMLCanvasElement>(null), caja = useRef<HTMLDivElement>(null), [lado, setLado] = useState(0), med = useMedida(), m = p.motor, j = p.yo, t = m.tierra(j.isla), vecinos = m.vecinos(j.isla), amor = parejaDe(m, j.id);
  useEffect(() => { const q = new ResizeObserver(() => { const c = caja.current!; setLado(Math.max(1, Math.floor(Math.min(c.clientWidth, c.clientHeight) * med.dpr / N))); }); q.observe(caja.current!); return () => q.disconnect(); }, [med.dpr]);
  useEffect(() => { if (lado && r.current) pintaMapita(r.current, t, j.isla, { escala: lado, gente: [...m.gente.values()].filter(q => q.isla === j.isla).map(q => ({ x: q.x, y: q.y, yo: q === j, color: q.aspecto.ropa })), vecinos: vecinos.map(d => ({ x: d.x, y: d.y, mio: d.v === amor })), senas: true, puerto: j.isla === 'puerto' && !m.mapa.vencio }); });
  const hay = new Set<string>(['tu']); if (m.gente.size > 1) hay.add('amigo'); for (const c of t.cosa) { if (c === C.barco) hay.add('barco'); else if (c === C.cofre) hay.add('cofre'); else if (c === C.cama) hay.add('cama'); else if (c === C.horno) hay.add('horno'); else if (c === C.baul) hay.add('baul'); } if (m.marchante(j.isla)) hay.add('trato'); if (vecinos.some(d => d.v !== amor)) hay.add('vecino'); if (vecinos.some(d => d.v === amor)) hay.add('pareja'); if (j.isla === 'puerto') hay.add('rancio');
  return <><div className="m-caja" ref={caja}><canvas ref={r} className="px" width={N * Math.max(1, lado)} height={N * Math.max(1, lado)} style={{ width: N * lado / med.dpr, height: N * lado / med.dpr }} /></div><ul className="senas">{SENAS.filter(([k]) => hay.has(k)).map(([k, n]) => <li key={k}><i className={`sena s-${k}`} />{n}</li>)}</ul></>;
}
