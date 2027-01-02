import type { Juntas } from './baraja';
import type { Temporada } from './temporada';

export type Familia = 'favor' | 'mando' | 'juntos' | 'carino' | 'reto' | 'verde' | 'pregunta';
export type Modo = 'pareja' | 'amigos';
/** Los juegos por rondas. En los primeros contestan todos a la vez; en los demás, `quien` prepara o actúa primero. */
export type Juego = 'impostor' | 'probable' | 'nunca' | 'conoces' | 'frase' | 'cuento' | 'sintonia' | 'prohibida' | 'mimica' | 'bomba'
  | 'basta' | 'paranoia' | 'telepatia' | 'piensen' | 'dibujado' | 'tres' | 'lobo' | 'fondo' | 'ardientes' | 'antojos';
/** Los juegos de baraja que comparten mesa (ver Mesa). Sin piedad se juega en la mesa de Última carta. */
export type JuegoMesa = 'mentirosa' | 'burro' | 'veintiuna' | 'siete' | 'poker' | 'mayor' | 'caballos' | 'loteria' | 'rey'
  | 'piramide' | 'autobus' | 'pirinola' | 'presidente' | 'dudo' | 'conquian' | 'memorama' | 'papelitos' | 'rummy';
/** El modo de juego. */
export type Tipo = 'clasico' | 'turbo' | 'infinito' | 'caliente' | 'verdad' | 'ultima' | 'piedad' | JuegoMesa | Juego;
/** El ritmo: turbo e infinito traen el suyo; los demás se escogen al crear. */
export type Duracion = 'noche' | 'semana' | 'mes' | 'turbo' | 'infinito';

/** Qué tan subidas de tono salen las cartas calientes: 0 no salen, 1 coqueto, 2 caliente, 3 sin censura. */
export type Nivel = 0 | 1 | 2 | 3;

export interface DatosCarta {
  /** Solo sale en su fecha. */
  temporada?: Temporada;
  num: number; familia: Familia; modo: 'todos' | Modo; picante: boolean; noche: boolean; nombre: string; texto: string;
  /** rapida: sale también en Turbo. turno: solo en Pregunta o reto. */
  mazo: 'normal' | 'rapida' | 'turno';
  /** Solo lo traen las calientes de nivel 2 y 3. */
  nivel?: Nivel;
  /** No sale en modo familiar. */
  grandes?: boolean;
}
/** Carta de los juegos por rondas (mazos.json). */
export interface Tarjeta {
  num: number; mazo: 'nunca' | 'probable' | 'conoces' | 'palabra' | 'frase' | 'remate' | 'prohibida' | 'mimica' | 'bomba' | 'cuento' | 'sintonia'
    | 'basta' | 'paranoia' | 'telepatia' | 'piensen' | 'dibujado' | 'tres' | 'fondo' | 'ardientes' | 'antojos'; nombre: string;
  modo?: Modo; picante?: boolean; nivel?: Nivel; grupo?: string; temporada?: Temporada;
  /** Las respuestas de ¿Me conoces?, las 4 palabras prohibidas o los dos extremos de Sintonía o las 5 columnas de ¡Basta! */
  opciones?: string[];
  /** No sale en modo familiar. */
  grandes?: boolean;
}
export type Fase = 'preparar' | 'jugar' | 'ver' | 'responder' | 'votar' | 'adivinar' | 'elegir' | 'resultado'
  | 'entregar' | 'revisar' | 'escribir' | 'dibujar' | 'describir' | 'album' | 'papel' | 'noche' | 'bruja' | 'dia' | 'atardecer';
