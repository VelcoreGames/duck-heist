import { useEffect, type CSSProperties } from 'react';
import { sobre } from '../colores';
import { confeti, estalla, useSube } from '../efectos';
import { suena } from '../sonidos';
import { T } from '../textos';
import { Icono } from './Icono';
import { Cara, useColores } from './Persona';

/** Alguien en el podio. `i`: su lugar en la sala, de donde salen su color y su cara. */
export interface EnPodio { id: string; nombre: string; i: number; puntos: number; lugar: number; yo?: boolean; detalle?: string; }

/** Suena y truena el confeti cuando sube quien ganó. Si gané yo, hay más. */
export function useFiesta(gane: boolean) {
  useEffect(() => suena(gane ? 'gana' : 'termina', { cuando: 0.3 }), [gane]);
  useEffect(() => {
    const t = [setTimeout(() => { for (const c of document.querySelectorAll('.escalon .corona')) estalla(c, ['#ffc42e', '#fff', '#ff8432'], 18); confeti(gane ? 120 : 50); }, 1350)];
    if (gane) t.push(setTimeout(() => confeti(90), 2300), setTimeout(() => confeti(70), 3400));
    return () => t.forEach(clearTimeout);
  }, [gane]);
}

/** Los tres primeros suben en sus escalones, del tercero al primero; los demás van en lista. `chico`: cuando abajo va algo más. */
export function Podio({ orden, chico = false }: { orden: EnPodio[]; chico?: boolean }) {
  const color = useColores();
  // El primer lugar va al centro.
  const podio = orden.length > 2 ? [orden[1], orden[0], orden[2]] : orden, alto = { 1: 1, 2: 0.72, 3: 0.52 };
  return <>
    <div className="podio" data-chico={chico || undefined}>{podio.map(j => {
      const tarda = 3 - Math.min(j.lugar, 3);
      return (
        <div key={j.id} className="escalon" style={{ '--alto': alto[j.lugar as 1 | 2 | 3] ?? alto[3], '--color': color(j.i), '--sobre': sobre(color(j.i)), animationDelay: `${tarda * 0.35}s` } as CSSProperties}>
          <span className="escalon-cara">{j.lugar === 1 && <span className="corona"><Icono de="corona" tam={34} /></span>}<Cara i={j.i} grande /></span><b className="nombre">{j.nombre}</b>
          <div className="barra"><Cuantos n={j.puntos} espera={tarda * 350 + 200} /><small>{T.lugar(j.lugar)}</small></div>
        </div>
      );
    })}</div>
    {orden.length > 3 && <ol className="marcador">{orden.slice(3).map(j => (
      <li key={j.id} data-yo={j.yo || undefined}><span className="lugar">{T.lugar(j.lugar)}</span><Cara i={j.i} /><span className="nombre"><b>{j.nombre}</b>{j.detalle && <small>{j.detalle}</small>}</span><span className="puntos">{j.puntos}</span></li>
    ))}</ol>}
  </>;
}

/** Los puntos de alguien, que se cuentan mientras sube su escalón. */
const Cuantos = ({ n, espera }: { n: number; espera: number }) => <span>{useSube(n, { desde: 0, espera, dura: 800 })}</span>;
