import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { aro, brinca as salto, bum, chispas, estalla, grita, quieto, sacude } from '../efectos';
import { tiembla } from '../reloj';
import { FLECHAS, useTeclas } from '../teclas';
import { lugar } from '../lugar';
import { suena } from '../sonidos';
import { Mando, Mandos } from '../pantallas/Marco';
import { usePartida, type Juega } from '../partida';
import { pideJugada, useRuta } from '../piensa';
import { conAyuda } from '../ayuda';
import { bandera, cuantas, limpio, nuevasMinas, pistaMinas, tocaMina, type Minas } from '../reglas/minas';
import { CRUZ, atorado, brinca, desliza, empuja, listoHanoi, listoQuince, nuevoDosmil, nuevoHanoi, nuevoQuince, nuevoSenku, pasaDisco, pistaHanoi, quedanSenku, saltos, type Dosmil, type Hanoi, type Quince, type Salto, type Senku } from '../reglas/numeros';
import { listoSudoku, notaSudoku, nuevoSudoku, pistaSudoku, ponSudoku, vecinas, type Sudoku } from '../reglas/sudoku';
import { S } from '../textos';
import { Dice, useDice } from './Tablero';

const V = (o: Record<string, string | number>) => o as CSSProperties;

// ---- Sudoku
export function JSudoku(p: Juega<Sudoku>) {
  const g = usePartida<Sudoku>(p, () => nuevoSudoku(p.op.nivel)), { e } = g, [dice, di] = useDice();
  const [sel, setSel] = useState(-1), [notas, setNotas] = useState(false), caja = useRef<HTMLDivElement>(null), listo = listoSudoku(e), fac = conAyuda(p), lleno = !listo && e.t.every(Boolean), de = sel >= 0 ? e.t[sel] : 0;
  const nodo = (i: number) => caja.current?.children[i];
  useEffect(() => { if (listo) { suena('verde'); p.termina({ gano: true, t: '¡Sudoku resuelto!', sub: e.fallas ? `Con ${e.fallas} ${e.fallas === 1 ? 'error' : 'errores'}.` : 'Sin un solo error.', perfecto: !e.fallas, marca: Math.max(1, p.seg()) }, 1100); } }, [listo]);
  const pon = (d: number, i = sel) => {
    if (i < 0) return di('Primero escoge una casilla.');
    if (e.pista[i]) { suena('error'); return sacude(nodo(i), 3); }
    if (notas && d) { if (e.t[i]) return; suena('escoge'); return g.pon(notaSudoku(e, i, d)); }
    const s = ponSudoku(e, i, d); if (s.t[i] === e.t[i] && !e.notas[i].length) return;
    g.pon(s);
    if (!s.t[i]) return suena('paso');
    // Fuera de fácil no se dice si va o no: se descubre al seguir, o al llenarlo.
    if (!fac) { suena('carta'); return salto(nodo(i), 1.4); }
    if (s.t[i] !== s.sol[i]) { suena('mal'); sacude(nodo(i), 4); return tiembla(60); }
    // Un renglón, columna o cuadro completo se celebra.
    const f = Math.floor(i / 9), c = i % 9, l = [[...Array(9)].map((_, k) => f * 9 + k), [...Array(9)].map((_, k) => k * 9 + c), [...Array(9)].map((_, k) => (Math.floor(f / 3) * 3 + Math.floor(k / 3)) * 9 + Math.floor(c / 3) * 3 + (k % 3))].filter(r => r.every(x => s.t[x] === s.sol[x]));
    suena(l.length ? 'puntos' : 'carta'); salto(nodo(i), 1.4); if (!quieto()) for (const r of l) r.forEach((x, k) => nodo(x)?.animate([{ background: '#ffd54a' }, { background: '#ffd54a00' }], { duration: 520, delay: k * 35, pseudoElement: '::before' }));
  };
  const pide = () => { const i = pistaSudoku(e); if (i < 0) return; setSel(i); suena('prende'); if (e.t[i]) return di('Ese número no va ahí.'); g.pon(ponSudoku(e, i, e.sol[i])); setTimeout(() => aro(nodo(i), '#19d3ff', 40), 30); };
  useTeclas(ev => {
    const d = FLECHAS.indexOf(ev.key), n = /^[1-9]$/.test(ev.key) ? Number(ev.key) : /^(0|Backspace|Delete)$/.test(ev.key) ? 0 : -1; if (listo || p.acabo) return;
    if (d >= 0) { const f = sel < 0 ? 4 : (Math.floor(sel / 9) + [8, 0, 1, 0][d]) % 9, c = sel < 0 ? 4 : ((sel % 9) + [0, 1, 0, 8][d]) % 9; suena('toque', { db: -4 }); setSel(f * 9 + c); }
    else if (n >= 0) pon(n); else if (ev.key === ' ') setNotas(x => !x); else return;
    ev.preventDefault();
  });
  return <>
    <div ref={caja} className="tablero sudoku" role="group" aria-label="Sudoku">{e.t.map((x, i) => <button key={i} type="button" data-suena="" data-i={i} data-fija={e.pista[i] ? '' : undefined} data-sel={i === sel || undefined} data-cerca={(sel >= 0 && vecinas(sel).includes(i)) || undefined} data-igual={(de > 0 && x === de && i !== sel) || undefined} data-mal={((fac || (lleno && p.op.nivel === 'normal')) && x > 0 && x !== e.sol[i]) || undefined} aria-label={`Renglón ${Math.floor(i / 9) + 1}, columna ${(i % 9) + 1}: ${x || 'vacía'}`} onClick={() => { suena('toque'); setSel(i === sel ? -1 : i); }}>{x || (e.notas[i].length ? <small>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => <i key={d} data-igual={d === de || undefined}>{e.notas[i].includes(d) ? d : ''}</i>)}</small> : null)}</button>)}</div>
    <Dice t={dice || (lleno && !fac ? (p.op.nivel === 'normal' ? 'Ya está lleno, pero los marcados no van.' : 'Ya está lleno, pero algo no cuadra.') : fac && e.fallas ? `${e.fallas} ${e.fallas === 1 ? 'error' : 'errores'}` : '')} />
    <div className="numeros" data-notas={notas || undefined}>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => { const faltan = 9 - e.t.filter((x, i) => x === d && (!fac || x === e.sol[i])).length; return <button key={d} type="button" data-suena="" data-d={d} disabled={fac && faltan <= 0} data-puesto={(sel >= 0 && !e.t[sel] && e.notas[sel].includes(d)) || undefined} aria-label={`${d}, faltan ${faltan}`} onClick={() => pon(d)}>{d}<small>{faltan > 0 ? faltan : ''}</small></button>; })}</div>
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || listo} alTocar={() => g.deshacer()} /><Mando icono="borrar" t="Borrar" sonido="" apagado={sel < 0 || !!e.pista[sel] || listo} alTocar={() => pon(0)} /><Mando icono="lapiz" t="Lápiz" sonido={notas ? 'apaga' : 'prende'} puesto={notas} apagado={listo} alTocar={() => setNotas(!notas)} /><Mando icono="foco" t={S.pista} sonido="" apagado={listo} alTocar={pide} /></Mandos>
  </>;
}

