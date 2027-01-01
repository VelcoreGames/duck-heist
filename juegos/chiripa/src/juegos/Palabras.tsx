import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { NOMBRE } from '../casa';
import { aro, chispas, estalla, quieto, sacude } from '../efectos';
import { Icono } from '../piezas/Icono';
import { tiembla } from '../reloj';
import { useTeclas } from '../teclas';
import { suena } from '../sonidos';
import { Mando, Mandos } from '../pantallas/Marco';
import { SECRETAS } from '../datos/secretas';
import { VALIDAS } from '../datos/validas';
import { usePartida, type Juega } from '../partida';
import { GLOBOS, INTENTOS, compara, completa, delDia, halla, nuevaAdivina, nuevaSopa, olvida, recta, teclas, tronados, type Adivina, type Secreta, type Sopa } from '../reglas/palabras';
import { S } from '../textos';
import { azar, semilla } from '../tipos';
import { Dice, useDice } from './Tablero';

const V = (o: Record<string, string | number>) => o as CSSProperties;

// ---- Palabra secreta
/** El día de aquí, no el de Londres: la palabra cambia a medianoche. */
const hoy = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
/** Cada nivel tiene su palabra de hoy. */
const HECHA = 'ch_hoy_', leeHecha = (nivel: string): Secreta | null => { try { return JSON.parse(localStorage.getItem(HECHA + nivel) ?? 'null') as Secreta | null; } catch { return null; } };
const FILAS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'], BIEN = ['¡A la primera!', '¡Increíble!', '¡Muy bien!', '¡Bien!', '¡Por poquito!', '¡De milagro!', '¡De pura chiripa!'], COLOR = ['gris', 'amarillo', 'verde'];
let validas: Set<string> | null = null;
const existe = (p: string) => { if (!validas) { validas = new Set(SECRETAS); for (let i = 0; i < VALIDAS.length; i += 5) validas.add(VALIDAS.slice(i, i + 5)); } return validas.has(p); };
const cuadritos = (e: Secreta) => `Palabra secreta de ${NOMBRE}${e.dia === null ? '' : ' (la de hoy)'}: ${e.van.at(-1) === e.s ? e.van.length : 'X'} de ${INTENTOS[e.nivel]}\n${e.van.map(v => compara(e.s, v).map(x => ['⬛', '🟨', '🟩'][x]).join('')).join('\n')}\n`;
export function JSecreta(p0: Juega<Secreta>) {
  const nivel = p0.op.nivel in INTENTOS ? p0.op.nivel : 'normal', dia = p0.op.modo === 'dia' ? hoy() : null, [hecha] = useState(() => { const h = dia === null ? null : leeHecha(nivel); return h?.dia === dia ? h : null; });
  const p = { ...p0, inicial: hecha ?? (p0.inicial && p0.inicial.dia === dia ? p0.inicial : null) };
  const g = usePartida<Secreta>(p, () => ({ nivel, s: dia === null ? SECRETAS[azar(SECRETAS.length)] : delDia(SECRETAS, dia, semilla({ facil: 2026, dificil: 2028 }[nivel] ?? 2027)), van: [], dia, regalo: nivel === 'facil' ? (dia === null ? azar(5) : dia % 5) : undefined })), { e } = g, [va, setVa] = useState(''), [abre, setAbre] = useState(-1), [dice, di] = useDice(), tope = INTENTOS[e.nivel];
  const caja = useRef<HTMLDivElement>(null), gano = e.van.at(-1) === e.s, fin = gano || e.van.length >= tope, k = teclas(abre >= 0 ? { ...e, van: e.van.slice(0, -1) } : e), relojes = useRef<number[]>([]);
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);
  const fila = (i: number) => caja.current?.children[i];
  const pulsa = (l: string) => { if (fin || abre >= 0 || va.length >= 5) return; suena('toque'); setVa(va + l); };
  const borra = () => { if (!va) return; suena('paso'); setVa(va.slice(0, -1)); };
  const manda = () => {
    if (fin || abre >= 0) return;
    if (va.length < 5) { suena('error'); sacude(fila(e.van.length), 5); return di('Le faltan letras.'); }
    if (!existe(va)) { suena('error'); sacude(fila(e.van.length), 5); return di('No tenemos esa palabra.'); }
    if (e.van.includes(va)) { suena('error'); sacude(fila(e.van.length), 5); return di('Esa ya la pusiste.'); }
    const falta = e.nivel === 'dificil' ? olvida(e, va) : null; if (falta) { suena('error'); sacude(fila(e.van.length), 5); return di(falta, 3200); }
    const s = { ...e, van: [...e.van, va] }, n = e.van.length, r = compara(e.s, va), bien = va === e.s, acaba = bien || s.van.length >= tope, paso = quieto() ? 0 : 230;
    setVa(''); setAbre(n); g.pon(s, true);
    r.forEach((x, i) => relojes.current.push(window.setTimeout(() => suena(x === 2 ? 'puntos' : x === 1 ? 'ficha' : 'paso', { db: -3 }), i * paso + paso * 0.6)));
    relojes.current.push(window.setTimeout(() => { setAbre(-1); if (bien) { suena('verde'); estalla(fila(n), undefined, 40); } }, 5 * paso + 120));
    if (acaba) {
      if (e.dia !== null) try { localStorage.setItem(HECHA + e.nivel, JSON.stringify(s)); } catch { /* modo privado */ }
      p.termina({ gano: bien, t: bien ? BIEN[n] : `Era ${e.s.toUpperCase()}`, sub: bien ? `${e.s.toUpperCase()} en ${n + 1} ${n ? 'intentos' : 'intento'}.` : undefined, comparte: cuadritos(s), sigue: e.dia === null ? undefined : { op: { ...p0.op, modo: 'libre' }, t: 'Otra al azar' } }, 5 * paso + 900);
    }
  };
  useTeclas(ev => { const l = ev.key.toLowerCase(); if (hecha || p.acabo) return; if (l === 'enter') manda(); else if (l === 'backspace') borra(); else if (/^[a-zñ]$/.test(l)) pulsa(l); else return; ev.preventDefault(); });
  return <>
    <div ref={caja} className="secreta" style={V({ '--filas': tope })}>{[...Array(tope)].map((_, i) => { const v = e.van[i], l = v ?? (i === e.van.length ? va : ''), r = v ? compara(e.s, v) : null; return <div key={i} className="se-fila" data-gira={i === abre || undefined} data-gano={(gano && i === e.van.length - 1 && abre < 0) || undefined} aria-label={v ? [...v].map((x, c) => `${x} ${COLOR[r![c]]}`).join(', ') : undefined}>{[0, 1, 2, 3, 4].map(c => <span key={c} data-l={l[c] ? '' : undefined} data-r={r?.[c]} data-regalo={(!l[c] && !fin && i === e.van.length && c === e.regalo) || undefined} style={V({ '--c': c })}>{l[c]?.toUpperCase() ?? (!fin && i === e.van.length && c === e.regalo ? e.s[c].toUpperCase() : '')}</span>)}</div>; })}</div>
    <Dice t={dice || (hecha ? 'Ya jugaste la de hoy. Mañana sale otra.' : e.regalo !== undefined && !fin ? `De regalo: la ${e.s[e.regalo].toUpperCase()} va en el lugar ${e.regalo + 1}.` : '')} />
    {hecha ? <div className="opciones"><button type="button" className="boton amarillo" onClick={() => p.cambia({ ...p0.op, modo: 'libre' })}>Otra al azar</button></div>
      : <div className="teclado" hidden={p.acabo}>{FILAS.map((f, i) => <div key={f}>{i === 2 && <button type="button" className="te-ancha" data-suena="" data-tecla="va" data-listo={va.length === 5 || undefined} disabled={fin} onClick={manda}>Probar</button>}{[...f].map(l => <button key={l} type="button" data-suena="" data-tecla={l} data-r={k.get(l)} aria-label={`${l}${k.has(l) ? `, ${COLOR[k.get(l)!]}` : ''}`} disabled={fin} onClick={() => pulsa(l)}>{l.toUpperCase()}</button>)}{i === 2 && <button type="button" className="te-ancha" data-suena="" data-tecla="borra" aria-label="Borrar" disabled={fin} onClick={borra}><Icono de="borrar" /></button>}</div>)}</div>}
  </>;
}

