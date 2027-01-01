import { useMemo, useState } from 'react';
import { aro, chispas, sacude } from '../../efectos';
import { Hoja } from '../../piezas/Hoja';
import { suena } from '../../sonidos';
import type { Juega } from '../partida';
import { AJEDREZ, enJaque, type Ajedrez } from '../reglas/ajedrez';
import { CHINAS, HOYOS, PUNTA, type Chinas } from '../reglas/chinas';
import { DAMAS, negra, type Damas } from '../reglas/damas';
import { CINCO, CINCO_F, CUATRO, CUATRO_F, GATO, GATO_F, lineaQueGana, type Linea } from '../reglas/linea';
import { MOLINO, PUNTOS, type Molino } from '../reglas/molino';
import { REVERSI, cuenta, type Reversi } from '../reglas/reversi';
import type { Jugada } from '../tipos';
import { Bando, Dice, Tablero, useContra, useDice, useEscoge, type Ficha, type Seña } from './Tablero';
import { Pieza } from './piezas';

type P<E> = Juega<{ e: E; yo: number; ult: Jugada | null }>;
const cuadros = (n: number, m = n): [number, number][] => Array.from({ length: n * m }, (_, i) => [((i % n) + 0.5) * (100 / n), (Math.floor(i / n) + 0.5) * (100 / n)]);
const OCHO = cuadros(8), volteados = [...OCHO].reverse();
const COL = 'abcdefgh', casilla = (i: number) => `${COL[i & 7]}${8 - (i >> 3)}`;
const ult = (m: Jugada | null): Seña[] => (m ? [...(m.de === undefined ? [] : [m.de]), m.a].map(i => ({ i, c: 'ult' as const })) : []);
const pistas = (m: Jugada | null): Seña[] => (m ? [...(m.de === undefined ? [] : [m.de]), m.a].map(i => ({ i, c: 'pista' as const })) : []);
const Cuadricula = ({ gira }: { gira?: boolean }) => <div className="cuadricula" data-gira={gira || undefined} aria-hidden="true" />;

// ---- Ajedrez
const NOMBRE = ['', 'peón', 'caballo', 'alfil', 'torre', 'dama', 'rey'], VALE = [0, 1, 3, 3, 5, 9, 0], BN = ['Blancas', 'Negras'];
export function JAjedrez(p: P<Ajedrez>) {
  const [corona, setCorona] = useState<Jugada[] | null>(null), [dice, di] = useDice();
  const c = useContra(p, AJEDREZ, { nombres: BN, alJugar: (e, m, s) => { suena(e.t[m.a] ? 'saca' : 'ficha'); if (enJaque(s)) setTimeout(() => suena('teToca'), 260); } });
  const { e, yo, mia } = c, puntos = c.gira ? volteados : OCHO, jaque = useMemo(() => enJaque(e), [e]);
  const s = useEscoge(c.jugadas, mia, (m, l) => (l.length > 1 ? setCorona(l) : c.juega(m)), i => { if (i !== null && e.t[i] * (e.turno ? -1 : 1) > 0) di(jaque ? 'Estás en jaque: salva a tu rey.' : 'Esa no se puede mover ahorita.'); });
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((x, i) => (x ? [{ i, t: `${x}`, d: x > 0 ? 0 : 1, nodo: <Pieza t={Math.abs(x)} negra={x < 0} /> }] : [])), [e.t]);
  // Lo que se comió cada quien: lo que le falta al otro de su juego completo.
  const comidas = (j: number) => { const q = j ? 1 : -1, l = [0, 8, 2, 2, 2, 1].flatMap((n, k) => Array<number>(k ? Math.max(0, n - e.t.filter(x => x === q * k).length) : 0).fill(k)); return l; };
  const ventaja = e.t.reduce((a, x) => a + Math.sign(x) * VALE[Math.abs(x)], 0);
  const lado = (j: number) => <Bando d={j} nombre={c.dos ? BN[j] : c.quien(j)} yo={c.dos || j === yo} toca={!c.fin && e.turno === j} piensa={!c.fin && !mia && e.turno === j}><span className="comidas">{comidas(j).map((k, n) => <Pieza key={n} t={k} negra={!j} />)}</span>{(j ? -ventaja : ventaja) > 0 && <strong>+{Math.abs(ventaja)}</strong>}</Bando>;
  const señas: Seña[] = [...ult(c.ult), ...(jaque ? [{ i: e.t.indexOf(e.turno ? -6 : 6), c: 'jaque' as const }] : []), ...(s.sel === null ? [] : [{ i: s.sel, c: 'elegida' as const }]), ...s.destinos.map(i => ({ i, c: e.t[i] ? ('come' as const) : ('destino' as const) })), ...pistas(c.pista)];
  return <>
    {lado(c.gira ? 0 : 1)}
    <Tablero clase="ajedrez" puntos={puntos} tam={12.5} fichas={fichas} señas={señas} tocables={s.tocables} toca={s.toca} nada={s.nada} nombre={i => `${e.t[i] ? `${NOMBRE[Math.abs(e.t[i])]} ` : ''}${casilla(i)}`}><Cuadricula /></Tablero>
    {lado(c.gira ? 1 : 0)}
    <Dice t={dice || (jaque && !c.fin ? '¡Jaque!' : '')} />
    {c.mandos}
    {corona && <Hoja titulo="¿En qué se convierte tu peón?" alCerrar={() => setCorona(null)}><div className="corona">{[5, 4, 3, 2].map(k => <button key={k} type="button" aria-label={NOMBRE[k]} onClick={() => { const m = corona.find(x => x.cor === k)!; setCorona(null); c.juega(m); }}><Pieza t={k} negra={e.turno === 1} /><span>{NOMBRE[k]}</span></button>)}</div></Hoja>}
  </>;
}

