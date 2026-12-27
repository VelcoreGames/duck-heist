export type Familia = 'favor' | 'mando' | 'juntos' | 'carino' | 'reto' | 'verde';
export type Modo = 'pareja' | 'amigos';
export type Duracion = 'noche' | 'semana' | 'mes';

export interface DatosCarta {
  num: number; familia: Familia; modo: 'todos' | Modo; picante: boolean; noche: boolean; nombre: string; texto: string;
}
export interface Sala {
  id: string; codigo: string; nombre: string | null; modo: Modo; duracion: Duracion; estado: 'espera' | 'jugando' | 'terminada';
  picantes: boolean; empezada: string | null; termina: string | null; soyCreador: boolean; revancha: string | null;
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
  id: string; codigo: string; nombre: string | null; modo: Modo; duracion: Duracion; estado: Sala['estado']; termina: string | null;
  con: string[]; porResponder: number;
}
