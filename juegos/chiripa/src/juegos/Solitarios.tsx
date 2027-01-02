import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { nombreIngles } from '../baraja';
import { aro, chispas, estalla, polvo, quieto, sacude } from '../efectos';
import { CartaInglesa } from '../piezas/Baraja';
import { Dorso } from '../piezas/Naipe';
import { suena } from '../sonidos';
import { Mando, Mandos } from '../pantallas/Marco';
import { SEMILLAS } from '../datos/semillas';
import { usePartida, type Juega } from '../partida';
import { tiembla } from '../reloj';
import { useLuego } from '../piensa';
import { conAyuda } from '../ayuda';
import { FILA_P, FILA_T, ajuste, cara, cartas, ganoSoli, gusto, juntas, libre, mazo, mejorDe, movidas, mueve, nuevoSoli, num, seVale, sube, vueltasQuedan, yaSale, type Mov, type Soli } from '../reglas/solitarios';
import { S } from '../textos';
import { azar } from '../tipos';
import { Dice, useDice } from './Tablero';
import { estela } from './arrastra';

/** Dónde va cada carta. `de` y `n`: de qué pila sale y cuántas se llevaría consigo. */
interface Sitio { x: number; y: number; z: number; e: number; t: boolean; de: string; n: number; ve: boolean; }
interface Pila { k: string; x: number; y: number; e: number; fin: number; palo?: number; }
interface Mesa { c: Map<number, Sitio>; p: Pila[]; w: number; }
const ALTO = 1.5;

