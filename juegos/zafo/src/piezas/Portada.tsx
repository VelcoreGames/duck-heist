import { useEffect, useMemo, useState } from 'react';
import { CARTAS } from '../cartas';
import { quieto } from '../efectos';
import { temporadaDe } from '../temporada';
import { Carta } from './Carta';
import { Abanico } from './Abanico';

/** Las cartas de la portada: la izquierda, el centro y la derecha. En su fecha, salen las de temporada. */
const MUESTRA = [[81, 36, 107, 60], [1, 55, 95, 106], [139, 28, 29, 146]];
function muestra() {
  const va = temporadaDe(), suyas = va ? Object.values(CARTAS).filter(c => c.temporada === va && !c.picante && c.familia !== 'pregunta').map(c => c.num) : [];
  return suyas.length < 3 ? MUESTRA : MUESTRA.map((l, i) => [suyas[i], l[1], suyas[3 + i] ?? l[2], l[3]]);
}

/** Cada tanto una se voltea y enseña otra, para que se vea de todo lo que hay. */
export function Portada() {
  const [van, setVan] = useState(0), cartas = useMemo(muestra, []);
  useEffect(() => {
    if (quieto()) return;
    const t = setInterval(() => { if (!document.hidden) setVan(n => n + 1); }, 2600);
    return () => clearInterval(t);
  }, []);
  // La del centro, la izquierda y la derecha se van turnando. Al llegar, las tres se destapan.
  const vueltas = (lugar: number) => Math.floor((van + 2 - lugar) / 3);
  return <Abanico de={(cual, lugar) => { const n = vueltas(lugar); return <div key={n} className="otra"><Carta num={cartas[cual][n % 4]} mini /></div>; }} />;
}