// ---- Buscaminas
export function JMinas(p: Juega<Minas>) {
  const g = usePartida<Minas>(p, () => nuevasMinas(p.op.nivel)), { e } = g, [dice, di] = useDice(), [marca, setMarca] = useState(false), [pista, setPista] = useState(-1);
  const golpe = useRef(0), caja = useRef<HTMLDivElement>(null), largo = useRef(0), ya = useRef(false), fin = e.truena >= 0 || limpio(e), puestas = e.v.filter(x => x === 2).length, nodo = (i: number) => caja.current?.children[i];
  useEffect(() => () => clearTimeout(largo.current), []);
  useEffect(() => {
    if (e.truena >= 0) { suena('bum'); tiembla([80, 40, 160]); bum(nodo(e.truena)); sacude(caja.current, 9); p.termina({ gano: false, t: '¡Pisaste una mina!', sub: `Te faltaban ${e.w * e.h - e.n - e.v.filter(x => x === 1).length} casillas.` }, 1700); }
    else if (limpio(e)) { suena('verde'); estalla(caja.current, undefined, 40); p.termina({ gano: true, t: '¡Campo limpio!', marca: Math.max(1, p.seg()) }, 1200); }
  }, [fin]);
  const abre = (i: number) => { golpe.current = i; const s = tocaMina(e, i); setPista(-1); if (s === e || (s.truena < 0 && s.v.every((x, k) => x === e.v[k]))) { if (e.v[i] === 1 && cuantas(e, i)) suena('paso'); return; } const n = s.v.filter((x, k) => x !== e.v[k]).length; if (s.truena < 0) suena(n > 6 ? 'saca' : 'toque'); g.pon(s, true); };
  const clava = (i: number) => { if (fin || e.v[i] === 1) return; suena(e.v[i] ? 'apaga' : 'prende'); tiembla(25); setPista(-1); g.pon(bandera(e, i), true); };
  const baja = (i: number) => { ya.current = false; clearTimeout(largo.current); if (!fin) largo.current = window.setTimeout(() => { ya.current = true; clava(i); }, 330); };
  const toca = (i: number) => { clearTimeout(largo.current); if (ya.current) { ya.current = false; return; } if (fin) return; if (marca && e.v[i] !== 1) return clava(i); if (e.v[i] === 2) { suena('error'); return sacude(nodo(i), 3); } abre(i); };
  const pide = () => { const i = pistaMinas(e); if (i < 0) return; const mal = e.v.findIndex((x, k) => x === 2 && !e.minas.includes(k)); suena('prende'); if (e.minas.length && mal >= 0) { setPista(mal); return di('Ahí no hay mina: quita esa bandera.'); } setPista(i); di('Esa es segura.'); };
  return <>
    <div ref={caja} className="minado" data-fin={fin || undefined} style={V({ '--w': e.w, '--h': e.h })} onContextMenu={ev => { ev.preventDefault(); if (lugar === 'pc') { const b = (ev.target as Element).closest<HTMLElement>('[data-i]'); if (b) clava(Number(b.dataset.i)); } }}>{e.v.map((x, i) => { const hay = e.truena >= 0 && e.minas.includes(i), n = x === 1 ? cuantas(e, i) : 0; return <button key={i} type="button" data-suena="" data-i={i} data-v={x} style={x === 1 ? V({ '--ola': Math.round(Math.hypot(i % e.w - golpe.current % e.w, Math.floor(i / e.w) - Math.floor(golpe.current / e.w)) * 34) }) : undefined} data-n={n || undefined} data-par={(Math.floor(i / e.w) + i % e.w) % 2 || undefined} data-truena={i === e.truena || undefined} data-pista={i === pista || undefined} aria-label={x === 1 ? (n ? `${n}` : 'libre') : x === 2 ? 'bandera' : 'tapada'} onPointerDown={ev => { if (!ev.button) baja(i); }} onPointerUp={() => clearTimeout(largo.current)} onPointerLeave={() => clearTimeout(largo.current)} onPointerCancel={() => clearTimeout(largo.current)} onClick={() => toca(i)}>{hay && x !== 2 ? <svg viewBox="0 0 100 100" aria-hidden="true"><path className="pincho" d="M50 12V88M12 50H88M23 23 77 77M77 23 23 77" /><circle cx="50" cy="50" r="27" /><circle className="brillo" cx="41" cy="41" r="7" /></svg> : x === 2 ? <svg className="bande" viewBox="0 0 100 100" aria-hidden="true"><path className="asta" d="M34 16V86" /><path className="tela" d="M36 16 82 34 36 54Z" />{e.truena >= 0 && !e.minas.includes(i) && <path className="tacha" d="M16 16 84 84M84 16 16 84" />}</svg> : n || null}</button>; })}</div>
    <Dice t={dice || (e.minas.length ? `Quedan ${Math.max(0, e.n - puestas)} minas sin marcar` : 'Empieza donde quieras: la primera nunca truena.')} />
    <Mandos><Mando icono="mano" t="Destapar" sonido="toque" puesto={!marca} apagado={fin} alTocar={() => setMarca(false)} /><Mando icono="bandera" t="Bandera" sonido="toque" puesto={marca} apagado={fin} alTocar={() => setMarca(true)} /><Mando icono="foco" t={S.pista} sonido="" apagado={fin} alTocar={pide} /></Mandos>
  </>;
}