export interface Respuesta { jugador: string; fase: Fase; valor: string; }
/** El papel de cada quien en El lobo. */
export type Papel = 'lobo' | 'vidente' | 'bruja' | 'pueblo';
/** Lo propio de cada juego de los nuevos; cada uno trae solo lo suyo (ver mdu_ver_mas). */
export interface Mas {
  /** ¡Basta!: la letra, la hoja de cada quien con lo que vale cada palabra, y las tachadas ("jugador:lugar", lugar desde 1). `mias`: las que taché yo. */
  letra: string; hojas: { jugador: string; palabras: { t: string; vale: number }[] }[]; tachas: Record<string, number>; mias: string[];
  /** Paranoia: a quién nombró, lo que cayó, y si le atinó a la moneda. */
  nombro: string | null; moneda: 'aguila' | 'sol' | null; salio: boolean;
  /** Telepatía y Piensen igual: las respuestas ya juntas por iguales. */
  grupos: { t: string; de: string[] }[]; iguales: boolean;
  /** Más a fondo: en qué etapa van, de 1 a 3. */
  etapa: number;
  /** Antojos: 2 si los dos dijeron que sí, 1 si alguien dijo tal vez (sin decir quién) y 0 si no. */
  coinciden: number; lista: { carta: number; como: number }[];
  /** Teléfono dibujado: lo que me llegó, o las hojas del cuaderno que se está viendo. */
  pasos: number; idea: number | null; llego: string | null;
  /** El lobo, como me toca verlo. `vistos`: si era lobo cada quien que vio la vidente. */
  papel: Papel | null; vivos: string[]; murio: string[] | null; gana: 'lobo' | 'pueblo' | null; noche: number; cuantos: number; bruja: boolean;
  muertos: { id: string; como: 'noche' | 'dia' | 'salio'; n: number; papel: Papel }[]; papeles: Record<string, Papel> | null;
  manada: string[] | null; eligen: Record<string, string> | null; vistos: Record<string, boolean> | null;
  victima: string | null; cura: boolean; veneno: boolean; votos: Record<string, string> | null;
}
/** Una hoja del cuaderno de Teléfono dibujado: lo que escribió o dibujó alguien, y sus estrellas. */
export interface HojaCuaderno { de: string; valor: string | null; n: number; }
/** La ronda como me toca verla: lo secreto llega hasta que se revela. */
export interface Ronda {
  num: number; juego: Juego; fase: Fase;
  /** La fase con su número, para los juegos que repiten fases ('noche2'). Se manda con cada acción. */
  clave: string;
  /** Va la carta `va` de `de`. */
  va: number; de: number;
  /** null: soy el impostor, o llegué a media ronda. */
  carta: number | null; grupo: string | null;
  /** La pregunta que escribió alguien del grupo, cuando sale en lugar de una carta. */
  propia: string | null;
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
  /** Cuando se juega por equipos. */
  equipos?: EquiposRonda | null;
  /** Sintonía: la pista. Puro cuento: 'si' era verdad, 'no' era cuento. */
  pista: string | null;
  mas: Partial<Mas> | null;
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
  /** Con fichas: quiénes se quedaron sin nada en esta mano. Con eso se acaba el juego. */
  sin?: string[];
  boton?: string; ciega?: number; va?: number; sube?: number; muestra?: boolean;
  toca?: number; n?: number; quien?: string | null; dijo?: number | null;
  palo?: number | null; baza?: [string, number][]; salieron?: string[]; llevo?: { gano: string; baza: [string, number][] } | null;
  linea?: number[]; van?: number;
  regla?: { quien: string; t: string } | null; abierta?: boolean;
  /** Pirámide: a quién le están dando y qué contestó. */
  memoria?: boolean; tiros?: TiroPiramide[];
  /** Autobús. */
  que?: string; ult?: Record<string, { dijo: string; bien: boolean }>; bus?: { quien: string; fila: number[]; vez: number; cayo?: number[] } | null;
  /** Pirinola. */
  centro?: number; giro?: { quien: string; cara: number } | null; tope?: number;
  /** Presidente. */
  num?: number | null; pila?: number[]; puestos?: string[]; cambio?: { de: string; a: string; n: number }[]; limpio?: string | null;
  /** Dudo. */
  cara?: number | null; abierto?: DadosAbiertos | null; vuelta?: number;
  /** Conquián. */
  bajadas?: Record<string, number[][]>; carta?: number | null; de?: string | null; origen?: 'monton' | 'tiro' | null; quedan?: number; tirar?: boolean;
  /** La que sigue todavía está tapada: la voltea quien tiene el turno. */
  tapada?: boolean;
  /** Rummy 500: los juegos de la mesa, la que se tomó de en medio del pozo y hay que usar, hasta cuántos puntos y quién cerró. */
  juegos?: Juntas[]; debe?: number | null; meta?: number; cerro?: string | null;
  /** Memorama. */
  abiertas?: number[]; pares?: { carta: number; de: string; debe: string }[];
  /** Papelitos. */
  equipos?: string[][]; puntos?: number[]; k?: number[]; cada?: number; seg?: number;
}
export interface TiroPiramide { de: string; a: string; e: 'dice' | 'duda' | 'si' | 'verdad' | 'mentira'; naipe?: number | null; }
export interface DadosAbiertos { n: number; cara: number; quien: string; dudo: string; hubo: number; pierde: string; dados: Record<string, number[]>; }
export interface UltimoMesa {
  quien?: string; que: string; n?: number | null; todo?: boolean; dijeron?: Record<string, 'mayor' | 'menor'>;
  dijo?: number; dijo_?: 'mayor' | 'menor'; papeles?: string[]; a?: string | null; cartas?: number[]; era?: boolean; naipe?: number; salio?: boolean; carta?: number; puntos?: Record<string, number>;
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
  /** Papelitos: los de la persona que explica; solo le llegan a ella. */
  papeles?: { i: number; t: string }[] | null;
}
/** Corta, normal o larga. */
export type Largo = -1 | 0 | 1;
export interface Sala {
  id: string; codigo: string; nombre: string | null; modo: Modo; tipo: Tipo; duracion: Duracion; estado: 'espera' | 'jugando' | 'terminada';
  picantes: boolean;
  /** Hasta dónde llegan las cartas calientes: lo más que aceptaron los dos. */
  nivel: Nivel;
  /** Modo tragos: quien pierde toma, o cumple un reto. */
  tragos: boolean;
  /** Modo familiar: sin alcohol, sin ligue y sin preguntas incómodas. */
  familiar: boolean;
  /** Mímica, Palabra prohibida, ¡Basta! y Papelitos se juegan por equipos. */
  equipos: boolean;
  /** Qué tan larga la quieren, y cuántas cartas, manos o turnos salen en corta, normal y larga con los que están. Null si el juego no se alarga. */
  largo: Largo; cuantas: [number, number, number] | null;
  /** Con ayuda: el juego marca qué se puede jugar. Empieza apagada. */
  ayuda: boolean;
  empezada: string | null; termina: string | null; soyCreador: boolean; revancha: string | null;
  /** Puntos con los que se acaba la partida, si el modo tiene meta. */
  meta: number | null;
  /** Pregunta o reto: a quién le toca y desde cuándo los demás pueden saltar su turno. */
  turno: string | null; saltar: string | null;
}
export interface Yo {
  id: string; nombre: string; puntos: number; aceptaPicantes: boolean; nivel: Nivel; sinAlcohol: boolean; escudoHasta: string | null; proximaCarta: string | null;
}
export interface Jugador {
  id: string; nombre: string; puntos: number; cumplidas: number; cartas: number; pendientes: number;
  escudo: boolean; creador: boolean; activo: boolean; aceptaPicantes: boolean; sinAlcohol: boolean;
  /** El dibujo que escogió, y la última reacción que mandó. */
  cara: number | null; /** Su color favorito; vacío si no ha escogido. */ color?: number | null; gesto: { n: number; en: string } | null;
  /** Su equipo, si juegan así: 0 es Sol y 1 es Luna. */
  bando: 0 | 1 | null;
}
export interface EnMano { id: string; carta: number; soloPara: string | null; }
export type EstadoJugada =
  | 'lanzada' | 'aceptada' | 'por_confirmar'
  | 'cumplida' | 'cancelada' | 'rebotada' | 'suplida' | 'pasada' | 'vencida' | 'no_cumplida' | 'terminada';
