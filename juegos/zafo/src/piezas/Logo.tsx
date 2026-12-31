import { T } from '../textos';
import L from '../logo.json';

/** El nombre del juego en cuatro cartas; la última se zafa. El mismo dibujo de los iconos (herramientas/logo.mjs). */
export function Logo() {
  return (
    <svg className="logo" viewBox="-16.5 -21 149.5 49" role="img" aria-label={T.nombre}>
      {L.fichas.map((f, i) => (
        <g key={f.letra} transform={i < 3 ? `translate(${i * 35} 0)` : 'translate(112 3.5) rotate(15)'}>
          <g className={`logo-${i + 1}`}><rect x={-L.ancho / 2} y={-L.alto / 2} width={L.ancho} height={L.alto} rx={L.radio} fill={f.fondo} /><path fill={f.tinta} d={f.d} /></g>
        </g>
      ))}
    </svg>
  );
}