// ---- 2048
const LADOS = ['arriba', 'la derecha', 'abajo', 'la izquierda'];
export function JDosmil(p: Juega<Dosmil>) {
  const g = usePartida<Dosmil>(p, () => nuevoDosmil(p.op.nivel)), { e } = g, [dice, di] = useDice(), [viva, setViva] = useState(false), [pista, setPista] = useState(-1), [piensa, setPiensa] = useState(false);
  const caja = useRef<HTMLDivElement>(null), de = useRef<{ x: number; y: number } | null>(null), fin = atorado(e), vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  useEffect(() => { if (fin) p.termina({ gano: e.lleva, t: e.lleva ? '¡Pasaste de 2048!' : 'Ya no cabe otra', sub: `Tu ficha más grande: ${Math.max(...e.f.map(x => x.v)).toLocaleString('es-MX')}.`, marca: e.puntos }, 1100); }, [fin]);
  const mueve = (d: number) => {
    if (fin || p.acabo) return;
    const s = desliza(g.va.current, d); setPista(-1);
    if (!s) { suena('paso', { db: -4 }); return sacude(caja.current, 2); }
    const gana = s.puntos - g.va.current.puntos, top = Math.max(...s.f.filter(x => x.de?.length === 2).map(x => x.v), 0);
    suena(gana ? (top >= 128 ? 'puntos' : 'fichas') : 'carta'); if (top >= 128) tiembla(20);
    if (top >= 32) { const r = caja.current!.getBoundingClientRect(), u = r.width / s.n; for (const x of s.f) if (x.de?.length === 2 && x.v >= 32) setTimeout(() => chispas(new DOMRect(r.left + (x.i % s.n) * u, r.top + Math.floor(x.i / s.n) * u, u, u), x.v >= 256 ? 12 : 6), 130); }
    if (s.lleva && !g.va.current.lleva) { suena('verde'); setTimeout(() => { estalla(caja.current, undefined, 60); grita(caja.current, '¡2048!'); }, 160); di('¡Llegaste a 2048! Sigue hasta donde aguantes.', 5000); }
    setViva(true); g.pon(s);
  };
  const baja = (ev: PointerEvent) => { de.current = { x: ev.clientX, y: ev.clientY }; (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId); };
  const arrastra = (ev: PointerEvent) => { const o = de.current; if (!o) return; const x = ev.clientX - o.x, y = ev.clientY - o.y; if (Math.max(Math.abs(x), Math.abs(y)) < 26) return; de.current = null; mueve(Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0); };
  const pide = async () => { setPiensa(true); const d = await pideJugada<number>('dosmil', e, 'dificil').catch(() => -1); if (!vivo.current) return; setPiensa(false); if (d < 0 || g.va.current !== e) return; suena('prende'); setPista(d); di(`Conviene para ${LADOS[d]}.`); };
  const en = (i: number) => ({ '--x': i % e.n, '--y': Math.floor(i / e.n) });
  useTeclas(ev => { const d = FLECHAS.indexOf(ev.key); if (d >= 0) { ev.preventDefault(); mueve(d); } });
  return <>
    <div className="dm-puntos"><div><small>Puntos</small><strong>{e.puntos.toLocaleString('es-MX')}</strong></div><div><small>Ficha más grande</small><strong>{Math.max(...e.f.map(x => x.v)).toLocaleString('es-MX')}</strong></div></div>
    <div ref={caja} className="tablero dosmil" style={V({ '--n': e.n })} data-viva={viva || undefined} onPointerDown={baja} onPointerMove={arrastra} onPointerUp={() => { de.current = null; }} onPointerCancel={() => { de.current = null; }}>
      {[...Array(e.n * e.n)].map((_, i) => <i key={`h${i}`} className={i === e.piedra ? 'dm-hoyo dm-piedra' : 'dm-hoyo'} style={V(en(i))} />)}
      {viva && e.f.flatMap(x => (x.de?.length === 2 ? x.de.map((a, k) => <span key={`v${x.id}-${k}`} className="dm-ficha se-junta" data-v={x.v / 2} style={V({ ...en(x.i), '--ax': a % e.n, '--ay': Math.floor(a / e.n) })}><b>{x.v / 2}</b></span>) : []))}
      {[...e.f].sort((a, b) => a.id - b.id).map(x => <span key={x.id} className="dm-ficha" data-v={x.v > 2048 ? 'mas' : x.v} data-junta={x.de?.length === 2 || undefined} data-nueva={x.nueva || undefined} style={V(en(x.i))}><b data-l={`${x.v}`.length}>{x.v}</b></span>)}
      {pista >= 0 && <svg className="dm-pista" viewBox="0 0 100 100" aria-hidden="true" style={{ rotate: `${pista * 90}deg` }}><path d="M50 82V22M26 44 50 20 74 44" /></svg>}
    </div>
    <Dice t={piensa ? 'Pensando…' : dice} />
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || fin} alTocar={() => { setViva(false); setPista(-1); g.deshacer(); }} /><Mando icono="foco" t={S.pista} sonido="" apagado={fin || piensa} alTocar={pide} /></Mandos>
  </>;
}

