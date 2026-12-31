export type Familia = 'favor' | 'mando' | 'juntos' | 'carino' | 'reto' | 'verde' | 'pregunta';
export type Modo = 'pareja' | 'amigos';
/** Los juegos por rondas. En los primeros contestan todos a la vez; en los demás, `quien` prepara o actúa primero. */
export type Juego = 'impostor' | 'probable' | 'nunca' | 'conoces' | 'frase' | 'cuento' | 'sintonia' | 'prohibida' | 'mimica' | 'bomba';
/** Los juegos de baraja que comparten mesa (ver Mesa). Sin piedad se juega en la mesa de Última carta. */
export type JuegoMesa = 'mentirosa' | 'burro' | 'veintiuna' | 'siete' | 'poker' | 'mayor' | 'caballos' | 'loteria' | 'rey';
/** El modo de juego. */
export type Tipo = 'clasico' | 'turbo' | 'infinito' | 'caliente' | 'verdad' | 'ultima' | 'piedad' | JuegoMesa | Juego;
/** El ritmo: turbo e infinito traen el suyo; los demás se escogen al crear. */
export type Duracion = 'noche' | 'semana' | 'mes' | 'turbo' | 'infinito';

export interface DatosCarta {
  num: number; familia: Familia; modo: 'todos' | Modo; picante: boolean; noche: boolean; nombre: string; texto: string;
  /** rapida: sale también en Turbo. turno: solo en Pregunta o reto. */
  mazo: 'normal' | 'rapida' | 'turno';
}
/** Carta de los juegos por rondas (mazos.json). */
export interface Tarjeta {
  num: number; mazo: 'nunca' | 'probable' | 'conoces' | 'palabra' | 'frase' | 'remate' | 'prohibida' | 'mimica' | 'bomba' | 'cuento' | 'sintonia'; nombre: string;
  modo?: Modo; picante?: boolean; grupo?: string;
  /** Las respuestas de ¿Me conoces?, las 4 palabras prohibidas o los dos extremos de Sintonía. */
  opciones?: string[];
}
export type Fase = 'preparar' | 'jugar' | 'ver' | 'responder' | 'votar' | 'adivinar' | 'elegir' | 'resultado';
export interface Respuesta { jugador: string; fase: Fase; valor: string; }
/** La ronda como me toca verla: lo secreto llega hasta que se revela. */
export interface Ronda {
  num: number; juego: Juego; fase: Fase;
  /** Va la carta `va` de `de`. */
  va: number; de: number;
  /** null: soy el impostor, o llegué a media ronda. */
  carta: number | null; grupo: string | null;
  /** Quiénes juegan esta ronda, y si yo soy de esos. */
  van: string[]; voy: boolean;
  soyImpostor: boolean;
  /** De quién se trata la carta, o quién era el impostor cuando ya se sabe. */
  quien: string | null;
  empieza: string | null; saltar: string | null; faltan: string[]; mia: string | null; jugue: number | null;
  mano: number[] | null; opciones: number[] | null; respuestas: Respuesta[]; puntos: Record<string, number>;
  /** Cuándo empezó esta fase. */
  desde: string;
  /** Las palabras de Palabra prohibida y Mímica: solo las ve quien las explica, y al final todos. */
  cartas: number[] | null;
  /** Sintonía: el punto secreto. La bomba: los segundos que dura. */
  dato: number | null;
  /** Sintonía: la pista. Puro cuento: 'si' era verdad, 'no' era cuento. */
  pista: string | null;
}
/** Lo último que pasó en la mesa de Última carta. `a`: a quién le tocó, `n`: cuántas cartas tomó. */
export interface Jugo { quien: string; que: 'jugo' | 'tomo' | 'paso' | 'salto' | 'canto' | 'cacho' | 'pila'; naipe?: number; color?: number; a?: string | null; n?: number; fuera?: string; }
/** La mesa de Última carta como me toca verla: de las demás manos solo se sabe cuántas cartas son. */
export interface Ultima {
  mano: number; de: number; fase: 'jugar' | 'resultado';
  /** Sube con cada jugada: sirve para no cachar ni saltar algo que ya pasó. */
  paso: number;
  turno: string | null; sentido: 1 | -1; color: number;
  /** Las tres de hasta arriba; la última es la que manda. */
  mesa: number[]; monton: number;
  orden: string[]; voy: boolean; cuantas: Record<string, number>; mias: number[];
  /** La que acabo de tomar y todavía puedo jugar. */
  robada: number | null; tomo: boolean;
  /** A quién le queda una y no la ha cantado, y desde cuándo se le puede cachar. */
  callado: string | null; cachar: string; saltar: string; ultimo: Jugo | null;
  gano: string | null; debe: string | null; prenda: number | null; quedan: Record<string, number>; puntos: Record<string, number>;
  /** Sin piedad: las cartas que se han ido juntando para quien no pueda contestar, y quiénes ya quedaron fuera. */
  pila: number; fuera: string[];
}
/** Alguien sentado a la mesa. `n` es cuántas cartas trae; `cartas`, las que puedo ver (-1 es una tapada). */
export interface Asiento {
  id: string; juega: boolean; fichas: number; fiado: number;
  /** Lo apostado en la mano, y en Póker lo que va en esta vuelta. En Burro, `ronda` es cuántas tomó en este turno. */
  apuesta: number; ronda: number; n: number; listo: boolean;
  estado: 'natural' | 'paso' | 'todo' | 'fuera' | 'planto' | 'perdio' | 'salio' | null;
  /** Lo que ganó o perdió al cerrar la mano. */
  gana: number | null; jugada: string | null; cartas: number[];
}
export interface DatoCaballos { pasos: [number, 1 | -1][]; primero: number; cada: number; antes: number; }
/** Lo propio de cada juego; cada uno usa solo lo suyo. */
export interface DatoMesa extends Partial<DatoCaballos> {
  boton?: string; ciega?: number; va?: number; sube?: number; muestra?: boolean;
  toca?: number; n?: number; quien?: string | null; dijo?: number | null;
  palo?: number | null; baza?: [string, number][]; salieron?: string[]; llevo?: { gano: string; baza: [string, number][] } | null;
  linea?: number[]; van?: number;
  regla?: { quien: string; t: string } | null; abierta?: boolean;
}
export interface UltimoMesa {
  quien?: string; que: string; n?: number | null; todo?: boolean; dijeron?: Record<string, 'mayor' | 'menor'>;
  dijo?: number; a?: string | null; cartas?: number[]; era?: boolean; naipe?: number; salio?: boolean; carta?: number; puntos?: Record<string, number>;
}
/** La mesa de los juegos de baraja como me toca verla. */
export interface Mesa {
  juego: JuegoMesa; mano: number; de: number; fase: 'apostar' | 'jugar' | 'correr' | 'resultado';
  paso: number; turno: string | null; desde: string;
  /** Cuándo pueden seguir sin quien falta. En la carrera, cuándo se acaba. */
  saltar: string; faltan: string[]; dato: DatoMesa; ultimo: UltimoMesa | null;
  monton: number; mesa: number[];
  gano: string | null; debe: string | null; prenda: number | null; puntos: Record<string, number>;
  /** Póker: lo que traigo. */
  tengo: number[] | null; asientos: Asiento[];
}
export interface Sala {
  id: string; codigo: string; nombre: string | null; modo: Modo; tipo: Tipo; duracion: Duracion; estado: 'espera' | 'jugando' | 'terminada';
  picantes: boolean; empezada: string | null; termina: string | null; soyCreador: boolean; revancha: string | null;
  /** Puntos con los que se acaba la partida, si el modo tiene meta. */
  meta: number | null;
  /** Pregunta o reto: a quién le toca y desde cuándo los demás pueden saltar su turno. */
  turno: string | null; saltar: string | null;
}
export interface Yo {
  id: string; nombre: string; puntos: number; aceptaPicantes: boolean; escudoHasta: string | null; proximaCarta: string | null;
}
export interface Jugador {
  id: string; nombre: string; puntos: number; cumplidas: number; cartas: number; pendientes: number;
  escudo: boolean; creador: boolean; activo: boolean; aceptaPicantes: boolean;
}
export interface EnMano { id: string; carta: number; soloPara: string | null; }
export type EstadoJugada =
  | 'lanzada' | 'aceptada' | 'por_confirmar'
  | 'cumplida' | 'cancelada' | 'rebotada' | 'suplida' | 'pasada' | 'vencida' | 'no_cumplida' | 'terminada';
export interface Jugada {
  id: string; carta: number; de: string; para: string; nota: string; estado: EstadoJugada; respuesta: number | null;
  sinVerde: boolean; trato: string; volado: 'gana' | 'pierde' | null; rechazos: number;
  creada: string; vence: string; cerrada: string | null;
}
export interface Estado {
  rev: number; ahora: string; sala: Sala; yo: Yo; jugadores: Jugador[]; mano: EnMano[]; jugadas: Jugada[];
  ronda?: Ronda | null; ultima?: Ultima | null; mesa?: Mesa | null;
}
export interface ResumenSala {
  id: string; codigo: string; nombre: string | null; modo: Modo; tipo: Tipo; duracion: Duracion; estado: Sala['estado']; termina: string | null;
  con: string[]; porResponder: number;
}
