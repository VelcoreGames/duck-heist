// Cómo se ve una persona. Los panaderos hechos antes de la 2.0 solo traen piel, pelo y ropa: lo demás se completa aquí.
export interface Aspecto {
  piel: number; /** Color del pelo. */ pelo: number; /** Color de la ropa. */ ropa: number;
  /** 0 hombre, 1 mujer. */ sexo?: number; peinado?: number; ojos?: number; barba?: number; /** Qué ropa trae. */ estilo?: number; mandil?: number; gorro?: number; /** 0 delgado, 1 medio, 2 robusto. */ cuerpo?: number;
}
export type Entero = Required<Aspecto>;
export const SEXOS = ['Hombre', 'Mujer'], CUERPOS = ['Delgada', 'Media', 'Robusta'];
export const NOMBRE_PIEL = ['Trigueña clara', 'Morena clara', 'Morena', 'Morena oscura', 'Clara', 'Negra'];
export const PEINADOS = ['Corto', 'Rapado', 'Despeinado', 'Hacia atrás', 'Rizado', 'Largo', 'Ondulado', 'Melena', 'Chongo', 'Cola', 'Trenza', 'Calvo'];
export const NOMBRE_PELO = ['Negro', 'Castaño', 'Rubio', 'Canoso', 'Pelirrojo', 'Café oscuro', 'Miel', 'Blanco', 'Vino', 'Azul noche', 'Rosa', 'Turquesa', 'Violeta', 'Verde'];
/** Del primero en adelante, los que salen de un frasco y no de nacimiento. */
export const TENIDO = 8;
export const NOMBRE_OJOS = ['Café', 'Miel', 'Verde', 'Azul', 'Gris', 'Negro'];
export const BARBAS = ['Sin barba', 'De tres días', 'Bigote', 'Candado', 'Barba corta', 'Barba larga'];
export const ESTILOS = ['Camisa', 'Chaleco', 'Suéter', 'Abrigo', 'Vestido'];
export const NOMBRE_ROPA = ['Rojo', 'Azul', 'Verde agua', 'Mostaza', 'Morado', 'Olivo', 'Negro', 'Lino', 'Óxido', 'Guinda'];
export const GORROS = ['Nada', 'Gorro de panadero', 'Sombrero de paja', 'Pañuelo', 'Boina'];
const TOPE: Entero = { piel: NOMBRE_PIEL.length - 1, pelo: NOMBRE_PELO.length - 1, ropa: NOMBRE_ROPA.length - 1, sexo: 1, peinado: PEINADOS.length - 1, ojos: NOMBRE_OJOS.length - 1, barba: BARBAS.length - 1, estilo: ESTILOS.length - 1, mandil: 1, gorro: GORROS.length - 1, cuerpo: 2 };
const FALTA: Entero = { piel: 0, pelo: 0, ropa: 0, sexo: 0, peinado: 0, ojos: 0, barba: 0, estilo: 0, mandil: 1, gorro: 1, cuerpo: 1 };
export const RASGOS = Object.keys(TOPE) as (keyof Entero)[];
/** Le pone lo que le falta y quita lo que no tiene sentido. */
export function completa(a: unknown): Entero { const q = (a && typeof a === 'object' ? a : {}) as Record<string, unknown>, o = {} as Entero; for (const k of RASGOS) { const v = q[k]; o[k] = typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(TOPE[k], Math.floor(v))) : FALTA[k]; } return o; }
export const clave = (a: Aspecto) => { const e = completa(a); return RASGOS.map(k => e[k].toString(36)).join(''); };
/** Alguien al azar, para no empezar siempre con el mismo. */
export function alAzar(n: () => number): Entero { const d = (k: number) => Math.floor(n() * k), sexo = d(2); return { piel: d(6), pelo: d(7), ropa: d(10), sexo, peinado: sexo ? [2, 4, 5, 6, 7, 8, 9, 10][d(8)] : [0, 0, 1, 2, 3, 4, 9][d(7)], ojos: d(6), barba: sexo ? 0 : [0, 0, 1, 2, 3, 4][d(6)], estilo: d(sexo ? 5 : 4), mandil: d(4) ? 1 : 0, gorro: [0, 1, 1, 3, 4][d(5)], cuerpo: d(3) }; }
