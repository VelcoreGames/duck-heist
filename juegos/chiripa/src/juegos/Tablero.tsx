import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { chispas, polvo, quieto, useSube } from '../efectos';
import { suena } from '../sonidos';
import { Mando, Mandos } from '../pantallas/Marco';
import { usePartida, type Juega } from '../partida';
import { pideJugada, useIa } from '../piensa';
import { PORQUE, S } from '../textos';
import { azar, type Final, type Jugada, type Reglas } from '../tipos';

/** Una ficha en su casilla. `t` dice qué es: si cambia en el mismo lugar, es otra (o se voltea). `d` es de quién: 0 tú, 1 el otro. */
export interface Ficha { i: number; t: string; d: number; nodo: ReactNode; }
interface Puesta extends Ficha { id: number; antes: number | null; cambio: boolean; }
export interface Seña { i: number; c: 'destino' | 'come' | 'elegida' | 'ult' | 'pista' | 'gana' | 'jaque'; }

let van = 0;
/** Empareja las fichas de antes con las de ahora, para que la que se movió se vea caminar. */
function empareja(antes: Puesta[], ahora: Ficha[], fijas: boolean): { l: Puesta[]; fuera: Puesta[] } {
  const libres = new Map(antes.map(p => [p.i, p])), l: (Puesta | null)[] = ahora.map(f => {
    const p = libres.get(f.i);
    if (!p || (p.t !== f.t && !fijas)) return null;
    libres.delete(f.i); return { ...f, id: p.id, antes: null, cambio: p.t !== f.t };
  });
  const sueltas = [...libres.values()];
  const toma = (bien: (p: Puesta, f: Ficha) => boolean) => ahora.forEach((f, k) => { if (l[k]) return; const q = sueltas.findIndex(p => bien(p, f)); if (q >= 0) { const [p] = sueltas.splice(q, 1); l[k] = { ...f, id: p.id, antes: p.i, cambio: p.t !== f.t }; } });
  if (!fijas) { toma((p, f) => p.t === f.t); toma((p, f) => p.d === f.d); }
  return { l: l.map((p, k) => p ?? { ...ahora[k], id: ++van, antes: null, cambio: false }), fuera: sueltas };
}

/**
 * Un tablero de puntos. Las medidas van en centésimas del ancho; `alto` es lo que mide de alto en esas mismas unidades.
 * Se toca donde sea y cuenta la casilla más cercana: con el dedo nadie le atina a un hoyo de 20 pixeles.
 */