// ---- Quince
export function JQuince(p: Juega<Quince>) {
  const g = usePartida<Quince>(p, () => nuevoQuince({ facil: 3, normal: 4, dificil: 5 }[p.op.nivel] ?? 4)), { e } = g, listo = listoQuince(e), caja = useRef<HTMLDivElement>(null);
  useEffect(() => { if (listo) { suena('verde'); estalla(caja.current, undefined, 40); p.termina({ gano: true, t: '¡Todo en orden!', marca: e.movs }, 1100); } }, [listo]);
  const toca = (i: number, n: Element) => { const s = empuja(e, i); if (!s) { suena('error'); return sacude(n.firstElementChild, 4); } suena('ficha'); if (s.t.every((x, k) => !x || x === e.t[k] || x === k + 1)) tiembla(12); g.pon(s); };
  // La flecha dice para dónde se recorre la ficha que está junto al hueco.
  useTeclas(ev => { const d = FLECHAS.indexOf(ev.key), h = e.t.indexOf(0), f = Math.floor(h / e.n), c = h % e.n; if (d < 0 || listo) return; ev.preventDefault(); const [y, x] = [[f + 1, c], [f, c - 1], [f - 1, c], [f, c + 1]][d]; if (y < 0 || x < 0 || y >= e.n || x >= e.n) return suena('paso'); const s = empuja(e, y * e.n + x); if (s) { suena('ficha'); g.pon(s); } });
  return <>
    <div ref={caja} className="tablero quince" style={V({ '--n': e.n })} data-listo={listo || undefined}>{e.t.map((x, i) => ({ x, i })).filter(q => q.x).sort((a, b) => a.x - b.x).map(({ x, i }) => <button key={x} type="button" data-suena="" data-x={x} data-fila={Math.floor((x - 1) / e.n)} data-bien={((conAyuda(p) || listo) && x === i + 1) || undefined} style={V({ '--x': i % e.n, '--y': Math.floor(i / e.n) })} disabled={listo} onClick={ev => toca(i, ev.currentTarget)}><span>{x}</span></button>)}</div>
    <Dice t={`${e.movs} ${e.movs === 1 ? 'movimiento' : 'movimientos'}${conAyuda(p) ? ` · ${e.t.filter((x, i) => x && x === i + 1).length} en su lugar` : ''}`} />
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || listo} alTocar={() => g.deshacer()} /><Mando icono="cambiar" t="Desde cero" sonido="baraja" apagado={!g.puede || listo} alTocar={() => { while (g.deshacer()); }} /></Mandos>
  </>;
}

