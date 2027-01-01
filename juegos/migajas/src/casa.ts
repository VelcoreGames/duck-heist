/** La dirección del juego, con diagonal al final. */
export const CASA: string = import.meta.env?.BASE_URL ?? '/migajas/';
declare const __NOMBRE__: string; declare const __LEMA__: string;
export const NOMBRE = typeof __NOMBRE__ === 'undefined' ? 'Migajas' : __NOMBRE__, LEMA = typeof __LEMA__ === 'undefined' ? '' : __LEMA__;
/** Para avisarle a la pantalla que algo cambió. */
export function avisos() { const oyen = new Set<() => void>(); return { oye: (f: () => void) => { oyen.add(f); return () => { oyen.delete(f); }; }, avisa: () => oyen.forEach(f => f()) }; }
export const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('') + Date.now().toString(36);
