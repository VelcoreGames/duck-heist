// Las ventanas de la partida: mochila, construir, horno, cofre, viaje, trueque, bitácora y Don Rancio. Cada una lee del motor y pide cosas con `p.ordena`.
import { useEffect, useMemo, useRef, useState } from 'react';
import { parejaDe } from '../motor/amores.ts';
import { BITACORA, C, COMIDA, COSAS, cuantas, DETALLES, EFECTOS, ISLA, ISLAS, ISLENO, N, NIVEL, NOMBRE_COSA, NOMBRE_PLANO, PIEZA, PISTAS, RECETAS, UTIL, UTILES, nombreUtil, VIAJE_TORMENTA, type Cosa, type Detalle, type Isla, type Pieza, type Receta, type Util } from '../motor/datos.ts';
import { islenoDe } from '../motor/acciones.ts';
import { alcanza, diceFaltan } from '../motor/motor.ts';
import type { Orden } from '../motor/tipos.ts';
import { forma, type Tierra } from '../motor/mundo.ts';
import { enPc } from '../lugar.ts';
import * as gente from '../pinta/gente.ts';
import { pintaMapita } from '../pinta/mapita.ts';
import { Boton, Busto, Cuesta, Hoja, Icono, Pestanas } from '../piezas/Piezas.tsx';
import { useMedida } from '../piezas/medida.ts';
import { suena } from '../sonido/sonido.ts';
import type { Partida } from './partida.ts';