// ---- Torres de Hanói
export function JHanoi(p: Juega<Hanoi>) {
  const g = usePartida<Hanoi>(p, () => nuevoHanoi({ facil: 3, normal: 5, dificil: 7 }[p.op.nivel] ?? 5)), { e } = g, n = e.p.flat().length, listo = listoHanoi(e), min = 2 ** n - 1, caja = useRef<HTMLDivElement>(null), [sel, setSel] = useState(-1), [pista, setPista] = useState<[number, number] | null>(null), [dice, di] = useDice();
  useEffect(() => { setSel(-1); setPista(null); }, [e]);
  useEffect(() => { if (listo) { suena('verde'); estalla(caja.current?.children[2], undefined, 40); p.termina({ gano: true, t: e.movs === min ? '¡Perfecto!' : '¡Torre completa!', sub: e.movs === min ? 'No se puede en menos.' : `Lo menos que se puede son ${min}.`, perfecto: e.movs === min, marca: e.movs }, 1100); } }, [listo]);
  const toca = (i: number) => {
    if (listo) return;
    if (sel < 0) { if (!e.p[i].length) return suena('paso'); suena('escoge'); return setSel(i); }
    if (sel === i) { suena('paso'); return setSel(-1); }
    const s = pasaDisco(e, sel, i); if (!s) { suena('error'); di('Uno grande no va encima de uno chico.'); return sacude(caja.current?.children[i], 5); }
    suena('ficha'); tiembla(15); g.pon(s);
  };
  const alto = Math.min(13, 72 / n);
  return <>
    <div ref={caja} className="hanoi" style={V({ '--alto': `${alto}%` })}>{e.p.map((l, i) => <button key={i} type="button" data-suena="" data-i={i} data-sel={sel === i || undefined} data-pista={pista ? (pista[0] === i ? 'de' : pista[1] === i ? 'a' : undefined) : undefined} aria-label={`Poste ${i + 1}: ${l.length} ${l.length === 1 ? 'disco' : 'discos'}`} onClick={() => toca(i)} />)}
      <div className="ha-base">{[0, 1, 2].map(i => <i key={i} style={V({ '--i': i })} />)}</div>
      {e.p.flatMap((l, i) => l.map((d, k) => ({ d, i, k, sube: sel === i && k === l.length - 1 }))).sort((a, b) => a.d - b.d).map(({ d, i, k, sube }) => <span key={d} className="ha-disco" data-d={d} data-sube={sube || undefined} style={V({ '--i': i, '--k': k, '--w': `${11 + (d / n) * 19}%` })}>{d}</span>)}
    </div>
    <Dice t={dice || `${e.movs} ${e.movs === 1 ? 'movimiento' : 'movimientos'} · lo menos son ${min}`} />
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || listo} alTocar={() => g.deshacer()} /><Mando icono="foco" t={S.pista} sonido="" apagado={listo} alTocar={() => { suena('prende'); setSel(-1); setPista(pistaHanoi(e)); }} /></Mandos>
  </>;
}

