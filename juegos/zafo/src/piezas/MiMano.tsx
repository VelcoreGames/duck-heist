import { useRef, type CSSProperties } from 'react';
import { acomodar } from '../baraja';
import { useAcomodo } from '../efectos';
import type { DeMesa } from '../mesas';
import { U } from '../textos';
import { CartaDe } from './Baraja';

/** Mi mano, acomodada. `sirve` dice cuáles se pueden tocar; sin ayuda son todas, y cada quien ve cuál va. En los juegos donde se escogen varias, `elegidas` son las que llevo. */
export function MiMano({ d, sirve, luce = sirve, elegidas, tocar, suena = 'escoge', activa = d.m.turno === d.estado.yo.id, orden = l => acomodar(d.m.juego, l), de, marca }: {
  d: DeMesa; sirve: (n: number) => boolean; elegidas?: number[]; tocar: (n: number, e: Element) => void; suena?: string;
  /** Cuáles se levantan, si no son las mismas que se pueden tocar. */
  luce?: (n: number) => boolean;
  /** Si ahorita toca escoger de la mano. Cuando no, se ve tal cual, sin levantar ni apagar ninguna. */
  activa?: boolean;
  orden?: (l: number[]) => number[];
  /** De dónde llegan las nuevas cuando no salen del mazo. */
  de?: string;
  marca?: (n: number) => string | undefined;
}) {
  const { mio, m, ocupado } = d, ref = useRef<HTMLDivElement>(null), l = orden(mio?.cartas ?? []);
  useAcomodo(ref, l.join());
  return (
    <div ref={ref} className="manita" role="group" aria-label={U.tuMano} data-turno={activa || undefined} data-n={l.length > 21 ? 'todas' : l.length > 18 ? 'muchas' : l.length > 10 ? 'varias' : undefined}>{l.map((n, i) => (
      <button key={n} type="button" data-suena={suena} data-k={n} data-voy={elegidas?.includes(n) || undefined} aria-pressed={elegidas?.includes(n)} style={{ '--i': i } as CSSProperties} data-sirve={(activa && luce(n)) || undefined} data-marca={marca?.(n)} disabled={!sirve(n) || ocupado} onClick={e => tocar(n, e.currentTarget)}>
        <span data-c={`mano ${n} ${n}`} data-de={de}><CartaDe juego={m.juego} n={n} /></span>
      </button>
    ))}</div>
  );
}