// ---- Damas
const AR = ['Amarillas', 'Rojas'];
export function JDamas(p: P<Damas>) {
  const [dice, di] = useDice();
  const c = useContra(p, DAMAS, { nombres: AR, alJugar: (_, m) => suena(m.come ? 'saca' : 'ficha') });
  const { e, d } = c, come = !!c.jugadas[0]?.come, muchas = (c.jugadas[0]?.come?.length ?? 0) > 1;
  const s = useEscoge(c.jugadas, c.mia, m => c.juega(m), i => { if (i !== null && e.t[i] * (e.turno ? -1 : 1) > 0) di(come ? (muchas ? 'Tienes que comer, y la mayor cantidad.' : 'Tienes que comer.') : 'Esa no se puede mover ahorita.'); });
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((x, i) => (x ? [{ i, t: `${x}`, d: d(x > 0 ? 0 : 1), nodo: <span className="disco" data-dama={Math.abs(x) === 2 || undefined} /> }] : [])), [e.t]);
  const n = (j: number) => e.t.filter(x => (j ? x < 0 : x > 0)).length, arriba = c.gira ? 0 : 1;
  const paso = c.jugadas.filter(m => m.de === s.sel).flatMap(m => m.come ?? []);
  return <>
    <Bando d={d(arriba)} nombre={c.quien(arriba)} toca={!c.fin && e.turno === arriba} piensa={!c.fin && !c.mia} yo={c.dos} n={n(arriba)} />
    <Tablero clase="damas" puntos={c.gira ? volteados : OCHO} tam={12.5} fichas={fichas} camino={c.ult?.camino} tocables={s.tocables} toca={s.toca} nada={s.nada} nombre={i => `${e.t[i] ? (Math.abs(e.t[i]) === 2 ? 'dama ' : 'ficha ') : ''}${casilla(i)}`}
      señas={[...ult(c.ult), ...(s.sel === null ? (c.mia && come ? [...new Set(c.jugadas.map(m => m.de!))].map(i => ({ i, c: 'elegida' as const })) : []) : [{ i: s.sel, c: 'elegida' as const }]), ...paso.map(i => ({ i, c: 'come' as const })), ...s.destinos.map(i => ({ i, c: 'destino' as const })), ...pistas(c.pista)]}><Cuadricula /></Tablero>
    <Bando d={d(1 - arriba)} nombre={c.quien(1 - arriba)} toca={!c.fin && e.turno === 1 - arriba} yo n={n(1 - arriba)} />
    <Dice t={dice || (c.mia && come ? 'Te toca comer.' : '')} />
    {c.mandos}
  </>;
}
void negra;

