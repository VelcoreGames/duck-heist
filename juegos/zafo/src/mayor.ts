const CLAVE = 'mdu_mayor';
let dijo = false;
/** Si en este aparato ya dijeron que son mayores de edad. Sin eso no se abren las cartas calientes ni el modo tragos. */
export const esMayor = () => { try { return dijo || localStorage.getItem(CLAVE) === 'si'; } catch { return dijo; } };
export const soyMayor = () => { dijo = true; try { localStorage.setItem(CLAVE, 'si'); } catch { /* opcional */ } };