// ---- Brinca y quita
const claveSenku = (e: Senku) => CRUZ.map(i => (e.t[i] ? 1 : 0)).join('');
export function JSenku(p: Juega<Senku>) {
  const g = usePartida<Senku>(p, () => nuevoSenku(p.op.nivel)), { e } = g, [sel, setSel] = useState(-1), [pista, setPista] = useState<Salto | null>(null), [dice, di] = useDice(), ruta = useRuta<Senku, Salto>('senku', claveSenku, brinca), caja = useRef<HTMLDivElement>(null);
  const todos = saltos(e), mios = sel < 0 ? [] : todos.filter(s => s.de === sel), q = quedanSenku(e), fin = !todos.length, num = useRef<Map<number, number>>(new Map());
  // Cada ficha conserva su número para que se vea brincar.
  if (!num.current.size || q !== num.current.size || [...num.current.keys()].some(i => !e.t[i])) { const libres = CRUZ.filter(i => e.t[i] && !num.current.has(i)), sobran = [...num.current].filter(([i]) => !e.t[i]), usados = new Set([...num.current].filter(([i]) => e.t[i]).map(([, k]) => k)), m = new Map([...num.current].filter(([i]) => e.t[i])); for (const i of libres) { const s = sobran.find(([a]) => Math.abs(a - i) === 2 || Math.abs(a - i) === 14); let k = s && !usados.has(s[1]) ? s[1] : 0; while (!k || usados.has(k)) k++; usados.add(k); m.set(i, k); } num.current = m; }
  useEffect(() => { setSel(-1); setPista(null); }, [e]);
  useEffect(() => { if (fin) { const c = q === 1 && e.t[24]; if (q === 1) { suena('verde'); estalla(caja.current, undefined, 50); } p.termina({ gano: q === 1, t: c ? '¡Perfecto!' : q === 1 ? '¡Quedó una sola!' : `Quedaron ${q}`, sub: c ? 'Una sola y justo en el centro.' : q === 1 ? undefined : q < 4 ? 'Estuvo cerca.' : 'Ya no hay a cuál brincar.', perfecto: !!c, marca: q }, 1000); } }, [fin]);
  const salta = (s: Salto) => { suena('ficha'); tiembla(12); const n = caja.current?.querySelector(`[data-i="${s.quita}"]`); setTimeout(() => chispas(n, 5), 120); g.pon(brinca(e, s)); };
  const toca = (i: number) => {
    if (fin) return;
    const s = mios.find(x => x.a === i); if (s) return salta(s);
    if (!e.t[i]) { const l = todos.filter(x => x.a === i); if (conAyuda(p) && sel < 0 && l.length === 1) return salta(l[0]); suena('paso'); return setSel(-1); }
    if (i === sel) { suena('paso'); return setSel(-1); }
    if (!todos.some(x => x.de === i)) { suena('error'); return sacude(caja.current?.querySelector(`.sk-ficha[data-en="${i}"] i`), 4); }
    suena('escoge'); setSel(i);
  };
  const pide = async () => { const s = await ruta.pide(e); if (g.va.current !== e) return; if (!s) return di('No encontré cómo acabar desde aquí. Deshaz unos pasos.', 4000); suena('prende'); setSel(-1); setPista(s); };
  return <>
    <div ref={caja} className="tablero senku">{CRUZ.map(i => <button key={i} type="button" data-suena="" data-i={i} data-va={mios.some(s => s.a === i) || pista?.a === i || undefined} data-pista={pista?.a === i || undefined} aria-label={e.t[i] ? 'ficha' : 'hoyo'} style={V({ '--x': i % 7, '--y': Math.floor(i / 7) })} onClick={() => toca(i)} />)}
      {[...num.current].sort((a, b) => a[1] - b[1]).map(([i, k]) => <span key={k} className="sk-ficha" data-en={i} data-sel={i === sel || undefined} data-pista={pista?.de === i || undefined} style={V({ '--x': i % 7, '--y': Math.floor(i / 7) })}><i /></span>)}</div>
    <Dice t={ruta.busca ? 'Buscando cómo…' : dice || `Quedan ${q}`} />
    <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || fin} alTocar={() => g.deshacer()} /><Mando icono="foco" t={S.pista} sonido="" apagado={fin || ruta.busca} alTocar={pide} /></Mandos>
  </>;
}