// ---- Damas chinas
const PASO = 100 / 13.4, RAIZ = Math.sqrt(3) / 2, ALTO_CH = (16 * RAIZ + 1.4) * PASO;
const HOYO = HOYOS.map(({ q, r }) => [50 + (q + r / 2) * PASO, (8 * RAIZ + 0.7 + r * RAIZ) * PASO] as [number, number]);
const SEIS = ['Amarillo', 'Rojo', 'Azul', 'Verde', 'Morado', 'Blanco'];
const punta = (k: number) => { const l = PUNTA[k].map(i => HOYO[i]), m = [l.reduce((a, x) => a + x[0], 0) / 10, l.reduce((a, x) => a + x[1], 0) / 10]; return [...l].sort((a, b) => Math.hypot(b[0] - m[0], b[1] - m[1]) - Math.hypot(a[0] - m[0], a[1] - m[1])).slice(0, 3).map(([x, y]) => `${m[0] + (x - m[0]) * 1.24} ${m[1] + (y - m[1]) * 1.24}`).join(' L '); };
const PUNTAS = [0, 1, 2, 3, 4, 5].map(punta);
export function JChinas(p: P<Chinas>) {
  const n = Number(p.op.gente), [dice, di] = useDice();
  const c = useContra(p, CHINAS, { nombres: n === 2 && p.op.con !== 'dos' ? ['', ''] : SEIS.slice(0, n), pausa: n > 2 ? 420 : undefined, alJugar: (_, m) => suena(m.camino ? 'lanza' : 'ficha') });
  const { e } = c, s = useEscoge(c.jugadas, c.mia, m => c.juega(m), i => { if (i !== null && e.t[i] === e.turno) di('Esa no tiene a dónde ir.'); });
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((j, i) => (j >= 0 ? [{ i, t: `${j}`, d: j, nodo: <span className="canica" /> }] : [])), [e.t]);
  const van = (j: number) => PUNTA[(e.p[j] + 3) % 6].filter(i => e.t[i] === j).length, otros = e.p.map((_, j) => j).filter(j => j !== 0);
  return <>
    <div className="bandos" data-n={otros.length}>{otros.map(j => <Bando key={j} d={j} nombre={c.quien(j)} toca={!c.fin && e.turno === j} piensa={!c.fin && !c.mia && e.turno === j} n={`${van(j)}/10`} />)}</div>
    <Tablero clase="chinas" puntos={HOYO} alto={ALTO_CH} tam={PASO * 0.98} fichas={fichas} camino={c.ult?.camino} tocables={s.tocables} toca={s.toca} nada={s.nada} nombre={i => `${e.t[i] >= 0 ? 'ficha' : 'hoyo'} ${i + 1}`}
      señas={[...ult(c.ult), ...(s.sel === null ? [] : [{ i: s.sel, c: 'elegida' as const }]), ...s.destinos.map(i => ({ i, c: 'destino' as const })), ...pistas(c.pista)]}>
      <svg viewBox={`0 0 100 ${ALTO_CH}`} aria-hidden="true">{PUNTAS.map((d, k) => { const j = e.p.indexOf((k + 3) % 6); return <path key={k} d={`M ${d} Z`} className="ch-punta" data-d={j < 0 ? undefined : j} />; })}<path d={`M ${[1, 3, 5].map(k => PUNTAS[k].split(' L ')[0]).join(' L ')} Z`} className="ch-estrella" style={{ display: 'none' }} />{HOYO.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={PASO * 0.33} className="ch-hoyo" />)}</svg>
    </Tablero>
    <Bando d={0} nombre={c.dos ? SEIS[0] : c.quien(0)} toca={!c.fin && e.turno === 0} yo n={`${van(0)}/10`} />
    <Dice t={dice} />
    {c.mandos}
  </>;
}

