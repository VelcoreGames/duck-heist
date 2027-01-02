import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { FICHAS_MAH, FIGURAS_SOLO, capaFigura, type FiguraSolo } from '../dibujos/figuras';
import { aro, chispas, estalla, grita, quieto, sacude, useSube } from '../efectos';
import { Dorso } from '../piezas/Naipe';
import { tiembla } from '../reloj';
import { nota, suena } from '../sonidos';
import { Mando, Mandos } from '../pantallas/Marco';
import { NONOS } from '../datos/dibujos';
import { usePartida, type Juega } from '../partida';
import { useRuta } from '../piensa';
import { FORMAS, cabeAqui, deduceLinea, grupos, libreLoza, listosTubos, llenas, nuevoMahjong, nuevosBloques, nuevosTubos, ocupa, paresLibres, pistaBloques, ponBloque, quitaPar, revuelveMahjong, sinLugar, tope, vierte, type Bloques, type Mahjong, type Tubos } from '../reglas/figuras';
import { S } from '../textos';
import { azar, revuelve } from '../tipos';
import { conAyuda } from '../ayuda';
import { Dice, useDice } from './Tablero';

const V = (o: Record<string, string | number>) => o as CSSProperties;
const Dibuja = ({ f }: { f: FiguraSolo }) => <svg viewBox="0 0 100 100" aria-hidden="true">{f.d.map((c, i) => { const { color, grosor, d } = capaFigura(c); return <path key={i} d={d} {...(grosor ? { fill: 'none', stroke: color, strokeWidth: grosor, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const } : { fill: color })} />; })}</svg>;

