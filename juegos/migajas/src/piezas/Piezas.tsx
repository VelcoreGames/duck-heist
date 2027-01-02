// Las piezas con que se arman todas las pantallas.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type KeyboardEvent as Tecleo, type ReactNode, type RefObject } from 'react';
import type { Bolsa, Cosa } from '../motor/datos.ts';
import { NOMBRE_COSA } from '../motor/datos.ts';
import { clave as deQuien, type Aspecto } from '../motor/aspecto.ts';
import { enPc } from '../lugar.ts';
import { vibra } from '../gustos.ts';
import * as gente from '../pinta/gente.ts';
import { icono } from '../pinta/iconos.ts';
import { Lienzo } from '../pinta/lienzo.ts';
import { retrato, type Gesto } from '../pinta/retrato.ts';
import { aLamina } from '../pinta/laminas.ts';
import { suena } from '../sonido/sonido.ts';
import { useAtras } from './atras.ts';
import { useMedida } from './medida.ts';

const hechos = new Map<string, { url: string; w: number; h: number }>();
/** Una figura dibujada por código, lista para ponerse en la página. `n`: cuántos píxeles por punto. */
function foto(clave: string, f: () => Lienzo, n = 1) { const k = n > 1 ? `${clave}*${n}` : clave; let u = hechos.get(k); if (!u) { const l = aLamina(f()); let c: HTMLCanvasElement = l; if (n > 1) { c = document.createElement('canvas'); c.width = l.width * n; c.height = l.height * n; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; g.drawImage(l, 0, 0, c.width, c.height); } if (hechos.size > 900) hechos.clear(); hechos.set(k, u = { url: c.toDataURL(), w: l.width, h: l.height }); } return u; }
/** Pone un dibujo de píxeles del alto pedido, en rem. Si cae casi en una escala entera, la usa y sale nítido; si no, primero se agranda parejo y luego se encoge suave, para que ningún punto salga más gordo que otro. `nitida`: siempre en escala entera, aunque no mida lo justo. */
export function Figura({ clave, f, alto, clase = '', nombre = '', nitida = false }: { clave: string; f: () => Lienzo; alto: number; clase?: string; nombre?: string; nitida?: boolean }) {
  const m = useMedida(), h = foto(clave, f).h, q = alto * m.rem * m.dpr / h, r = Math.max(1, Math.round(q)), entera = nitida || Math.abs(q - r) < (r > 1 ? .24 : .12), k = entera ? r : q, u = foto(clave, f, entera || k < 1 ? 1 : Math.ceil(k)); return <img className={`px ${entera ? '' : 'suave'} ${clase}`} src={u.url} alt={nombre} draggable={false} style={{ width: u.w * k / m.dpr, height: u.h * k / m.dpr }} />;
}
/** Un icono. `t` es su tamaño en rem. */
export const Icono = ({ q, t = 1.5, clase = '', nombre = '', nitida }: { q: string; t?: number; clase?: string; nombre?: string; nitida?: boolean }) => <Figura clave={`i:${q}`} f={() => icono(q)} alto={t * 1.12} clase={`icono ${clase}`} nombre={nombre} nitida={nitida} />;

/** Un panadero de cuerpo entero, que respira o camina. */
export function Retrato({ aspecto, alto = 6, coraza = 0, anda = false, lado = gente.ABAJO, clase = '' }: { aspecto: Aspecto; alto?: number; coraza?: number; anda?: boolean; lado?: number; clase?: string }) {
  const [n, setN] = useState(0); useEffect(() => { const t = setInterval(() => setN(x => x + 1), anda ? 85 : 620); return () => clearInterval(t); }, [anda]); const k = anda ? n % 8 : n % 2 ? -2 : -1, ojos = !anda && n % 7 === 3 ? 'cerrados' as const : 'abiertos' as const;
  return <Figura clave={`p:${deQuien(aspecto)}${coraza}${lado}${k}${ojos}`} f={() => recorta(gente.persona(gente.traje(aspecto, coraza), lado, k, 'lados', ojos), 8, 4 + gente.BAJA, 64, 118 - gente.BAJA)} alto={alto * (118 - gente.BAJA) / 118} clase={clase} />;
}
/** La pura cara, recortada, para la esquina de la pantalla. */
export function Cara({ aspecto, alto = 3 }: { aspecto: Aspecto; alto?: number }) { return <Figura clave={`c:${deQuien(aspecto)}`} f={() => recorta(retrato(gente.traje(aspecto)), 22, 8, 116, 116)} alto={alto} clase="cara" />; }
/** El retrato de alguien que habla, de la cintura para arriba. */
export function Busto({ clave, traje, gesto = 'normal', alto = 11, clase = '' }: { clave: string; traje: () => gente.Traje; gesto?: Gesto; alto?: number; clase?: string }) {
  const [pes, setPes] = useState(false); useEffect(() => { let t = 0; const f = () => { setPes(true); setTimeout(() => setPes(false), 140); t = window.setTimeout(f, 2200 + Math.random() * 3600); }; t = window.setTimeout(f, 1500); return () => clearTimeout(t); }, [clave]);
  const q = pes && gesto !== 'feliz' && gesto !== 'cerrados' ? 'cerrados' : gesto; return <span className={`busto ${clase}`}><Figura clave={`b:${clave}${q}`} f={() => retrato(traje(), q)} alto={alto} /></span>;
}
/** Un pedazo de un dibujo. Lee los puntos directo: el retrato trae sus propias medidas y su `lee` no contesta. */
export function recorta(f: Lienzo, x: number, y: number, w: number, h: number) { const o = new Lienzo(w, h); for (let b = 0; b < h; b++) if (y + b >= 0 && y + b < f.h) for (let a = 0; a < w; a++) if (x + a >= 0 && x + a < f.w) o.d[b * w + a] = f.d[(y + b) * f.w + x + a]; return o; }