/** Reparte el espacio: qué tan ancha cabe la carta, dónde va cada pila y cuánto se asoma cada una. */
function acomoda(e: Soli, w: number, h: number): Mesa {
  const c: Mesa['c'] = new Map(), p: Pila[] = [], cols = { solitario: 7, spider: 10, blanca: 8, trece: 7, picos: 10 }[e.juego] ?? 7, g = cols > 8 ? 3 : 5, tope = (e.juego === 'picos' ? 62 : 76) * Math.max(1, Math.min(1.5, h / 520)), alto = e.juego === 'trece' ? 7.45 : e.juego === 'picos' ? 6.3 : 0, cw = Math.min(tope, (w - (cols - 1) * g) / cols, alto && h > 400 ? (h - 28) / alto : Infinity), ch = cw * ALTO, x0 = (w - cols * cw - (cols - 1) * g) / 2, X = (i: number) => x0 + i * (cw + g);
  const pon = (k: string, l: number[], x: number, y: number, { t = false, ve = 2, e: esc = 1, abre = 0, cuantas = 1, z = 0 } = {}) => l.forEach((a, i) => c.set(a, { x: x + Math.max(0, i - (l.length - cuantas)) * abre, y, z: z + i, e: esc, t, de: k, n: i === l.length - 1 ? 1 : 0, ve: i >= l.length - Math.max(ve, cuantas + 1) }));
  const mesa = (y: number, k: number) => e.m.forEach((q, i) => {
    const n = q.c.length, baja = (a: number) => (a < q.t ? cw * 0.2 : cw * k), total = q.c.slice(0, -1).reduce((a, _, x) => a + baja(x), 0), cabe = h - y - ch, f = total > cabe ? cabe / total : 1;
    let yy = y;
    q.c.forEach((a, x) => { c.set(a, { x: X(i), y: yy, z: 10 + x, e: 1, t: x < q.t, de: `m${i}`, n: x < q.t ? 0 : n - x, ve: true }); if (x < n - 1) yy += baja(x) * f; });
    p.push({ k: `m${i}`, x: X(i), y, e: 1, fin: yy });
  });
  if (e.juego === 'solitario') {
    e.c.forEach((l, i) => { pon(`c${i}`, l, X(i), 0); p.push({ k: `c${i}`, x: X(i), y: 0, e: 1, fin: 0, palo: i }); });
    const tres = ajuste(e).tres ? Math.min(3, e.d.length) : 1;
    pon('d', e.d, X(6) - (cw + g) - (tres - 1) * cw * 0.36, 0, { abre: cw * 0.36, cuantas: tres });
    pon('z', [...e.z].reverse(), X(6), 0, { t: true }); p.push({ k: 'z', x: X(6), y: 0, e: 1, fin: 0 });
    mesa(ch + 12, 0.6);
  } else if (e.juego === 'blanca') {
    // Arriba caben justo las celdas y las casas: con cinco celdas van un poco más chicas.
    const n = e.l.length, s = Math.min(1, 8 / (n + 4)), A = (i: number) => x0 + i * (cw + g) * s;
    e.l.forEach((a, i) => { if (a !== null) pon(`l${i}`, [a], A(i), 0, { e: s }); p.push({ k: `l${i}`, x: A(i), y: 0, e: s, fin: 0 }); });
    e.c.forEach((l, i) => { const x = s < 1 ? A(i + n) : X(i + 4); pon(`c${i}`, l, x, 0, { e: s }); p.push({ k: `c${i}`, x, y: 0, e: s, fin: 0, palo: i }); });
    mesa(ch + 12, 0.62);
  } else if (e.juego === 'spider') {
    // Las filas que ya salieron se ven encimadas a la izquierda y los repartos que faltan, a la derecha.
    e.c.forEach((l, i) => pon('c', [...l].reverse(), x0 + i * cw * 0.55, 0, { ve: 1, z: i * 13 }));
    const faltan = e.z.length / 10;
    e.z.forEach((a, i) => { const r = Math.floor((e.z.length - 1 - i) / 10); c.set(a, { x: X(9) - r * cw * 0.34, y: 0, z: 90 - i, e: 1, t: true, de: 'z', n: 1, ve: i % 10 === 0 }); });
    p.push({ k: 'z', x: X(9) - Math.max(0, faltan - 1) * cw * 0.34, y: 0, e: 1, fin: 0 });
    mesa(ch + 10, 0.78);
  } else {
    const trece = e.juego === 'trece', fila = ch * (trece ? 0.46 : 0.52), filas = trece ? 7 : 4, grande = trece ? 1.18 : 1.6, todo = fila * (filas - 1) + ch + 26 + ch * grande, y0 = Math.max(0, (h - todo) / 2), yb = y0 + todo - ch * grande;
    e.m.forEach((q, i) => { const [f, k] = trece ? FILA_T[i] : FILA_P[i], x = trece ? w / 2 + (k - f / 2) * (cw + g) - cw / 2 : x0 + (k / 2) * (cw + g), lib = libre(e, i); q.c.forEach(a => c.set(a, { x, y: y0 + f * fila, z: 10 + f * 30, e: 1, t: !trece && !lib && !ajuste(e).aLaVista, de: `m${i}`, n: lib ? 1 : 0, ve: true })); });
    const a = cw * grande;
    if (trece) {
      const x = w / 2 - a * 1.5 - 14;
      pon('z', e.z.slice(0, 1), x + a + 14, yb, { e: grande }); pon('zz', e.z.slice(1).reverse(), x, yb, { t: true, e: grande }); pon('d', e.d, x + 2 * (a + 14), yb, { e: grande });
      pon('c', e.c[0] ?? [], w - cw * 0.5, y0 + 2, { e: 0.5, ve: 1 });
      p.push({ k: 'zz', x, y: yb, e: grande, fin: yb }, { k: 'd', x: x + 2 * (a + 14), y: yb, e: grande, fin: yb });
    } else {
      pon('z', [...e.z].reverse(), w / 2 - a - 10, yb, { t: true, e: grande }); pon('d', e.d, w / 2 + 10, yb, { e: grande });
      p.push({ k: 'z', x: w / 2 - a - 10, y: yb, e: grande, fin: yb });
    }
  }
  return { c, p, w: cw };
}
const MONTON = (n: number) => (n === Infinity ? 'vueltas libres' : n === 0 ? 'última vuelta' : n === 1 ? 'queda una vuelta más' : `quedan ${n} vueltas más`);