// ---- Dibujo escondido. En `t`: 0 sin tocar, 1 pintado, 2 con cruz.
interface Nono { tam: string; i: number; vol: boolean; t: number[]; }
const VISTOS = 'ch_dibujos';
/** Uno que no haya salido hace poco. La mitad de las veces sale volteado. */
function otroNono(tam: string, reto = false): Nono {
  const l = NONOS[tam] ?? NONOS['10']; if (reto) return { tam, i: azar(l.length), vol: Math.random() < 0.5, t: Array<number>(Number(tam) ** 2).fill(0) };
  let v: Record<string, number[]> = {};
  try { v = JSON.parse(localStorage.getItem(VISTOS) ?? '{}') as Record<string, number[]>; } catch { /* vacío */ }
  const ya = v[tam] ?? [], libres = l.map((_, i) => i).filter(i => !ya.includes(i)), i = libres[azar(libres.length)] ?? azar(l.length);
  try { localStorage.setItem(VISTOS, JSON.stringify({ ...v, [tam]: [...ya, i].slice(-Math.floor(l.length * 0.75)) })); } catch { /* modo privado */ }
  return { tam, i, vol: Math.random() < 0.5, t: Array<number>(Number(tam) ** 2).fill(0) };
}
export function JNono(p: Juega<Nono>) {
  const g = usePartida<Nono>(p, () => otroNono({ facil: '5', dificil: '15' }[p.op.nivel] ?? '10', p.semilla !== undefined)), { e } = g, n = Number(e.tam), q = (NONOS[e.tam] ?? NONOS['10'])[e.i], [cruz, setCruz] = useState(false), [dice, di] = useDice(), [trazo, setTrazo] = useState<number[] | null>(null), [pista, setPista] = useState(-1);
  const caja = useRef<HTMLDivElement>(null), pinta = useRef<{ i: number; v: number; eje: '' | 'x' | 'y'; l: Set<number> } | null>(null);
  const { sol, F, C } = useMemo(() => { const d = q.d.map(r => { const l = [...r].map(x => x === '#'); return e.vol ? l.reverse() : l; }); return { sol: d.flat(), F: d.map(grupos), C: d[0].map((_, c) => grupos(d.map(r => r[c]))) }; }, [e.i, e.tam, e.vol]);
  const t = trazo ?? e.t, fila = (f: number, de = t) => de.slice(f * n, f * n + n), col = (c: number, de = t) => de.filter((_, i) => i % n === c), cuadra = (l: number[], k: number[]) => grupos(l.map(x => x === 1)).join() === k.join(), listo = F.every((k, f) => cuadra(fila(f, e.t), k)) && C.every((k, c) => cuadra(col(c, e.t), k)), mr = Math.max(...F.map(x => x.length)), mc = Math.max(...C.map(x => x.length));
  useEffect(() => { if (listo) { suena('verde'); if (!quieto()) setTimeout(() => estalla(caja.current, [q.c, '#ffffff', '#ffc42e'], 50), 500); p.termina({ gano: true, t: `¡${q.t}!`, marca: Math.max(1, p.seg()) }, 1900); } }, [listo]);
  const en = (ev: PointerEvent) => { const r = caja.current!.getBoundingClientRect(), f = Math.max(0, Math.min(n - 1, Math.floor(((ev.clientY - r.top) / r.height) * n))), c = Math.max(0, Math.min(n - 1, Math.floor(((ev.clientX - r.left) / r.width) * n))); return [f, c]; };
  const marca = () => { const o = pinta.current!; setTrazo(e.t.map((x, i) => (o.l.has(i) ? o.v : x))); };
  const baja = (ev: PointerEvent) => { if (listo) return; const [f, c] = en(ev), i = f * n + c, v = e.t[i] ? 0 : cruz ? 2 : 1; setPista(-1); pinta.current = { i, v, eje: '', l: new Set([i]) }; caja.current!.setPointerCapture(ev.pointerId); suena(v ? 'toque' : 'paso', { db: -3 }); marca(); };
  const arrastra = (ev: PointerEvent) => {
    const o = pinta.current; if (!o) return; const [f, c] = en(ev), f0 = Math.floor(o.i / n), c0 = o.i % n;
    if (!o.eje) { if (f === f0 && c === c0) return; o.eje = Math.abs(c - c0) >= Math.abs(f - f0) ? 'x' : 'y'; }
    const a = o.eje === 'x' ? c0 : f0, b = o.eje === 'x' ? c : f, l = new Set<number>([o.i]);
    // Al jalar se pinta derecho y sin pisar lo que ya estaba distinto.
    for (let k = Math.min(a, b); k <= Math.max(a, b); k++) { const i = o.eje === 'x' ? f0 * n + k : k * n + c0; if (o.v ? !e.t[i] : e.t[i] === e.t[o.i]) l.add(i); }
    if (l.size !== o.l.size) { o.l = l; tiembla(5); marca(); }
  };
  const suelta = (bien: boolean) => { const o = pinta.current; pinta.current = null; setTrazo(null); if (!o || !bien) return; const s = { ...e, t: e.t.map((x, i) => (o.l.has(i) ? o.v : x)) }; g.pon(s); const f = Math.floor(o.i / n), c = o.i % n; if (conAyuda(p) && o.v === 1 && ((cuadra(fila(f, s.t), F[f]) && !cuadra(fila(f, e.t), F[f])) || (cuadra(col(c, s.t), C[c]) && !cuadra(col(c, e.t), C[c])))) suena('ficha'); };
  const pide = () => {
    const mal = e.t.findIndex((x, i) => (x === 1 && !sol[i]) || (x === 2 && sol[i])); suena('prende');
    if (mal >= 0) { setPista(mal); return di(e.t[mal] === 1 ? 'Ese no va pintado.' : 'Ahí no va una cruz.'); }
    const da = (i: number, v: number) => { g.pon({ ...e, t: e.t.map((x, k) => (k === i ? v : x)) }); setPista(i); };
    for (let f = 0; f < n; f++) { const r = deduceLinea(F[f], fila(f, e.t)), c = r?.findIndex((x, k) => x === 1 && !e.t[f * n + k]) ?? -1; if (c >= 0) { di(`Sale viendo el renglón ${f + 1}.`); return da(f * n + c, 1); } }
    for (let c = 0; c < n; c++) { const r = deduceLinea(C[c], col(c, e.t)), f = r?.findIndex((x, k) => x === 1 && !e.t[k * n + c]) ?? -1; if (f >= 0) { di(`Sale viendo la columna ${c + 1}.`); return da(f * n + c, 1); } }
    const i = sol.findIndex((x, k) => x && !e.t[k]); if (i >= 0) da(i, 1);
  };
  return <>
    <div className="nono" data-listo={listo || undefined} style={V({ '--n': n, '--mr': mr, '--mc': mc, '--tinta-n': q.c })}>
      <div className="no-col">{C.map((k, c) => <span key={c} data-ya={(conAyuda(p) && cuadra(col(c), k)) || undefined}>{k.map((x, i) => <b key={i}>{x}</b>)}</span>)}</div>
      <div className="no-fila">{F.map((k, f) => <span key={f} data-ya={(conAyuda(p) && cuadra(fila(f), k)) || undefined}>{k.map((x, i) => <b key={i}>{x}</b>)}</span>)}</div>
      <div ref={caja} className="no-campo" role="img" aria-label={listo ? q.t : 'Dibujo escondido'} onPointerDown={baja} onPointerMove={arrastra} onPointerUp={() => suelta(true)} onPointerCancel={() => suelta(false)}>{t.map((x, i) => <i key={i} data-i={i} data-v={x || undefined} data-pista={i === pista || undefined} data-der={(i % 5 === 4 && i % n !== n - 1 && (i % n) % 5 === 4) || ((i % n) % 5 === 4 && i % n !== n - 1) || undefined} data-aba={(Math.floor(i / n) % 5 === 4 && Math.floor(i / n) !== n - 1) || undefined} style={listo ? V({ '--d': `${((i % n) + Math.floor(i / n)) * 28}ms` }) : undefined} />)}</div>
    </div>
    <Dice t={listo ? '' : dice} />
    <Mandos><Mando icono="lapiz" t="Pintar" sonido="toque" puesto={!cruz} apagado={listo} alTocar={() => setCruz(false)} /><Mando icono="cerrar" t="Cruz" sonido="toque" puesto={cruz} apagado={listo} alTocar={() => setCruz(true)} /><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || listo} alTocar={() => { setPista(-1); g.deshacer(); }} /><Mando icono="foco" t={S.pista} sonido="" apagado={listo} alTocar={pide} /></Mandos>
  </>;
}

