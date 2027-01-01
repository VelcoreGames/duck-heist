// Las piezas con que se arman todas las pantallas.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import type { Bolsa, Cosa } from '../motor/datos.ts';
import { NOMBRE_COSA } from '../motor/datos.ts';
import type { Aspecto } from '../motor/tipos.ts';
import { enPc } from '../lugar.ts';
import { vibra } from '../gustos.ts';
import * as gente from '../pinta/gente.ts';
import { icono } from '../pinta/iconos.ts';
import type { Lienzo } from '../pinta/lienzo.ts';
import { aLamina } from '../pinta/vista.ts';
import { suena } from '../sonido/sonido.ts';
import { useAtras } from './atras.ts';
import { useMedida } from './medida.ts';

const hechos = new Map<string, { url: string; w: number; h: number }>();
/** Una figura dibujada por código, lista para ponerse en la página. */
function foto(clave: string, f: () => Lienzo) { let u = hechos.get(clave); if (!u) { const l = aLamina(f()); hechos.set(clave, u = { url: l.toDataURL(), w: l.width, h: l.height }); } return u; }
/** Pone un dibujo de píxeles a una escala entera, para que nunca salga chueco. `alto` va en rem. */
export function Figura({ clave, f, alto, clase = '', nombre = '', estira = false }: { clave: string; f: () => Lienzo; alto: number; clase?: string; nombre?: string; estira?: boolean }) {
  const m = useMedida(), u = foto(clave, f), k = Math.max(1, estira ? Math.floor(alto * m.rem * m.dpr / u.h) : Math.round(alto * m.rem * m.dpr / u.h)) / m.dpr; return <img className={`px ${clase}`} src={u.url} alt={nombre} draggable={false} style={{ width: u.w * k, height: u.h * k }} />;
}
/** Un icono. `t` es su tamaño en rem. */
export const Icono = ({ q, t = 1.5, clase = '', nombre = '' }: { q: string; t?: number; clase?: string; nombre?: string }) => <Figura clave={`i:${q}`} f={() => icono(q)} alto={t} clase={`icono ${clase}`} nombre={nombre} />;

/** Un panadero de cuerpo entero, que respira o camina. */
export function Retrato({ aspecto, alto = 6, coraza = 0, anda = false, lado = gente.ABAJO, clase = '' }: { aspecto: Aspecto; alto?: number; coraza?: number; anda?: boolean; lado?: number; clase?: string }) {
  const [n, setN] = useState(0); useEffect(() => { const t = setInterval(() => setN(x => x + 1), anda ? 130 : 620); return () => clearInterval(t); }, [anda]); const k = anda ? n % 4 : n % 2 ? -2 : -1, ojos = !anda && n % 7 === 3 ? 'cerrados' as const : 'abiertos' as const, { piel, pelo, ropa } = aspecto;
  return <Figura clave={`p:${piel}${pelo}${ropa}${coraza}${lado}${k}${ojos}`} f={() => gente.persona(gente.TRAJE.panadero(piel, pelo, ropa, coraza), lado, k, 'lados', ojos)} alto={alto} clase={clase} />;
}
/** La pura cara, recortada, para la esquina de la pantalla. */
export function Cara({ aspecto, alto = 3 }: { aspecto: Aspecto; alto?: number }) {
  const { piel, pelo, ropa } = aspecto; return <Figura clave={`c:${piel}${pelo}${ropa}`} f={() => recorta(gente.persona(gente.TRAJE.panadero(piel, pelo, ropa), gente.ABAJO, -1), 9, 8, 22, 28)} alto={alto} clase="cara" />;
}
export function recorta(f: Lienzo, x: number, y: number, w: number, h: number) { const o = new (f.constructor as new (w: number, h: number) => Lienzo)(w, h); for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) o.d[b * w + a] = f.lee(x + a, y + b); return o; }

type Color = 'oro' | 'pan' | 'rojo' | 'hoja' | 'mar' | 'noche';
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

