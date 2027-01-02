// La carta de navegación: las islas que ya se conocen, qué hay en cada una, hacia dónde quedan y el rumbo que se escoge.
import { useEffect, useRef, useState } from 'react';
import { BIOMA } from '../motor/biomas.ts';
import { aMar } from '../motor/carta.ts';
import { C, NOMBRE_COSA, PISTAS, RECETAS, type Isla, type Receta } from '../motor/datos.ts';
import { destino, hacia } from '../motor/meta.ts';
import type { Motor } from '../motor/motor.ts';
import { PUEBLO } from '../motor/pueblo.ts';
import type { Jugador } from '../motor/tipos.ts';
import { claveCarta, enCarta, enHoja, laCarta, lugarDe } from '../pinta/cartamar.ts';
import { Boton, Icono } from '../piezas/Piezas.tsx';
import { useMedida } from '../piezas/medida.ts';
import { suena } from '../sonido/sonido.ts';
import type { Partida } from './partida.ts';

const may = (t: string) => t[0].toUpperCase() + t.slice(1);
/** "Isla de los Cerezos" en la hoja es "Los Cerezos": cabe mejor y se entiende igual. */
const corto = (n: string) => may(n.replace(/^Isla (del |de )?/, '').replace(/^Puerto del /, 'El '));
/** Lo que se rumora antes de haberlas visto. */
const RUMOR: Partial<Record<Isla, string>> = { cobre: 'Dicen que por aquí hay cobre', hierro: 'Dicen que por aquí hay hierro', puerto: 'Por aquí se esconde Don Rancio', naufragio: 'Aquí naufragaste' };
export function leguas(m: Motor, j: Jugador, a: Isla) { const s = m.sitio(a), [x, y] = j.isla === 'mar' ? [j.x, j.y] : aMar(m.sitio(j.isla), j.x, j.y); return Math.max(1, Math.round(Math.hypot(s.x - x, s.y - y) / 3)); }
/** El pan que solo sale con lo que da esa isla. */
const panDe = (c: string) => (Object.keys(RECETAS) as Receta[]).find(r => RECETAS[r].lleva === c);