// ---- Bloques
const Figura = ({ f, c }: { f: number; c: number }) => { const l = FORMAS[f], h = Math.max(...l.map(x => x[0])) + 1, w = Math.max(...l.map(x => x[1])) + 1; return <span className="bl-figura" style={V({ '--w': w, '--h': h })}>{l.map(([a, b]) => <i key={`${a}-${b}`} className="bl-cubo" data-c={c} style={{ gridArea: `${a + 1} / ${b + 1}` }} />)}</span>; };
export function JBloques(p: Juega<Bloques>) {
  const g = usePartida<Bloques>(p, () => nuevosBloques(p.op.nivel)), { e } = g, caja = useRef<HTMLDivElement>(null), [jala, setJala] = useState<{ cual: number; x: number; y: number; en: number } | null>(null), [borra, setBorra] = useState<{ l: number[]; t: number[] } | null>(null), [pista, setPista] = useState<{ cual: number; i: number } | null>(null), puntos = useRef<HTMLElement>(null), fin = sinLugar(e), va = useSube(e.puntos);
  useEffect(() => { if (fin) { suena('paso'); p.termina({ gano: null, t: 'Ya no cabe ninguna', marca: e.puntos }, 1100); } }, [fin]);
  const alto = 74, lado = () => caja.current!.getBoundingClientRect().width / 8;
  /** La casilla donde quedaría la esquina de la figura. Va un poco arriba del dedo para que se vea. */
  const donde = (cual: number, x: number, y: number) => { const r = caja.current!.getBoundingClientRect(), k = r.width / 8, f = e.p[cual]!.f, h = Math.max(...FORMAS[f].map(q => q[0])) + 1, w = Math.max(...FORMAS[f].map(q => q[1])) + 1, c = Math.round((x - (w * k) / 2 - r.left) / k), a = Math.round((y - alto - (h * k) / 2 - r.top) / k); if (c < 0 || a < 0 || c + w > 8 || a + h > 8) return -1; const i = a * 8 + c; return cabeAqui(e.t, f, i) ? i : -1; };
  const baja = (ev: PointerEvent<HTMLButtonElement>, cual: number) => { if (fin || !e.p[cual] || borra) return; ev.currentTarget.setPointerCapture(ev.pointerId); suena('escoge'); setPista(null); setJala({ cual, x: ev.clientX, y: ev.clientY, en: -1 }); };
  const arrastra = (ev: PointerEvent) => { if (!jala) return; const en = donde(jala.cual, ev.clientX, ev.clientY); if (en !== jala.en && en >= 0) tiembla(5); setJala({ ...jala, x: ev.clientX, y: ev.clientY, en }); };
  const suelta = (bien: boolean) => { const o = jala; setJala(null); if (!o) return; if (!bien || o.en < 0) return suena('paso'); pon(o.cual, o.en); };
  const pon = (cual: number, i: number) => {
    const x = e.p[cual]!, con = [...e.t]; for (const k of ocupa(x.f, i)!) con[k] = x.c;
    const r = ponBloque(e, cual, i); setPista(null);
    if (r.borra.length) {
      const filas = llenas(con).length; suena(filas > 1 || r.e.racha > 2 ? 'verde' : 'puntos'); tiembla(filas > 1 ? [20, 30, 40] : 25);
      if (!quieto()) { setBorra({ l: r.borra, t: con }); setTimeout(() => setBorra(null), 330); r.borra.forEach((k, j) => { if (j % 3 === 0) setTimeout(() => chispas(caja.current?.children[k], 3), j * 12); }); }
      const medio = caja.current?.children[r.borra[Math.floor(r.borra.length / 2)]]; if (medio) grita(medio, `+${r.gana}`); if (r.e.racha > 1) setTimeout(() => grita(caja.current, `¡Racha de ${r.e.racha}!`), 260);
    } else suena('ficha');
    g.pon(r.e);
  };
  const t = borra?.t ?? e.t, sobra = jala && jala.en >= 0 ? ocupa(e.p[jala.cual]!.f, jala.en)! : [], seBorran = jala && jala.en >= 0 ? (() => { const con = [...e.t]; for (const k of sobra) con[k] = e.p[jala.cual]!.c; return new Set(llenas(con).flat()); })() : null, deP = pista ? ocupa(e.p[pista.cual]?.f ?? 0, pista.i) ?? [] : [];
  return <>
    <div className="dm-puntos"><div><small>Puntos</small><strong ref={puntos}>{va.toLocaleString('es-MX')}</strong></div><div><small>Racha</small><strong>{e.racha}</strong></div></div>
    <div ref={caja} className="tablero bloques">{t.map((c, i) => <i key={i} data-i={i} className="bl-cubo" data-c={c || (sobra.includes(i) ? e.p[jala!.cual]!.c : undefined)} data-previa={(!c && sobra.includes(i)) || undefined} data-va={(conAyuda(p) && seBorran?.has(i)) || undefined} data-borra={borra?.l.includes(i) || undefined} data-pista={deP.includes(i) || undefined} />)}</div>
    <div className="bl-mano">{e.p.map((x, k) => <button key={k} type="button" data-suena="" data-k={k} aria-label={x ? `Figura de ${FORMAS[x.f].length}` : 'ya la pusiste'} disabled={!x} data-jala={jala?.cual === k || undefined} data-pista={pista?.cual === k || undefined} data-no={(conAyuda(p) && x && !fin && !Array.from({ length: 64 }, (_, i) => i).some(i => cabeAqui(e.t, x.f, i))) || undefined} onPointerDown={ev => baja(ev, k)} onPointerMove={arrastra} onPointerUp={() => suelta(true)} onPointerCancel={() => suelta(false)}>{x && <Figura f={x.f} c={x.c} />}</button>)}</div>
    {jala && e.p[jala.cual] && <div className="bl-jala" style={V({ '--k': `${lado()}px`, left: `${jala.x}px`, top: `${jala.y - alto}px` })}><Figura {...e.p[jala.cual]!} /></div>}
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || fin} alTocar={() => { setPista(null); g.deshacer(); }} /><Mando icono="foco" t={S.pista} sonido="" apagado={fin} alTocar={() => { suena('prende'); setPista(pistaBloques(e)); }} /></Mandos>
  </>;
}

