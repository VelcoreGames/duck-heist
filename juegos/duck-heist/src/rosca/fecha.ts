// Cuándo hay rosca: del 2 al 10 de enero de cada año, con la fecha del aparato. Al pasar esos días se quita sola.
export const PRIMERO = 2, ULTIMO = 10;
export const hayRosca = (d = new Date()) => d.getMonth() === 0 && d.getDate() >= PRIMERO && d.getDate() <= ULTIMO;
/** Cuántos días le quedan después de hoy. Cero es el último día. */
export const quedanDias = (d = new Date()) => hayRosca(d) ? ULTIMO - d.getDate() : 0;