// ---- Voltea
const VB = ['Amarillo', 'Morado'];
export function JReversi(p: P<Reversi>) {
  const c = useContra(p, REVERSI, { nombres: VB, pausa: 760, alJugar: (e, _, s) => { suena('ficha'); if (s.turno === e.turno && !REVERSI.fin(s)) di('No había dónde poner: pasa el turno.'); }, como: e => { const [a, b] = cuenta(e.t); return `${Math.max(a, b)} a ${Math.min(a, b)}.`; } });
  const [dice, di] = useDice();
  const { e, d, yo } = c, [a, b] = useMemo(() => cuenta(e.t), [e.t]), n = [a, b];
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((x, i) => (x ? [{ i, t: `${x}`, d: d(x > 0 ? 0 : 1), nodo: <span className="disco liso" /> }] : [])), [e.t]);
  return <>
    <Bando d={d(1 - yo)} nombre={c.quien(1 - yo)} toca={!c.fin && e.turno === 1 - yo} piensa={!c.fin && !c.mia} yo={c.dos} n={n[1 - yo]} />
    <Tablero clase="reversi" fijas puntos={OCHO} tam={12.5} fichas={fichas} tocables={c.mia ? c.jugadas.map(m => m.a) : []} toca={i => c.juega(c.jugadas.find(m => m.a === i)!)} nada={() => c.mia && di('Ahí no volteas ninguna.')} nombre={casilla}
      señas={[...(c.ult ? [{ i: c.ult.a, c: 'ult' as const }] : []), ...(c.mia ? c.jugadas.map(m => ({ i: m.a, c: 'destino' as const })) : []), ...pistas(c.pista)]}><Cuadricula /></Tablero>
    <Bando d={d(yo)} nombre={c.quien(yo)} toca={!c.fin && e.turno === yo} yo n={n[yo]} />
    <div className="balanza" aria-hidden="true"><i style={{ width: `${(n[yo] / (a + b)) * 100}%` }} /></div>
    <Dice t={dice} />
    {c.mandos}
  </>;
}