// ---- Mahjong
export function JMahjong(p: Juega<Mahjong>) {
  const g = usePartida<Mahjong>(p, () => nuevoMahjong(p.op.nivel)), { e } = g, [sel, setSel] = useState(-1), [pista, setPista] = useState<number[]>([]), [salen, setSalen] = useState<{ i: number; x: number; y: number; z: number; f: number; dx: number }[]>([]), [dice, di] = useDice(), caja = useRef<HTMLDivElement>(null);
  const quedan = e.l.filter(Boolean).length, pares = useMemo(() => paresLibres(e), [e]), atorado = quedan > 0 && !pares.length, forma = useRef({ w: 0, h: 0 });
  // El tamaño sale de la mesa completa, no de lo que queda.
  if (!forma.current.w) { const l = [...nuevoMahjong(p.op.nivel).l]; forma.current = { w: Math.max(...l.map(t => t!.x)) + 2, h: Math.max(...l.map(t => t!.y)) + 2 }; }
  const { w, h } = forma.current;
  useEffect(() => { setSel(-1); setPista([]); }, [e]);
  useEffect(() => { if (!quedan) { suena('verde'); p.termina({ gano: true, t: '¡Mesa limpia!', sub: e.revueltas ? `Revolviste ${e.revueltas === 1 ? 'una vez' : `${e.revueltas} veces`}.` : undefined, marca: Math.max(1, p.seg()) }, 1000); } }, [quedan]);
  const nodo = (i: number) => caja.current?.querySelector(`[data-i="${i}"]`);
  const toca = (i: number) => {
    const t = e.l[i]!; if (!libreLoza(e.l, i)) { suena('error'); return sacude(nodo(i), 3); }
    if (sel === i) { suena('paso'); return setSel(-1); }
    if (sel < 0 || e.l[sel]!.f !== t.f) { suena('escoge'); return setSel(i); }
    const o = e.l[sel]!, medio = (t.x + o.x) / 2; suena('puntos'); tiembla(15); if (!quieto()) { setSalen([{ i, ...t, dx: medio - t.x }, { i: sel, ...o, dx: medio - o.x }]); setTimeout(() => setSalen([]), 380); }
    chispas(nodo(i), 4); chispas(nodo(sel), 4); g.pon(quitaPar(e, i, sel));
  };
  const revolver = () => { suena('baraja'); g.pon(revuelveMahjong(e)); di('Revueltas.'); };
  const en = (t: { x: number; y: number; z: number }) => ({ '--x': t.x, '--y': t.y, '--z': t.z });
  return <>
    <div ref={caja} className="mahjong" style={V({ '--w': w, '--h': h })}>
      {e.l.map((t, i) => t && <button key={i} type="button" data-suena="" data-i={i} data-f={t.f} data-libre={!conAyuda(p) || libreLoza(e.l, i) || undefined} data-sel={i === sel || undefined} data-pista={pista.includes(i) || undefined} aria-label={FICHAS_MAH[t.f].t} style={V({ ...en(t), zIndex: t.z * 1000 + t.y * 20 + t.x })} onClick={() => toca(i)}><Dibuja f={FICHAS_MAH[t.f]} /></button>)}
      {salen.map(t => <span key={`s${t.i}`} className="mj-sale" style={V({ ...en(t), '--dx': t.dx, zIndex: 9000 })}><Dibuja f={FICHAS_MAH[t.f]} /></span>)}
    </div>
    <Dice t={dice || (atorado ? 'Ya no hay parejas libres. Revuélvelas.' : `Quedan ${quedan}${conAyuda(p) ? ` · ${pares.length} ${pares.length === 1 ? 'pareja libre' : 'parejas libres'}` : ''}`)} />
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || !quedan} alTocar={() => g.deshacer()} /><Mando icono="revolver" t="Revolver" sonido="" puesto={atorado} apagado={!quedan} alTocar={revolver} /><Mando icono="foco" t={S.pista} sonido="" apagado={!pares.length} alTocar={() => { suena('prende'); setSel(-1); setPista([...pares[0]]); pares[0].forEach(i => aro(nodo(i), '#19d3ff', 30)); }} /></Mandos>
  </>;
}