export function CartaMar({ p }: { p: Partida }) {
  const m = p.motor, j = p.yo, caja = useRef<HTMLDivElement>(null), r = useRef<HTMLCanvasElement>(null), med = useMedida(), [lado, setLado] = useState(0), busca = destino(m, j), [va, setVa] = useState<Isla | null>(() => p.rumbo ?? (j.isla !== 'mar' ? j.isla : p.meta?.a ?? null));
  useEffect(() => { const q = new ResizeObserver(() => { const c = caja.current!; setLado(Math.floor(Math.min(c.clientWidth, c.clientHeight))); }); q.observe(caja.current!); return () => q.disconnect(); }, []);
  const g = med.dpr >= 2 ? 2 : 1, W = Math.floor(lado * med.dpr / g), k = W > 60 ? claveCarta(m, W) : '';
  useEffect(() => { if (!k || !r.current) return; r.current.width = r.current.height = W; r.current.getContext('2d')!.drawImage(laCarta(m, W), 0, 0); }, [k, W, m]);
  const puntos = m.carta.l.filter(s => enCarta(m, s) || s.isla === busca), en = (q: [number, number]) => ({ left: `${q[0] * 100}%`, top: `${q[1] * 100}%` }), yoEn = lugarDe(m, j), encima = (q: [number, number]) => Math.abs(yoEn[0] - q[0]) < .07 && yoEn[1] - q[1] > .005 && yoEn[1] - q[1] < .1, escoge = (a: Isla) => { suena('toca'); setVa(a); }, lado2 = lado ? W * g / med.dpr : 0;
  return <><div className="m-caja" ref={caja}><div className="hoja-mar" style={{ width: lado2, height: lado2 }}><canvas ref={r} className="px" />
    {k && puntos.map(s => { const se = enCarta(m, s), aqui = s.isla === j.isla; return <button key={s.isla} type="button" className={`lugar ${va === s.isla ? 'va' : ''} ${se ? '' : 'rumor'} ${p.rumbo === s.isla ? 'rumbo' : ''} ${encima(enHoja(m, s.x, s.y)) ? 'alto' : ''}`} style={en(enHoja(m, s.x, s.y))} aria-pressed={va === s.isla} aria-label={se ? s.nombre : RUMOR[s.isla] ?? 'Isla desconocida'} onClick={() => escoge(s.isla)}>{se ? <span>{corto(s.nombre)}</span> : <b>?</b>}{aqui && <i className="oculto">Estás aquí</i>}</button>; })}
    {k && [...m.gente.values()].sort((a, b) => Number(a === j) - Number(b === j)).map(q => <i key={q.id} className={`yo-mar ${q === j ? 'mio' : ''}`} style={en(lugarDe(m, q))} title={q === j ? 'Tú' : q.nombre} />)}
  </div></div><aside className="c-dice">{va ? <Dato p={p} a={va} /> : <Resumen p={p} />}</aside></>;
}
function Resumen({ p }: { p: Partida }) {
  const m = p.motor, pisa = m.carta.l.filter(s => m.pisada(s.isla)).length; return <><h3>{m.mapa.nombre}</h3><p className="texto">Has pisado {pisa} de {m.carta.l.length} islas.</p><p className="nota">La carta se va dibujando conforme navegas. Elige una isla para ver qué hay y marcar el rumbo.</p></>;
}
const PELIGRO = ['Tranquila', 'Algo de cuidado', 'Peligrosa', 'Muy peligrosa', 'De las peores'];
function Dato({ p, a }: { p: Partida; a: Isla }) {
  const m = p.motor, j = p.yo, s = m.sitio(a), B = BIOMA[s.bioma], se = enCarta(m, s), ya = m.pisada(a), aqui = a === j.isla, rumbo = p.rumbo === a, t = m.mapa.islas[a], amarre = j.isla !== 'mar' && !m.noZarpa(j), cerrado = a === 'puerto' && m.pistasLeidas() < PISTAS, mio = t ? ([[C.cofre, 'pieza:cofre', 'Cofre'], [C.cama, 'pieza:cama', 'Cama'], [C.horno, 'pieza:horno', 'Horno'], [C.fragua, 'pieza:fragua', 'Fragua']] as const).filter(([c]) => t.cosa.includes(c)) : [];
  const pan = B.fruto && panDe(B.fruto.cosa), veta = a === 'cobre' ? 'cobre' : a === 'hierro' ? 'hierro' : s.veta, donde = aqui ? 'Estás aquí' : `Al ${hacia(m, j, a)}, a ${leguas(m, j, a)} leguas`;
  return <><header><h3>{se ? s.nombre : RUMOR[a] ?? 'Isla desconocida'}</h3><p className="donde"><Icono q={aqui ? 'signo:isla' : 'signo:brujula'} t={1.3} />{donde}</p></header>
    {se ? <><p className="texto"><b className="bioma" style={{ '--b': B.tinta } as React.CSSProperties}>{B.nombre}</b> {s.dice === B.dice ? B.dice : `${s.dice}. ${B.dice}`}.</p>{B.ojo && <p className="nota malo">{B.ojo}.</p>}
      <ul className="datos">{ya ? <><li><Icono q="signo:golpe" t={1.35} /><span>{PELIGRO[s.peligro]}</span></li>{veta && <li><Icono q={`cosa:${veta}`} t={1.35} /><span>Hay {veta}</span></li>}{B.fruto && <li><Icono q={`cosa:${B.fruto.cosa}`} t={1.35} /><span>{may(NOMBRE_COSA[B.fruto.cosa][1])}{pan && `: ${RECETAS[pan].nombre.toLowerCase()}`}</span></li>}{t?.pueblo && PUEBLO(a) && <li><Icono q="signo:pueblo" t={1.35} /><span>{PUEBLO(a)!.nombre}</span></li>}{mio.length > 0 && <li><span className="tuyo">{mio.map(([c, q, n]) => <Icono key={c} q={q} t={1.5} nombre={n} />)}</span><span>Tus cosas</span></li>}</> : <li><Icono q="signo:catalejo" t={1.35} /><span>La viste de lejos. Todavía no has bajado</span></li>}</ul></> : <p className="texto">Nadie la ha puesto en la carta. Navega hacia allá con la brújula.</p>}
    {!aqui && <div className="c-botones">{rumbo && !p.piloto ? <Boton onClick={() => p.marca(null)}>Quitar rumbo</Boton> : !rumbo && <Boton icono="signo:brujula" color={se && (j.isla === 'mar' || amarre) && !cerrado ? 'pan' : 'oro'} onClick={() => p.marca(a)}>Marcar rumbo</Boton>}{se && !cerrado && (j.isla === 'mar' || amarre) && <Boton color="oro" icono="signo:timon" onClick={() => p.pilotea(a)}>{j.isla === 'mar' ? 'Ir hasta allá' : 'Zarpar hacia allá'}</Boton>}</div>}</>;
}
