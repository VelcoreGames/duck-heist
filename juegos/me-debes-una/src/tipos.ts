export type Familia = 'favor' | 'mando' | 'juntos' | 'carino' | 'reto' | 'verde' | 'pregunta';
export type Modo = 'pareja' | 'amigos';
/** Los juegos por rondas. En los primeros contestan todos a la vez; en los demás, `quien` prepara o actúa primero. */
export type Juego = 'impostor' | 'probable' | 'nunca' | 'conoces' | 'frase' | 'cuento' | 'sintonia' | 'prohibida' | 'mimica' | 'bomba';
/** El modo de juego. */
export type Tipo = 'clasico' | 'turbo' | 'infinito' | 'caliente' | 'verdad' | 'ultima' | Juego;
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
export interface Jugo { quien: string; que: 'jugo' | 'tomo' | 'paso' | 'salto' | 'canto' | 'cacho'; naipe?: number; color?: number; a?: string | null; n?: number; }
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
  ronda?: Ronda | null; ultima?: Ultima | null;
}
export interface ResumenSala {
  id: string; codigo: string; nombre: string | null; modo: Modo; tipo: Tipo; duracion: Duracion; estado: Sala['estado']; termina: string | null;
  con: string[]; porResponder: number;
}