/** `oro` es lo principal de cada pantalla y solo va uno; `pan`, lo demás; `madera`, lo demás cuando va encima del dibujo. */
type Color = 'oro' | 'pan' | 'madera' | 'rojo' | 'hoja' | 'mar' | 'noche';
interface PropsBoton extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> { color?: Color; icono?: string; grande?: boolean; /** No se puede, y al picarlo dice por qué. */ no?: string | null; alNo?: (no: string) => void; mudo?: boolean; tecla?: string }
export function Boton({ color = 'pan', icono: q, grande, no, alNo, mudo, tecla, children, className = '', onClick, ...x }: PropsBoton) {
  const [mal, setMal] = useState(0); return <button type="button" {...x} key={mal} className={`boton b-${no ? 'gris' : color} ${grande ? 'grande' : ''} ${mal ? 'es-no' : ''} ${className}`} aria-disabled={no ? true : undefined} onClick={e => { if (no) { suena('no'); setMal(mal + 1); alNo?.(no); return; } if (!mudo) suena('toca'); vibra(8); onClick?.(e); }}>
    {q && <Icono q={q} t={grande ? 2.2 : 1.5} />}{children !== undefined && <span>{children}</span>}{enPc && tecla && <Tecla>{tecla}</Tecla>}</button>;
}
export const Tecla = ({ children }: { children: ReactNode }) => <kbd className="tecla">{children}</kbd>;

/** Lo que cuesta algo, con lo que ya se tiene. */
export function Cuesta({ pide, hay, chico }: { pide: Bolsa; hay?: Bolsa; chico?: boolean }) {
  return <span className={`cuesta ${chico ? 'chico' : ''}`}>{(Object.entries(pide) as [Cosa, number][]).map(([c, n]) => { const t = hay?.[c] ?? 0, falta = hay && t < n; return <span key={c} className={`dato ${falta ? 'falta' : hay ? 'hay' : ''}`} title={NOMBRE_COSA[c][1]}><Icono q={`cosa:${c}`} t={chico ? 1.1 : 1.35} nombre={NOMBRE_COSA[c][1]} />{hay ? <b>{Math.min(t, 999)}/{n}</b> : <b>{n}</b>}</span>; })}</span>;
}

/** Un pedazo que se recorre. Donde hay más, la orilla se desvanece: así se ve que falta algo sin buscar la barra. */
export function Corre({ className = '', children, caja, ...x }: HTMLAttributes<HTMLDivElement> & { caja?: RefObject<HTMLDivElement | null> }) {
  const mio = useRef<HTMLDivElement>(null), r = caja ?? mio; useLayoutEffect(() => {
    const e = r.current!, f = () => { e.toggleAttribute('data-sube', e.scrollTop > 3); e.toggleAttribute('data-baja', e.scrollHeight - e.clientHeight - e.scrollTop > 3); }, o = new ResizeObserver(f), todos = () => { o.disconnect(); o.observe(e); for (const h of e.children) o.observe(h); f(); }, m = new MutationObserver(todos);
    todos(); m.observe(e, { childList: true }); e.addEventListener('scroll', f, { passive: true }); return () => { o.disconnect(); m.disconnect(); e.removeEventListener('scroll', f); };
  }, [r]); return <div ref={r} className={`corre ${className}`} {...x}>{children}</div>;
}