interface PropsHoja { titulo: string; icono?: string; alCerrar?: () => void; children: ReactNode; pie?: ReactNode; /** 'chica', 'media' o 'ancha'. */ mide?: 'chica' | 'media' | 'ancha'; clase?: string; extra?: ReactNode; tecla?: string }
/** El cuadro de todas las ventanas: hoja de pan con su mantel arriba. */
export function Hoja({ titulo, icono: q, alCerrar, children, pie, mide = 'media', clase = '', extra, tecla }: PropsHoja) {
  const id = useId(), r = useRef<HTMLDivElement>(null); useAtras(() => alCerrar?.(), !!alCerrar); useLayoutEffect(() => { const antes = document.activeElement as HTMLElement | null; r.current?.focus({ preventScroll: true }); return () => antes?.focus?.({ preventScroll: true }); }, []);
  return <div className="velo" onPointerDown={e => { if (e.target === e.currentTarget && alCerrar) { suena('cierra'); alCerrar(); } }}>
    <div ref={r} className={`hoja h-${mide} ${clase}`} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
      <header className="h-cabeza">{q && <Icono q={q} t={2} />}<h2 id={id}>{titulo}</h2>{extra}{alCerrar && <button type="button" className="h-cierra" aria-label={`Cerrar ${titulo}`} onClick={() => { suena('cierra'); vibra(8); alCerrar(); }}>{enPc && tecla && <Tecla>{tecla}</Tecla>}<Icono q="signo:cierra" t={1.5} /></button>}</header>
      <div className="h-cuerpo">{children}</div>{pie && <footer className="h-pie">{pie}</footer>}
    </div></div>;
}
export function Pestanas<K extends string>({ lista, va, pon }: { lista: [K, string, string?][]; va: K; pon: (k: K) => void }) {
  return <div className="pestanas" role="tablist">{lista.map(([k, t, q]) => <button key={k} type="button" role="tab" aria-selected={va === k} className={va === k ? 'va' : ''} onClick={() => { suena('toca'); vibra(6); pon(k); }}>{q && <Icono q={q} t={1.35} />}<span>{t}</span></button>)}</div>;
}
export function Interruptor({ titulo, dice, va, pon }: { titulo: string; dice?: string; va: boolean; pon: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={va} className="ajuste" onClick={() => { suena('toca'); vibra(8); pon(!va); }}><span className="a-texto"><b>{titulo}</b>{dice && <small>{dice}</small>}</span><i className={`palanquita ${va ? 'si' : ''}`}><u /></i></button>;
}
export function Nivel({ titulo, va, pon, pasos = 10 }: { titulo: string; va: number; pon: (v: number) => void; pasos?: number }) {
  return <label className="ajuste nivel"><span className="a-texto"><b>{titulo}</b></span><input type="range" min={0} max={100} step={100 / pasos} value={va} style={{ '--v': `${va}%` } as CSSProperties} onChange={e => pon(+e.target.value)} onPointerUp={() => suena('toca')} /><output>{Math.round(va)}</output></label>;
}
export function Opciones<K extends string | number>({ titulo, dice, lista, va, pon }: { titulo: string; dice?: string; lista: [K, string][]; va: K; pon: (k: K) => void }) {
  return <div className="ajuste opciones" role="radiogroup" aria-label={titulo}><span className="a-texto"><b>{titulo}</b>{dice && <small>{dice}</small>}</span><span className="o-lista">{lista.map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={va === k} className={va === k ? 'va' : ''} onClick={() => { suena('toca'); vibra(6); pon(k); }}>{t}</button>)}</span></div>;
}
/** Pregunta antes de algo que no tiene vuelta. */
export function Pregunta({ titulo, children, si, no = 'Cancelar', malo, alSi, alNo }: { titulo: string; children: ReactNode; si: string; no?: string; malo?: boolean; alSi: () => void; alNo: () => void }) {
  return <Hoja titulo={titulo} mide="chica" alCerrar={alNo} pie={<><Boton onClick={alNo}>{no}</Boton><Boton color={malo ? 'rojo' : 'oro'} onClick={alSi}>{si}</Boton></>}><div className="texto">{children}</div></Hoja>;
}
