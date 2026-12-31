import type { CSSProperties } from 'react';
import { Figura } from './Naipe';

/** Los corazones, lunas, hojas y soles del juego que suben despacio detrás de las pantallas donde se espera. */
export function Fondo() {
  return <div className="fondo" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => (
    <i key={i} style={{ left: `${(i * 37 + 4) % 96}%`, width: 34 + ((i * 23) % 40), '--dura': `${17 + ((i * 7) % 11)}s`, '--va': `${-(i * 5.3) % 26}s`, '--giro': `${(i % 2 ? 1 : -1) * (60 + i * 14)}deg` } as CSSProperties}><Figura palo={i % 4} /></i>
  ))}</div>;
}
