// Los climas de las islas: qué crece, qué hay en el suelo, cómo se siente estar ahí y qué pan sale de ese lugar.
import { C, S, type Cosa } from './datos.ts';
import type { Clima } from './tipos.ts';

export const BIOMAS = ['bosque', 'tropical', 'sabana', 'sierra', 'sakura', 'otono', 'desierto', 'pantano', 'nevado', 'volcan', 'ceniza', 'mar'] as const;
export type Bioma = typeof BIOMAS[number];
/** Cómo se forma el terreno. Los umbrales van de 0 a 1: menos es más de eso. */
export interface Terreno {
  rx: number; ry: number; /** Qué tan mordida la orilla. */ muerde: number; pena: number; bosque: number; arbol: number; palma: number; baya: number; trigo: number; roca: number; hierba: number;
  /** Flores de más, palmeras tierra adentro y la planta que solo se da aquí. */ flor?: number; palmar?: number; fruto?: number;
  /** Charcas, hielo o lava tierra adentro, y lo que las rodea. */ charca?: { que: number; umbral: number; orilla?: number };
}
export interface DatoBioma {
  nombre: string; /** Lo que se lee al llegar por primera vez. */ dice: string; /** Lo que hay que saber antes de bajar. */ ojo?: string; /** Nombres que puede llevar la isla. */ nombres: string[]; jabali: string; terreno: Terreno;
  /** La planta que solo se da aquí. */ fruto?: { cosa: Cosa; nombre: string; verbo: string; da: [number, number] };
  /** Cómo se llaman aquí los árboles. */ arbol: string; /** Cómo se ve la lluvia y la tormenta en este lugar. */ clima?: Partial<Record<Clima, [icono: string, nombre: string]>>;
  /** Color en la carta. */ tinta: string;
}
export const BIOMA: Record<Bioma, DatoBioma> = {
  bosque: { nombre: 'Bosque', dice: 'Encinos viejos, bayas y trigo silvestre', nombres: ['Isla del Encino', 'Isla Monteverde', 'Isla del Cuervo', 'Isla Madreselva', 'Isla del Leñador', 'Isla Musgo'], jabali: 'Jabalí', arbol: 'Encino', tinta: '#5f7f3c',
    terreno: { rx: 41, ry: 38, muerde: .55, pena: .67, bosque: .5, arbol: .26, palma: .1, baya: .035, trigo: .03, roca: .022, hierba: .1 } },
  tropical: { nombre: 'Selva tropical', dice: 'Palmeras por todos lados: aquí no falta el plátano', nombres: ['Cayo Pelícano', 'Isla Tortuga', 'Cayo Mamey', 'Isla del Coco', 'Isla Huracán', 'Cayo Perdido'], jabali: 'Jabalí de playa', arbol: 'Ceiba', tinta: '#3f9a5a',
    terreno: { rx: 42, ry: 37, muerde: .62, pena: .7, bosque: .5, arbol: .2, palma: .2, baya: .022, trigo: .024, roca: .018, hierba: .13, palmar: .07, flor: .03, charca: { que: S.agua, umbral: .76, orilla: S.arena } } },
  sabana: { nombre: 'Sabana', dice: 'Pastizal seco y trigo que crece solo', nombres: ['Isla Pajonal', 'Isla del Coyote', 'Isla Amarilla', 'Isla de la Siega', 'Isla Espiga', 'Isla del Tejón'], jabali: 'Jabalí pinto', arbol: 'Mezquite', tinta: '#b39a4a',
    terreno: { rx: 43, ry: 34, muerde: .62, pena: .6, bosque: .56, arbol: .2, palma: .13, baya: .022, trigo: .022, roca: .03, hierba: .08 } },
  sierra: { nombre: 'Sierra', dice: 'Pinos, niebla y mucha piedra', nombres: ['Isla Peñasco', 'Isla del Halcón', 'Isla Cumbre Rota', 'Isla Granito', 'Isla del Eco', 'Isla Risco Alto'], jabali: 'Jabalí acorazado', arbol: 'Pino', tinta: '#4c6656',
    terreno: { rx: 37, ry: 41, muerde: .7, pena: .56, bosque: .54, arbol: .24, palma: .06, baya: .024, trigo: .02, roca: .034, hierba: .07 } },
  sakura: { nombre: 'Bosque de sakuras', dice: 'Cerezos en flor. Con sus pétalos se hace un pan que enamora', nombres: ['Isla de los Cerezos', 'Isla Pétalo', 'Isla de las Mil Flores', 'Isla Rosada', 'Isla del Suspiro', 'Isla Primavera'], jabali: 'Jabalí blanco', arbol: 'Cerezo', tinta: '#d98aa4',
    fruto: { cosa: 'petalo', nombre: 'Rama de cerezo en flor', verbo: 'Juntar pétalos', da: [2, 3] },
    terreno: { rx: 41, ry: 38, muerde: .58, pena: .68, bosque: .47, arbol: .25, palma: .09, baya: .018, trigo: .03, roca: .022, hierba: .09, flor: .05, fruto: .024, charca: { que: S.agua, umbral: .75 } } },
  otono: { nombre: 'Bosque de otoño', dice: 'Hojas rojas en el suelo y calabazas entre la hierba', nombres: ['Isla Hojarasca', 'Isla del Ocaso', 'Isla de Octubre', 'Isla Ámbar', 'Isla Melancolía', 'Isla Castaña'], jabali: 'Jabalí pardo', arbol: 'Arce', tinta: '#c4692e',
    fruto: { cosa: 'calabaza', nombre: 'Calabaza', verbo: 'Recoger', da: [1, 2] },
    terreno: { rx: 41, ry: 38, muerde: .6, pena: .66, bosque: .46, arbol: .27, palma: .09, baya: .03, trigo: .032, roca: .022, hierba: .09, fruto: .022 } },
  desierto: { nombre: 'Desierto', dice: 'Dunas, saguaros y uno que otro oasis', ojo: 'De día el calor da hambre más rápido. Busca techo o come pan de tuna', nombres: ['Isla de la Sed', 'Isla Salitre', 'Isla Espejismo', 'Isla de los Huesos', 'Isla Duna Larga', 'Isla del Alacrán'], jabali: 'Pecarí', arbol: 'Saguaro', tinta: '#dcb36a',
    fruto: { cosa: 'tuna', nombre: 'Nopal con tunas', verbo: 'Cortar tunas', da: [2, 3] }, clima: { lluvia: ['signo:polvo', 'Viento con arena'], tormenta: ['signo:polvo', 'Tormenta de arena'] },
    terreno: { rx: 43, ry: 37, muerde: .5, pena: .62, bosque: .58, arbol: .085, palma: .03, baya: .004, trigo: .008, roca: .04, hierba: .03, fruto: .026, charca: { que: S.agua, umbral: .79, orilla: S.pasto } } },
  pantano: { nombre: 'Pantano', dice: 'Agua quieta, lodo y hongos que brillan de noche', ojo: 'En el lodo caminas lento', nombres: ['Isla Ciénaga', 'Isla del Sapo', 'Isla Aguas Negras', 'Isla del Ahogado', 'Isla Mangle', 'Isla de la Bruja'], jabali: 'Jabalí del lodo', arbol: 'Ahuehuete', tinta: '#5a6a3e',
    fruto: { cosa: 'hongo', nombre: 'Hongos de pantano', verbo: 'Recoger', da: [2, 3] },
    terreno: { rx: 42, ry: 39, muerde: .78, pena: .7, bosque: .44, arbol: .2, palma: .02, baya: .014, trigo: .012, roca: .018, hierba: .14, fruto: .03, charca: { que: S.agua, umbral: .63, orilla: S.lodo } } },
  nevado: { nombre: 'Tierra nevada', dice: 'Pinos cubiertos de nieve y lagos que se pueden cruzar a pie', ojo: 'De noche y con nevada el frío quita vida. Fuego, techo o algo que caliente', nombres: ['Isla Ventisca', 'Isla Escarcha', 'Isla del Invierno', 'Isla Colmillo Blanco', 'Isla del Silencio', 'Isla de la Viuda'], jabali: 'Jabalí lanudo', arbol: 'Pino nevado', tinta: '#dfe8ee',
    fruto: { cosa: 'pinon', nombre: 'Piñonero', verbo: 'Juntar piñones', da: [2, 3] }, clima: { lluvia: ['signo:nieve', 'Nevada'], tormenta: ['signo:nieve', 'Ventisca'] },
    terreno: { rx: 40, ry: 39, muerde: .64, pena: .61, bosque: .48, arbol: .22, palma: 0, baya: .02, trigo: .01, roca: .03, hierba: .04, fruto: .024, charca: { que: S.hielo, umbral: .68 } } },
  volcan: { nombre: 'Volcán', dice: 'Roca negra, ceniza y ríos de lava', ojo: 'La lava no se cruza. Hay mucho mineral', nombres: ['Isla Rescoldo', 'Isla del Diablo', 'Isla Fogón', 'Isla Boca de Fuego', 'Isla Tizne', 'Isla Brasa'], jabali: 'Jabalí tiznado', arbol: 'Árbol quemado', tinta: '#7a3a34',
    fruto: { cosa: 'chile', nombre: 'Mata de chile', verbo: 'Cortar chiles', da: [2, 3] }, clima: { lluvia: ['signo:polvo', 'Lluvia de ceniza'], tormenta: ['signo:tormenta', 'Tormenta de ceniza'] },
    terreno: { rx: 39, ry: 39, muerde: .6, pena: .58, bosque: .56, arbol: .13, palma: .015, baya: .006, trigo: .008, roca: .05, hierba: .035, fruto: .026, charca: { que: S.lava, umbral: .7, orilla: S.tierra } } },
  ceniza: { nombre: 'Puerto maldito', dice: 'Aquí se esconde Don Rancio', nombres: ['Puerto del Traidor'], jabali: 'Jabalí del puerto', arbol: 'Árbol seco', tinta: '#4a4650',
    terreno: { rx: 36, ry: 36, muerde: .5, pena: .55, bosque: .6, arbol: .16, palma: .05, baya: .015, trigo: .012, roca: .03, hierba: .06 } },
  mar: { nombre: 'Mar abierto', dice: '', nombres: ['Mar abierto'], jabali: '', arbol: '', tinta: '#27566a', terreno: { rx: 1, ry: 1, muerde: 0, pena: 1, bosque: 1, arbol: 0, palma: 0, baya: 0, trigo: 0, roca: 0, hierba: 0 } },
};
export const climaDe = (b: Bioma, que: Clima): [string, string] | null => BIOMA[b].clima?.[que] ?? (que === 'lluvia' ? ['signo:lluvia', 'Lluvia'] : que === 'tormenta' ? ['signo:tormenta', 'Tormenta'] : null);
/** Cómo se llama aquí lo que hay en una casilla, si aquí tiene otro nombre. */
export const nombreAqui = (b: Bioma, c: number): string | null => c === C.arbol ? BIOMA[b].arbol : c === C.fruto ? BIOMA[b].fruto?.nombre ?? null : c === C.fruto_solo ? 'Mata sin fruto' : null;