// ---- Adivina la palabra
const ABC = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'], GX = [28, 62, 96, 130, 164, 198], GY = [52, 34, 46, 30, 44, 54];
export function JAdivina(p: Juega<Adivina>) {
  const g = usePartida<Adivina>(p, () => nuevaAdivina(p.op.nivel)), { e } = g, mal = tronados(e), gano = completa(e), fin = gano || mal >= GLOBOS, caja = useRef<SVGSVGElement>(null), palabra = useRef<HTMLDivElement>(null), antes = useRef(mal);
  useEffect(() => { if (fin) { if (gano) { suena('verde'); estalla(palabra.current, undefined, 36); } p.termina({ gano, perfecto: gano && !mal, t: gano ? (mal ? '¡La sacaste!' : '¡Sin tronar ni uno!') : `Era ${e.p}`, sub: gano ? `Te ${GLOBOS - mal === 1 ? 'quedó 1 globo' : `quedaron ${GLOBOS - mal} globos`}.` : undefined }, 1200); } }, [fin]);
  useEffect(() => { if (mal > antes.current) { const n = caja.current?.querySelector(`[data-g="${GLOBOS - mal}"]`); chispas(n, 12); } antes.current = mal; }, [mal]);
  const dile = (l: string, pista = false) => { if (fin || e.letras.includes(l)) return; const esta = e.p.includes(l); g.pon({ ...e, letras: e.letras + l, ...(pista ? { pista } : {}) }, true); suena(esta ? 'puntos' : 'bum', { db: esta ? 0 : -5 }); if (!esta) tiembla(70); else setTimeout(() => palabra.current?.querySelectorAll(`[data-l="${l}"]`).forEach(n => aro(n, pista ? '#19d3ff' : '#ffc42e', 34)), 30); };
  const ayuda = () => { const faltan = [...new Set(e.p)].filter(x => !e.letras.includes(x)); if (faltan.length) dile(faltan[azar(faltan.length)], true); };
  useTeclas(ev => { const l = ev.key.toUpperCase(); if (!p.acabo && /^[A-ZÑ]$/.test(l)) { ev.preventDefault(); dile(l); } });
  return <>
    <svg ref={caja} className="globos" viewBox="0 0 226 128" role="img" aria-label={`Quedan ${GLOBOS - mal} globos`}>{GX.map((x, i) => <path key={`h${i}`} className="gl-hilo" d={i < GLOBOS - mal ? `M${x} ${GY[i] + 22}Q${(x + 113) / 2} 100 113 124` : ''} />)}{GX.map((x, i) => <g key={i} data-g={i} data-va={i < GLOBOS - mal ? '' : undefined} style={V({ '--i': i, transformOrigin: `${x}px ${GY[i]}px` })}><path className="gl-nudo" d={`M${x - 4} ${GY[i] + 25}H${x + 4}L${x} ${GY[i] + 19}Z`} /><ellipse cx={x} cy={GY[i]} rx="18" ry="22" /><ellipse className="gl-brillo" cx={x - 6} cy={GY[i] - 8} rx="4" ry="6" /></g>)}</svg>
    <p className="ad-tema">{e.tema}</p>
    <div ref={palabra} className="ad-palabra" style={V({ '--n': e.p.length })} aria-label={[...e.p].map(x => (e.letras.includes(x) ? x : 'falta')).join(' ')}>{[...e.p].map((x, i) => { const ya = e.letras.includes(x); return <span key={i} data-l={ya ? x : undefined} data-falto={(fin && !ya) || undefined}>{ya || fin ? x : ''}</span>; })}</div>
    <div className="ad-letras" hidden={p.acabo}>{ABC.map(l => <button key={l} type="button" data-suena="" data-tecla={l} data-r={e.letras.includes(l) ? (e.p.includes(l) ? 2 : 0) : undefined} disabled={fin || e.letras.includes(l)} onClick={() => dile(l)}>{l}</button>)}</div>
    <Mandos><Mando icono="foco" t={e.pista ? 'Ya usaste tu pista' : 'Pista (una por palabra)'} sonido="" apagado={fin || !!e.pista} alTocar={ayuda} /></Mandos>
  </>;
}

