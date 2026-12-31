import { useRef, type CSSProperties } from 'react';
import { acomodar } from '../baraja';
import { useAcomodo } from '../efectos';
import type { DeMesa } from '../mesas';
import { U } from '../textos';
import { CartaDe } from './Baraja';

/** Mi mano, acomodada. `sirve` dice cuáles se pueden tocar. En los juegos donde se escogen varias, `elegidas` son las que llevo. */
export function MiMano({ d, sirve, elegidas, tocar, suena = 'escoge' }: { d: DeMesa; sirve: (n: number) => boolean; elegidas?: number[]; tocar: (n: number, e: Element) => void; suena?: string }) {
  const { m, mio, ocupado, estado: { yo } } = d, ref = useRef<HTMLDivElement>(null), l = acomodar(m.juego, mio?.cartas ?? []);
  useAcomodo(ref, l.join());
  return (
    <div ref={ref} className="manita" role="group" aria-label={U.tuMano} data-turno={m.turno === yo.id || undefined} data-n={l.length > 21 ? 'todas' : l.length > 18 ? 'muchas' : l.length > 10 ? 'varias' : undefined}>{l.map((n, i) => (
      <button key={n} type="button" data-suena={suena} data-k={n} data-voy={elegidas?.includes(n) || undefined} aria-pressed={elegidas?.includes(n)} style={{ '--i': i } as CSSProperties} data-sirve={sirve(n) || undefined} disabled={!sirve(n) || ocupado} onClick={e => tocar(n, e.currentTarget)}>
        <span data-c={`mano ${n} ${n}`}><CartaDe juego={m.juego} n={n} /></span>
      </button>
    ))}</div>
  );
}
