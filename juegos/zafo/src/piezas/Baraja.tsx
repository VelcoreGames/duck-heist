import { useEffect, useState, type CSSProperties } from 'react';
import { ESPANOLES, FICHA, FIGURAS_ESPANOLAS, FIGURAS_INGLESAS, INGLESES, en, type Dibujo } from '../dibujos';
import { PALOS_ES, cifra, deEspanola, letraInglesa, nombreEspanol, nombreIngles, numEspanol, numIngles, paloEspanol, paloIngles } from '../baraja';
import type { JuegoMesa } from '../tipos';
import { B } from '../textosBaraja';
import { Trazos } from './Trazos';
import { Dorso } from './Naipe';

/** Dónde va cada figura del as al 7, en una carta de 100 por 150, y de qué tamaño. */
const LUGARES: [number, number, number][][] = [
  [[50, 75, .66]], [[50, 43, .46], [50, 107, .46]], [[50, 34, .36], [50, 75, .36], [50, 116, .36]],
  [[31, 46, .36], [69, 46, .36], [31, 104, .36], [69, 104, .36]], [[31, 44, .32], [69, 44, .32], [50, 75, .32], [31, 106, .32], [69, 106, .32]],
  [[32, 41, .3], [68, 41, .3], [32, 75, .3], [68, 75, .3], [32, 109, .3], [68, 109, .3]], [[32, 43, .27], [68, 43, .27], [50, 59, .27], [32, 78, .27], [68, 78, .27], [32, 110, .27], [68, 110, .27]],
];
/** El marco de la baraja española tiene cortes que dicen el palo: ninguno en oros, uno en copas, dos en espadas y tres en bastos. */
const CORTES = [[], [[44, 12]], [[30, 10], [60, 10]], [[22, 9], [45.5, 9], [69, 9]]];
const marco = (palo: number) => [5, 145].map(y => { let x = 7, d = ''; for (const [c, w] of CORTES[palo]) { d += `M${x} ${y}H${c}`; x = c + w; } return `${d}M${x} ${y}H93`; }).join('') + 'M7 5V145M93 5V145';
const espanola = (n: number): Dibujo => {
  const palo = ESPANOLES[paloEspanol(n)], i = numEspanol(n);
  const pon = (x: number, y: number, e: number, d: Dibujo) => en(x - 50 * e, y - 50 * e, e, 0, ...d);
  return i < 7 ? LUGARES[i].map(([x, y, e]) => pon(x, y, e, palo)) : [pon(50, 100, .82, FIGURAS_ESPANOLAS[i - 7]), pon(76, 28, .3, palo)];
};

/** Una carta de la baraja inglesa. Sin número (menos de cero) está tapada. `chica` deja solo el número y el palo. */
export function CartaInglesa({ n, chica = false }: { n: number; chica?: boolean }) {
  if (n < 0) return <Dorso />;
  const palo = paloIngles(n), i = numIngles(n), figura = i >= 9 && i < 12;
  return (
    <span className={`naipe inglesa f-${palo % 2 ? 'rojo' : 'negro'}`} role="img" aria-label={nombreIngles(n)} data-chica={chica || undefined}>
      <span className="naipe-papel" aria-hidden="true">
        <span className="naipe-esquina" data-diez={i === 8 || undefined}><b>{letraInglesa(n)}</b><Trazos d={INGLESES[palo]} /></span>
        {!chica && <span className="inglesa-dibujo" data-figura={figura || undefined}><Trazos d={figura ? FIGURAS_INGLESAS[i - 9] : INGLESES[palo]} /></span>}
      </span>
    </span>
  );
}

/** Una carta de la baraja española. */
export function CartaEspanola({ n, chica = false }: { n: number; chica?: boolean }) {
  if (n < 0) return <Dorso />;
  const palo = paloEspanol(n), i = numEspanol(n);
  return (
    <span className={`naipe espanola f-${PALOS_ES[palo].color}`} role="img" aria-label={nombreEspanol(n)} data-chica={chica || undefined}>
      <span className="naipe-papel" aria-hidden="true">
        {chica ? <span className="naipe-esquina"><b>{cifra(i)}</b><Trazos d={ESPANOLES[palo]} /></span> : <>
          <svg className="espanola-marco" viewBox="0 0 100 150"><path d={marco(palo)} /></svg>
          <Trazos d={espanola(n)} caja="0 0 100 150" />
          <b className="espanola-n">{cifra(i)}</b><b className="espanola-n abajo">{cifra(i)}</b>
        </>}
      </span>
    </span>
  );
}
export const CartaDe = ({ juego, n, chica }: { juego: JuegoMesa; n: number; chica?: boolean }) => (deEspanola(juego) ? <CartaEspanola n={n} chica={chica} /> : <CartaInglesa n={n} chica={chica} />);