// ---- Sopa de letras
const TINTE = ['#ffc42e', '#3ddc84', '#ff8fb8', '#5cc8ff', '#ff9a4d', '#c79bff'];
export function JSopa(p: Juega<Sopa>) {
  const g = usePartida<Sopa>(p, () => nuevaSopa(p.op.nivel)), { e } = g, { n } = e, [l, setL] = useState<number[]>([]), [pista, setPista] = useState(-1), caja = useRef<HTMLDivElement>(null), de = useRef(-1), fin = e.halladas.length === e.palabras.length;
  useEffect(() => { if (fin) { suena('verde'); p.termina({ gano: true, t: '¡Las encontraste todas!', marca: Math.max(1, p.seg()) }, 1000); } }, [fin]);
  const en = (ev: PointerEvent) => { const r = caja.current!.getBoundingClientRect(); return [Math.max(0, Math.min(n - 1, Math.floor(((ev.clientY - r.top) / r.height) * n))), Math.max(0, Math.min(n - 1, Math.floor(((ev.clientX - r.left) / r.width) * n)))]; };
  const baja = (ev: PointerEvent) => { if (fin) return; const [f, c] = en(ev); de.current = f * n + c; caja.current!.setPointerCapture(ev.pointerId); setL([de.current]); suena('toque', { db: -4 }); };
  const arrastra = (ev: PointerEvent) => {
    if (de.current < 0) return;
    // El dedo casi nunca va derecho: se escoge la dirección más parecida de las ocho.
    const [f, c] = en(ev), f0 = Math.floor(de.current / n), c0 = de.current % n, y = f - f0, x = c - c0, r = Math.max(Math.abs(x), Math.abs(y)); if (!r) return setL([de.current]);
    const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)), dx = Math.round(Math.cos((a * Math.PI) / 4)), dy = Math.round(Math.sin((a * Math.PI) / 4)); let k = r; while (k && (f0 + dy * k < 0 || f0 + dy * k >= n || c0 + dx * k < 0 || c0 + dx * k >= n)) k--;
    const s = recta(n, de.current, (f0 + dy * k) * n + c0 + dx * k); if (s.length !== l.length || s.at(-1) !== l.at(-1)) { setL(s); tiembla(6); }
  };
  const suelta = () => {
    if (de.current < 0) return; de.current = -1; const s = l; setL([]); if (s.length < 2) return;
    const w = halla(e, s); if (w < 0) return suena('paso');
    suena('puntos'); tiembla(20); setPista(-1); const nodos = caja.current?.children; s.forEach((i, k) => setTimeout(() => nodos && k % 2 === 0 && chispas(nodos[i], 3), k * 30));
    const donde = e.donde.map((d, i) => (i === w ? s : d)); g.pon({ ...e, donde, halladas: [...e.halladas, w] }, true);
  };
  const raya = (c: number[], color: string, k: string | number) => { const a = c[0], b = c[c.length - 1]; return <line key={k} x1={(a % n) + 0.5} y1={Math.floor(a / n) + 0.5} x2={(b % n) + 0.5} y2={Math.floor(b / n) + 0.5} stroke={color} />; };
  const pide = () => { const w = e.palabras.findIndex((_, i) => !e.halladas.includes(i)); if (w < 0) return; suena('prende'); setPista(w); aro(caja.current?.children[e.donde[w][0]], '#19d3ff', 40); };
  return <>
    <p className="ad-tema">{e.tema}</p>
    <div className="sopa" style={V({ '--n': n })}>
      <svg viewBox={`0 0 ${n} ${n}`} aria-hidden="true">{e.halladas.map((w, i) => raya(e.donde[w], TINTE[i % TINTE.length], w))}{l.length > 0 && raya(l, '#ffffff', 'va')}</svg>
      <div ref={caja} className="so-letras" onPointerDown={baja} onPointerMove={arrastra} onPointerUp={suelta} onPointerCancel={() => { de.current = -1; setL([]); }}>{[...e.letras].map((x, i) => <span key={i} data-i={i} data-pista={(pista >= 0 && e.donde[pista][0] === i) || undefined}>{x}</span>)}</div>
    </div>
    <ul className="so-lista">{e.palabras.map((x, i) => { const k = e.halladas.indexOf(i); return <li key={x} data-ya={k >= 0 || undefined} data-pista={i === pista || undefined} style={k >= 0 ? V({ '--c': TINTE[k % TINTE.length] }) : undefined}>{x}</li>; })}</ul>
    <Mandos><Mando icono="foco" t={S.pista} sonido="" apagado={fin} alTocar={pide} /></Mandos>
  </>;
}
