import { Dado } from '../piezas/Dado';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { aro, brinca, bum, chispas, llega, quieto, sacude, type Lugar } from '../efectos';
import { suena } from '../sonidos';
import { Mando, Mandos } from '../pantallas/Marco';
import { usePartida, type Juega } from '../partida';
import { pideJugada, useIa, useLuego } from '../piensa';
import { conAyuda } from '../ayuda';
import { DibujoBarco } from '../dibujos/barcos';
import { BARRA, FUERA, aplicaBackgammon, finBackgammon, jugadasBackgammon, leFaltan, nuevoBackgammon, pasaBackgammon, tiraDados, type Backgammon } from '../reglas/backgammon';
import { FICHAS, ganoDomino, jugadasDomino, nuevoDomino, otraMano, ponDomino, puntas, robaOPasa, suma, type Domino, type JugadaDomino } from '../reglas/domino';
import { MANCALA, siembra, type Mancala } from '../reglas/mancala';
import { FLOTA, acabado, acomodo, cabe, dispara, hundido, leAtina, nuevaNaval, pone, type Mar, type Naval } from '../reglas/naval';
import { TIMBIRICHE, rayasDe, type Timbiriche } from '../reglas/timbiriche';
import { S } from '../textos';
import { azar, type Jugada } from '../tipos';
import { useArrastre } from './arrastra';
import { Bando, Dice, Tablero, useContra, useDice, type Ficha } from './Tablero';

type P<E> = Juega<{ e: E; yo: number; ult: Jugada | null }>;

