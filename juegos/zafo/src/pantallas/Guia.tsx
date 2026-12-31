import { useEffect, useState } from 'react';
import { Carta } from '../piezas/Carta';
import { Hoja } from '../piezas/Hoja';
import { Cara } from '../piezas/Persona';
import { suena } from '../sonidos';
import type { Sala } from '../tipos';
import { T } from '../textos';

const CLAVE = 'mdu_guia_v1';
export const guiaVista = () => { try { return !!localStorage.getItem(CLAVE); } catch { return true; } };
const marcarVista = () => { try { localStorage.setItem(CLAVE, '1'); } catch { /* opcional */ } };

/** Explicación en tres pasos. Sale sola la primera vez que te reparten y después se abre desde el inicio o desde el menú de la sala. */
export function Guia({ sala, rival, alTerminar, repaso = false }: { sala: Pick<Sala, 'tipo' | 'duracion'>; rival: string; alTerminar: () => void; repaso?: boolean }) {
  const [paso, setPaso] = useState(0);
  const terminar = () => { marcarVista(); alTerminar(); };
  // Al ritmo de lo que se ve en cada paso: la carta que vuela, la verde que cae y los puntos.
  useEffect(() => suena((['lanza', 'verde', 'puntos'] as const)[paso], { cuando: [0.7, 0.55, 0.2][paso] }), [paso]);
  const g = T.guia;
  const ultimo = paso === g.pasos.length - 1;
  const { titulo, texto } = g.pasos[paso];

  return (
    <Hoja titulo={titulo} completa sinCerrar={!repaso} alCerrar={terminar}>
      <div key={paso} className="guia-escena" aria-hidden="true">
        {paso === 0 && <>
          <div className="guia-rival"><Cara nombre={rival} i={1} grande /><b>{rival}</b></div>
          <div className="guia-lanza"><Carta num={1} mini /></div>
        </>}
        {paso === 1 && <>
          <div className="guia-debajo"><Carta num={1} mini /></div>
          <div className="guia-encima"><div className="golpe-guia"><Carta num={139} mini /></div></div>
        </>}
        {paso === 2 && <div className="guia-puntos">
          {(sala.tipo === 'caliente' ? [...g.puntos.slice(0, 2), g.pasarGratis] : g.puntos).map(p => <div key={p.n} className={`f-${p.color}`}><b>{p.n}</b><span>{p.t}</span></div>)}
        </div>}
      </div>
      <div className="columna">
        <p className="guia-texto" aria-live="polite">{texto(sala.duracion)}</p>
        <div className="guia-avance" role="img" aria-label={g.avance(paso + 1, g.pasos.length)}>{g.pasos.map((p, i) => <i key={p.titulo} data-aqui={i === paso || undefined} />)}</div>
        <button type="button" className="boton amarillo" onClick={() => (ultimo ? terminar() : setPaso(paso + 1))}>{ultimo ? (repaso ? g.listo : g.fin) : g.siguiente}</button>
        {/* El espacio se queda para que el botón de arriba no brinque en el último paso. */}
        {!repaso && <button type="button" className="enlace" style={ultimo ? { visibility: 'hidden' } : undefined} onClick={terminar}>{g.saltar}</button>}
      </div>
    </Hoja>
  );
}
