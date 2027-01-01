import { ICONO } from '../dibujos/juegos';

/** El icono a color de un juego. */
export const IconoJuego = ({ de }: { de: string }) => <svg viewBox="0 0 100 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONO[de] }} />;