type P = { p: Partida };
const may = (t: string) => t[0].toUpperCase() + t.slice(1);
const dura = (s: number) => s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`;
const haceComida = (c: Cosa) => { const d = COMIDA[c]; return d ? `Llena ${d.hambre}${d.vida ? ` y cura ${d.vida}` : ''}${d.efecto ? `. ${EFECTOS[d.efecto].nombre} por ${dura(d.dura!)}: ${EFECTOS[d.efecto].dice.toLowerCase()}` : ''}` : ''; };
const SIRVE: Partial<Record<Cosa, string>> = { madera: 'Para construir, para el horno y para casi todas las herramientas', piedra: 'Para el horno, la fogata y las primeras herramientas', fibra: 'Para la cama, el barco y la caña', cobre: 'Para mejorar tus herramientas', hierro: 'Lo más duro que hay: para tu mejor equipo', trigo: 'Dos trigos y una madera hacen un pan', flor: 'Cinco flores hacen un ramo. También se regalan solas', perla: 'Sale al pescar, muy de vez en cuando. Con ella se forja un anillo', ramo: 'Dáselo a quien quieras que ande contigo', anillo: 'Para pedir matrimonio a tu pareja' };

// ---- mochila
export function Mochila({ p }: P) {
  const { acostado } = useMedida(), lado = enPc || acostado, [va, setVa] = useState<'cosas' | 'utiles' | 'bitacora'>('cosas'), m = p.motor;
  return <Hoja titulo="Mochila" icono="signo:mochila" mide="ancha" alCerrar={() => p.abre(null)} tecla="I" clase={lado ? 'dos' : ''}>
    {!lado && <Pestanas va={va} pon={setVa} lista={[['cosas', 'Cosas', 'signo:mochila'], ['utiles', 'Herramientas', 'util:hacha:1'], ['bitacora', 'Bitácora', 'signo:hoja']]} />}
    {(lado || va === 'cosas') && <section className="col"><Cosas p={p} />{lado && <><h3>Para enamorar</h3><Detalles p={p} /><h3>Bitácora de Don Rancio</h3><Hojas p={p} /></>}</section>}
    {(lado || va === 'utiles') && <section className="col">{lado && <h3>Herramientas</h3>}<Utiles p={p} />{!lado && <><h3 className="h-regalar">Para enamorar</h3><Detalles p={p} /></>}</section>}
    {!lado && va === 'bitacora' && <section className="col"><p className="nota">{m.pistasLeidas() < PISTAS ? 'Hay una botella en la playa de cada isla. Con las tres hojas sabrás llegar al Puerto del Traidor.' : 'Ya sabes dónde está el Puerto del Traidor.'}</p><Hojas p={p} /></section>}
  </Hoja>;
}
function Cosas({ p }: P) {
  const j = p.yo, tengo = COSAS.filter(c => (j.bolsa[c] ?? 0) > 0), [va, setVa] = useState<Cosa | null>(null), cual = va && (j.bolsa[va] ?? 0) > 0 ? va : tengo.find(c => COMIDA[c]) ?? tengo[0] ?? null;
  return <><div className="celdas" role="listbox" aria-label="Lo que traes">{tengo.map(c => <button key={c} type="button" role="option" aria-selected={c === cual} className={`celda ${c === cual ? 'va' : ''}`} title={may(NOMBRE_COSA[c][1])} onClick={() => { suena('toca'); setVa(c); }} onDoubleClick={() => COMIDA[c] && p.comer(c)}><Icono q={`cosa:${c}`} t={2.3} nombre={NOMBRE_COSA[c][1]} /><b>{j.bolsa[c]}</b></button>)}{Array.from({ length: Math.max(0, 10 - tengo.length) }, (_, k) => <span key={k} className="celda vacia" />)}</div>
    <div className="detalle">{cual ? <><Icono q={`cosa:${cual}`} t={2.6} /><span className="d-texto"><b>{may(NOMBRE_COSA[cual][0])}</b><small>{haceComida(cual) || SIRVE[cual]}</small></span>{COMIDA[cual] && <Boton color="oro" mudo onClick={() => p.comer(cual)}>Comer</Boton>}</> : <span className="d-texto"><b>No traes nada</b><small>Junta troncos y piedras sueltas en la playa</small></span>}</div></>;
}
function Utiles({ p }: P) {
  const j = p.yo, m = p.motor; return <ul className="filas utiles">{UTILES.map((u: Util) => {
    const d = UTIL[u], va = j.niv[u], n = Math.max(d.desde, va + 1), pide = d.pide[n], no = m.noForja(j, u), tope = va >= 3;
    return <li key={u} className="fila"><span className={va ? '' : 'sombra'}><Icono q={`util:${u}:${va || d.desde}`} t={2.4} /></span><span className="d-texto"><b>{va ? nombreUtil(u, va) : d.nombre}</b><small>{u === 'armadura' && va ? `Te quita ${va === 2 ? 30 : 50}% del daño` : d.sirve}</small>{!tope && pide && <span className="sube">{va ? <em>A {NIVEL[n]}</em> : null}<Cuesta pide={pide} hay={j.bolsa} chico /></span>}</span>
      {tope ? <Icono q="signo:bien" t={1.8} nombre="Al máximo" /> : <Boton color="oro" mudo no={no} alNo={t => p.dice(t, true)} onClick={() => p.ordena({ q: 'util', u })}>{va ? 'Mejorar' : 'Hacer'}</Boton>}</li>;
  })}</ul>;
}
/** El ramo y el anillo. */
function Detalles({ p }: P) {
  const j = p.yo, m = p.motor; return <ul className="filas utiles">{(Object.keys(DETALLES) as Detalle[]).map(k => { const d = DETALLES[k], n = j.bolsa[k] ?? 0, no = d.fragua && !m.cercaDe(m.tierra(j.isla), j.x, j.y, C.fragua, 3.2) ? 'Se forja junto a la fragua' : alcanza(j.bolsa, d.pide) ? null : diceFaltan(j.bolsa, d.pide);
    return <li key={k} className="fila"><Icono q={`cosa:${k}`} t={2.4} /><span className="d-texto"><b>{d.nombre}{n > 0 && <em className="traes">Traes {n}</em>}</b><small>{d.sirve}</small><Cuesta pide={d.pide} hay={j.bolsa} chico /></span><Boton color="oro" mudo no={no} alNo={t => p.dice(t, true)} onClick={() => p.ordena({ q: 'detalle', d: k })}>Hacer</Boton></li>; })}</ul>;
}
function Hojas({ p }: P) { return <div className="hojitas">{BITACORA.map(([t], k) => { const ya = !!(p.motor.mapa.pistas >> k & 1); return <button key={t} type="button" className={`hojita ${ya ? '' : 'falta'}`} disabled={!ya} onClick={() => p.abre({ q: 'hoja', n: k, texto: 'mochila' })}><Icono q={ya ? 'signo:hoja' : 'signo:candado'} t={1.9} /><small>{ya ? `Hoja ${k + 1}` : ISLA[ISLAS[k]].nombre}</small></button>; })}</div>; }

// ---- construir
const GRUPOS: [string, Pieza[]][] = [['Para sobrevivir', ['fogata', 'cama', 'horno', 'trigal', 'platanar']], ['Casa', ['pared', 'puerta', 'piso', 'mesa', 'silla']], ['Taller', ['banco', 'cofre', 'fragua', 'trampa', 'barco']]];

export function Construir({ p }: P) {
  const m = p.motor, j = p.yo; return <Hoja titulo="Construir" icono="signo:construir" mide="ancha" alCerrar={() => p.abre(null)} tecla="B" extra={<Boton icono="signo:quitar" className="enlinea" tecla="X" onClick={() => p.empiezaA('quitar')}>Quitar</Boton>}>
    {GRUPOS.map(([t, l]) => <section key={t} className="grupo"><h3>{t}</h3><div className="piezas">{l.map(q => {
      const d = PIEZA[q], sabe = m.noSabe(j, q), no = sabe ?? (alcanza(j.bolsa, d.pide) ? null : diceFaltan(j.bolsa, d.pide)), meta = p.meta?.id === q;
      return <button key={q} type="button" className={`pieza ${no ? 'no' : ''} ${meta ? 'meta' : ''}`} aria-disabled={!!no} onClick={() => { if (no) { p.dice(no, true); return; } suena('toca'); p.empiezaA(q); }}>
        <span className={`z-dibujo ${sabe ? 'sombra' : ''}`}><Icono q={`pieza:${q}`} t={2.9} /></span><span className="d-texto"><b>{d.nombre}</b><small>{sabe ?? d.sirve}</small>{sabe ? <span className="cuesta chico"><Icono q="signo:candado" t={1.2} /></span> : <Cuesta pide={d.pide} hay={j.bolsa} chico />}</span>{meta && <i className="sello">Sigue</i>}</button>;
    })}</div></section>)}
  </Hoja>;
}

// ---- horno
export function Horno({ p, i }: P & { i: number }) {
  const j = p.yo; return <Hoja titulo="Horno" icono="pieza:horno" alCerrar={() => p.abre(null)} pie={p.motor.mapa.vencio ? <p className="nota">Con tu masa madre de vuelta, cada horneada da el doble.</p> : undefined}>
    <ul className="filas">{(Object.keys(RECETAS) as Receta[]).map(r => {
      const d = RECETAS[r], no = alcanza(j.bolsa, d.pide) ? null : diceFaltan(j.bolsa, d.pide), n = Math.min(99, ...(Object.entries(d.pide) as [Cosa, number][]).map(([c, k]) => Math.floor((j.bolsa[c] ?? 0) / k)));
      const hornea = (k: number) => { for (let q = 0; q < k; q++) if (!p.ordena({ q: 'hornea', r, i })) break; };
      return <li key={r} className="fila receta"><Icono q={`cosa:${r}`} t={3.2} /><span className="d-texto"><b>{d.nombre}{(j.bolsa[r] ?? 0) > 0 && <em className="traes">Traes {j.bolsa[r]}</em>}</b><small>{haceComida(r)}</small><Cuesta pide={d.pide} hay={j.bolsa} chico /></span><span className="r-botones"><Boton color="oro" mudo no={no} alNo={t => p.dice(t, true)} onClick={() => hornea(1)}>Hornear</Boton>{n > 1 && <Boton mudo onClick={() => hornea(n)}>Hacer {n}</Boton>}</span></li>;
    })}</ul></Hoja>;
}

// ---- cofre
export function Cofre({ p, i }: P & { i: number }) {
  const j = p.yo, t = p.motor.tierra(j.isla), dentro = t.cofres.get(i) ?? {}, [n, setN] = useState<1 | 10 | 999>(1);
  const lado = (b: Partial<Record<Cosa, number>>, q: 'guarda' | 'saca', titulo: string, sub: string) => { const l = COSAS.filter(c => (b[c] ?? 0) > 0); return <section className="col"><h3>{titulo}<small>{sub}</small></h3><div className="celdas c-cofre">{l.map(c => <button key={c} type="button" className="celda" title={`${q === 'guarda' ? 'Guardar' : 'Sacar'} ${NOMBRE_COSA[c][1]}`} onClick={() => p.ordena({ q, i, c, n: Math.min(n, b[c]!) } as Orden)}><Icono q={`cosa:${c}`} t={2.3} nombre={NOMBRE_COSA[c][1]} /><b>{b[c]}</b></button>)}{Array.from({ length: Math.max(0, 10 - l.length) }, (_, k) => <span key={k} className="celda vacia" />)}</div></section>; };
  const todo = (b: Partial<Record<Cosa, number>>, q: 'guarda' | 'saca') => { for (const c of COSAS) if ((b[c] ?? 0) > 0) p.ordena({ q, i, c, n: b[c]! } as Orden, true); };
  return <Hoja titulo="Cofre" icono="pieza:cofre" mide="ancha" clase="dos" alCerrar={() => p.abre(null)} pie={<><span className="cantidad" role="radiogroup" aria-label="De cuánto en cuánto">{([1, 10, 999] as const).map(k => <button key={k} type="button" role="radio" aria-checked={n === k} className={n === k ? 'va' : ''} onClick={() => { suena('toca'); setN(k); }}>{k === 999 ? 'Todo' : k}</button>)}</span><Boton onClick={() => todo(dentro, 'saca')}>Sacar todo</Boton><Boton color="oro" onClick={() => todo(j.bolsa, 'guarda')}>Guardar todo</Boton></>}>
    {lado(j.bolsa, 'guarda', 'Tu mochila', 'Lo pierdes si mueres')}{lado(dentro, 'saca', 'El cofre', 'Aquí está a salvo')}
  </Hoja>;
}

// ---- viaje
/** La isla vista desde el cielo. Las que no has pisado salen en sombra. */
function Islita({ t, isla, conocida, alto }: { t: Tierra; isla: Isla; conocida: boolean; alto: number }) {
  const r = useRef<HTMLCanvasElement>(null), m = useMedida(), k = Math.max(1, Math.round(alto * m.rem * m.dpr / N)) / m.dpr; useEffect(() => { pintaMapita(r.current!, t, isla, { sombra: !conocida }); }, [t, isla, conocida]); return <canvas ref={r} className="px" width={N} height={N} style={{ width: N * k, height: N * k }} aria-hidden="true" />;
}
const PELIGRO: Record<Isla, string> = { naufragio: 'Jabalíes tranquilos', cobre: 'Jabalíes más fuertes', hierro: 'Jabalíes acorazados', puerto: 'Don Rancio' };
export function Viaje({ p }: P) {
  const m = p.motor, j = p.yo, tierras = useMemo(() => Object.fromEntries(ISLAS.map(q => [q, m.mapa.islas[q] ?? forma(q, m.mapa.semilla)])) as Record<Isla, Tierra>, [m]), tormenta = m.mapa.clima.que === 'tormenta';
  return <Hoja titulo="¿A dónde vamos?" icono="signo:barco" mide="ancha" alCerrar={() => p.abre(null)} clase="viaje" pie={tormenta ? <p className="nota malo"><Icono q="signo:tormenta" t={1.5} />Hay tormenta: el viaje te costará {VIAJE_TORMENTA} de vida. Puedes esperar a que pase.</p> : undefined}>
    <div className="islas">{ISLAS.map(q => { const aqui = q === j.isla, cerrada = q === 'puerto' && m.pistasLeidas() < PISTAS, no = m.noViaja(j, q), conocida = !!m.mapa.islas[q] && (aqui || !!m.mapa.hitos[`viaja:${q}`] || q === 'naufragio');
      return <button key={q} type="button" className={`isla ${aqui ? 'aqui' : ''} ${cerrada ? 'cerrada' : ''}`} aria-disabled={!!no} onClick={() => { if (no) { p.dice(no, !aqui); return; } p.ordena({ q: 'viaja', a: q }); }}>
        <span className="i-mar"><Islita t={tierras[q]} isla={q} conocida={conocida && !cerrada} alto={7} />{cerrada && <Icono q="signo:candado" t={2.6} />}{aqui && <i className="sello">Estás aquí</i>}</span><b>{ISLA[q].nombre}</b><small>{cerrada ? `Necesitas las ${PISTAS} hojas de la bitácora. Llevas ${m.pistasLeidas()}` : ISLA[q].dice}</small>{!cerrada && <small className="peligro">{PELIGRO[q]}</small>}</button>; })}</div>
  </Hoja>;
}

// ---- trueque
export function Trueque({ p }: P) {
  const m = p.motor, j = p.yo, o = islenoDe(j.isla); if (!o) return null; const d = ISLENO[o];
  return <Hoja titulo={d.nombre} icono="cosa:pan" alCerrar={() => p.abre(null)}>
    <div className="platica"><Busto clave={o} traje={() => gente.deTrato(o)} alto={11} /><p className="globo">{d.saludo[m.dia % d.saludo.length]}</p></div>
    <ul className="filas">{d.tratos.map((t, n) => { const ya = !!t.plano && m.mapa.planos[t.plano], no = ya ? 'Ya lo tienes' : alcanza(j.bolsa, t.da) ? null : diceFaltan(j.bolsa, t.da);
      return <li key={n} className="fila trato"><Cuesta pide={t.da} hay={j.bolsa} /><Icono q="signo:sigue" t={1.3} clase="flecha" /><span className="d-texto"><b className="t-recibe">{t.plano ? <><Icono q={`pieza:${t.plano}`} t={2} />{NOMBRE_PLANO[t.plano]}</> : (Object.entries(t.recibe!) as [Cosa, number][]).map(([c, k]) => <span key={c} className="dato"><Icono q={`cosa:${c}`} t={2} />{cuantas(c, k)}</span>)}</b></span>{ya ? <Icono q="signo:bien" t={1.8} nombre="Ya lo tienes" /> : <Boton color="oro" mudo no={no} alNo={q => p.dice(q, true)} onClick={() => p.ordena({ q: 'trueca', o, n })}>Cambiar</Boton>}</li>; })}</ul>
  </Hoja>;
}

// ---- historia
export function HojaLeida({ p, n, de }: P & { n: number; de?: string }) {
  const [t, texto] = BITACORA[n], van = p.motor.pistasLeidas(); return <Hoja titulo={t} icono="signo:hoja" mide="chica" alCerrar={() => p.abre(de ? { q: 'mochila' } : null)} clase="carta" pie={<Boton color="oro" grande onClick={() => p.abre(de ? { q: 'mochila' } : null)}>{de ? 'Regresar' : 'Seguir'}</Boton>}>
    <blockquote>{texto}</blockquote>{!de && <p className="nota">{van >= PISTAS ? 'Ya tienes las tres hojas. Sube a tu barco: el Puerto del Traidor está abierto.' : `Llevas ${van} de ${PISTAS} hojas. Con las tres sabrás dónde se esconde.`}</p>}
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
const SENAS: [string, string][] = [['tu', 'Tú'], ['amigo', 'Amigos'], ['barco', 'Barco'], ['cofre', 'Cofre'], ['cama', 'Cama'], ['horno', 'Horno'], ['trato', 'Trueque'], ['vecino', 'Gente del pueblo'], ['pareja', 'Tu pareja'], ['rancio', 'Don Rancio']];
export function MapaIsla({ p }: P) {
  const r = useRef<HTMLCanvasElement>(null), caja = useRef<HTMLDivElement>(null), [lado, setLado] = useState(0), med = useMedida(), m = p.motor, j = p.yo, t = m.tierra(j.isla), vecinos = m.vecinos(j.isla), amor = parejaDe(m, j.id);
  useEffect(() => { const q = new ResizeObserver(() => { const c = caja.current!; setLado(Math.max(1, Math.floor(Math.min(c.clientWidth, c.clientHeight) * med.dpr / N))); }); q.observe(caja.current!); return () => q.disconnect(); }, [med.dpr]);
  useEffect(() => { if (lado && r.current) pintaMapita(r.current, t, j.isla, { escala: lado, gente: [...m.gente.values()].filter(q => q.isla === j.isla).map(q => ({ x: q.x, y: q.y, yo: q === j, color: q.aspecto.ropa })), vecinos: vecinos.map(d => ({ x: d.x, y: d.y, mio: d.v === amor })), senas: true, puerto: j.isla === 'puerto' && !m.mapa.vencio }); });
  const hay = new Set<string>(['tu']); if (m.gente.size > 1) hay.add('amigo'); for (const c of t.cosa) { if (c === C.barco) hay.add('barco'); else if (c === C.cofre) hay.add('cofre'); else if (c === C.cama) hay.add('cama'); else if (c === C.horno) hay.add('horno'); } if (islenoDe(j.isla)) hay.add('trato'); if (vecinos.some(d => d.v !== amor)) hay.add('vecino'); if (vecinos.some(d => d.v === amor)) hay.add('pareja'); if (j.isla === 'puerto') hay.add('rancio');
  return <Hoja titulo={ISLA[j.isla].nombre} icono="signo:mapa" mide="ancha" clase="mapa" alCerrar={() => p.abre(null)} tecla="M"><div className="m-caja" ref={caja}><canvas ref={r} className="px" width={N * Math.max(1, lado)} height={N * Math.max(1, lado)} style={{ width: N * lado / med.dpr, height: N * lado / med.dpr }} /></div><ul className="senas">{SENAS.filter(([k]) => hay.has(k)).map(([k, n]) => <li key={k}><i className={`sena s-${k}`} />{n}</li>)}</ul></Hoja>;
}