/** Varias cartas en fila. Cada una dice cuál es y de quién sale, para que se vea llegar (ver efectosMesa.ts). */
export function Cartas({ juego, l, clave, de, ancho = 60, chica }: { juego: JuegoMesa; l: number[]; clave: string; de?: string; ancho?: number; chica?: boolean }) {
  return <span className="cartas" style={{ '--an': `${ancho}px` } as CSSProperties}>{l.map((n, i) => <span key={`${i} ${n}`} data-c={`${clave} ${i} ${n}`} data-de={de}><CartaDe juego={juego} n={n} chica={chica} /></span>)}</span>;
}

export const Titulo = ({ t, sub }: { t: string; sub?: string }) => <div className="ronda-titulo" aria-live="polite"><h1 key={t} className="asoma">{t}</h1>{sub && <p className="suave">{sub}</p>}</div>;

/** Una ficha de casino; su color dice cuánto vale. */
export const Ficha = ({ n = 5 }: { n?: number }) => <span className="ficha" data-n={n} aria-hidden="true"><Trazos d={FICHA} /></span>;
const DE = [50, 25, 10, 5];
/** Una cantidad en fichas apiladas. Cinco a lo mucho: lo demás lo dice el número. */
export function Pila({ n }: { n: number }) {
  const l: number[] = [];
  let falta = n;
  for (const d of DE) while (falta >= d && l.length < 5) { l.push(d); falta -= d; }
  if (!l.length && n > 0) l.push(5);
  return <span className="pila-fichas" aria-hidden="true">{l.map((d, i) => <Ficha key={i} n={d} />)}</span>;
}
/** "◉ 95": cuántas fichas. */
export const Cuantas = ({ n }: { n: number }) => <span className="cuantas-fichas"><Ficha />{n}</span>;

/** Para escoger cuánto apostar. Se puede cambiar mientras alguien falte. */
export function Apuesta({ tengo, puesta, listo, ocupado, apostar, puede = true, nota, sola }: { tengo: number; puesta: number; listo: boolean; ocupado: boolean; apostar: (n: number) => void; puede?: boolean; nota?: string; sola?: boolean }) {
  // Lo menos son 5; con menos que eso se apuesta todo lo que queda.
  const hay = tengo + puesta, menos = Math.min(5, hay);
  const [n, setN] = useState(() => puesta || Math.min(10, hay)), [cambia, setCambia] = useState(false);
  useEffect(() => { if (listo) { setCambia(false); setN(puesta); } }, [listo, puesta]);
  if (listo && !cambia) return (
    <div className="apuesta" data-lista data-sola={sola || undefined} role="status"><span className="apuesta-va"><Pila n={puesta} /><b className="apuesta-n" aria-label={B.apostaste(puesta)}>{puesta}</b></span><button type="button" className="enlace" onClick={() => setCambia(true)}>{B.cambiar}</button></div>
  );
  return (
    <div className="apuesta" data-sola={sola || undefined}>
      <div className="apuesta-va" aria-live="polite"><Pila key={n} n={n} /><b className="apuesta-n" aria-label={B.tuApuesta(n)}>{n}</b></div>
      <div className="apuesta-botones">
        {[5, 10, 25, 50].map(d => <button key={d} type="button" data-suena="ficha" className="ficha-boton" disabled={n + d > hay} aria-label={B.ficha(d)} onClick={() => setN(n + d)}><Ficha n={d} /><b>{d}</b></button>)}
        <button type="button" data-suena="fichas" className="ficha-boton texto" disabled={n === hay} onClick={() => setN(hay)}>{B.todo}</button>
        <button type="button" data-suena="paso" className="ficha-boton texto" disabled={n === 0} onClick={() => setN(0)}>{B.quitar}</button>
      </div>
      {nota && <p className="suave centrado">{nota}</p>}
      <button type="button" className="boton amarillo" data-suena="ficha" disabled={ocupado || n < menos || !n || !puede} onClick={() => apostar(n)}>{B.apostar(n)}</button>
    </div>
  );
}
