// Las piezas con que se arman todas las pantallas.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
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
/** Pone un dibujo de píxeles del alto pedido, en rem. Si cae casi en una escala entera, la usa y sale nítido; si no, primero se agranda parejo y luego se encoge suave, para que ningún punto salga más gordo que otro. */
export function Figura({ clave, f, alto, clase = '', nombre = '', estira = false }: { clave: string; f: () => Lienzo; alto: number; clase?: string; nombre?: string; estira?: boolean }) {
  const m = useMedida(), h = foto(clave, f).h, q = alto * m.rem * m.dpr / h, r = Math.max(1, estira ? Math.floor(q) : Math.round(q)), entera = Math.abs(q - r) < (r > 1 ? .24 : .12), k = entera ? r : q, u = foto(clave, f, entera || k < 1 ? 1 : Math.ceil(k)); return <img className={`px ${entera ? '' : 'suave'} ${clase}`} src={u.url} alt={nombre} draggable={false} style={{ width: u.w * k / m.dpr, height: u.h * k / m.dpr }} />;
}
/** Un icono. `t` es su tamaño en rem. */
export const Icono = ({ q, t = 1.5, clase = '', nombre = '' }: { q: string; t?: number; clase?: string; nombre?: string }) => <Figura clave={`i:${q}`} f={() => icono(q)} alto={t * 1.12} clase={`icono ${clase}`} nombre={nombre} />;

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
/** Cuándo se puso el último dedo. Un cuadro que se abre al picar queda debajo de ese mismo dedo, y al levantarlo picaría lo que le tocó ahí. */
let dedo = 0; if (typeof document !== 'undefined') document.addEventListener('pointerdown', () => { dedo = performance.now(); }, true);
export function Hoja({ titulo, icono: q, alCerrar, children, pie, mide = 'media', clase = '', extra, tecla }: PropsHoja) {
  const id = useId(), r = useRef<HTMLDivElement>(null), nace = useRef(performance.now()); useAtras(() => alCerrar?.(), !!alCerrar); useLayoutEffect(() => { const antes = document.activeElement as HTMLElement | null; r.current?.focus({ preventScroll: true }); return () => antes?.focus?.({ preventScroll: true }); }, []);
  return <div className="velo" onClickCapture={e => { if (e.detail && dedo < nace.current) { e.preventDefault(); e.stopPropagation(); } }} onPointerDown={e => { if (e.target === e.currentTarget && alCerrar) { suena('cierra'); alCerrar(); } }}>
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
