// Cuánto se mueve lo que es adorno. Manda lo que la persona puso en Ajustes; mientras no lo toque, vale lo que pide su aparato
// (en Windows, apagar "Efectos de animación"; en el celular, "Quitar animaciones").
import type { Settings } from './types';

const pide = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
type Ajustes = Pick<Settings, 'reduceMotion' | 'motionChosen'>;

/** El aparato lo pide y nadie ha dicho otra cosa en Ajustes. */
export const calmaDelAparato = (s: Ajustes) => !s.motionChosen && !s.reduceMotion && !!pide?.matches;
/** Adornos quietos: fondos de los menús, entradas de las pantallas y barridos de la cámara. */
export const enCalma = (s: Ajustes) => s.reduceMotion || calmaDelAparato(s);
/** Entrar al banco, subir al tren y bajar en el elevador cuentan el atraco: solo se quedan quietas si se pide aquí, en Ajustes.
 *  Mucha gente apaga los efectos de Windows para que la compu vaya más rápido y veía esas entradas como una foto. */
export const entradaQuieta = (s: Ajustes) => s.reduceMotion;
