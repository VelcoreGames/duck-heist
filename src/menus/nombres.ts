// Los datos del juego guardan los nombres en mayúsculas. Los menús los muestran como nombres
// normales con estas funciones; los datos no se modifican.

const FIJAS: Record<string, string> = { OXXO: 'OXXO', K9: 'K9', GPS: 'GPS', DMR: 'DMR', PDW: 'PDW' };
const CHICAS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'en', 'y', 'con', 'sin', 'para', 'por', 'a']);

const mayuscula = (s: string) => s.replace(/\p{L}/u, l => l.toUpperCase());
const gritado = (s: string) => /\p{Lu}{2}/u.test(s) && !/\p{Ll}/u.test(s);

/** "CASCO DE PAN" → "Casco de pan". Con `propio`, cada palabra importante lleva mayúscula: "Capitán Honk". */
export function nombre(s: string, propio = false): string {
  if (!gritado(s)) return s;
  let primera = true;
  return s.split(/(\s+)/).map(p => {
    if (!p.trim()) return p;
    const limpia = p.replace(/[^\p{L}\p{N}]/gu, ''), minus = p.toLowerCase();
    const sale = FIJAS[limpia] ? p.replace(limpia, FIJAS[limpia]) : primera || (propio && !CHICAS.has(minus)) ? mayuscula(minus) : minus;
    primera = false;
    return sale;
  }).join('').replace(/\bpan dorado\b/gi, 'Pan Dorado').replace(/\bmasa madre\b/gi, 'Masa Madre');
}

/** Nombre de una ficha del catálogo: los jefes llevan nombre propio. */
export const nombreFicha = (f: { name: string; category?: string }) => nombre(f.name, f.category === 'bosses');

/** Frases que vienen de los datos del juego con palabras que los menús ya no usan. */
export function frase(s: string): string {
  const t = s
    .replace(/\bmigas\b/gi, 'migajas')
    .replace(/\bruns\b/gi, 'atracos').replace(/\brun\b/gi, 'atraco')
    .replace(/\bsinergias\b/gi, 'combinaciones').replace(/\bsinergia\b/gi, 'combinación')
    .replace(/\bCUAC\b/g, 'cuac')
    .replace(/\bdraft\b/gi, 'elección')
    .replace(/^\+(\d+) corazón$/i, 'Recuperas $1 corazón').replace(/^\+(\d+) corazones$/i, 'Recuperas $1 corazones');
  return gritado(t) ? nombre(t) : t.replace(/^[¡¿]?\p{L}/u, l => l.toUpperCase());
}

const TECLAS: Record<string, string> = {
  ' ': 'Espacio', arrowup: 'Flecha arriba', arrowdown: 'Flecha abajo', arrowleft: 'Flecha izquierda', arrowright: 'Flecha derecha', shift: 'Shift', control: 'Ctrl',
  alt: 'Alt', escape: 'Esc', enter: 'Enter', tab: 'Tab', backspace: 'Borrar', capslock: 'Mayús', delete: 'Supr',
};
export const tecla = (k: string) => TECLAS[k.toLowerCase()] ?? (k.length === 1 ? k.toUpperCase() : mayuscula(k.toLowerCase()));

/** Cuadros a 60 por segundo → "9:12" o "1:04:09". Sin tiempo, un guion. */
export function tiempo(frames: number): string {
  if (!frames) return '–';
  const s = Math.floor(frames / 60), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, dos = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${dos(m)}:${dos(s % 60)}` : `${m}:${dos(s % 60)}`;
}
export const numero = (n: number) => Math.round(n).toLocaleString('es-MX');
export const cuenta = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`;