// ---- Ordena los colores
const LIQUIDO = ['#ff3d5f', '#2f8fff', '#ffc42e', '#2ecf78', '#b06bff', '#ff8a3d', '#5ce1e6', '#ff9fd0', '#8a5a34', '#f4eaff'], claveTubos = (e: Tubos) => e.t.map(x => x.join('')).join('|');
export function JTubos(p: Juega<Tubos>) {
  const g = usePartida<Tubos>(p, () => nuevosTubos({ facil: 5, normal: 7, dificil: 10 }[p.op.nivel] ?? 7)), { e } = g, [sel, setSel] = useState(-1), [va, setVa] = useState<{ a: number; b: number; dx: number; dy: number } | null>(null), [pista, setPista] = useState<[number, number] | null>(null), [nuevos, setNuevos] = useState<{ b: number; n: number } | null>(null), [dice, di] = useDice(), ruta = useRuta<Tubos, [number, number]>('tubos', claveTubos, (x, [a, b]) => vierte(x, a, b)?.e ?? null), caja = useRef<HTMLDivElement>(null), listo = listosTubos(e), relojes = useRef<number[]>([]);
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);
  useEffect(() => { setPista(null); }, [e]);
  useEffect(() => { if (listo) { suena('verde'); estalla(caja.current, undefined, 50); p.termina({ gano: true, t: '¡Todo en su lugar!', marca: e.movs }, 1100); } }, [listo]);
  const toca = (i: number) => {
    if (listo || va) return;
    if (sel < 0) { if (!e.t[i].length) return suena('paso'); if (e.t[i].length === 4 && tope(e.t[i]) === 4) return suena('paso'); suena('escoge'); return setSel(i); }
    if (sel === i) { suena('paso'); return setSel(-1); }
    const r = vierte(e, sel, i); if (!r) { suena('error'); sacude(caja.current?.children[i], 4); if (e.t[i].length) { const s = e.t[i].length < 4 || tope(e.t[i]) < 4; return setSel(s ? i : -1); } return setSel(-1); }
    const a = caja.current!.children[sel].getBoundingClientRect(), b = caja.current!.children[i].getBoundingClientRect(), izq = b.left >= a.left, pasa = () => { suena('fichas'); tiembla(12); setNuevos({ b: i, n: r.n }); g.pon(r.e); if (r.e.t[i].length === 4 && tope(r.e.t[i]) === 4) relojes.current.push(window.setTimeout(() => { suena('puntos'); chispas(caja.current?.children[i], 10); }, 260)); };
    if (quieto()) { setSel(-1); return pasa(); }
    setVa({ a: sel, b: i, dx: b.left - a.left + (izq ? -1 : 1) * a.width * 0.95, dy: b.top - a.top - a.height * 0.42 }); setSel(-1);
    relojes.current.push(window.setTimeout(pasa, 240), window.setTimeout(() => setVa(null), 430), window.setTimeout(() => setNuevos(null), 560));
  };
  const pide = async () => { setSel(-1); const s = await ruta.pide(e); if (g.va.current !== e) return; if (!s) return di('No encontré cómo acabar desde aquí. Deshaz unos pasos.', 4000); suena('prende'); setPista(s); };
  const n = e.t.length, por = n <= 7 ? 4 : n <= 9 ? 5 : 6;
  return <>
    <div ref={caja} className="tubos" style={V({ '--por': por })}>{e.t.map((l, i) => <button key={i} type="button" data-suena="" data-i={i} data-sel={i === sel || undefined} data-va={va?.a === i || undefined} data-lleno={(l.length === 4 && tope(l) === 4) || undefined} data-pista={pista?.[0] === i ? 'de' : pista?.[1] === i ? 'a' : undefined} aria-label={`Tubo ${i + 1}: ${l.length} de 4`} style={va?.a === i ? V({ '--dx': `${va.dx}px`, '--dy': `${va.dy}px`, '--gira': va.dx > 0 ? '62deg' : '-62deg' }) : undefined} onClick={() => toca(i)}><span>{l.map((c, k) => <i key={k} data-c={c} data-nuevo={(nuevos?.b === i && k >= l.length - nuevos.n) || undefined} style={V({ '--c': LIQUIDO[c] })} />)}</span></button>)}</div>
    <Dice t={ruta.busca ? 'Buscando cómo…' : dice || `${e.movs} ${e.movs === 1 ? 'movimiento' : 'movimientos'}`} />
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || listo || !!va} alTocar={() => { setSel(-1); g.deshacer(); }} /><Mando icono="cambiar" t="Desde cero" sonido="baraja" apagado={!g.puede || listo || !!va} alTocar={() => { setSel(-1); while (g.deshacer()); }} /><Mando icono="foco" t={S.pista} sonido="" apagado={listo || ruta.busca || !!va} alTocar={pide} /></Mandos>
  </>;
}