// ---- Los de línea
const SIETE = cuadros(7, 6), ALTO_7 = (6 / 7) * 100;
export function JCuatro(p: P<Linea>) {
  const c = useContra(p, CUATRO, { nombres: AR, pausa: 780, alJugar: () => setTimeout(() => suena('fichas'), 180) }), [dice, di] = useDice();
  const { e, d, yo } = c, gana = useMemo(() => (c.fin?.gana != null ? lineaQueGana(CUATRO_F, e) : []), [c.fin]);
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((x, i) => (x ? [{ i, t: `${x}`, d: d(x > 0 ? 0 : 1), nodo: <span className="disco liso" /> }] : [])), [e.t]);
  return <>
    <Bando d={d(1 - yo)} nombre={c.quien(1 - yo)} toca={!c.fin && e.turno === 1 - yo} piensa={!c.fin && !c.mia} yo={c.dos} />
    <Tablero clase="cuatro-linea" columna entra="cae" puntos={SIETE} alto={ALTO_7} tam={100 / 7} fichas={fichas} tocables={c.mia ? c.jugadas.map(m => m.a) : []} toca={i => c.juega({ a: i })} nada={() => c.mia && di('Esa columna ya se llenó.')} nombre={i => `columna ${(i % 7) + 1}`}
      encima={<><svg className="cuatro-frente" viewBox="0 0 70 60" aria-hidden="true"><path fillRule="evenodd" d={`M0 0 H70 V60 H0 Z ${SIETE.map((_, i) => `M${(i % 7) * 10 + 5} ${Math.floor(i / 7) * 10 + 0.8} a4.2 4.2 0 1 0 .01 0 Z`).join(' ')}`} /></svg>{[...gana.map(i => ({ i, c: 'gana' })), ...(c.pista ? [{ i: c.pista.a, c: 'pista' }] : [])].map(s => <i key={s.c + s.i} className="seña encima" data-c={s.c} style={{ left: `${SIETE[s.i][0]}%`, top: `${(SIETE[s.i][1] / ALTO_7) * 100}%` }} />)}</>} />
    <Bando d={d(yo)} nombre={c.quien(yo)} toca={!c.fin && e.turno === yo} yo />
    <Dice t={dice || (c.mia && e.n < 2 ? 'Toca una columna.' : '')} />
    {c.mandos}
  </>;
}
const TRES = cuadros(3);
const Marca = ({ x }: { x: boolean }) => <svg className="tache" viewBox="0 0 100 100" aria-hidden="true">{x ? <path pathLength="1" d="M22 22 L78 78 M78 22 L22 78" /> : <path pathLength="1" d="M50 18 a32 32 0 1 1 -.1 0" />}</svg>;
export function JGato(p: P<Linea>) {
  const c = useContra(p, GATO, { nombres: ['Taches', 'Bolas'], pausa: 520, alJugar: () => suena('toque') });
  const { e, d, yo } = c, gana = useMemo(() => (c.fin?.gana != null ? lineaQueGana(GATO_F, e) : []), [c.fin]);
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((x, i) => (x ? [{ i, t: `${x}`, d: d(x > 0 ? 0 : 1), nodo: <Marca x={x > 0} /> }] : [])), [e.t]);
  return <>
    <Bando d={d(1 - yo)} nombre={c.quien(1 - yo)} toca={!c.fin && e.turno === 1 - yo} piensa={!c.fin && !c.mia} yo={c.dos} />
    <Tablero clase="gato" puntos={TRES} tam={100 / 3} fichas={fichas} tocables={c.mia ? c.jugadas.map(m => m.a) : []} toca={i => c.juega({ a: i })} nombre={i => `cuadro ${i + 1}`} señas={[...gana.map(i => ({ i, c: 'gana' as const })), ...pistas(c.pista)]}><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M33.3 4 V96 M66.6 4 V96 M4 33.3 H96 M4 66.6 H96" /></svg></Tablero>
    <Bando d={d(yo)} nombre={c.quien(yo)} toca={!c.fin && e.turno === yo} yo />
    {c.mandos}
  </>;
}
const TRECE = cuadros(13), RAYAS = TRECE.slice(0, 13).map(([x]) => `M${x} ${TRECE[0][1]} V${100 - TRECE[0][1]} M${TRECE[0][0]} ${x} H${100 - TRECE[0][0]}`).join(' ');
export function JCinco(p: P<Linea>) {
  const c = useContra(p, CINCO, { nombres: ['Blancas', 'Negras'], alJugar: () => suena('ficha') });
  const { e, yo } = c, gana = useMemo(() => (c.fin?.gana != null ? lineaQueGana(CINCO_F, e) : []), [c.fin]);
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((x, i) => (x ? [{ i, t: `${x}`, d: x > 0 ? 0 : 1, nodo: <span className="piedra" /> }] : [])), [e.t]);
  return <>
    <Bando d={1 - yo} nombre={c.quien(1 - yo)} toca={!c.fin && e.turno === 1 - yo} piensa={!c.fin && !c.mia} yo={c.dos} />
    <Tablero clase="cinco-linea" puntos={TRECE} tam={100 / 13} fichas={fichas} tocables={c.mia ? c.jugadas.map(m => m.a) : []} toca={i => c.juega({ a: i })} nombre={i => `cruce ${(i % 13) + 1}, ${Math.floor(i / 13) + 1}`} encima={[...(c.ult ? [{ i: c.ult.a, c: 'ult' }] : []), ...gana.map(i => ({ i, c: 'gana' })), ...(c.pista ? [{ i: c.pista.a, c: 'pista' }] : [])].map(s => <i key={s.c + s.i} className="seña encima" data-c={s.c} style={{ left: `${TRECE[s.i][0]}%`, top: `${TRECE[s.i][1]}%` }} />)}><svg viewBox="0 0 100 100" aria-hidden="true"><path d={RAYAS} />{[42, 48, 120, 126, 84].map(i => <circle key={i} cx={TRECE[i][0]} cy={TRECE[i][1]} r="1.1" />)}</svg></Tablero>
    <Bando d={yo} nombre={c.quien(yo)} toca={!c.fin && e.turno === yo} yo />
    {c.mandos}
  </>;
}

