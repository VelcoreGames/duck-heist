import type { CSSProperties } from 'react';
import { sobre } from '../colores';
import { R } from '../textos';
import { acomodar, type Marca } from '../utiles';

/**
 * La escala de Sintonía, de un extremo al otro. `meta` es la marca secreta, con sus tres zonas de puntos;
 * con `mover` se puede arrastrar la mía, y `marcas` es dónde la puso cada quien.
 */
export function Escala({ extremos, meta = null, valor = null, mover, marcas = [] }: { extremos: string[]; meta?: number | null; valor?: number | null; mover?: (v: number) => void; marcas?: Marca[] }) {
  const puestas = acomodar(marcas), pisos = Math.max(0, ...puestas.map(m => m.piso + 1));
  return (
    <div className="escala">
      <div className="escala-riel">
        <div className="escala-zonas" role={meta === null ? undefined : 'img'} aria-label={meta === null ? undefined : R.laMarca(meta)}>
          {meta !== null && [20, 12, 5].map(d => <i key={d} style={{ left: `${meta - d}%`, width: `${d * 2}%` }} />)}
        </div>
        {meta !== null && <b className="escala-meta" style={{ left: `${meta}%` }} />}
        {mover && valor !== null && <input type="range" min={0} max={100} value={valor} aria-label={R.dondeVa} aria-valuetext={`${valor} de 100, de ${extremos[0]} a ${extremos[1]}`} onChange={e => mover(Number(e.target.value))} />}
      </div>
      {pisos > 0 && <div className="escala-gente" style={{ height: pisos * 34 }}>{puestas.map(m => <span key={m.id} role="img" aria-label={R.marcaDe(m.nombre, m.valor)} style={{ left: `${m.valor}%`, top: m.piso * 34, background: m.color, color: sobre(m.color) } as CSSProperties}>{m.nombre.slice(0, 1).toUpperCase()}</span>)}</div>}
      <div className="escala-extremos"><span>{extremos[0]}</span><span>{extremos[1]}</span></div>
    </div>
  );
}
