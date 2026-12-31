// El escenario de cada menú: un lienzo que llena su hueco y se pinta solo, sin pasar por React.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Pincel } from '../game/sala/pincel';
import { useMenus } from './contexto';
import { pintaTelon, tarima, type NombreTono } from './escenas/telon';

/** Cuántas veces por segundo se mueve: las que un menú necesita. Con menos movimiento, una sola. */
const CADA = 40;
export type Pintor = (c: Pincel, w: number, h: number, t: number) => void;

/** `px`: cuántos píxeles de diseño mide un píxel del dibujo. `clave`: cuando cambia, se vuelve a pintar en ese momento. */
export function Telon({ pinta, clave = '', px, className = '', style, desde = 0, siempre = false }: { pinta: Pintor; clave?: string; px?: number; className?: string; style?: CSSProperties; /** Se mueve aunque pidas menos movimiento: es información, no adorno. */ siempre?: boolean; /** Segundo en que empieza, y donde se queda con menos movimiento. */ desde?: number }) {
  const { amplio, quieto: calma } = useMenus(), quieto = calma && !siempre, k = px ?? (amplio ? 3 : 2), ref = useRef<HTMLCanvasElement>(null), pintor = useRef(pinta), va = useRef<() => void>(() => {});
  pintor.current = pinta;
  useEffect(() => {
    const cv = ref.current, c = cv?.getContext('2d'); if (!cv || !c) return;
    const t0 = performance.now(); let w = 0, h = 0;
    const mide = () => {
      const a = Math.max(8, Math.ceil(cv.clientWidth / k)), b = Math.max(8, Math.ceil(cv.clientHeight / k)); if (a === w && b === h) return;
      w = a; h = b; cv.width = w * k; cv.height = h * k; pone();
    };
    const pone = () => {
      if (!w) return; c.setTransform(k, 0, 0, k, 0, 0); c.imageSmoothingEnabled = false;
      try { pintor.current(c, w, h, desde + (quieto ? 0 : (performance.now() - t0) / 1000)); } catch { /* un dibujo que falla no debe tirar el menú */ }
    };
    va.current = pone; const o = new ResizeObserver(mide); o.observe(cv); mide();
    const reloj = quieto ? 0 : window.setInterval(() => { if (!document.hidden) pone(); }, CADA);
    return () => { o.disconnect(); window.clearInterval(reloj); };
  }, [k, quieto, desde]);
  useEffect(() => { va.current(); }, [clave]);
  return <canvas ref={ref} aria-hidden="true" className={`mn-px mn-telon ${className}`} style={style} />;
}

/** El lado donde se ve lo que elegiste. `fondo` lo llena; lo demás va encima, con la acción hasta abajo. */
export function Escenario({ fondo, children, className = '' }: { fondo: ReactNode; children?: ReactNode; className?: string }) {
  return <section className={`mn-escenario ${className}`}>{fondo}<div className="mn-escenario-dentro">{children}</div></section>;
}

/** Un telón con reflector y una tarima. Lo que va adentro se para en ella. `alto`: a qué altura queda el piso, de 0 a 1. */
export function Foro({ tono, color, alto = .56, clave = '', antes, children }: { tono: NombreTono; color: string; alto?: number; clave?: string; antes?: Pintor; children?: ReactNode }) {
  const { amplio } = useMenus(), k = amplio ? 3 : 2;
  return <div className="mn-foro" style={{ ['--pie' as string]: `calc(${((1 - alto) * 100).toFixed(1)}% - ${15 * k}px)` }}>
    <Telon clave={`${tono}|${color}|${clave}`} pinta={(c, w, h, t) => {
      const cx = Math.round(w / 2 + 4), y = pintaTelon(c, w, h, t, tono, cx, Math.round(h * alto)); antes?.(c, w, h, t); tarima(c, cx, y, Math.round(Math.min(50, w * .29)), color);
    }} />
    <div className="mn-foro-quien">{children}</div></div>;
}