interface PropsHoja { titulo: string; icono?: string; alCerrar?: () => void; children: ReactNode; pie?: ReactNode; /** 'chica', 'media' o 'ancha'. */ mide?: 'chica' | 'media' | 'ancha'; clase?: string; extra?: ReactNode; tecla?: string; /** Las pestañas de la izquierda. */ riel?: ReactNode; /** Lo de adentro se acomoda solo a todo el alto: la hoja no se recorre. */ llena?: boolean }
/** Cuándo se puso el último dedo. Un cuadro que se abre al picar queda debajo de ese mismo dedo, y al levantarlo picaría lo que le tocó ahí. */
let dedo = 0; if (typeof document !== 'undefined') document.addEventListener('pointerdown', () => { dedo = performance.now(); }, true);
/** Las ventanas abiertas, la de hasta arriba al final. Con Esc se cierra esa, también en los menús de antes de jugar. */
const capas: { cierra?: () => void }[] = []; if (typeof window !== 'undefined') addEventListener('keydown', e => { const c = capas.at(-1); if (e.code !== 'Escape' || !c) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat && c.cierra) { suena('cierra'); c.cierra(); } }, true);
/** El cuadro de todas las ventanas: hoja de papel en su marco, con el título arriba. */
export function Hoja({ titulo, icono: q, alCerrar, children, pie, mide = 'media', clase = '', extra, tecla, riel, llena }: PropsHoja) {
  const id = useId(), r = useRef<HTMLDivElement>(null), nace = useRef(performance.now()), capa = useRef<{ cierra?: () => void }>({}); capa.current.cierra = alCerrar; useAtras(() => alCerrar?.(), !!alCerrar);
  useLayoutEffect(() => { const antes = document.activeElement as HTMLElement | null, c = capa.current; capas.push(c); r.current?.focus({ preventScroll: true }); return () => { capas.splice(capas.indexOf(c), 1); antes?.focus?.({ preventScroll: true }); }; }, []);
  const dentro = llena ? <div className="h-cuerpo llena">{children}</div> : <Corre className="h-cuerpo">{children}</Corre>;
  return <div className="velo" onClickCapture={e => { if (e.detail && dedo < nace.current) { e.preventDefault(); e.stopPropagation(); } }} onPointerDown={e => { if (e.target === e.currentTarget && alCerrar) { suena('cierra'); alCerrar(); } }}>
    <div ref={r} className={`hoja h-${mide} ${riel ? 'con-riel' : ''} ${clase}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
      <header className="h-cabeza">{q && <Icono q={q} t={2} />}<h2 id={id}>{titulo}</h2>{extra}{alCerrar && <button type="button" className="h-cierra" aria-label={`Cerrar ${titulo}`} title="Cerrar" onClick={() => { suena('cierra'); vibra(8); alCerrar(); }}>{enPc && <Tecla>{tecla ?? 'Esc'}</Tecla>}<Icono q="signo:cierra" t={1.5} /></button>}</header>
      {riel ? <div className="h-medio">{riel}{dentro}</div> : dentro}{pie && <footer className="h-pie">{pie}</footer>}
    </div></div>;
}
/** Las pestañas de una ventana, en una tabla a la izquierda: a lo ancho es donde sobra lugar, en el celular y en la computadora. Con las flechas se pasa de una a otra. */
export function Riel<K extends string>({ lista, va, pon, nombre, pie }: { lista: [K, string, string][]; va: K; pon: (k: K) => void; nombre: string; pie?: ReactNode }) {
  const { bajo } = useMedida(), r = useRef<HTMLDivElement>(null), ve = (k: K) => { suena('toca'); vibra(6); pon(k); }, flechas = (e: Tecleo) => { const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const n = (lista.findIndex(([k]) => k === va) + d + lista.length) % lista.length; ve(lista[n][0]); r.current?.querySelectorAll('button')[n]?.focus(); };
  return <div className="riel" ref={r}><div className="r-lista" role="tablist" aria-orientation="vertical" aria-label={nombre} onKeyDown={flechas}>{lista.map(([k, t, q]) => <button key={k} type="button" role="tab" aria-selected={va === k} tabIndex={va === k ? 0 : -1} className={va === k ? 'va' : ''} onClick={() => ve(k)}><Icono q={q} t={bajo ? 1.9 : 1.8} /><span>{t}</span></button>)}</div>{pie}</div>;
}
/** La ficha de lo que está escogido: su dibujo grande en la vitrina, qué es, qué cuesta y su botón. Siempre en el mismo lugar y del mismo tamaño. */
export function Detalle({ icono: q, titulo, cuantos, apagado, children, pie }: { icono: string; titulo: string; cuantos?: number; apagado?: boolean; children?: ReactNode; pie?: ReactNode }) {
  const { bajo } = useMedida(); return <aside className="detalle"><div className={`vitrina ${apagado ? 'apagada' : ''}`}><Icono q={q} t={bajo ? 3.7 : 5.2} nitida />{!!cuantos && <em>Traes {cuantos}</em>}</div><Corre className="d-dice"><h3>{titulo}</h3>{children}</Corre>{pie && <div className="d-pie">{pie}</div>}</aside>;
}
interface PropsLoseta extends ButtonHTMLAttributes<HTMLButtonElement> { icono: string; nombre: string; va?: boolean; no?: boolean; cuantos?: number; sello?: string; /** Todavía no se puede: se ve la pura silueta. */ cerrada?: boolean; candado?: boolean; /** Con pocas casillas, el dibujo va más grande. */ grande?: boolean }
/** Una casilla con dibujo y nombre, de las que se escogen en Construir y en el horno. */
export function Loseta({ icono: q, nombre, va, no, cuantos, sello, cerrada, candado = cerrada, grande, children, className = '', ...x }: PropsLoseta) { const { bajo } = useMedida(); return <button type="button" {...x} className={`pieza ${va ? 'va' : ''} ${no ? 'no' : ''} ${className}`} aria-pressed={!!va}><span className={`z-dibujo ${cerrada ? 'sombra' : ''}`}><Icono q={q} t={(bajo ? 2.3 : 2.9) * (grande ? 1.55 : 1)} /></span><b>{nombre}</b>{children}{!!cuantos && <em>{cuantos}</em>}{candado && <Icono q="signo:candado" t={1.1} clase="z-candado" />}{sello && <i className="sello">{sello}</i>}</button>; }
export function Pestanas<K extends string>({ lista, va, pon }: { lista: [K, string, string?][]; va: K; pon: (k: K) => void }) {
  return <div className="pestanas" role="tablist">{lista.map(([k, t, q]) => <button key={k} type="button" role="tab" aria-selected={va === k} className={va === k ? 'va' : ''} onClick={() => { suena('toca'); vibra(6); pon(k); }}>{q && <Icono q={q} t={1.35} />}<span>{t}</span></button>)}</div>;
}
export function Interruptor({ titulo, dice, va, pon }: { titulo: string; dice?: string; va: boolean; pon: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={va} className="ajuste" onClick={() => { suena('toca'); vibra(8); pon(!va); }}><span className="a-texto"><b>{titulo}</b>{dice && <small>{dice}</small>}</span><i className={`palanquita ${va ? 'si' : ''}`}><u /></i></button>;
}
export function Nivel({ titulo, va, pon, pasos = 10 }: { titulo: string; va: number; pon: (v: number) => void; pasos?: number }) {
  const de = 100 / pasos, mueve = (d: number) => { pon(Math.max(0, Math.min(100, Math.round(va / de + d) * de))); setTimeout(() => suena('toca'), 30); vibra(6); };
  return <div className="ajuste nivel" role="group" aria-label={titulo}><span className="a-texto"><b>{titulo}</b></span><button type="button" aria-label={`Bajar ${titulo.toLowerCase()}`} disabled={va <= 0} onClick={() => mueve(-1)}>−</button><input type="range" aria-label={titulo} min={0} max={100} step={de} value={va} style={{ '--v': `${va}%` } as CSSProperties} onChange={e => pon(+e.target.value)} onPointerUp={() => suena('toca')} /><button type="button" aria-label={`Subir ${titulo.toLowerCase()}`} disabled={va >= 100} onClick={() => mueve(1)}>+</button><output>{Math.round(va)}</output></div>;
}
export function Opciones<K extends string | number>({ titulo, dice, lista, va, pon }: { titulo: string; dice?: string; lista: [K, string][]; va: K; pon: (k: K) => void }) {
  return <div className="ajuste opciones" role="radiogroup" aria-label={titulo}><span className="a-texto"><b>{titulo}</b>{dice && <small>{dice}</small>}</span><span className="o-lista">{lista.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={va === k} className={va === k ? 'va' : ''} onClick={() => { suena('toca'); vibra(6); pon(k); }}>{t}</button>)}</span></div>;
}
/** Pregunta antes de algo que no tiene vuelta. */
export function Pregunta({ titulo, children, si, no = 'Cancelar', malo, alSi, alNo }: { titulo: string; children: ReactNode; si: string; no?: string; malo?: boolean; alSi: () => void; alNo: () => void }) {
  return <Hoja titulo={titulo} mide="chica" alCerrar={alNo} pie={<><Boton onClick={alNo}>{no}</Boton><Boton color={malo ? 'rojo' : 'oro'} onClick={alSi}>{si}</Boton></>}><div className="texto">{children}</div></Hoja>;
}
