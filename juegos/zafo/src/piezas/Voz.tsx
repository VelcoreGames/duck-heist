import { useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { Explicando } from '../pantallas';
import { A } from '../textosAjustes';
import { alCambiarVoz, calla, di, hayVoz, ponerVoz, vozPrendida } from '../voz';
import { Icono } from './Icono';

/** El interruptor para que este celular lea las preguntas. Si el aparato no trae voz, no sale. */
export function Voz({ solo = false }: { /** Cuando juegan con un solo celular. */ solo?: boolean }) {
  const [si, setSi] = useState(vozPrendida);
  if (!hayVoz) return null;
  return (
    <label className="renglon interruptor">
      <span className="renglon-icono f-pregunta"><Icono de="leer" /></span>
      <span className="renglon-texto"><b>{A.voz}</b><small>{solo ? A.vozSolo : A.vozSub}</small></span>
      <input type="checkbox" role="switch" checked={si} onChange={e => { setSi(e.target.checked); ponerVoz(e.target.checked); if (e.target.checked) di(A.vozPrueba); }} />
    </label>
  );
}

/** Lee en cuanto sale algo nuevo, si la voz está prendida. Mientras se explica el juego se espera. */
export function useLee(texto: string) {
  const explican = useContext(Explicando);
  useSyncExternalStore(alCambiarVoz, vozPrendida); // la pantalla se vuelve a dibujar con la bocina, o sin ella
  useEffect(() => {
    if (!texto || explican || document.hidden || !vozPrendida()) return;
    const t = setTimeout(() => di(texto), 500); // que primero acabe de caer la carta
    return () => { clearTimeout(t); calla(); };
  }, [texto, explican]);
}

/** La bocina para oírla otra vez. Solo sale con la voz prendida. */
export const Repite = ({ texto, suelta = false }: { texto: string; /** Encima de una carta, en la esquina. */ suelta?: boolean }) => (
  <button type="button" className="repite" data-suena="" data-suelta={suelta || undefined} aria-label={A.otraVez} onClick={() => di(texto)}><Icono de="sonido" tam={24} /></button>
);
export const seOye = (texto: string) => !!texto && vozPrendida();
