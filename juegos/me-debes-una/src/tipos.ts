export type Familia = 'favor' | 'mando' | 'juntos' | 'carino' | 'reto' | 'verde' | 'pregunta';
export type Modo = 'pareja' | 'amigos';
/** El modo de juego. */
export type Tipo = 'clasico' | 'turbo' | 'infinito' | 'caliente' | 'verdad';
/** El ritmo: turbo e infinito traen el suyo; los demás se escogen al crear. */
export type Duracion = 'noche' | 'semana' | 'mes' | 'turbo' | 'infinito';

export interface DatosCarta {
  num: number; familia: Familia; modo: 'todos' | Modo; picante: boolean; noche: boolean; nombre: string; texto: string;
  /** rapida: sale también en Turbo. turno: solo en Pregunta o reto. */
  mazo: 'normal' | 'rapida' | 'turno';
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
}
export interface ResumenSala {
  id: string; codigo: string; nombre: string | null; modo: Modo; tipo: Tipo; duracion: Duracion; estado: Sala['estado']; termina: string | null;
  con: string[]; porResponder: number;
}
