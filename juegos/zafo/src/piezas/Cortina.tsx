import { useEffect } from 'react';
import type { Tipo } from '../tipos';
import { modoDe } from '../textos';
import { IconoModo } from './Trazos';

/** Cuánto tapa la pantalla antes de abrirse, y cuánto dura en total. */
const TAPA = 740, TODO = 1260;

/** Al empezar un juego se cierra un telón con su color y su dibujo. El juego aparece detrás justo cuando se abre, para que sus cartas caigan a la vista. */
export function Cortina({ tipo, alAbrir, alTerminar }: { tipo: Tipo; alAbrir: () => void; alTerminar: () => void }) {
  const { t, color } = modoDe(tipo);
  useEffect(() => {
    const a = setTimeout(alAbrir, TAPA), b = setTimeout(alTerminar, TODO);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <div className={`cortina f-${color}`} aria-hidden="true">
      <i className="cortina-tela" />
      <div className="cortina-centro"><IconoModo tipo={tipo} /><b data-t={t} /></div>
    </div>
  );
}
