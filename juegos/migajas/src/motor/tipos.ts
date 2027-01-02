// Las personas, los animales y el mapa, como los guarda el motor.
import type { Bolsa, Cosa, Detalle, Efecto, Encargo, Isla, Isleno, Niveles, Pieza, Plano, Receta, Util } from './datos.ts';
import type { Tierra, TierraGuardada } from './mundo.ts';
import type { Aspecto } from './aspecto.ts';
import type { Lazo, Quien } from './vecinos.ts';
export type { Aspecto };
/** Lo que es de la persona y viaja con ella a cualquier mapa. */
export interface Panadero { id: string; nombre: string; aspecto: Aspecto; vida: number; hambre: number; bolsa: Bolsa; niv: Niveles; efectos: Partial<Record<Efecto, number>>; creado: number; cuando: number; gano?: boolean }
export type Pose = 'quieto' | 'hacha' | 'pico' | 'mano' | 'lanza' | 'espada' | 'pesca' | 'come' | 'puno';
/** Un panadero dentro de un mapa. */
export interface Jugador extends Panadero {
  isla: Isla; x: number; y: number; /** Hacia dónde mira, en radianes: 0 es la derecha y crece hacia abajo. */ dir: number; anda: boolean;
  /** Lo que está haciendo con las manos y hace cuánto empezó. */ pose: Pose; poseT: number; /** Segundos para el siguiente golpe. */ cansa: number;
  /** Segundos en que no le pueden volver a pegar, y desde el último golpe. */ herido: number; sano: number; /** Empujón que trae. */ ex: number; ey: number;
  caido: boolean; espera: number; duerme: number; duermeT: number; pesca: { i: number; falta: number } | null;
  /** Lo último que hizo: es lo que imitan sus changos. */ oficio: { que: 'hacha' | 'pico' | 'mano'; hasta: number } | null;
  /** Lo mueve otra persona desde su aparato. */ lejos?: boolean; /** Bajo techo, junto al fuego: se saca en cada paso. */ techado: boolean; alFuego: boolean; causa: string;
  /** En el mar: hacia dónde va el barco, de qué isla salió y qué tan fuerte acaba de topar. */ vx?: number; vy?: number; desde?: Isla; choque?: number;
}
export type Estado = 'vaga' | 'mira' | 'sigue' | 'trabaja' | 'espera' | 'busca' | 'avisa' | 'carga' | 'aturde' | 'huye' | 'ronda' | 'tira' | 'pala' | 'llama' | 'vencido' | 'hoyo';
export interface Criatura {
  id: number; tipo: 'jabali' | 'chango' | 'rancio'; isla: Isla; x: number; y: number; dir: number; vida: number; max: number; est: Estado; t: number; anda: boolean; herido: number; ex: number; ey: number;
  /** De quién es el chango, su nombre y dónde vive; si se le mandó quedarse, el lugar que cuida. */ dueno?: string; nombre?: string; casa?: number; /** Lo que se le mandó. Sin nada, solo sigue a su panadero. */ orden?: Encargo;
  meta?: number; cansa: number; furia?: boolean; /** Daño que ya llevó en este descuido. */ abierto?: number; /** Camino hacia la meta. No se guarda. */ ruta?: Int16Array; rutaT?: number;
}
export interface Tiro { id: number; isla: Isla; x: number; y: number; vx: number; vy: number; t: number; golpe: number }
export type Clima = 'despejado' | 'lluvia' | 'tormenta';
export interface Mapa {
  v: 1; /** Cómo se saca el mapa de su semilla. Sin él es de los de antes, con sus cuatro islas de siempre. */ gen?: number; id: string; nombre: string; semilla: number; /** Segundos vividos en este mapa. */ t: number; azar: number;
  clima: { que: Clima; hasta: number; sigue: Clima }; islas: Partial<Record<Isla, Tierra>>;
  /** Una marca por cada hoja de la bitácora ya leída. */ pistas: number; planos: Record<Plano, boolean>; vencio: boolean; barco: boolean;
  changos: Criatura[]; /** Dónde se quedó cada panadero. */ donde: Record<string, { isla: Isla; x: number; y: number; desde?: Isla }>; creado: number; cuando: number; /** El último cofre que se puso. */ cofre: { isla: Isla; i: number } | null;
  /** Lo que ya se hizo aquí por primera vez. De esto sale la meta que se enseña. */ hitos: Record<string, 1>;
  /** Una marca por isla: las que se han visto desde el barco y las que ya se pisaron. */ vistas?: number; pisadas?: number; /** Los cuadros de la carta que ya se navegaron, en tira, y lo que ya se recogió del mar hoy. */ mar?: string; restos?: number[];
  /** Código para que entren amigos. Es siempre el mismo para este mapa. */ codigo?: string; abierto?: boolean;
  /** Cómo se lleva cada panadero con la gente de los pueblos. */ lazos?: Record<string, Partial<Record<Quien, Lazo>>>;
}
export interface MapaGuardado extends Omit<Mapa, 'islas' | 'changos'> { islas: Partial<Record<Isla, TierraGuardada>>; changos: [number, Isla, number, number, string, string, number][] }

/** Lo que alguien pide hacer. Es lo único que cambia el mapa por su mano; también es lo que viaja cuando juegan amigos. */
export type Orden =
  | { q: 'pica'; i: number } | { q: 'ataca'; d: number } | { q: 'pesca'; i: number } | { q: 'dale'; c: number } | { q: 'botella'; i: number } | { q: 'duerme'; i: number } | { q: 'levanta' }
  | { q: 'construye'; p: Pieza; i: number } | { q: 'quita'; i: number } | { q: 'hornea'; r: Receta; i: number } | { q: 'util'; u: Util } | { q: 'trueca'; o: Isleno; n: number } | { q: 'come'; c: Cosa }
  | { q: 'guarda'; i: number; c: Cosa; n: number } | { q: 'saca'; i: number; c: Cosa; n: number } | { q: 'zarpa' } | { q: 'desembarca'; a: Isla } | { q: 'choca'; f: number } | { q: 'baul'; i: number } | { q: 'reta' } | { q: 'suelta'; c: number } | /** Le manda algo a un chango, o a todos los de esta isla con -1. */ { q: 'manda'; c: number; e: Encargo }
  | { q: 'detalle'; d: Detalle } | { q: 'saluda'; v: Quien } | { q: 'platica'; v: Quien; r: number } | { q: 'celos'; v: Quien; r: number } | { q: 'regala'; v: Quien; c: Cosa } | { q: 'coquetea'; v: Quien; e: number } | { q: 'declara'; v: Quien } | { q: 'propone'; v: Quien } | { q: 'boda'; v: Quien } | { q: 'besa'; v: Quien } | { q: 'termina'; v: Quien } | { q: 'aspecto'; a: Aspecto };
/** Si no se pudo, por qué. Va tal cual a la pantalla. */
export type Queja = string | null;

/** Algo que pasó y se ve o se oye. No cambia nada por sí mismo. */
export interface Suceso { q: string; isla?: Isla; x?: number; y?: number; /** De quién es. */ j?: string; n?: number; c?: string; i?: number; d?: number }