// ---- Molino
const PM = PUNTOS.map(([x, y]) => [9 + (x / 6) * 82, 9 + (y / 6) * 82] as [number, number]), L = (a: number, b: number) => `M${PM[a].join(' ')} L${PM[b].join(' ')}`;
const LINEAS = [0, 8, 16].flatMap(k => [0, 2, 4, 6].map(n => L(k + n, k + ((n + 2) % 8)))).concat([1, 3, 5, 7].map(n => L(n, n + 16))).join(' ');
export function JMolino(p: P<Molino>) {
  const [dice, di] = useDice();
  const c = useContra(p, MOLINO, { nombres: AR, alJugar: (e, m, s) => { suena(m.quita ? 'saca' : 'ficha'); if (s.quita) { setTimeout(() => suena('bien'), 220); requestAnimationFrame(() => aro(document.querySelector('.tablero.molino'), '#ffc42e', 60)); } void e; } });
  const { e, d, yo } = c, pone = !e.quita && e.faltan[e.turno] > 0, mueve = !e.quita && !pone;
  const s = useEscoge(mueve ? c.jugadas : [], c.mia, m => c.juega(m), i => { if (i !== null && e.t[i] * (e.turno ? -1 : 1) > 0) di('Esa no tiene a dónde ir.'); });
  const fichas = useMemo<Ficha[]>(() => e.t.flatMap((x, i) => (x ? [{ i, t: `${x}`, d: d(x > 0 ? 0 : 1), nodo: <span className="disco liso" /> }] : [])), [e.t]);
  const quedan = (j: number) => e.t.filter(x => x === (j ? -1 : 1)).length + e.faltan[j];
  const lado = (j: number) => <Bando d={d(j)} nombre={c.quien(j)} toca={!c.fin && e.turno === j} piensa={!c.fin && !c.mia && e.turno === j} yo={c.dos || j === yo} n={quedan(j)}><span className="por-poner" aria-label={`${e.faltan[j]} por poner`}>{Array.from({ length: e.faltan[j] }, (_, k) => <i key={k} />)}</span></Bando>;
  const libres = c.mia && !mueve ? c.jugadas.map(m => m.a) : s.tocables;
  return <>
    {lado(1 - yo)}
    <Tablero clase="molino" puntos={PM} tam={12} fichas={fichas} tocables={libres} nombre={i => `punto ${i + 1}`}
      toca={i => (mueve ? s.toca(i) : c.juega(c.jugadas.find(m => m.a === i)!))} nada={i => (mueve ? s.nada(i) : c.mia && i !== null && e.quita && e.t[i] && (sacude(document.querySelector('.tablero.molino')), di('Esa no: está en un molino o es tuya.')))}
      señas={[...ult(c.ult?.quita ? null : c.ult), ...(c.mia && e.quita ? libres.map(i => ({ i, c: 'come' as const })) : []), ...(s.sel === null ? [] : [{ i: s.sel, c: 'elegida' as const }]), ...s.destinos.map(i => ({ i, c: 'destino' as const })), ...pistas(c.pista)]}><svg viewBox="0 0 100 100" aria-hidden="true"><path d={LINEAS} />{PM.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" />)}</svg></Tablero>
    {lado(yo)}
    <Dice t={dice || (!c.mia ? '' : e.quita ? '¡Molino! Quítale una ficha.' : pone ? 'Pon una ficha.' : 'Mueve una ficha.')} />
    {c.mandos}
  </>;
}
void chispas;