// ---- Timbiriche
export function JTimbiriche(p: P<Timbiriche>) {
  const c = useContra(p, TIMBIRICHE, { alJugar: (e, _, s) => suena(s.turno === e.turno ? 'puntos' : 'toque'), como: (e, f) => { const a = e.c.filter(x => x === 0).length, b = e.c.length - a; void f; return `${Math.max(a, b)} cuadros a ${Math.min(a, b)}.`; } });
  const { e, d, yo } = c, n = e.n, paso = 88 / n, en = (k: number) => 6 + k * paso, H = n * (n + 1);
  const rayas = useMemo(() => Array.from({ length: 2 * H }, (_, i) => { const k = i - H; return i < H ? [en(i % n), en(Math.floor(i / n)), en((i % n) + 1), en(Math.floor(i / n))] : [en(k % (n + 1)), en(Math.floor(k / (n + 1))), en(k % (n + 1)), en(Math.floor(k / (n + 1)) + 1)]; }), [n]);
  const medios = useMemo(() => rayas.map(([a, b, x, y]) => [(a + x) / 2, (b + y) / 2] as [number, number]), [rayas]), lleva = (j: number) => e.c.filter(x => x === j).length;
  return <>
    <Bando d={d(1 - yo)} nombre={c.quien(1 - yo)} toca={!c.fin && e.turno === 1 - yo} piensa={!c.fin && !c.mia} n={lleva(1 - yo)} />
    <Tablero clase="timbiriche" puntos={medios} tam={paso * 0.72} fichas={NADIE} tocables={c.mia ? c.jugadas.map(m => m.a) : []} toca={i => c.juega({ a: i })} nombre={i => `raya ${i < H ? 'acostada' : 'parada'} ${(i % H) + 1}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {e.c.map((x, k) => (x < 0 ? null : <g key={`c${k}`} data-d={d(x)} className="tb-cuadro"><rect x={en(k % n)} y={en(Math.floor(k / n))} width={paso} height={paso} /></g>))}
        {rayas.map(([a, b, x, y], i) => <line key={i} x1={a + (x > a ? 3.4 : 0)} y1={b + (y > b ? 3.4 : 0)} x2={x - (x > a ? 3.4 : 0)} y2={y - (y > b ? 3.4 : 0)} className="tb-raya" pathLength="1" data-d={e.l[i] < 0 ? undefined : d(e.l[i])} data-ult={e.ult === i || undefined} data-pista={c.pista?.a === i || undefined} />)}
        {Array.from({ length: (n + 1) ** 2 }, (_, i) => <circle key={`p${i}`} cx={en(i % (n + 1))} cy={en(Math.floor(i / (n + 1)))} r="1.9" />)}
      </svg>
    </Tablero>
    <Bando d={d(yo)} nombre={c.quien(yo)} toca={!c.fin && e.turno === yo} yo n={lleva(yo)} />
    <Dice t={c.mia && e.l.some(x => x >= 0) && e.turno === (e.l[e.ult] ?? -1) ? 'Cerraste cuadro: vuelves a tirar.' : ''} />
    {c.mandos}
  </>;
}
const NADIE: Ficha[] = [];
void rayasDe;

// ---- Mancala
const granos = (n: number) => Array.from({ length: Math.min(n, 12) }, (_, i) => { const r = n < 2 ? 0 : i < 5 ? 22 : 36, a = i * 2.4 + (i > 4 ? 0.5 : 0); return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
const Semillas = ({ n }: { n: number }) => <svg viewBox="0 0 100 100" aria-hidden="true">{granos(n).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="16" data-g={i % 4} />)}</svg>;
export function JMancala(p: P<Mancala>) {
  const ruta = useRef<number[]>([]), [dice, di] = useDice();
  const c = useContra(p, MANCALA, {
    pausa: 760 + ruta.current.length * 150, alJugar: (e, m, s) => { ruta.current = siembra(e.t, m.a, e.turno); const u = ruta.current.length * 150; if (s.otra) setTimeout(() => { suena('bien'); di(e.turno === c.yo ? 'Cayó en tu casa: tiras otra vez.' : 'Cayó en su casa: tira otra vez.'); }, u); else if (s.come.length) setTimeout(() => { suena('saca'); di(e.turno === c.yo ? '¡Te las llevas!' : 'Se llevó tus semillas.'); }, u); },
    como: e => `${Math.max(e.t[6], e.t[13])} semillas a ${Math.min(e.t[6], e.t[13])}.`,
  });
  const { e, yo } = c, [ve, setVe] = useState(e.t), previa = useRef(e.t), [cae, setCae] = useState(-1);
  useEffect(() => {
    const t0 = previa.current; previa.current = e.t;
    if (t0 === e.t) return;
    if (!c.ult || quieto() || e.t.reduce((a, x) => a + x, 0) !== 48 || t0[c.ult.a] === 0 || ruta.current.length !== t0[c.ult.a]) { setVe(e.t); setCae(-1); return; }
    const t = [...t0], l = ruta.current, relojes: number[] = []; t[c.ult.a] = 0; setVe([...t]);
    l.forEach((i, k) => relojes.push(window.setTimeout(() => { t[i]++; setVe([...t]); setCae(i); suena('ficha', { db: -6 }); }, (k + 1) * 150)));
    relojes.push(window.setTimeout(() => { setVe(e.t); setCae(-1); }, (l.length + 1) * 150 + 120));
    return () => relojes.forEach(clearTimeout);
  }, [e.t]);
  const quieta = ve === e.t, mios = yo * 7, suyos = (1 - yo) * 7;
  const hoyo = (i: number) => { const se = c.mia && quieta && c.jugadas.some(m => m.a === i); return <button key={i} type="button" className="mc-hoyo" data-i={i} data-suena="lanza" data-cae={cae === i || undefined} data-pista={c.pista?.a === i || undefined} disabled={!se} aria-label={`hoyo con ${ve[i]}`} onClick={() => c.juega({ a: i })}><Semillas n={ve[i]} /><b>{ve[i]}</b></button>; };
  return <>
    <Bando d={c.d(1 - yo)} nombre={c.quien(1 - yo)} toca={!c.fin && e.turno === 1 - yo} piensa={!c.fin && !c.mia} n={ve[suyos + 6]} />
    <div className="mancala-mesa">
      <div className="mc-casa" data-d="1" data-cae={cae === suyos + 6 || undefined}><Semillas n={ve[suyos + 6]} /><b>{ve[suyos + 6]}</b></div>
      <div className="mc-filas"><div>{[5, 4, 3, 2, 1, 0].map(k => hoyo(suyos + k))}</div><div>{[0, 1, 2, 3, 4, 5].map(k => hoyo(mios + k))}</div></div>
      <div className="mc-casa" data-d="0" data-cae={cae === mios + 6 || undefined}><Semillas n={ve[mios + 6]} /><b>{ve[mios + 6]}</b></div>
    </div>
    <Bando d={c.d(yo)} nombre={c.quien(yo)} toca={!c.fin && e.turno === yo} yo n={ve[mios + 6]} />
    <Dice t={dice || (c.mia && quieta ? ('Escoge uno de tus hoyos, los de abajo.') : '')} />
    {c.mandos}
  </>;
}

// ---- Batalla naval
const NOMBRE_BARCO = ['Portaaviones', 'Acorazado', 'Crucero', 'Submarino', 'Lancha'];
const lugar = (b: number[]): CSSProperties => { const parado = b[1] - b[0] === 10; return { left: `${(b[0] % 10) * 10}%`, top: `${Math.floor(b[0] / 10) * 10}%`, width: `${parado ? 10 : b.length * 10}%`, height: `${parado ? b.length * 10 : 10}%` }; };
const Barco = ({ b, k, hundida, clase = '' }: { b: number[]; /** Cuál de la flota es. */ k: number; hundida?: boolean; clase?: string }) => <span className={`barco ${clase}`} data-hundido={hundida || undefined} style={lugar(b)}><DibujoBarco k={k} parado={b[1] - b[0] === 10} espuma={!hundida} /></span>;
const Tiros = ({ m, ult }: { m: Mar; ult?: number }) => <>{m.tiros.map(t => <i key={t} className="tiro" data-pego={leAtina(m, t) || undefined} data-ult={t === ult || undefined} style={{ left: `${(t % 10) * 10}%`, top: `${Math.floor(t / 10) * 10}%` }} />)}</>;
export function JNaval(p: Juega<Naval>) {
  const g = usePartida<Naval>(p, () => nuevaNaval()), { e } = g, mar = useRef<HTMLDivElement>(null), chico = useRef<HTMLDivElement>(null), [dice, di] = useDice();
  const jala = useRef<{ k: number; x: number; y: number; en: number; b: number[] } | null>(null), [va, setVa] = useState<{ k: number; b: number[]; bien: boolean } | null>(null);
  const acaba = e.fase === 'juega' && (acabado(e.mares[1]) ? 0 : acabado(e.mares[0]) ? 1 : null);
  const tira = (c: number) => {
    const s = dispara(e, c), k = 1 - e.turno, m = s.mares[k], b = m.barcos.find(x => x.includes(c)), caja = (k ? mar : chico).current;
    const en: Lugar = caja && (() => { const r = caja.getBoundingClientRect(), u = r.width / 10; return new DOMRect(r.left + (c % 10) * u, r.top + Math.floor(c / 10) * u, u, u); })();
    suena(b ? (hundido(m, b) ? 'bum' : 'verde') : 'paso');
    if (b && hundido(m, b)) { if (k) bum(en); di(k ? `¡Hundiste su ${NOMBRE_BARCO[m.barcos.indexOf(b)].toLowerCase()}!` : `Te hundió el ${NOMBRE_BARCO[m.barcos.indexOf(b)].toLowerCase()}.`); } else if (b) { chispas(en, 9); di(k ? '¡Le pegaste! Tira otra vez.' : 'Te pegó.'); } else { aro(en, '#9fe0ff', 26); if (k) di('Agua.'); }
    g.pon(s, true);
  };
  useIa<number>(e.fase === 'juega' && acaba === null && e.turno === 1, 'naval', e.mares[0], p.op.nivel, tira, 950);
  useEffect(() => { if (acaba === 0) p.termina({ gano: true, t: S.ganaste, sub: `Con ${e.mares[1].tiros.length} tiros.` }, 1500); if (acaba === 1) p.termina({ gano: false, t: S.perdiste, sub: 'Te hundió los cinco barcos.' }, 1500); }, [acaba]);
  const pon = (k: number, b: number[]) => g.pon({ ...e, mares: [{ ...e.mares[0], barcos: e.mares[0].barcos.map((x, i) => (i === k ? b : x)) }, e.mares[1]] }, true);
  const gira = (k: number) => {
    const b = e.mares[0].barcos[k], parado = b[1] - b[0] === 10, n = b.length, f = Math.floor(b[0] / 10), c = b[0] % 10;
    // Si girado no cabe ahí mismo, se recorre al lugar libre más cercano.
    const l = Array.from({ length: 100 }, (_, i) => i).map(i => ({ b: pone(i, n, !parado), d: Math.abs(Math.floor(i / 10) - f) + Math.abs((i % 10) - c) })).filter(x => cabe(e.mares[0].barcos, k, x.b)).sort((a, z) => a.d - z.d)[0];
    if (l) { suena('voltea'); pon(k, l.b!); } else sacude(mar.current);
  };
  const celda = (ev: PointerEvent) => { const r = mar.current!.getBoundingClientRect(), u = r.width / 10; return [Math.floor((ev.clientX - r.left) / u), Math.floor((ev.clientY - r.top) / u)]; };
  const baja = (ev: PointerEvent, k: number) => { ev.preventDefault(); ev.currentTarget.setPointerCapture(ev.pointerId); const [c, f] = celda(ev), b = e.mares[0].barcos[k]; jala.current = { k, x: ev.clientX, y: ev.clientY, en: b[1] - b[0] === 10 ? f - Math.floor(b[0] / 10) : c - (b[0] % 10), b }; };
  const mueve = (ev: PointerEvent) => {
    const j = jala.current; if (!j || (!va && Math.hypot(ev.clientX - j.x, ev.clientY - j.y) < 9)) return;
    const [c, f] = celda(ev), parado = j.b[1] - j.b[0] === 10, n = j.b.length, cc = Math.max(0, Math.min(parado ? 9 : 10 - n, c - (parado ? 0 : j.en))), ff = Math.max(0, Math.min(parado ? 10 - n : 9, f - (parado ? j.en : 0))), b = pone(ff * 10 + cc, n, parado)!;
    setVa({ k: j.k, b, bien: cabe(e.mares[0].barcos, j.k, b) });
  };
  const sube = () => { const j = jala.current; jala.current = null; if (!j) return; if (va) { if (va.bien) { suena('ficha'); pon(va.k, va.b); } else { suena('error'); } setVa(null); } else gira(j.k); };
  if (e.fase === 'acomoda') return <>
    <p className="solo-dice">Escoge un barco para girarlo o arrástralo.</p>
    <div ref={mar} className="mar acomoda">{e.mares[0].barcos.map((b, k) => <button key={k} type="button" className="barco-mueve" data-suena="" aria-label={`${NOMBRE_BARCO[k]}, girar`} style={lugar(va?.k === k ? va.b : b)} data-mal={(va?.k === k && !va.bien) || undefined} data-va={va?.k === k || undefined} onPointerDown={ev => baja(ev, k)} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={() => { jala.current = null; setVa(null); }} onClick={ev => ev.detail === 0 && gira(k)}><Barco k={k} b={va?.k === k ? va.b : b} clase="dentro" /></button>)}</div>
    <div className="opciones"><button type="button" className="boton oscuro" data-suena="baraja" onClick={() => g.pon({ ...e, mares: [{ barcos: acomodo(), tiros: [] }, e.mares[1]] }, true)}>Al azar</button><button type="button" className="boton amarillo" onClick={() => g.pon({ ...e, fase: 'juega' }, true)}>¡A la guerra!</button></div>
  </>;
  const mia = e.turno === 0 && acaba === null, quedan = (m: Mar) => m.barcos.map((b, k) => <span key={k} className="flota" data-n={FLOTA[k]} data-hundido={hundido(m, b) || undefined} aria-label={`${NOMBRE_BARCO[k]}${hundido(m, b) ? ' hundido' : ''}`}>{b.map(x => <i key={x} />)}</span>);
  const ultIa = e.mares[0].tiros.at(-1);
  return <div className="naval">
    <section className="na-lado">
    <Bando d={1} nombre={S.ia} toca={acaba === null && !mia} piensa={acaba === null && !mia}><span className="flotas">{quedan(e.mares[1])}</span></Bando>
    <div ref={mar} className="mar" data-mia={mia || undefined} onClick={ev => { if (!mia || ev.detail === 0) return; const r = mar.current!.getBoundingClientRect(), c = Math.min(99, Math.floor(((ev.clientY - r.top) / r.height) * 10) * 10 + Math.min(9, Math.floor(((ev.clientX - r.left) / r.width) * 10))); if (c >= 0 && !e.mares[1].tiros.includes(c)) tira(c); }}>
      {e.mares[1].barcos.map((b, k) => (hundido(e.mares[1], b) || acaba === 1 ? <Barco key={k} k={k} b={b} hundida={hundido(e.mares[1], b)} /> : null))}<Tiros m={e.mares[1]} ult={e.mares[1].tiros.at(-1)} />
      {mia && Array.from({ length: 100 }, (_, c) => (e.mares[1].tiros.includes(c) ? null : <button key={c} type="button" className="mar-celda" data-c={c} data-suena="" aria-label={`${'ABCDEFGHIJ'[c % 10]}${Math.floor(c / 10) + 1}`} onClick={ev => ev.detail === 0 && tira(c)} style={{ left: `${(c % 10) * 10}%`, top: `${Math.floor(c / 10) * 10}%` }} />))}
    </div>
    </section>
    <Dice t={dice || (mia ? 'Te toca: escoge una casilla.' : acaba === null ? 'La IA está apuntando…' : '')} />
    <section className="na-lado mi-mar"><div ref={chico} className="mar chico" data-peligro={(acaba === null && !mia) || undefined}>{e.mares[0].barcos.map((b, k) => <Barco key={k} k={k} b={b} hundida={hundido(e.mares[0], b)} />)}{ultIa !== undefined && <span key={`u${e.mares[0].tiros.length}`} aria-hidden="true"><i className="mar-fila" style={{ top: `${Math.floor(ultIa / 10) * 10}%` }} /><i className="mar-col" style={{ left: `${(ultIa % 10) * 10}%` }} /></span>}<Tiros m={e.mares[0]} ult={e.mares[0].tiros.at(-1)} /></div><div className="mi-flota"><b>Tu flota</b><span className="flotas">{e.mares[0].barcos.map((b, k) => <span key={k} className="flota" data-hundido={hundido(e.mares[0], b) || undefined} role="img" aria-label={`${NOMBRE_BARCO[k]}${hundido(e.mares[0], b) ? ' hundido' : ''}`} style={{ width: `${FLOTA[k] * 20}%` }}><DibujoBarco k={k} /></span>)}</span></div></section>
  </div>;
}

// ---- Backgammon
const ANCHO = 7.15, BARRA_A = 5.2, ALTO_BG = 92, TF = 6.9;
const colX = (k: number) => (k < 6 ? k * ANCHO : k * ANCHO + BARRA_A) + ANCHO / 2;
/** Dónde va la ficha número `n` de un lugar. Lugares: 0 a 23 los picos, 24 y 25 la barra de cada quien, 26 y 27 lo que ya salió. Más de cinco se enciman en otra capa. */
const sitio = (l: number, n: number): [number, number] => {
  if (l >= 26) { const k = l - 26; return [95.6, k ? 3.6 + n * 2.55 : ALTO_BG - 3.6 - n * 2.55]; }
  const capa = Math.floor(n / 5), y = 3.9 + (n % 5) * TF + capa * 3.2;
  if (l >= 24) { const k = l - 24; return [6 * ANCHO + BARRA_A / 2, k ? ALTO_BG / 2 + 7 + n * 5 : ALTO_BG / 2 - 7 - n * 5]; }
  return l < 12 ? [colX(11 - l), ALTO_BG - y] : [colX(l - 12), y];
};
const SITIOS = Array.from({ length: 28 * 15 }, (_, i) => sitio(Math.floor(i / 15), i % 15));
export function JBackgammon(p: Juega<Backgammon>) {
  const g = usePartida<Backgammon>(p, () => ({ ...nuevoBackgammon(), turno: azar(2) })), { e } = g, [dice, di] = useDice();
  const fin = useMemo(() => finBackgammon(e), [e]), mia = !fin && e.turno === 0, jugadas = useMemo(() => (fin ? [] : jugadasBackgammon(e)), [e]);
  const [sel, setSel] = useState<number | null>(null), [cola, setCola] = useState<Jugada[]>([]), [pista, setPista] = useState<Jugada | null>(null), [vez, setVez] = useState(0);
  useEffect(() => { setSel(null); setPista(null); }, [e]);
  const tirar = () => { suena('fichas'); setVez(v => v + 1); g.pon(tiraDados(e), true); };
  const mueve = (m: Jugada) => { const s = aplicaBackgammon(e, m), come = s.barra[1 - e.turno] > e.barra[1 - e.turno]; suena(come ? 'saca' : m.a === FUERA ? 'moneda' : 'ficha'); if (come) di(mia ? '¡A la barra!' : 'Te mandó una a la barra.'); g.pon(s); };
  // La IA tira, piensa todo su turno y lo va moviendo de ficha en ficha.
  useLuego(!mia && !fin && !e.tiro.length, 750, tirar, e);
  useIa<Jugada[]>(!mia && !fin && e.dados.length > 0 && !cola.length && jugadas.length > 0, 'backgammon', e, p.op.nivel, setCola, 800);
  useLuego(!mia && !fin && cola.length > 0, 560, () => { const [m, ...r] = cola; setCola(r); mueve(m); }, cola);
  useEffect(() => { if (mia) setCola([]); }, [mia]);
  const nada = !fin && e.tiro.length > 0 && e.dados.length > 0 && !jugadas.length;
  useLuego(nada, 1500, () => { suena('paso'); g.pon(pasaBackgammon(e), true); }, e);
  useEffect(() => { if (fin) p.termina({ gano: fin.gana === 0, t: fin.gana === 0 ? S.ganaste : S.perdiste, sub: fin.doble ? 'Gana doble: el otro no alcanzó a sacar ninguna.' : `Al otro le faltó sacar ${15 - e.fuera[1 - fin.gana!]}.` }, 1200); }, [fin]);
  const fichas = useMemo<Ficha[]>(() => { const l: Ficha[] = [], mete = (lu: number, n: number, d: number) => { for (let k = 0; k < n; k++) l.push({ i: lu * 15 + k, t: `${d}`, d, nodo: <span className="disco liso" data-fuera={lu > 25 || undefined} /> }); }; e.t.forEach((x, i) => x && mete(i, Math.abs(x), x > 0 ? 0 : 1)); [0, 1].forEach(j => { mete(24 + j, e.barra[j], j); mete(26 + j, e.fuera[j], j); }); return l; }, [e]);
  const t = e.turno, lugarDe = (m: number) => (m === BARRA ? 24 + t : m), lugarA = (m: number) => (m === FUERA ? 26 + t : m), cuantas = (l: number) => (l < 24 ? Math.abs(e.t[l]) : l < 26 ? e.barra[l - 24] : e.fuera[l - 26]);
  const arriba = (l: number) => l * 15 + Math.max(0, cuantas(l) - 1), de = [...new Set(jugadas.map(m => lugarDe(m.de!)))], van = sel === null ? [] : jugadas.filter(m => lugarDe(m.de!) === sel), a = [...new Set(van.map(m => lugarA(m.a)))];
  const toca = (i: number) => {
    const l = Math.floor(i / 15), m = van.filter(x => lugarA(x.a) === l).sort((x, y) => x.dado! - y.dado!)[0];
    if (m) return mueve(m);
    if (de.includes(l)) { suena('escoge'); setSel(l === sel ? null : l); }
  };
  const libres = a.map(l => l * 15 + Math.min(14, l < 24 && e.t[l] * (t ? -1 : 1) < 0 ? 0 : cuantas(l))), tocables = mia ? [...new Set([...libres, ...de.map(arriba)])] : [];
  const cual = (x: number, y: number) => {
    const l = x > 91 ? (y > ALTO_BG / 2 ? 26 : 27) : Math.abs(x - 6 * ANCHO - BARRA_A / 2) < BARRA_A / 2 ? 24 + t : (k => (y > ALTO_BG / 2 ? 11 - k : 12 + k))(Math.max(0, Math.min(11, Math.floor((x > 6 * ANCHO ? x - BARRA_A : x) / ANCHO))));
    return libres.find(i => Math.floor(i / 15) === l) ?? arriba(l);
  };
  const lado = (j: number) => <Bando d={j} nombre={j ? S.ia : S.tu} toca={!fin && e.turno === j} piensa={!fin && !mia && e.turno === j} yo={!j} n={`${leFaltan(e, j)}`}><small>le faltan</small></Bando>;
  const pide = () => void pideJugada<Jugada[]>('backgammon', e, 'dificil').then(l => { if (g.va.current === e && l[0]) { setPista(l[0]); setSel(lugarDe(l[0].de!)); } });
  const usados = e.tiro.length ? (e.tiro[0] === e.tiro[1] ? [e.dados.length < 2, e.dados.length < 1] : e.tiro.map(d => !e.dados.includes(d))) : [];
  return <>
    {lado(1)}
    <Tablero clase="backgammon" puntos={SITIOS} alto={ALTO_BG} tam={TF} fichas={fichas} tocables={tocables} destinos={libres} toca={toca} cual={cual} nada={i => { setSel(null); if (mia && e.tiro.length && i !== null && !conAyuda(p)) di(e.barra[t] ? 'Primero mete la que está en la barra.' : 'Esa no se puede mover con esos dados.'); }} nombre={i => { const l = Math.floor(i / 15); return l > 25 ? 'sacar' : l > 23 ? 'barra' : `pico ${l + 1}`; }}
      señas={[...(sel === null ? (mia && conAyuda(p) ? de.map(l => ({ i: arriba(l), c: 'elegida' as const })) : []) : [{ i: arriba(sel), c: 'elegida' as const }]), ...libres.map(i => ({ i, c: 'destino' as const })), ...(pista ? [{ i: libres.find(i => Math.floor(i / 15) === lugarA(pista.a)) ?? arriba(lugarA(pista.a)), c: 'pista' as const }] : [])]}
      encima={<div className="dados" data-d={t} data-lado={t ? 'izq' : 'der'}>{e.tiro.map((d, i) => <Dado key={`${vez}-${i}`} n={d} rueda={vez} gastado={usados[i]} />)}{e.tiro.length > 0 && e.tiro[0] === e.tiro[1] && <b>×{e.dados.length}</b>}</div>}>
      <svg viewBox={`0 0 100 ${ALTO_BG}`} aria-hidden="true"><rect x={6 * ANCHO} y="0" width={BARRA_A} height={ALTO_BG} className="bg-barra" /><rect x="91.2" y="0" width="8.8" height={ALTO_BG} className="bg-barra" />{Array.from({ length: 24 }, (_, i) => { const x = sitio(i, 0)[0], b = i < 12, w = ANCHO / 2 - 0.2; return <path key={i} d={b ? `M${x - w} ${ALTO_BG} L${x} ${ALTO_BG - 37} L${x + w} ${ALTO_BG} Z` : `M${x - w} 0 L${x} 37 L${x + w} 0 Z`} className={i % 2 ? 'bg-pico claro' : 'bg-pico'} />; })}</svg>
    </Tablero>
    {lado(0)}
    <Dice t={nada ? (mia ? 'No hay a dónde mover: pierdes el turno.' : 'La IA no puede mover.') : dice || (mia && e.tiro.length ? (e.barra[t] && conAyuda(p) ? 'Primero mete la que está en la barra.' : '') : '')} />
    {mia && !e.tiro.length ? <div className="mandos-solo"><button type="button" className="boton amarillo" data-listo data-suena="" onClick={tirar}>Tirar los dados</button></div>
      : <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || !mia} alTocar={() => { g.deshacer(); }} /><Mando icono="foco" t={S.pista} apagado={!mia || nada} alTocar={pide} /></Mandos>}
  </>;
}

// ---- Dominó
const PIPS: [number, number][][] = [[], [[50, 50]], [[26, 26], [74, 74]], [[26, 26], [50, 50], [74, 74]], [[26, 26], [74, 26], [26, 74], [74, 74]], [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], [[26, 24], [74, 24], [26, 50], [74, 50], [26, 76], [74, 76]]];
/** Una ficha acostada; `a` queda a la izquierda. */
const FichaDomino = ({ a, b, tapada }: { a: number; b: number; tapada?: boolean }) => <svg className="domino" data-tapada={tapada || undefined} viewBox="0 0 200 100" aria-hidden="true"><rect x="3" y="3" width="194" height="94" rx="17" />{!tapada && <><path d="M100 16 V84" />{[a, b].map((n, k) => PIPS[n].map(([x, y], i) => <circle key={`${k}${i}`} cx={x + k * 100} cy={y} r="9.500" data-n={n} />))}</>}</svg>;
interface EnMesa { f: number; x: number; y: number; giro: number; a: number; b: number; }
/** Acomoda la fila como víbora: desde la que abrió, un brazo sale a la derecha y baja, y el otro a la izquierda y sube. Una unidad es el lado corto. */
export function vibora(e: Domino, mitad = 6): { l: EnMesa[]; puntas: { x: number; y: number }[] } {
  const k0 = Math.max(0, e.mesa.findIndex(m => m.f === e.primera)), l: EnMesa[] = [], ini = e.mesa[k0];
  if (!ini) return { l, puntas: [{ x: 0, y: 0 }, { x: 0, y: 0 }] };
  const doble0 = ini.a === ini.b, medio = doble0 ? 0.5 : 1;
  l.push({ f: ini.f, x: 0, y: 0, giro: doble0 ? 90 : 0, a: ini.a, b: ini.b });
  const brazo = (fichas: { f: number; dentro: number; fuera: number }[], lado: number) => {
    let x = lado * medio, y = 0, dir = lado;
    for (const t of fichas) {
      const doble = t.dentro === t.fuera, largo = doble ? 1 : 2;
      if (Math.abs(x + dir * largo) > mitad && Math.sign(x + dir * largo) === dir) { // ya no cabe: da la vuelta hacia su lado
        l.push({ f: t.f, x: x + dir * 0.5, y: y + lado * 0.5, giro: lado * 90, a: t.dentro, b: t.fuera });
        x += dir; y += lado * 2; dir = -dir; continue;
      }
      l.push({ f: t.f, x: x + (dir * largo) / 2, y, giro: doble ? 90 : dir > 0 ? 0 : 180, a: t.dentro, b: t.fuera }); x += dir * largo;
    }
    return { x: x + dir * 0.62, y };
  };
  const der = brazo(e.mesa.slice(k0 + 1).map(m => ({ f: m.f, dentro: m.a, fuera: m.b })), 1), izq = brazo(e.mesa.slice(0, k0).reverse().map(m => ({ f: m.f, dentro: m.b, fuera: m.a })), -1);
  return { l, puntas: [izq, der] };
}
export function JDomino(p: Juega<Domino>) {
  const parejas = p.op.gente === 'parejas', g = usePartida<Domino>(p, () => nuevoDomino(parejas)), { e } = g, [dice, di] = useDice();
  const mesa = useRef<HTMLDivElement>(null), [caja, setCaja] = useState({ w: 340, h: 260 }), [sel, setSel] = useState<number | null>(null), sale = useRef<Lugar>(null), puestas = useRef(new Set(e.mesa.map(m => m.f)));
  const gano = ganoDomino(e), mia = e.turno === 0 && !e.cierre, mias = useMemo(() => (mia ? jugadasDomino(e, 0) : []), [e]), nombres = parejas ? [S.tu, 'IA 1', 'Pareja', 'IA 2'] : [S.tu, S.ia];
  useLayoutEffect(() => { const n = mesa.current!, mide = () => setCaja({ w: n.clientWidth, h: n.clientHeight }); mide(); const o = new ResizeObserver(mide); o.observe(n); return () => o.disconnect(); }, []);
  useEffect(() => setSel(null), [e]);
  const juega = (m: JugadaDomino, desde?: Lugar) => { sale.current = desde ?? document.querySelector(`[data-j="${e.turno}"]`); suena('ficha'); g.pon(ponDomino(e, m), true); };
  useIa<JugadaDomino>(!mia && !e.cierre && jugadasDomino(e).length > 0, 'domino', e, p.op.nivel, m => juega(m), 850);
  const seco = !e.cierre && !jugadasDomino(e).length;
  const roba = () => { suena(e.pozo.length ? 'carta' : 'paso'); if (!e.pozo.length) di(mia ? 'Pasaste.' : `${nombres[e.turno]} pasa.`); else if (!mia) di(`${nombres[e.turno]} roba del montón.`); g.pon(robaOPasa(e), true); };
  useLuego(seco && !mia, 800, roba, e);
  useEffect(() => { if (e.cierre) suena(e.cierre.gana === null ? 'termina' : e.cierre.gana % 2 === 0 ? 'bien' : 'mal', { cuando: 0.5 }); if (e.cierre && gano !== null) p.termina({ gano: gano === 0, t: gano === 0 ? (parejas ? '¡Ganaron!' : S.ganaste) : parejas ? 'Ganó la otra pareja' : S.perdiste, sub: `${e.puntos[gano]} a ${e.puntos[1 - gano]}.` }, 2200); }, [e.cierre]);
  const v = useMemo(() => vibora(e, caja.h > caja.w ? 5 : 6), [e.mesa, caja]);
  // Dónde quedaría la escogida, en cada punta donde cabe.
  const sombras = useMemo(() => mias.filter(m => m.f === sel).map(m => ({ lado: m.lado, t: vibora(ponDomino(e, m), caja.h > caja.w ? 5 : 6).l.find(x => x.f === m.f)! })), [sel, e, caja]);
  const marco = (l: EnMesa[]) => {
  const X = l.flatMap(t => { const pa = Math.abs(t.giro) === 90; return [t.x - (pa ? 0.5 : 1), t.x + (pa ? 0.5 : 1)]; }), Y = l.flatMap(t => { const pa = Math.abs(t.giro) === 90; return [t.y - (pa ? 1 : 0.5), t.y + (pa ? 1 : 0.5)]; });
  const [x0, x1, y0, y1] = l.length ? [Math.min(...X) - 0.9, Math.max(...X) + 0.9, Math.min(...Y) - 0.5, Math.max(...Y) + 0.5] : [-2, 2, -2, 2], u = Math.min(34, caja.w / (x1 - x0), caja.h / (y1 - y0)); return { u, px: (x: number) => caja.w / 2 + (x - (x0 + x1) / 2) * u, py: (y: number) => caja.h / 2 + (y - (y0 + y1) / 2) * u }; };
  // La mesa solo se recorre si la sombra no cabía.
  const justo = marco(v.l), cabe = sombras.every(({ t }) => { const x = justo.px(t.x), y = justo.py(t.y), r = justo.u * 1.1; return x > r && y > r && x < caja.w - r && y < caja.h - r; }), { u, px, py } = cabe ? justo : marco([...v.l, ...sombras.map(s => s.t)]);
  useLayoutEffect(() => { const nueva = e.mesa.find(m => !puestas.current.has(m.f)); puestas.current = new Set(e.mesa.map(m => m.f)); if (nueva) { const n = mesa.current!.querySelector(`[data-f="${nueva.f}"] svg`); llega(n, sale.current, { dura: 320 }); } }, [e.mesa]);
  const fac = conAyuda(p), van = sel === null ? [] : mias.filter(m => m.f === sel);
  const toca = (f: number, n: Element) => {
    const l = mias.filter(m => m.f === f);
    if (!l.length) { sacude(n); suena('error'); return di(mia ? (e.abre !== null ? `Abre con ${FICHAS[e.abre].join(' y ')}.` : 'Esa no queda en ninguna punta.') : ''); }
    // Primero se ve dónde quedaría; si solo cabe en un lado, tocarla otra vez la pone.
    if (sel === f && l.length === 1) return juega(l[0], n);
    suena('escoge'); setSel(sel === f ? null : f);
  };
  const [pista, setPista] = useState<number | null>(null); useEffect(() => setPista(null), [e]);
  // Al levantarla se ve dónde queda. Si cabe en las dos puntas, hay que soltarla en una.
  useArrastre(null, [{ de: '.mi-domino button', a: '.sombra-d, .mesa-domino', si: mia, clase: 'ficha-mano', alza: f => setSel(mias.some(m => m.f === f) ? f : null), suelta: (f, z, _, r) => {
    const l = mias.filter(m => m.f === f), m = z.matches('.sombra-d') ? l.find(x => x.lado === Number(z.dataset.lado)) : l.length === 1 ? l[0] : undefined;
    if (m) { juega(m, r); return true; }
    if (!l.length) toca(f, mesa.current!); else di('Cabe en las dos puntas: suéltala en una.');
  } }]);
  const mano = e.manos[0], otro = (j: number) => <div key={j} data-j={j}><Bando d={parejas ? j % 2 : 1} nombre={nombres[j]} toca={!e.cierre && e.turno === j} piensa={!parejas && !e.cierre && e.turno === j}><span className="atras-domino" aria-label={`${e.manos[j].length} fichas`}><i /><strong>{e.manos[j].length}</strong></span>{!parejas && <strong className="puntos-d">{e.puntos[1]}</strong>}</Bando></div>;
  return <>
    <div className="bandos" data-n={parejas ? 3 : 1}>{(parejas ? [1, 2, 3] : [1]).map(j => otro(j))}</div>
    <div className="marcador-d"><span data-d="0">{parejas ? 'Ustedes' : S.tu} <b>{e.puntos[0]}</b></span><small>a {e.meta} puntos · mano {e.mano}</small><span data-d="1">{parejas ? 'Ellos' : S.ia} <b>{e.puntos[1]}</b></span></div>
    <div ref={mesa} className="mesa-domino">
      {v.l.map(t => <span key={t.f} data-f={t.f} className="en-mesa" style={{ left: px(t.x), top: py(t.y), width: u * 2, transform: `translate(-50%, -50%) rotate(${t.giro}deg)` }}><FichaDomino a={t.a} b={t.b} /></span>)}
      {sel !== null && sombras.map(({ lado, t }) => <button key={`s${lado}`} type="button" className="sombra-d" data-lado={Number(lado)} data-suena="" aria-label={!e.mesa.length ? 'Ponerla' : lado ? 'Ponerla en la punta derecha' : 'Ponerla en la punta izquierda'} style={{ left: px(t.x), top: py(t.y), width: u * 2, height: u, transform: `translate(-50%, -50%) rotate(${t.giro}deg)` }} onClick={() => juega({ f: sel, lado }, document.querySelector(`.mi-domino [data-f="${sel}"]`))}><FichaDomino a={t.a} b={t.b} /></button>)}
      {!e.mesa.length && <p>{mia ? (e.abre !== null ? `Abres tú con ${FICHAS[e.abre].join(' y ')}` : 'Abres tú, con la que quieras') : `Abre ${nombres[e.turno]}`}</p>}
      {e.cierre && gano === null && <div className="cierre-d"><h2>{e.cierre.gana === null ? 'Nadie gana esta mano' : e.cierre.gana === 0 ? '¡La mano es tuya!' : parejas && e.cierre.gana === 2 ? '¡La ganó tu pareja!' : `La gana ${nombres[e.cierre.gana]}`}</h2><p>{e.cierre.tranca ? 'Se trancó. ' : ''}{e.cierre.gana === null ? 'Quedaron iguales.' : `+${e.cierre.lleva} puntos.`}</p><div className="restos" data-n={e.manos.length}>{e.manos.map((m, j) => (m.length ? <div key={j}><small>{nombres[j]} · {m.reduce((a, f) => a + suma(f), 0)}</small><span>{m.map(f => <FichaDomino key={f} a={FICHAS[f][0]} b={FICHAS[f][1]} />)}</span></div> : null))}</div><button type="button" className="boton amarillo" data-suena="baraja" onClick={() => { puestas.current = new Set(); g.pon(otraMano(e), true); }}>Siguiente mano</button></div>}
    </div>
    <Dice t={dice || (sel !== null ? (van.length > 1 ? '¿En qué punta?' : 'Ahí queda. Tócala para ponerla.') : mia && seco && (fac || !e.pozo.length) ? (e.pozo.length ? 'No traes de esas: roba una.' : 'No traes de esas.') : mia ? S.tuTurno : '')} />
    <div className="mi-domino" data-n={mano.length > 14 ? 'muchas' : mano.length > 7 ? 'varias' : undefined} data-turno={(mia && fac) || undefined}>{mano.map(f => <button key={f} type="button" data-k={f} data-f={f} data-suena="" data-sirve={(fac && mias.some(m => m.f === f)) || undefined} data-sel={sel === f || undefined} data-pista={pista === f || undefined} aria-label={FICHAS[f].join(' y ')} onClick={ev => toca(f, ev.currentTarget)}><FichaDomino a={FICHAS[f][0]} b={FICHAS[f][1]} /></button>)}</div>
    {mia && seco && (fac || !e.pozo.length) ? <div className="mandos-solo"><button type="button" className="boton amarillo" data-listo data-suena="" onClick={roba}>{e.pozo.length ? `Robar (quedan ${e.pozo.length})` : 'Paso'}</button></div> : <Mandos>{!fac && !parejas && <button type="button" className="boton oscuro chico-solo" data-suena="" disabled={!mia || !e.pozo.length} onClick={() => { if (seco) return roba(); suena('error'); di('Todavía traes una que queda.'); }}>{e.pozo.length ? `Robar (quedan ${e.pozo.length})` : 'Ya no hay montón'}</button>}<Mando icono="foco" t={S.pista} apagado={!mia} alTocar={() => seco ? di('No traes de esas: roba una.') : void pideJugada<JugadaDomino>('domino', e, 'dificil').then(m => { if (g.va.current === e) { setPista(m.f); const n = document.querySelector(`.mi-domino [data-f="${m.f}"]`); if (n) brinca(n); } })} /></Mandos>}
  </>;
}
void puntas;