export function Solitarios(p: Juega<Soli>) {
  const op = p.op.nivel ?? 'normal', nuevo = (sem?: number) => { const l = SEMILLAS[`${p.id}-${op}`], s = sem ?? (l?.length ? l[azar(l.length)] : azar(1e9)); return { ...nuevoSoli(p.id, op, s), sem: s }; };
  const g = usePartida<Soli>(p, nuevo), { e } = g, [dice, di] = useDice();
  const caja = useRef<HTMLDivElement>(null), nodos = useRef(new Map<number, HTMLButtonElement>()), [tam, setTam] = useState<[number, number]>([0, 0]);
  const [sel, setSel] = useState<string | null>(null), [pista, setPista] = useState<{ de: string; n: number; a: string } | null>(null), [solo, setSolo] = useState(false), [sale, setSale] = useState(!p.inicial && !quieto());
  // Fuera de fácil la carta no se va sola: se toca y luego se toca a dónde va.
  const fac = conAyuda(p), [lleva, setLleva] = useState<{ de: string; n: number } | null>(null);
  const jala = useRef<{ x: number; y: number; l: number[]; de: string; n: number; va: boolean } | null>(null);
  useLayoutEffect(() => { const n = caja.current!, mide = () => setTam([n.clientWidth, n.clientHeight]); mide(); const o = new ResizeObserver(mide); o.observe(n); return () => o.disconnect(); }, []);
  const m = useMemo(() => acomoda(e, tam[0], tam[1]), [e, tam]), trece = p.id === 'trece', picos = p.id === 'picos', gano = ganoSoli(e);
  useEffect(() => { setSel(null); setPista(null); setLleva(null); }, [e]);
  useEffect(() => { if (sale && tam[0]) { suena('baraja'); const t = setTimeout(() => setSale(false), 60); return () => clearTimeout(t); } }, [sale, tam]);
  // La que viaja va por encima de las demás mientras llega.
  const antes = useRef<Mesa | null>(null);
  useLayoutEffect(() => {
    const prev = antes.current; antes.current = m;
    if (!prev || prev.w !== m.w) return;
    const van: HTMLElement[] = [];
    for (const [a, s] of m.c) { const q = prev.c.get(a), n = nodos.current.get(a); if (n && q && (Math.abs(q.x - s.x) > 1 || Math.abs(q.y - s.y) > 1) && q.de !== s.de) { n.classList.add('viaja'); van.push(n); } }
    const t = setTimeout(() => van.forEach(n => n.classList.remove('viaja')), 300);
    return () => { clearTimeout(t); van.forEach(n => n.classList.remove('viaja')); };
  }, [m]);
  useEffect(() => { if (gano) p.termina({ gano: true, t: picos ? '¡Quitaste los tres!' : '¡Lo resolviste!', sub: picos ? undefined : `En ${e.movs} movimientos.`, marca: picos ? e.puntos : Math.max(1, p.seg()) }, 1000); }, [gano]);

  const juega = (v: Mov) => {
    const s = mueve(e, v), casa = v.a[0] === 'c' || (p.id === 'spider' && s.c.length > e.c.length);
    suena(s.c.length > e.c.length && p.id === 'spider' ? 'verde' : casa ? 'puntos' : picos ? 'puntos' : 'carta');
    if (casa || picos) { const n = nodos.current.get(cartas(e, v.de, 1)[0]); setTimeout(() => (p.id === 'spider' ? estalla(n, undefined, 22) : trece ? null : aro(n, '#ffc42e', 40)), 230); if (trece) chispas(n, 6); }
    g.pon(s);
  };
  const saca = () => {
    const s = mazo(e);
    if (!s) { suena('error'); return di(p.id === 'spider' && e.z.length ? 'Primero pon algo en las columnas vacías.' : 'Ya no quedan cartas en el montón.'); }
    suena(e.z.length ? (p.id === 'spider' ? 'baraja' : 'saca') : 'baraja'); g.pon(s);
  };
  const falla = (a: number) => { suena('error'); sacude(nodos.current.get(a)?.firstElementChild, 5); };
  const toca = (a: number) => {
    const s = m.c.get(a)!;
    if (p.acabo || gano) return;
    if (s.de === 'zz' || (s.de === 'z' && !trece)) return saca();
    if (trece) {
      if (!s.n) return falla(a);
      if (num(a) === 13) return juega({ de: s.de, a: 'c', n: 1 });
      if (sel && sel !== s.de) { const v = { de: sel, a: s.de, n: 1 }; if (seVale(e, v)) return juega(v); suena('escoge'); return setSel(s.de); }
      suena('escoge'); return setSel(sel ? null : s.de);
    }
    if (!fac && !picos) return escoge(s, a);
    if (s.de[0] === 'c') return;
    const v = s.n ? mejorDe(e, s.de, s.n) : null;
    if (v) juega(v); else falla(a);
  };
  const escoge = (s: Sitio, a: number) => {
    if (lleva && lleva.de !== s.de) { const v = { de: lleva.de, a: s.de, n: lleva.n }; if (seVale(e, v)) return juega(v); }
    // Tocarla otra vez la sube a su casa, si ya le toca.
    if (lleva && lleva.de === s.de && lleva.n === s.n) { const v = s.n === 1 ? e.c.map((_, k) => ({ de: s.de, a: `c${k}`, n: 1 })).find(x => seVale(e, x)) : undefined; if (v) return juega(v); suena('paso'); return setLleva(null); }
    if (s.de[0] === 'c') { if (lleva) { falla(a); setLleva(null); } return; }
    if (!s.n || (s.de[0] === 'm' && s.n > juntas(e, Number(s.de.slice(1))))) { setLleva(null); return falla(a); }
    suena('escoge'); setLleva({ de: s.de, n: s.n });
  };
  const enHueco = (k: string) => { if (k[0] === 'z') return saca(); if (!lleva || p.acabo) return; const v = { de: lleva.de, a: k, n: lleva.n }; if (seVale(e, v)) return juega(v); suena('error'); setLleva(null); };
  const deja = useRef<(x: number, y: number) => void>(() => {}), giro = useRef(0);
  const baja = (ev: PointerEvent<HTMLButtonElement>, a: number) => {
    const s = m.c.get(a)!;
    if (trece || picos || s.t || !s.n || s.de === 'z' || p.acabo || (s.de[0] === 'm' && s.n > juntas(e, Number(s.de.slice(1))))) return;
    ev.currentTarget.setPointerCapture(ev.pointerId);
    jala.current = { x: ev.clientX, y: ev.clientY, l: cartas(e, s.de, s.n), de: s.de, n: s.n, va: false };
  };
  const arrastra = (ev: PointerEvent) => {
    const j = jala.current; if (!j) return;
    const dx = ev.clientX - j.x, dy = ev.clientY - j.y;
    if (!j.va && Math.hypot(dx, dy) < 8) return;
    if (!j.va) { j.va = true; suena('escoge'); tiembla(10); deja.current = estela(); giro.current = 0; }
    // Se ladea hacia donde la llevas y va dejando chispas.
    giro.current += (Math.max(-9, Math.min(9, ev.movementX * 1.1)) - giro.current) * 0.25; deja.current(ev.clientX, ev.clientY);
    for (const a of j.l) { const n = nodos.current.get(a), s = m.c.get(a)!; if (n) { n.classList.add('jala'); n.style.transform = `translate(${s.x + dx}px, ${s.y + dy}px) rotate(${quieto() ? 0 : giro.current}deg) scale(${s.e * 1.06})`; } }
  };
  const suelta = (ev: PointerEvent, cancela = false) => {
    const j = jala.current; if (!j?.va) return;
    for (const a of j.l) { const n = nodos.current.get(a), s = m.c.get(a)!; if (n) { n.classList.remove('jala'); n.classList.add('viaja'); n.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.e})`; setTimeout(() => n.classList.remove('viaja'), 300); } }
    // Cae en la pila más cercana donde se valga.
    const s = m.c.get(j.l[0])!, x = s.x + ev.clientX - j.x, y = s.y + ev.clientY - j.y, l = cancela ? [] : m.p.filter(q => seVale(e, { de: j.de, a: q.k, n: j.n })).map(q => ({ q, d: Math.abs(q.x - x) + Math.max(0, q.y - y - m.w * ALTO * 0.6, y - q.fin - m.w * ALTO) * 2 })).filter(r => r.d < m.w * 0.95).sort((a, b) => a.d - b.d);
    if (l[0]) { juega({ de: j.de, a: l[0].q.k, n: j.n }); const n = nodos.current.get(j.l[0]); tiembla(6); setTimeout(() => polvo(n), 230); } else if (!cancela) suena('paso');
  };
  const listo = !solo && yaSale(e), atorado = !gano && !movidas(e).length && !mazo(e);
  useLuego(solo && !gano, 95, () => { const v = sube(e); if (!v) { const s = mazo(e); if (s) g.pon(s); else setSolo(false); return; } suena('carta', { db: -6 }); g.pon(mueve(e, v)); }, e);
  const pide = () => {
    const l = movidas(e).map(v => ({ v, g: gusto(e, v) })).sort((a, b) => b.g - a.g)[0], s = mazo(e);
    if (l && (l.g > 0 || !s)) { suena('prende'); setPista({ de: l.v.de, n: l.v.n, a: l.v.a }); } else if (s) { suena('prende'); setPista({ de: trece ? 'zz' : 'z', n: 1, a: '' }); di(e.z.length ? 'Saca otra del montón.' : 'Dale la vuelta al montón.'); } else di(S.sinPista);
  };
  const enPista = (s: Sitio, a: number) => !!pista && ((s.de === pista.de && s.n === pista.n) || (s.de === pista.de && pista.de[0] === 'z' && s.ve && s.n > 0) || (pista.a === s.de && s.n === 1 && a >= 0 && (trece || s.de !== 'd')));
  const datos = picos ? [`${e.puntos} puntos`, e.racha > 1 ? `racha de ${e.racha}` : '', `quedan ${e.z.length}`] : p.id === 'spider' ? [`${e.c.length} de 8 filas`, `${e.movs} ${e.movs === 1 ? 'movimiento' : 'movimientos'}`] : trece ? [`faltan ${e.m.filter(q => q.c.length).length} de 28`, MONTON(vueltasQuedan(e))] : [`${e.movs} ${e.movs === 1 ? 'movimiento' : 'movimientos'}`, p.id === 'solitario' ? (vueltasQuedan(e) < Infinity ? MONTON(vueltasQuedan(e)) : `${e.puntos} puntos`) : ''];
  const ini = m.p.find(q => q.k === 'z' || q.k === 'zz') ?? { x: tam[0] / 2 - m.w / 2, y: tam[1], e: 1 };
  return <>
    <div ref={caja} className="soli" data-juego={p.id} data-sale={sale || undefined} style={{ '--cw': `${m.w}px` } as CSSProperties}>
      {m.p.map(q => <button key={q.k} type="button" className="soli-hueco" data-suena="" data-k={q.k} tabIndex={-1} data-pista={(pista?.a === q.k && !cartas(e, q.k, 1).length) || undefined} aria-label={q.k[0] === 'z' ? 'Montón' : undefined} style={{ transform: `translate(${q.x}px, ${q.y}px) scale(${q.e})` }} onClick={() => enHueco(q.k)}>{q.palo !== undefined ? <b>A</b> : q.k[0] === 'z' && !e.z.length && mazo(e) ? <svg viewBox="0 0 100 100" aria-hidden="true"><path d="M76 34 A32 32 0 1 0 82 58 M78 14 V36 H56" /></svg> : null}</button>)}
      {[...m.c].sort((a, b) => a[0] - b[0]).map(([a, s], i) => { const q = sale ? ini : s, v = cara(a); return <button key={a} ref={n => { if (n) nodos.current.set(a, n); else nodos.current.delete(a); }} type="button" className="soli-c" data-suena="" data-c={a} data-de={s.de} data-n={s.n} tabIndex={s.ve && s.n > 0 ? 0 : -1} aria-label={s.t ? 'tapada' : nombreIngles(v)} aria-hidden={!s.ve || undefined} data-tapada={s.t || undefined} data-sel={(sel === s.de && s.n === 1) || (lleva?.de === s.de && s.n > 0 && s.n <= lleva.n) || undefined} data-pista={enPista(s, a) || undefined} data-apagada={(fac && trece && !s.n && s.de[0] === 'm') || undefined}
        style={{ transform: `translate(${q.x}px, ${q.y}px) scale(${q.e})`, '--z': s.z, transitionDelay: !p.inicial && !sale && !e.movs ? `${trece || picos ? (Number(s.de.slice(1)) || 0) * 22 : (s.z + (Number(s.de.slice(1)) || 0) * 2) * 9}ms` : undefined } as CSSProperties}
        onPointerDown={ev => baja(ev, a)} onPointerMove={arrastra} onPointerUp={ev => suelta(ev)} onPointerCancel={ev => { suelta(ev, true); jala.current = null; }} onClick={() => { if (jala.current?.va) { jala.current = null; return; } jala.current = null; toca(a); }}>
        {(s.ve || sale) && <span key={s.t ? 'd' : 'c'} data-i={i}>{s.t ? <Dorso /> : <CartaInglesa n={v} />}</span>}</button>; })}
    </div>
    <Dice t={dice || (atorado ? 'Ya no hay jugadas: deshaz unos pasos.' : datos.filter(Boolean).join(' · '))} />
    {listo && <button type="button" className="boton amarillo soli-acaba" data-listo onClick={() => setSolo(true)}>Subir todo</button>}
    {atorado && !p.acabo && <button type="button" className="boton oscuro soli-acaba" onClick={() => p.termina({ gano: false, t: 'Hasta aquí llegó', sub: picos ? `Te faltaron ${e.m.filter(q => q.c.length).length}.` : undefined, marca: picos ? e.puntos : undefined }, 200)}>Terminar</button>}
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || solo || gano} alTocar={() => g.deshacer()} /><Mando icono="foco" t={S.pista} apagado={solo || gano} alTocar={pide} /><Mando icono="cambiar" t="Desde cero" sonido="baraja" apagado={!e.movs || solo || gano} alTocar={() => g.pon(nuevo(e.sem))} /></Mandos>
  </>;
}