// ---- Memoria
interface Memoria { l: number[]; ya: number[]; movs: number; }
export function JMemoria(p: Juega<Memoria>) {
  const g = usePartida<Memoria>(p, () => { const n = { facil: 12, dificil: 30 }[p.op.nivel] ?? 20, f = revuelve(FIGURAS_SOLO.map((_, i) => i)).slice(0, n / 2); return { l: revuelve([...f, ...f]), ya: [], movs: 0 }; }), { e } = g, [abre, setAbre] = useState<number[]>([]), listo = e.ya.length === e.l.length, caja = useRef<HTMLDivElement>(null), reloj = useRef(0);
  useEffect(() => () => clearTimeout(reloj.current), []);
  useEffect(() => { if (listo) { suena('verde'); estalla(caja.current, undefined, 50); p.termina({ gano: true, t: '¡Todas las parejas!', sub: `Lo menos que se puede son ${e.l.length / 2}.`, marca: e.movs }, 1100); } }, [listo]);
  const toca = (i: number) => {
    if (listo || e.ya.includes(i) || abre.includes(i)) return;
    clearTimeout(reloj.current); suena('voltea');
    // Con dos volteadas, tocar otra las tapa y sigue: no hay que esperar.
    const l = abre.length === 2 ? [i] : [...abre, i]; setAbre(l); if (l.length < 2) return;
    const [a, b] = l; if (e.l[a] === e.l[b]) { g.pon({ ...e, movs: e.movs + 1, ya: [...e.ya, a, b] }, true); setAbre([]); setTimeout(() => { suena('puntos'); tiembla(15); for (const k of [a, b]) chispas(caja.current?.children[k], 5); }, 240); }
    else { g.pon({ ...e, movs: e.movs + 1 }, true); reloj.current = window.setTimeout(() => { setAbre([]); suena('paso', { db: -6 }); }, 1000); }
  };
  const n = e.l.length, cols = n <= 12 ? 3 : n <= 20 ? 4 : 5, filas = Math.ceil(n / cols);
  return <>
    <div ref={caja} className="memoria" style={V({ '--cols': cols, '--filas': filas })}>{e.l.map((f, i) => { const ve = abre.includes(i) || e.ya.includes(i); return <button key={i} type="button" data-suena="" data-i={i} data-f={f} data-ve={ve || undefined} data-ya={e.ya.includes(i) || undefined} aria-label={ve ? FIGURAS_SOLO[f].t : `Carta ${i + 1}, tapada`} onClick={() => toca(i)}><span><i className="me-frente"><Dibuja f={FIGURAS_SOLO[f]} /></i><i className="me-atras"><Dorso /></i></span></button>; })}</div>
    <Dice t={`${e.movs} ${e.movs === 1 ? 'intento' : 'intentos'} · ${e.ya.length / 2} de ${n / 2} parejas`} />
  </>;
}

