/** La dirección del juego: la de los enlaces que se comparten y donde están sus archivos. */
export const CASA = import.meta.env.BASE_URL;
/**
 * El juego se llamaba Me Debes Una y vivía en otra dirección. Esa sigue abriendo: el navegador se pasa a la nueva,
 * y se quedan ahí la app 1.2 y quien lo puso en su pantalla de inicio, porque su icono solo conoce esa.
 */
const ANTES = '/me-debes-una/';
export const enLaDeAntes = location.pathname.startsWith(ANTES);
/** La dirección con la que se abrió esta pantalla, y la otra. */
export const BASE = enLaDeAntes ? ANTES : CASA;
export const OTRA = enLaDeAntes ? CASA : ANTES;
/** Lo que dice el icono con el que se abrió: el celular no le cambia el nombre solo. */
export const nombreIcono = enLaDeAntes ? 'Me Debes Una' : 'Zafo';
