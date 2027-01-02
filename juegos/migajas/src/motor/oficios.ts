// En qué trabaja la gente que sale de la semilla: cómo viste, dónde trabaja, qué hay en su casa y qué le gusta. Lo que cuenta de lo suyo está en chambas.ts.
import type { Bolsa, Cosa } from './datos.ts';

export type Lugar = 'casa' | 'cantina' | 'muelle' | 'astillero' | 'mina' | 'fragua' | 'guardia' | 'faro' | 'huerto' | 'colmenas' | 'escuela' | 'pintura' | 'alfar' | 'panteon' | 'bodega' | 'hierbas';
export type Sena = 'lentes' | 'cicatriz' | 'bufanda' | 'flor' | 'parche';
/** [él|ella] según quién sea; {cantina} es la de su pueblo. */
export interface Oficio {
  nombre: string; /** En qué pueblos puede tocar: 0 pescadores, 1 mineros, 2 herreros. Repetido, toca más. */ en: number[]; lugar: Lugar; /** Cómo lo dice un chismoso: "a Fulano lo encuentras…". */ donde: string;
  ropa: number[]; estilo: [el: number[], ella: number[]]; gorro: (number | 'marino' | 'visera')[]; mandil: number; /** Qué tan seguido trae cada seña. */ trae?: Partial<Record<Sena, number>>;
  /** Qué tanto dinero tiene: 0 poco, 1 regular, 2 bien. */ rico: number; /** Los muebles de su oficio, con las letras de trazos.ts. */ casa: string; /** Lo que trae a la casa cada mañana cuando ya viven juntos. */ da: Bolsa; ama: Cosa[]; gusta: Cosa[]; odia: Cosa[];
}
export const OFICIO = {
  pescador: {
    nombre: '[Pescador|Pescadora]', en: [0, 1, 2], lugar: 'muelle', donde: 'entre las redes', ropa: [1, 2, 7, 5], estilo: [[0, 2, 2], [2, 2, 0]], gorro: [0, 0, 'marino', 'marino', 2], mandil: .1, trae: { cicatriz: .15 }, rico: 0, casa: 'krkk',
    da: { pescado: 3 }, ama: ['vino', 'empanada'], gusta: ['pan', 'flor', 'perla'], odia: ['piedra', 'fibra'],
  },
  buzo: {
    nombre: '[Buzo|Buza] de perlas', en: [0], lugar: 'muelle', donde: 'en la orilla, secándose al sol', ropa: [2, 1, 7], estilo: [[0, 2], [2, 0]], gorro: [0, 0, 0, 3], mandil: 0, trae: { cicatriz: .3 }, rico: 1, casa: 'kre',
    da: { pescado: 2, fibra: 2 }, ama: ['pan_bayas', 'vino'], gusta: ['empanada', 'flor', 'pan', 'platano'], odia: ['perla', 'piedra'],
  },
  carpintero: {
    nombre: '[Carpintero|Carpintera] de ribera', en: [0, 0, 2], lugar: 'astillero', donde: 'donde se oye el martillo, entre las tablas', ropa: [5, 3, 0, 7], estilo: [[1, 1, 0], [1, 0, 2]], gorro: [0, 0, 0, 4, 3], mandil: .5, rico: 1, casa: 'wke',
    da: { madera: 8 }, ama: ['pan_platano', 'hierro'], gusta: ['madera', 'pan', 'vino', 'empanada'], odia: ['piedra', 'baya'],
  },
  geologo: {
    nombre: '[Geólogo|Geóloga] de la mina', en: [1], lugar: 'mina', donde: 'en los montones de piedra, con la nariz pegada al suelo', ropa: [8, 3, 5], estilo: [[1, 0], [1, 0]], gorro: [0, 0, 2, 4], mandil: 0, trae: { lentes: .6 }, rico: 2, casa: 'eewm',
    da: { cobre: 3 }, ama: ['perla', 'cobre'], gusta: ['vino', 'pan_bayas', 'hierro', 'piedra'], odia: ['flor', 'pescado'],
  },
  minero: {
    nombre: '[Minero|Minera]', en: [1, 1, 2], lugar: 'mina', donde: 'con las carretas, sacudiéndose la tierra', ropa: [6, 8, 7, 5], estilo: [[0, 1, 0], [0, 1]], gorro: [3, 3, 0, 'visera'], mandil: 0, trae: { cicatriz: .4 }, rico: 0, casa: 'kkw',
    da: { piedra: 5, cobre: 1 }, ama: ['empanada', 'vino'], gusta: ['pan', 'pan_platano', 'cobre', 'pescado'], odia: ['piedra', 'flor'],
  },
  medico: {
    nombre: '[Médico|Médica] del pueblo', en: [0, 1, 1, 2], lugar: 'casa', donde: 'en su consultorio', ropa: [6, 1, 7], estilo: [[3, 3, 1], [3, 1]], gorro: [0, 0, 0, 4], mandil: .2, trae: { lentes: .55 }, rico: 2, casa: 'bxxe',
    da: { baya: 5, fibra: 2 }, ama: ['vino', 'pan_bayas'], gusta: ['flor', 'empanada', 'pan', 'baya'], odia: ['piedra', 'hierro'],
  },
  cantante: {
    nombre: 'Cantante de {cantina}', en: [0, 1, 1, 2], lugar: 'cantina', donde: 'en la cantina, ya que se mete el sol', ropa: [9, 4, 0, 6], estilo: [[1, 1, 3], [4, 4, 4]], gorro: [0, 0, 0, 0, 4], mandil: 0, trae: { flor: .7 }, rico: 1, casa: 'Mem',
    da: { vino: 1, platano: 2 }, ama: ['flor', 'perla'], gusta: ['vino', 'pan_platano', 'pan', 'baya'], odia: ['pescado', 'madera'],
  },
  guardia: {
    nombre: 'Guardia, antes soldado', en: [0, 1, 2, 2], lugar: 'guardia', donde: 'en la entrada, con cara de pocos amigos', ropa: [5, 6, 0], estilo: [[3, 3, 1], [3, 1]], gorro: [0, 0, 4, 0], mandil: 0, trae: { cicatriz: .8, parche: .08 }, rico: 0, casa: 'kke',
    da: { piedra: 6, pescado: 1 }, ama: ['empanada', 'hierro'], gusta: ['pan', 'vino', 'pescado', 'pan_platano'], odia: ['flor', 'fibra'],
  },
  herrero: {
    nombre: '[Armero|Armera]', en: [1, 2, 2], lugar: 'fragua', donde: 'dándole al yunque', ropa: [0, 6, 8], estilo: [[0, 1], [0, 0, 1]], gorro: [3, 3, 'visera', 0], mandil: .9, trae: { cicatriz: .2 }, rico: 1, casa: 'wkY',
    da: { hierro: 3 }, ama: ['hierro', 'pan_bayas'], gusta: ['vino', 'cobre', 'empanada', 'pan'], odia: ['fibra', 'platano'],
  },
  farero: {
    nombre: '[Farero|Farera]', en: [0, 2], lugar: 'faro', donde: 'de noche, al pie del faro', ropa: [2, 1, 7, 4], estilo: [[2, 3], [2, 3]], gorro: [4, 4, 0, 'marino'], mandil: 0, trae: { bufanda: .7 }, rico: 1, casa: 'eee',
    da: { trigo: 5 }, ama: ['pan_bayas', 'flor'], gusta: ['vino', 'perla', 'pan', 'baya'], odia: ['hierro', 'cobre'],
  },
  hortelano: {
    nombre: '[Hortelano|Hortelana]', en: [0, 1, 2], lugar: 'huerto', donde: 'en su huerto, de rodillas', ropa: [5, 3, 7, 2], estilo: [[0, 1, 0], [0, 4, 0]], gorro: [2, 2, 2, 3], mandil: .5, rico: 0, casa: 'kMM',
    da: { trigo: 6 }, ama: ['pan', 'pan_platano'], gusta: ['flor', 'vino', 'baya', 'empanada'], odia: ['hierro', 'piedra'],
  },
  boticario: {
    nombre: '[Boticario|Boticaria]', en: [0, 1, 2], lugar: 'hierbas', donde: 'cortando hierbas junto a su casa', ropa: [2, 4, 7, 5], estilo: [[1, 2, 3], [1, 4, 2]], gorro: [0, 0, 3], mandil: .7, trae: { lentes: .45 }, rico: 1, casa: 'xxxe',
    da: { baya: 4, flor: 2 }, ama: ['flor', 'vino'], gusta: ['baya', 'pan_bayas', 'fibra', 'pan'], odia: ['hierro', 'madera'],
  },
  costurero: {
    nombre: '[Sastre|Costurera]', en: [0, 1, 2], lugar: 'casa', donde: 'en su casa, junto al telar', ropa: [4, 9, 2, 3], estilo: [[1, 1, 3], [4, 4, 1]], gorro: [0, 0, 0, 3], mandil: .3, trae: { lentes: .4 }, rico: 1, casa: 'zzem',
    da: { fibra: 8 }, ama: ['perla', 'flor'], gusta: ['fibra', 'vino', 'pan_bayas', 'pan'], odia: ['pescado', 'piedra'],
  },
  maestro: {
    nombre: '[Maestro|Maestra] de escuela', en: [0, 1, 2], lugar: 'escuela', donde: 'en la mañana, dando clase al aire libre', ropa: [1, 7, 4, 8], estilo: [[1, 2, 3], [1, 2, 4]], gorro: [0, 0, 0, 4], mandil: 0, trae: { lentes: .65 }, rico: 0, casa: 'eeeem',
    da: { platano: 2, flor: 2, baya: 2 }, ama: ['pan_bayas', 'pan_platano'], gusta: ['flor', 'pan', 'vino', 'madera'], odia: ['cobre', 'pescado'],
  },
  cartografo: {
    nombre: '[Cartógrafo|Cartógrafa]', en: [0, 1, 2], lugar: 'casa', donde: 'en su casa, entre mapas', ropa: [1, 3, 8, 7], estilo: [[3, 1, 1], [3, 1]], gorro: [0, 4, 2, 0], mandil: 0, trae: { lentes: .5, bufanda: .25 }, rico: 2, casa: 'eemwe',
    da: { fibra: 3, platano: 2, piedra: 2 }, ama: ['vino', 'perla'], gusta: ['pan_platano', 'empanada', 'cobre', 'pan'], odia: ['baya', 'pescado'],
  },
  apicultor: {
    nombre: '[Apicultor|Apicultora]', en: [0, 1, 2], lugar: 'colmenas', donde: 'donde zumba, con las colmenas', ropa: [3, 7, 5, 8], estilo: [[0, 2], [0, 4, 2]], gorro: [2, 2, 2], mandil: .4, rico: 1, casa: 'kxM',
    da: { flor: 3, baya: 2 }, ama: ['flor', 'pan'], gusta: ['baya', 'platano', 'vino', 'pan_bayas'], odia: ['hierro', 'pescado'],
  },
  pintor: {
    nombre: '[Pintor|Pintora]', en: [0, 1, 2], lugar: 'pintura', donde: 'con su caballete, buscando la luz', ropa: [7, 9, 4, 1], estilo: [[0, 1, 2], [0, 1, 4]], gorro: [4, 4, 0, 3], mandil: .6, trae: { bufanda: .4 }, rico: 0, casa: 'qqeM',
    da: { flor: 2, madera: 4 }, ama: ['vino', 'baya'], gusta: ['flor', 'perla', 'pan_bayas', 'pan'], odia: ['cobre', 'piedra'],
  },
  alfarero: {
    nombre: '[Alfarero|Alfarera]', en: [0, 1, 2], lugar: 'alfar', donde: 'junto a su horno de barro', ropa: [8, 7, 3, 2], estilo: [[0, 1], [0, 4, 1]], gorro: [3, 3, 0, 0], mandil: .9, rico: 1, casa: 'xMMk',
    da: { piedra: 5, flor: 1 }, ama: ['pan_bayas', 'madera'], gusta: ['flor', 'pan', 'vino', 'empanada'], odia: ['hierro', 'cobre'],
  },
  enterrador: {
    nombre: '[Enterrador|Enterradora]', en: [0, 1, 2], lugar: 'panteon', donde: 'en el panteón, barriendo entre las tumbas', ropa: [6, 6, 4, 7], estilo: [[3, 3, 1], [3, 3, 4]], gorro: [0, 4, 2, 0], mandil: 0, trae: { bufanda: .3 }, rico: 1, casa: 'keM',
    da: { piedra: 4, flor: 2 }, ama: ['empanada', 'flor'], gusta: ['vino', 'pan', 'pan_platano', 'madera'], odia: ['piedra', 'hierro'],
  },
  contrabandista: {
    nombre: 'Comerciante. Eso dice', en: [0, 1, 2], lugar: 'bodega', donde: 'entre los barriles, hablando quedito', ropa: [6, 9, 1, 8], estilo: [[3, 1, 1], [3, 1]], gorro: [4, 3, 0, 2], mandil: 0, trae: { cicatriz: .5, parche: .15, bufanda: .2 }, rico: 2, casa: 'kkkek',
    da: { vino: 1, fibra: 2 }, ama: ['perla', 'vino'], gusta: ['cobre', 'hierro', 'empanada', 'pan_platano'], odia: ['piedra', 'fibra'],
  },
} satisfies Record<string, Oficio>;
export type Chamba = keyof typeof OFICIO;
export const CHAMBAS = Object.keys(OFICIO) as Chamba[];