// ---- Repite la melodía
const TONOS = [261.63, 329.63, 392, 523.25], COLORES = ['verde', 'rojo', 'amarillo', 'azul'];
/** Fácil: despacio y con una segunda oportunidad. Difícil: más rápido y cada ronda agrega dos. */
interface Repite { l: number[]; ronda: number; vidas: number; }
const suma = (l: number[], nivel: string) => [...l, ...Array.from({ length: nivel === 'dificil' ? 2 : 1 }, () => azar(4))], MARCHA: Record<string, [number, number, number]> = { facil: [560, 6, 380], normal: [470, 18, 190], dificil: [330, 9, 150] };
export function JRepite(p: Juega<Repite>) {
  const g = usePartida<Repite>(p, () => ({ l: suma([], p.op.nivel), ronda: 1, vidas: p.op.nivel === 'facil' ? 1 : 0 })), { l: e, ronda, vidas } = g.e, nivel = p.op.nivel, [dice, di] = useDice(), [fase, setFase] = useState<'espera' | 've' | 'toca' | 'fin'>('espera'), [luz, setLuz] = useState(-1), [van, setVan] = useState(0), relojes = useRef<number[]>([]), caja = useRef<HTMLDivElement>(null);
  const luego = (ms: number, haz: () => void) => relojes.current.push(window.setTimeout(haz, ms)), limpia = () => { relojes.current.forEach(clearTimeout); relojes.current = []; };
  useEffect(() => limpia, []);
  const toca = (i: number, dura: number) => { nota(TONOS[i], dura / 1000); setLuz(i); luego(dura, () => setLuz(x => (x === i ? -1 : x))); };
  const ensena = (l: number[]) => { limpia(); setFase('ve'); setVan(0); const [de, menos, min] = MARCHA[nivel] ?? MARCHA.normal, on = Math.max(min, de - l.length * menos), paso = on + Math.max(70, 170 - l.length * 6); l.forEach((c, k) => luego(450 + k * paso, () => toca(c, on))); luego(450 + l.length * paso, () => setFase('toca')); };
  const pulsa = (i: number) => {
    if (fase !== 'toca') return;
    if (i !== e[van]) {
      if (vidas) { limpia(); suena('mal'); tiembla(60); sacude(caja.current, 6); g.pon({ ...g.e, vidas: vidas - 1 }, true); setFase('ve'); di('Casi. Tienes otra oportunidad: fíjate bien.', 2600); luego(1300, () => ensena(e)); return; }
      limpia(); setFase('fin'); suena('mal'); tiembla([60, 50, 120]); sacude(caja.current, 8); const bien = e[van]; [0, 1, 2].forEach(k => luego(500 + k * 340, () => toca(bien, 220)));
      return p.termina({ gano: null, t: ronda === 1 ? 'Ese no era' : ronda > 12 ? '¡Qué memoria!' : 'Hasta aquí llegaste', sub: `Seguía el ${COLORES[bien]}.`, marca: ronda - 1 }, 1800);
    }
    limpia(); setLuz(-1); requestAnimationFrame(() => toca(i, 260));
    if (van + 1 < e.length) return setVan(van + 1);
    const s = suma(e, nivel); g.pon({ l: s, ronda: ronda + 1, vidas }, true); setFase('ve'); if (ronda % 5 === 0) luego(300, () => { suena('verde'); grita(caja.current, `¡${ronda}!`); }); luego(850, () => ensena(s));
  };
  return <>
    <div ref={caja} className="repite" data-fase={fase}>{COLORES.map((c, i) => <button key={c} type="button" data-suena="" data-c={c} data-luz={luz === i || undefined} aria-label={c} disabled={fase !== 'toca'} onPointerDown={ev => { ev.preventDefault(); pulsa(i); }} onKeyDown={ev => { if (ev.key === 'Enter') pulsa(i); }} />)}<div className="re-medio"><small>Ronda</small><strong>{ronda}</strong></div></div>
    <Dice t={dice || (fase === 've' ? 'Mira y escucha…' : fase === 'toca' ? `Te toca: ${van} de ${e.length}` : '')} />
    {fase === 'espera' && <button type="button" className="boton amarillo re-va" data-listo onClick={() => ensena(e)}>{ronda > 1 ? `Seguir en la ronda ${ronda}` : 'Empezar'}</button>}
  </>;
}