export interface Jugada {
  id: string; carta: number; de: string; para: string; nota: string; estado: EstadoJugada; respuesta: number | null;
  sinVerde: boolean; trato: string; volado: 'gana' | 'pierde' | null; rechazos: number;
  creada: string; vence: string; cerrada: string | null;
  /** Pregunta o reto: el texto, si es de las del grupo. */
  propia: string | null;
}
/** Quiénes van en cada equipo, lo que llevaban antes de esta ronda y lo que ganaron en ella. `hojas`: lo que juntó cada uno en ¡Basta! */
export interface EquiposRonda { de: [string[], string[]]; lleva: [number, number]; gano?: [number, number]; hojas?: [number, number]; }
/** Lo que se cuenta de cada quien para los premios de la noche (ver mdu_hazanas y premios.ts). */
export type Hazana = 'confeso' | 'santo' | 'votado' | 'nombrado' | 'engano' | 'olfato' | 'conoce' | 'misterio' | 'actua' | 'explica' | 'adivina' | 'bomba' | 'rapidez' | 'lento' | 'sintonia' | 'chiste' | 'estrellas' | 'letras' | 'oveja' | 'rebano' | 'valiente' | 'sincero' | 'paso' | 'gano' | 'segundo' | 'tercero';
/** La noche de juegos: lo que llevan jugado en la sala y lo que sigue. */
export interface Noche {
  num: number;
  /** Ya dijeron quién ganó la noche. */
  fin: boolean;
  /** Alguien pidió esperar antes de pasar al juego que sigue. */
  pausa: boolean; lista: Tipo[]; juegos: { tipo: Tipo; puntos: Record<string, number>; /** Si lo jugaron por equipos, cómo quedaron. */ equipos?: { de: [string[], string[]]; total: [number, number] } | null }[];
  /** Al acabar: lo que hizo cada quien, en números. */
  hazanas?: Record<string, Partial<Record<Hazana, number>>> | null;
}
/** Una pregunta escrita por mí. */
export interface Propia { id: string; mazo: MazoPropio; texto: string; }
export type MazoPropio = 'nunca' | 'probable' | 'paranoia' | 'fondo' | 'pregunta' | 'reto';
export interface Estado {
  rev: number; ahora: string; sala: Sala; yo: Yo; jugadores: Jugador[]; mano: EnMano[]; jugadas: Jugada[];
  ronda?: Ronda | null; ultima?: Ultima | null; mesa?: Mesa | null; noche?: Noche;
  /** A quiénes se invitó con un toque y todavía no entran. `no`: dijo que ahorita no. Solo viene en la espera. */
  invitados?: { nombre: string; cara: number | null; color?: number | null; no: boolean }[];
}
/** Alguien con quien ya jugué. `como`: cómo va en la sala por la que pregunté. `deAntes`: jugó la última vez. `avisa`: le suena el celular. */
export interface Conocido { id: number; nombre: string; cara: number | null; color?: number | null; veces: number; ultima: string; deAntes: boolean; avisa: boolean; como: 'aqui' | 'no' | 'invitada' | null; }
/** Una invitación que me hicieron y todavía sirve. `nombre`: con el que ya me conoce quien invita. */
export interface Invitacion { id: number; codigo: string; sala: string | null; tipo: Tipo; estado: Sala['estado']; van: number; de: string; cara: number | null; color?: number | null; nombre: string; }
/** Lo jugado: quién gana más, en qué es mejor cada quien y las últimas partidas. */
export interface Historial {
  gente: { yo: boolean; nombre: string; cara: number | null; color?: number | null; jugo: number; gano: number; noches: number; mejor: { tipo: Tipo; gano: number } | null }[];
  partidas: { id: number; tipo: Tipo | 'noche'; sala: string | null; jugada: string; gente: { yo: boolean; nombre: string; cara: number | null; puntos: number; gano: boolean }[] }[];
}
export interface ResumenSala {
  id: string; codigo: string; nombre: string | null; modo: Modo; tipo: Tipo; duracion: Duracion; estado: Sala['estado']; termina: string | null;
  con: string[]; porResponder: number;
}