export function Tablero({ puntos, alto = 100, tam, fichas, señas = [], tocables, toca, nada, nombre, camino, entra, fijas = false, columna, cual, clase, children, encima }: {
  puntos: readonly (readonly [number, number])[]; alto?: number; tam: number; fichas: Ficha[]; señas?: Seña[]; tocables: number[]; toca: (i: number) => void; nada?: (i: number | null) => void; nombre: (i: number) => string;
  /** Por dónde caminó la que se movió, para los saltos en cadena. */ camino?: number[]; /** Cómo aparece una ficha nueva. */ entra?: 'brota' | 'cae'; fijas?: boolean; columna?: boolean; /** Qué casilla es un punto del tablero, si no es la más cercana. */ cual?: (x: number, y: number) => number | null; clase: string; children?: ReactNode; encima?: ReactNode;
}) {
  const caja = useRef<HTMLDivElement>(null), nodos = useRef(new Map<number, HTMLElement>()), previas = useRef<Puesta[]>([]), lleno = useRef(false), antes = useRef(new Set<number>());
  const { l, fuera } = useMemo(() => empareja(previas.current, fichas, fijas), [fichas]);
  const pos = (i: number): CSSProperties => ({ left: `${puntos[i][0]}%`, top: `${(puntos[i][1] / alto) * 100}%` });
  useLayoutEffect(() => {
    const primera = !lleno.current; lleno.current = true; previas.current = l;
    if (primera || quieto()) return;
    const w = caja.current!.clientWidth / 100;
    // Lo que se comieron suelta chispas cuando le llega el golpe.
    if (fuera.length && fuera.length < 12) { const r = caja.current!.getBoundingClientRect(); setTimeout(() => fuera.forEach(p => chispas(new DOMRect(r.left + (puntos[p.i][0] - tam / 2) * w, r.top + (puntos[p.i][1] - tam / 2) * w, tam * w, tam * w), 6)), 200); }
    for (const p of l) {
      const el = nodos.current.get(p.id);
      if (!el?.animate) continue;
      if (p.antes !== null) {
        const pasa = [p.antes, ...(camino?.length && camino.at(-1) === p.i ? camino : [p.i])], n = pasa.length - 1, largo = Math.hypot(puntos[p.i][0] - puntos[p.antes][0], puntos[p.i][1] - puntos[p.antes][1]);
        const en = (c: number) => `translate(${(puntos[c][0] - puntos[p.i][0]) * w}px, ${(puntos[c][1] - puntos[p.i][1]) * w}px)`, brinca = !!camino?.length;
        const cuadros: Keyframe[] = [{ transform: en(pasa[0]) }];
        for (let k = 1; k <= n; k++) { const [a, b] = [pasa[k - 1], pasa[k]]; if (brinca) cuadros.push({ transform: `translate(${((puntos[a][0] + puntos[b][0]) / 2 - puntos[p.i][0]) * w}px, ${((puntos[a][1] + puntos[b][1]) / 2 - puntos[p.i][1]) * w}px) scale(1.25)` }); cuadros.push({ transform: en(b) }); }
        if (!brinca) cuadros.splice(1, 0, { transform: `translate(${((puntos[p.antes][0] - puntos[p.i][0]) / 2) * w}px, ${((puntos[p.antes][1] - puntos[p.i][1]) / 2) * w}px) scale(1.16)` });
        el.style.zIndex = '6';
        el.animate(cuadros, { duration: brinca ? Math.min(1100, 230 * n) : Math.min(420, 190 + largo * 2.2), easing: brinca ? 'linear' : 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => { el.style.zIndex = ''; polvo(el); };
      } else if (p.cambio && fijas) el.animate([{ transform: 'rotateY(180deg) scale(1)' }, { transform: 'rotateY(90deg) scale(1.15)' }, { transform: 'none' }], { duration: 380, easing: 'ease-in-out' });
      else if (!antes.current.has(p.id)) el.animate(entra === 'cae' ? [{ transform: `translateY(${-(puntos[p.i][1] + tam) * w}px)`, easing: 'cubic-bezier(.5,0,1,.7)' }, { transform: 'none', offset: 0.72, easing: 'ease-out' }, { transform: `translateY(${-tam * 0.22 * w}px)`, offset: 0.86, easing: 'ease-in' }, { transform: 'none' }] : [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: entra === 'cae' ? 240 + puntos[p.i][1] * 3.4 : 240, easing: 'ease-out' });
    }
  }, [l]);
  useEffect(() => { antes.current = new Set(l.map(p => p.id)); }, [l]);
  const alTocar = (ev: MouseEvent<HTMLDivElement>) => {
    const b = (ev.target as Element).closest<HTMLElement>('[data-i]');
    if (ev.detail === 0) { if (b) toca(Number(b.dataset.i)); return; } // con el teclado o el lector de pantalla
    const r = caja.current!.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width) * 100, y = ((ev.clientY - r.top) / r.width) * 100;
    if (cual) { const i = cual(x, y); if (i !== null && tocables.includes(i)) toca(i); else nada?.(i); return; }
    const lejos = (i: number) => (columna ? Math.abs(puntos[i][0] - x) : Math.hypot(puntos[i][0] - x, puntos[i][1] - y));
    const mejor = (l: number[]) => l.reduce<number | null>((a, i) => (a === null || lejos(i) < lejos(a) ? i : a), null), todas = mejor([...puntos.keys()]), una = mejor(tocables);
    if (una !== null && (una === todas || lejos(una) < tam * (columna ? 0.62 : 0.85))) toca(una); else nada?.(todas);
  };
  return (
    <div ref={caja} className={`tablero ${clase}`} style={{ aspectRatio: `100 / ${alto}`, '--tam': `${tam}%` } as CSSProperties} onClick={alTocar}>
      {children}
      {señas.map(s => <i key={`${s.c}${s.i}`} className="seña" data-c={s.c} style={pos(s.i)} />)}
      {fuera.map(p => <span key={`f${p.id}`} className="ficha-t se-va" data-d={p.d} style={pos(p.i)}>{p.nodo}</span>)}
      {l.map(p => <span key={p.id} ref={n => { if (n) nodos.current.set(p.id, n); else nodos.current.delete(p.id); }} className="ficha-t" data-d={p.d} style={pos(p.i)}>{p.nodo}</span>)}
      {encima}
      {tocables.map(i => <button key={`b${i}`} type="button" className="casilla" data-i={i} data-suena="" aria-label={nombre(i)} style={pos(i)} />)}
    </div>
  );
}

/** Quién es quién en la mesa: cara, nombre, si le toca y lo que lleve. */
export function Bando({ d, nombre, toca, n, children, piensa, yo }: { d: number; nombre: string; toca: boolean; n?: number | string; children?: ReactNode; piensa?: boolean; yo?: boolean }) {
  return (
    <div className="bando" data-d={d} data-toca={toca || undefined}>
      <span className="bando-ficha" aria-hidden="true" />
      <b>{nombre}</b>
      {piensa && <span className="pensando" role="status" aria-label={S.piensa}><i /><i /><i /></span>}
      {yo && toca && !piensa && <small>{S.tuTurno}</small>}
      <span className="bando-lleva">{children}{n !== undefined && (typeof n === 'number' ? <Sube n={n} /> : <strong>{n}</strong>)}</span>
    </div>
  );
}
const Sube = ({ n }: { n: number }) => <strong>{useSube(n)}</strong>;
/** Un aviso corto que se quita solo. */
export function useDice() {
  const [t, setT] = useState(''), reloj = useRef(0);
  useEffect(() => () => clearTimeout(reloj.current), []);
  const di = (x: string, ms = 2600) => { clearTimeout(reloj.current); setT(x); if (x) reloj.current = window.setTimeout(() => setT(''), ms); };
  return [t, di] as const;
}
export const Dice = ({ t }: { t: string }) => <p className="solo-dice" role="status">{t}</p>;

interface Duelo<E> { e: E; yo: number; ult: Jugada | null }
/** Una partida de tablero contra la IA. Lleva turnos, deshacer, pista y final. */
export function useContra<E extends { turno: number }>(p: Juega<Duelo<E>>, R: Reglas<E>, { como, pausa, cuantos = 2, alJugar }: {
  /** Lo que se dice bajo el resultado, si no es por qué acabó. */ como?: (e: E, f: Final, yo: number) => string | undefined; pausa?: number; /** Cuántos juegan: todos los demás son la IA. */ cuantos?: number; alJugar?: (e: E, m: Jugada, s: E) => void;
}) {
  const g = usePartida<Duelo<E>>(p, () => ({ e: R.nueva(p.op), yo: p.op.sale === 'ia' ? 1 : p.op.sale === 'azar' ? azar(2) : 0, ult: null }), x => x.e.turno === x.yo);
  const { e, yo, ult } = g.e, fin = useMemo(() => R.fin(e), [e]), jugadas = useMemo(() => (fin ? [] : R.jugadas(e)), [e]);
  const mia = !fin && e.turno === yo, [pista, setPista] = useState<Jugada | null>(null), [busca, setBusca] = useState(false);
  const juega = (m: Jugada) => { const s = R.aplica(e, m); setPista(null); alJugar?.(e, m, s); g.pon({ e: s, yo, ult: m }); };
  useIa<Jugada>(!fin && !mia, p.id, e, p.op.nivel, juega, pausa);
  const gana = fin?.gana ?? null, quien = (j: number) => (j === yo ? S.tu : cuantos > 2 ? S.ia_n(j < yo ? j + 1 : j) : S.ia);
  useEffect(() => {
    if (!fin) return;
    const sub = como?.(e, fin, yo) ?? PORQUE[fin.porque ?? ''];
    p.termina({ gano: gana === null ? null : gana === yo, t: gana === null ? S.empate : gana === yo ? S.ganaste : cuantos > 2 ? S.ganaUno(quien(gana)) : S.perdiste, sub }, 1300);
  }, [fin]);
  const pide = () => { setBusca(true); void pideJugada<Jugada>(p.id, e, 'dificil').then(m => { setBusca(false); if (g.va.current.e === e) { setPista(m); suena('prende'); } }); };
  const mandos = <Mandos><Mando icono="deshacer" t={S.deshacer} sonido="atras" apagado={!g.puede || !!fin || !mia} alTocar={() => { setPista(null); g.deshacer(); }} /><Mando icono="foco" t={S.pista} apagado={!mia || busca} alTocar={pide} /></Mandos>;
  return { e, yo, ult, fin, jugadas, mia, juega, pista, mandos, quien, gira: yo === 1, d: (j: number) => (j === yo ? 0 : 1) };
}
/** Para los juegos donde primero se escoge una ficha y luego a dónde va. */
export function useEscoge(jugadas: Jugada[], mia: boolean, juega: (m: Jugada, varias: Jugada[]) => void, alFallar?: (i: number | null) => void) {
  const [sel, setSel] = useState<number | null>(null), de = useMemo(() => new Set(jugadas.flatMap(m => (m.de === undefined ? [] : [m.de]))), [jugadas]);
  useEffect(() => setSel(null), [jugadas]);
  const van = sel === null ? [] : jugadas.filter(m => m.de === sel), destinos = [...new Set(van.map(m => m.a))];
  const tocables = mia ? [...new Set([...destinos, ...de])] : [];
  const toca = (i: number) => {
    if (sel !== null && i !== sel) { const l = van.filter(m => m.a === i); if (l.length) { setSel(null); return juega(l[0], l); } }
    if (de.has(i)) { suena('escoge'); setSel(i === sel ? null : i); }
  };
  const nada = (i: number | null) => { if (mia) { setSel(null); alFallar?.(i); } };
  return { sel, destinos, tocables, toca, nada };
}
