import type { Duracion, Familia, Jugada, Juego, Sala, Tipo } from './tipos';
import { tiempoRestante } from './utiles.ts';

export const ERRORES: Record<string, string> = {
  sin_internet: 'No hay conexión. Revisa tu internet.',
  servidor: 'Algo falló de nuestro lado. Intenta otra vez.',
  sin_base: 'El juego todavía no está abierto. Vuelve pronto.',
  invitados_apagados: 'El juego todavía no está abierto. Vuelve pronto.',
  demasiados_invitados: 'Entraron muchas personas desde esta red. Espera unos minutos.',
  sin_sesion: 'Tu sesión se cerró. Vuelve a entrar con el código.',
  nombre_invalido: 'Escribe un nombre de 2 a 16 letras.',
  titulo_invalido: 'El nombre de la sala lleva hasta 24 letras.',
  nombre_repetido: 'Ya hay alguien con ese nombre en la sala. Usa otro.',
  codigo_no_existe: 'Ese código no existe. Revísalo con quien te invitó.',
  codigo_corto: 'El código tiene 5 letras o números.',
  demasiados_intentos: 'Fueron muchos intentos. Espera 10 minutos.',
  demasiadas_salas: 'Ya creaste muchas salas. Espera un rato.',
  sala_llena: 'La sala ya está llena.',
  sala_terminada: 'Esa partida ya terminó.',
  ya_saliste: 'Ya no puedes entrar a esa sala.',
  no_estas: 'Ya no estás en esta sala.',
  sala_borrada: 'Alguien borró la sala.',
  solo_creador: 'Solo puede hacerlo quien creó la sala.',
  faltan_jugadores: 'Falta que entre alguien más.',
  ya_empezo: 'La partida ya empezó.',
  no_esta_jugando: 'La partida ya terminó.',
  carta_no_es_tuya: 'Ya no tienes esa carta.',
  carta_de_respuesta: 'Las verdes se guardan para responder.',
  persona_invalida: 'Escoge a otra persona.',
  solo_para_otra_persona: 'Esta carta es solo para quien te la quedó debiendo.',
  tiene_escudo: 'Esa persona tiene escudo por ahora.',
  ya_tiene_dos: 'Esa persona ya tiene 2 cartas pendientes.',
  ya_respondida: 'Esa carta ya se respondió o se venció.',
  ya_cerrada: 'Esa carta ya se cerró.',
  falta_trato: 'Escribe qué cambias.',
  solo_pareja: 'Este modo es solo para parejas.',
  solo_amigos: 'Ese juego es de 3 personas o más.',
  faltan_tres: 'Ese juego es de 3 personas o más.',
  ronda_cerrada: 'Esa carta ya se cerró.',
  entras_luego: 'Entras en la siguiente carta.',
  ya_jugaste: 'Ya jugaste tu carta.',
  falta_aceptar: 'Falta que los dos acepten las cartas calientes.',
  no_es_tu_turno: 'Ya no es tu turno.',
  ya_escogiste: 'Ya escogiste en este turno.',
  falta_escoger: 'Primero escoge pregunta o reto.',
  aun_no: 'Dale chance, todavía no se puede saltar.',
  sin_verde: 'Esta carta ya no se responde con otra verde.',
  pase_invalido: 'Ese pase no sirve o ya se venció. Pide otro.',
  pase_corto: 'El pase tiene 8 letras o números.',
  google_fallo: 'No se pudo entrar con Google. Intenta otra vez.',
  google_cancelado: 'No entraste con Google. Todo sigue como estaba.',
  faltan_salas: 'Ya entraste, pero faltan las salas que tenías en este celular. Se pasan solas la próxima vez que abras el juego.',
  avisos_no_listos: 'Los avisos no están listos todavía. Intenta más tarde.',
  avisos_fallo: 'Tu navegador no pudo prender los avisos. Intenta otra vez.',
};
export const mensajeError = (codigo: string) => ERRORES[codigo] ?? ERRORES.servidor;

export type Color = Familia | 'impostor' | 'conoces' | 'frase';
/**
 * Los modos de juego, en el orden en que se ofrecen. `color` pinta sus cartas.
 * `juntos`: todos con su celular en la mano, sin mano de favores; entre esos se puede cambiar a media partida.
 */
export const MODOS: { id: Tipo; t: string; sub: string; gente: string; color: Color; juntos?: boolean; minimo?: number }[] = [
  { id: 'impostor', t: 'El Impostor', sub: 'Alguien no sabe la palabra', gente: '3 a 10', color: 'impostor', juntos: true, minimo: 3 },
  { id: 'probable', t: 'Más probable', sub: 'Voten quién lo haría', gente: '3 a 10', color: 'reto', juntos: true, minimo: 3 },
  { id: 'nunca', t: 'Yo nunca', sub: 'Confiesen todos a la vez', gente: '2 a 10', color: 'verde', juntos: true },
  { id: 'conoces', t: '¿Me conoces?', sub: 'Adivinen qué contestó', gente: '2 a 10', color: 'conoces', juntos: true },
  { id: 'frase', t: 'La mejor respuesta', sub: 'Completen la frase y voten', gente: '3 a 10', color: 'frase', juntos: true, minimo: 3 },
  { id: 'verdad', t: 'Pregunta o reto', sub: 'Contestas o cumples', gente: '2 a 10', color: 'pregunta', juntos: true },
  { id: 'clasico', t: 'Clásico', sub: 'Favores, planes y retos', gente: '2 a 10', color: 'favor' },
  { id: 'turbo', t: 'Turbo', sub: 'Rápido, a 20 puntos', gente: '2 a 10', color: 'mando' },
  { id: 'infinito', t: 'Infinito', sub: 'Una carta nueva cada día', gente: '2 a 10', color: 'juntos' },
  { id: 'caliente', t: 'Calientes', sub: 'Solo si los dos quieren', gente: '2', color: 'carino' },
];
export const modoDe = (t: Tipo) => MODOS.find(m => m.id === t) ?? MODOS.find(m => m.id === 'clasico')!;
export const esJuntos = (t: Tipo) => !!modoDe(t).juntos;
export const minimoDe = (t: Tipo) => modoDe(t).minimo ?? 2;

export const DURACIONES: { id: Duracion; t: string }[] = [
  { id: 'noche', t: 'Una noche' }, { id: 'semana', t: 'Una semana' }, { id: 'mes', t: 'Un mes' },
];
const duracionTexto = (d: Duracion) => ({ noche: 'una noche', semana: 'una semana', mes: 'un mes', turbo: 'una noche', infinito: 'lo que ustedes quieran' })[d];

/** De qué se trata la partida, en una o dos frases. */
export function comoVa({ tipo, duracion, meta }: Pick<Sala, 'tipo' | 'duracion' | 'meta'>): string {
  switch (tipo) {
    case 'turbo': return `Contestas en 3 minutos y cumples en 10. Se acaba cuando alguien llega a ${meta} puntos.`;
    case 'infinito': return 'No tiene final. Robas una carta al día y se acaba cuando ustedes digan.';
    case 'caliente': return `Puras cartas coquetas. La partida dura ${duracionTexto(duracion)}.`;
    case 'verdad': return 'En tu turno escoges pregunta o reto. Todos ven la carta en su celular.';
    case 'impostor': return 'Todos ven la misma palabra, menos una persona. Den pistas, voten y descubran quién es.';
    case 'probable': return 'Cada quien vota en secreto por alguien. Suma quien coincide con la mayoría.';
    case 'nunca': return 'Contestan en secreto y se revela a la vez. Suma un punto quien sí lo ha hecho.';
    case 'conoces': return 'Una persona contesta sobre sí misma y las demás le adivinan. Se van turnando.';
    case 'frase': return 'Completa la frase con una de tus cartas y voten por la mejor. Cada voto es un punto.';
    default: return `La partida dura ${duracionTexto(duracion)}.`;
  }
}
/** Lo que falta para que se acabe, para el encabezado y la lista de salas. */
export function loQueQueda(s: { tipo: Tipo; termina: string | null; meta?: number | null }, ahora: number): string {
  if (s.tipo === 'infinito') return 'Sin límite';
  if (s.meta && s.termina && new Date(s.termina).getTime() - ahora > 36e5) return `Meta: ${s.meta} puntos`;
  return `Quedan ${tiempoRestante(s.termina, ahora)}`;
}

/** "Ana", "Ana y Beto", "Ana, Beto e Iris". */
export function lista(nombres: string[]): string {
  const ultimo = nombres[nombres.length - 1] ?? '';
  return nombres.length < 2 ? ultimo : `${nombres.slice(0, -1).join(', ')} ${/^h?[ií](?!e)/i.test(ultimo) ? 'e' : 'y'} ${ultimo}`;
}
const personas = (n: number) => (n === 1 ? '1 persona' : `${n} personas`);

/** Textos de los juegos por rondas. */
export const R = {
  carta: (va: number, de: number) => `Carta ${va} de ${de}`,
  // Qué se hace ahora.
  impostorVer: 'Toca para ver tu carta', impostorVerSub: 'Que nadie más la vea.', impostorVotar: '¿Quién es el impostor?',
  probable: '¿Por quién votas?', nunca: '¿Tú qué dices?', conocesMia: 'Contesta sobre ti', conocesOtra: (n: string) => `¿Qué contestó ${n}?`,
  frase: 'Escoge tu mejor carta', fraseElegir: '¿Cuál es la mejor?', fraseJugada: 'Ya jugaste',
  adivinaTu: 'Te atraparon. ¿Cuál era la palabra?', adivinaTuSub: 'Si le atinas, ganas 2 puntos.', adivinaOtro: (n: string) => `Atraparon a ${n}`, adivinaOtroSub: 'Tiene una oportunidad de adivinar la palabra.',
  // La carta secreta.
  esconder: 'Toca otra vez para esconderla.', eresImpostor: 'Eres el impostor', disimula: (g: string) => `La palabra es de "${g}". Disimula.`, deGrupo: (g: string) => g, secreta: 'Tu carta secreta',
  empieza: (n: string) => `Empieza ${n}`, empiezasTu: 'Empiezas tú', pistas: 'Por turnos, digan en voz alta una palabra que tenga que ver. Den una o dos vueltas.', aVotar: 'Ya dimos pistas, a votar',
  // Contestar.
  yoSi: 'Yo sí', yoNunca: 'Yo nunca', jugarEsta: 'Jugar esta', escogeUna: 'Escoge una de tus cartas', esTuya: 'Es la tuya',
  faltan: (n: string[]) => (n.length > 3 ? `Faltan ${personas(n.length)}` : `${n.length === 1 ? 'Falta' : 'Faltan'} ${lista(n)}`),
  puedesCambiar: 'Puedes cambiar tu respuesta mientras tanto.', seguirSin: (n: string[]) => (n.length > 2 ? 'Seguir sin quienes faltan' : `Seguir sin ${lista(n)}`),
  entrasLuego: 'Entras en la siguiente carta.', seCambio: 'Salió otra carta porque faltaba alguien.', ahoraJuegan: (m: string) => `Ahora juegan ${m}`,
  // Resultados.
  nadieHa: 'Nadie lo ha hecho', todosHan: 'Todos lo han hecho', hanN: (n: number, de: number) => `${n} de ${de} sí lo han hecho`,
  gana: (n: string) => `Ganó ${n}`, ganaste: 'Ganaste tú', empatan: (n: string[]) => `Empate: ${lista(n)}`, sinAcuerdo: 'No se pusieron de acuerdo', sinAcuerdoSub: 'Nadie suma esta vez.',
  contesto: (n: string) => `Esto contestó ${n}`, contestaste: 'Esto contestaste tú',
  eraImpostor: (n: string) => `El impostor era ${n}`, erasImpostor: 'El impostor eras tú',
  escapo: 'Se escapó y gana 3 puntos.', escapaste: 'Te escapaste y ganas 3 puntos.', adivino: 'Pero adivinó la palabra y gana 2 puntos.', adivinaste: 'Adivinaste la palabra y ganas 2 puntos.', atrapado: 'No adivinó la palabra: ganan los demás.', atrapadoTu: 'No le atinaste: ganan los demás.', laPalabra: 'La palabra era',
  mejor: (n: string) => `Ganó la de ${n}`, mejorTuya: 'Ganó la tuya', sinVotos: 'Nadie votó esta vez',
  deQuien: (n: string) => `De ${n}`, tuya: 'La tuya', votaron: (n: string[]) => (n.length ? `Votó ${lista(n)}` : ''), votaronVarios: (n: string[]) => `Votaron ${lista(n)}`, dijeron: (n: string[]) => lista(n), voto: (n: number) => (n === 1 ? '1 voto' : `${n} votos`),
  sumaste: (n: number) => (n === 1 ? '+1 punto para ti' : `+${n} puntos para ti`),
  siguiente: 'Siguiente carta', verGanador: 'Ver quién ganó',
  // Cambiar de juego.
  cambiar: 'Cambiar de juego', ahorita: (m: string) => `Ahorita: ${m}`, cambiarCorto: 'Cambiar', cambiarJugando: 'Con la misma gente y sin perder sus puntos.', cambiarFinal: 'Con la misma gente, y los puntos empiezan de cero.', cambiarEspera: 'El código sigue siendo el mismo.', deTres: 'Faltan personas', jugando: 'Es el de ahorita',
  otraVez: 'Jugar otra vez', faltanPersonas: (n: number) => (n === 1 ? 'Falta 1 persona' : `Faltan ${n} personas`),
  invitaMas: (c: string) => `Con el código ${c} entran a la siguiente carta.`,
  reglas: {
    impostor: ['Todos reciben la misma palabra, menos el impostor. Él solo sabe de qué tema es.', 'Por turnos dicen una palabra que tenga que ver, sin delatar la suya. Luego votan en secreto.', 'Votar por el impostor da 1 punto. Si lo atrapan y no adivina la palabra, los demás ganan 1 más.', 'El impostor gana 3 si se escapa, también con empate, y 2 si lo atrapan pero adivina.'],
    probable: ['Sale una pregunta y cada quien vota en secreto. Se vale votar por ti.', 'Suma 1 punto quien votó igual que la mayoría.', 'Si cada quien votó por alguien distinto, nadie suma.'],
    nunca: ['Sale una frase y cada quien contesta en secreto: "Yo sí" o "Yo nunca".', 'Cada "Yo sí" da 1 punto. Gana quien ha hecho más cosas.', 'Lo mejor es la historia: a quien dijo "Yo sí" le toca contarla.'],
    conoces: ['En cada carta, una persona contesta sobre sí misma y las demás le adivinan.', 'Atinarle da 1 punto. Se van turnando para que a todos les toque igual.'],
    frase: ['Cada quien tiene 5 cartas. Escoge la que mejor completa la frase.', 'Luego salen todas sin decir de quién son y cada quien vota por una que no sea la suya.', 'Cada voto que recibe tu carta es 1 punto.'],
  } as Record<Juego, string[]>,
  reglasFin: ['Si alguien se distrae, los demás pueden seguir y regresa en la siguiente.', 'Todo es en buena onda. Si algo te incomoda, cambien de carta y ya.'],
};

export const T = {
  sonidos: 'Sonidos', oirSonidos: 'Los sonidos del juego', oirSonidosSub: 'Toca uno para oírlo.',
  nombre: 'Me Debes Una',
  lema: 'Cartas para pedir favores, planes y retos en la vida real.',
  crearSala: 'Crear una sala',
  tienesCodigo: '¿Te pasaron un código?', tienesCodigoSub: 'Entra sin correo ni descargas.',
  teInvitaron: (c: string) => `Te invitaron a la sala ${c}`,
  otroCodigo: 'Tengo otro código',
  codigo: 'Código', tuNombre: 'Tu nombre', entrar: 'Entrar a la sala', entrando: 'Entrando…',
  tusSalas: 'Tus salas',
  salaSola: 'Sala nueva', esperando: 'Sin empezar', terminada: 'Terminada', modoCon: (m: string, con: string) => `${m} con ${con}`,
  porResponder: (n: number) => (n === 1 ? '1 carta por responder' : `${n} cartas por responder`),
  volver: 'Volver', irInicio: 'Ir al inicio', irInicioSub: 'La partida sigue', cerrar: 'Cerrar',
  tengoCodigo: 'Tengo un código', entrarConCodigo: 'Entrar con un código', abriendoSalas: 'Abriendo tus salas…', borrarSalas: 'Borrar salas', listo: 'Listo', guiaSub: 'En tres pasos',
  menuSala: 'Opciones de la sala', invitarMas: 'Invitar a más',

  aQueJuegan: '¿A qué juegan?', todosJuntos: 'Todos juntos, ahorita', personas: (n: string) => `, ${n} personas`, deberse: 'Para deberse favores', modoSala: 'Modo de juego', paraDos: 'Es para dos personas, mayores de edad. Los dos tienen que aceptar antes de repartir.',
  conQuien: '¿Con quién juegas?', pareja: 'Pareja', parejaSub: 'Son dos', amigos: 'Amigos', amigosSub: 'De 2 a 10', clasicoSub: 'Lanzas cartas con favores, planes y retos, y se cumplen en la vida real.',
  cuantoDura: '¿Cuánto dura la partida?', comoTeDicen: '¿Cómo te dicen?', nombreSalaOpcional: 'Nombre de la sala (opcional)', nombreSalaEj: 'Ej. Operación Tacos', crear: 'Crear sala', creando: 'Creando…',

  pasaCodigo: 'Pasa el código', compartir: 'Compartir enlace', copiado: 'Listo, enlace copiado', verQr: 'Mostrar QR', qr: 'QR', lugarVacio: 'Lugar libre',
  qrSub: 'Que lo escaneen con la cámara del cel.',
  noCopio: (c: string) => `No se pudo copiar. Pásales el código ${c}.`,
  invitacion: (n: string, sala: string | null) => `${n} te invita a ${sala ? `${sala}, una partida de` : 'jugar'} Me Debes Una. Entra aquí, sin correo ni descargas:`,
  nombreSala: 'Nombre de la sala', ponleNombre: 'Ponle nombre a la sala', cambiarElNombre: 'Cambiar nombre', cambiarNombre: (n: string) => `Cambiar nombre: ${n}`, nombreSalaCorto: 'Lo ven todos', nombreSalaSub: 'Lo ven todos los de la sala y cualquiera lo puede cambiar.', guardar: 'Guardar', guardando: 'Guardando…',
  yaEstanLosDos: 'Ya están los dos', faltaPareja: 'Falta tu pareja', vanDe10: (n: number) => (n === 10 ? 'Sala llena' : `Van ${n} de 10`),
  tu: (n: string) => `${n} (tú)`, sacar: (n: string) => `Sacar a ${n}`,
  repartir: 'Repartir cartas', empezar: 'Empezar', repartiendo: 'Repartiendo…', faltaAlguien: 'Falta que entre alguien',
  esperaA: (n: string) => `${n} reparte cuando estén todos.`, empiezaA: (n: string) => `${n} empieza cuando estén todos.`,
  picantes: 'Cartas picantes', picantesSub: 'Coquetas, no explícitas. Salen solo si los dos aceptan. Al activarlas dices que eres mayor de edad.',
  picantesFalta: (n: string) => `Falta que ${n} acepte.`, picantesListas: 'Los dos aceptaron.', picantesElla: (n: string) => `${n} ya aceptó.`,
  calientes: 'Cartas calientes', calientesSub: 'Coquetas, no explícitas. Los dos tienen que aceptar para empezar. Al activarlas dices que eres mayor de edad.', faltaAceptar: 'Falta que los dos acepten',
  salirSala: 'Salir de la sala',
  borrarSala: 'Borrar la sala', borrarSeguro: (n: string | null) => `¿Borrar ${n ?? 'la sala'}?`, siBorrar: 'Sí, borrarla', borrando: 'Borrando…', mejorNo: 'Mejor no',
  borrarSub: (con: string[]) => `${con.length === 0 ? '' : con.length === 1 ? `Se borra también para ${con[0]}, con cartas y puntos. ` : `Se borra también para las otras ${con.length} personas, con cartas y puntos. `}No se puede recuperar.`,
  borrarEsta: (con: string[], n: string | null) => (n ? `Borrar ${n}` : con.length ? `Borrar la sala con ${con.join(', ')}` : 'Borrar la sala nueva'),

  miMano: 'Mi mano', pendientes: 'Pendientes', marcador: 'Marcador',
  puntos: (n: number) => (n === 1 ? '1 punto' : `${n} puntos`), escudoMio: (t: string) => `Escudo ${t}`,
  detalle: 'Agrega un detalle (opcional)',
  lanzarA: (n: string) => `Lanzar a ${n}`, escogeA: 'Escoge a quién', guardala: 'Guárdala para responder',
  conEscudo: 'Con escudo', yaTiene2: 'Ya tiene 2', soloPara: (n: string) => `Solo para ${n}`,
  sinCartas: 'Te quedaste sin cartas', proxima: (t: string) => `Robas otra en ${t}.`, robasAlCumplir: 'Robas una cuando alguien cumpla una carta tuya.',
  lanzada: (c: string, n: string) => `${c} va para ${n}`,

  teLanzo: (n: string) => `${n} te lanzó una carta`, vaLaCumplo: 'Va, la cumplo', respVerde: 'Responder con una verde', respCon: (c: string) => `Responder con ${c}`,
  estaNo: 'Esta no, paso sin carta (−1 punto)', estaNoGratis: 'Esta no, paso sin carta', luego: 'Contesto luego', sinVerdes: 'No tienes cartas verdes para responder.',
  noAceptaVerde: 'Llegó de rebote, así que ya no se responde con verde.',
  contestaEn: (t: string) => `Contesta en ${t}`,
  escogeVerde: 'Escoge tu respuesta', usar: (c: string) => `Usar ${c}`, queCambias: '¿Qué cambias?', queCambiasEj: 'Sí, pero mañana', aQuien: '¿A quién se la pasas?',
  va: '¡Va!', volverMano: 'Volver a mi mano',
  resVa: (n: string) => `Cuando la cumplas ganas 3 puntos y ${n} gana 1.`,
  resNo: (n: string) => `La carta regresa a la mano de ${n}.`,
  resVerde: {
    139: (n: string) => `Cancelada. Tú gastaste tu verde y ${n} su carta.`,
    140: (n: string) => `Rebotó. Ahora le toca a ${n}.`,
    141: () => 'Cuando la cumplas, la carta es tuya.',
    142: () => 'Tienes 24 horas más para cumplirla.',
    143: (n: string) => `La cumplen los dos: tú y ${n}. Ganan 3 puntos cada quien.`,
    144: () => 'Aceptada con tu cambio.',
    145: () => 'Ya le tocó a alguien más.',
    147: () => 'Cancelada, y nadie te lanza cartas en 24 horas.',
    148: (n: string) => `Cuando la cumplas, te llega una carta de ${n}.`,
    149: () => 'La cumplen todos. Tú ganas 3 puntos y cada quien gana 1.',
    150: (n: string) => `Cuando la cumplas, ${n} te queda debiendo un favor.`,
  } as Record<number, (n: string) => string>,
  volado: 'Va el volado…', voladoGana: '¡Ganaste! La carta se cancela.', voladoPierde: 'Perdiste. Te toca cumplirla.',

  tocaResponder: 'Contesta', tocaCumplir: 'Te toca cumplir', confirma: '¿Ya cumplió?', esperandoA: 'Lo que te deben', falta: 'Falta que te confirmen', entreOtros: 'Entre los demás', ultimo: 'Lo último',
  ver: 'Ver carta', yaCumpli: 'Ya cumplí', siCumplio: 'Sí, cumplió', todaviaNo: 'Todavía no', avisar: 'Avisarle',
  de: (n: string) => `De ${n}`, para: (n: string) => `Para ${n}`, deA: (a: string, b: string) => `De ${a} para ${b}`,
  cambio: (t: string) => `Cambio: ${t}`,
  sinResponder: (t: string) => `Le quedan ${t} para contestar`, laVaACumplir: (t: string) => `La va a cumplir. Le quedan ${t}`, teQuedan: (t: string) => `Te quedan ${t}`,
  seConfirma: (t: string) => `Si no contesta en ${t}, cuenta como cumplida`,
  nadaPendiente: 'Nadie te debe nada. Todavía.', nadaPendienteSub: 'Lanza una carta y aquí ves cómo va.',
  aviso: (c: string) => `Te lancé ${c} en Me Debes Una. Contesta antes de que se venza:`,

  lugar: (n: number) => `${n}º`, cartasMano: (n: number) => (n === 1 ? '1 carta' : `${n} cartas`),
  invitaMasSub: (c: string) => `Con el código ${c} entran y reciben sus cartas.`,
  invitaMasTurno: (c: string) => `Con el código ${c} entran y agarran turno.`,
  proximaCarta: (t: string) => `Tu próxima carta llega en ${t}.`,
  comoSeJuega: 'Cómo se juega', verGuia: 'Ver la explicación',
  guia: {
    pasos: [
      { titulo: 'Lanza una carta', texto: (_: Duracion) => 'Escoge una de tu mano y lánzasela a alguien. Lo que pide se cumple en la vida real.' },
      { titulo: 'Responde a tu modo', texto: (_: Duracion) => 'Si te lanzan una, la cumples, pasas o usas una verde para cancelar o cambiar el trato.' },
      { titulo: 'Junta puntos', texto: (d: Duracion) => (d === 'turbo' ? 'La partida se acaba en cuanto alguien llega a 20 puntos.' : d === 'infinito' ? 'Aquí no hay final: va ganando quien tenga más puntos, hasta que ustedes digan.' : `Gana quien tenga más puntos cuando se acabe ${{ noche: 'la noche', semana: 'la semana', mes: 'el mes' }[d]}.`) },
    ],
    puntos: [
      { n: '+3', t: 'Cumples una carta', color: 'verde' },
      { n: '+1', t: 'Te cumplen una', color: 'favor' },
      { n: '−1', t: 'Pasas sin responder con verde', color: 'carino' },
    ],
    pasarGratis: { n: '0', t: 'Pasar nunca te quita puntos', color: 'carino' },
    avance: (n: number, de: number) => `Paso ${n} de ${de}`,
    siguiente: 'Siguiente', saltar: 'Saltar', fin: 'Ver mis cartas', listo: 'Listo',
  },
  reglas: [
    'Lanza una carta cuando te convenga. La otra persona la acepta, responde con una verde o pasa.',
    'Cumplir una carta da 3 puntos. Que te cumplan una da 1. Pasar sin carta quita 1.',
    'Nadie puede tener más de 2 cartas pendientes a la vez.',
    'Las verdes no se lanzan: sirven para responder.',
    'Todo es en buena onda. Si algo te incomoda, pasa y ya.',
  ],
  reglasTurno: [
    'Cuando te toca, escoges pregunta o reto y la carta le sale a todos.',
    'Contestar una pregunta da 1 punto. Cumplir un reto da 2. Pasar no quita nada.',
    'Si alguien se distrae, los demás pueden saltar su turno.',
    'Todo es en buena onda. Si algo te incomoda, pasa y ya.',
  ],
  reglaPicantes: (n: string) => `Las cartas ${n} se pasan gratis: decir que no nunca quita puntos.`,

  juego: 'Juego', teToca: '¡Te toca!', leToca: (n: string) => `Le toca a ${n}`, pregunta: 'Pregunta', reto: 'Reto', escogiendo: (n: string) => `${n} está escogiendo…`,
  yaConteste: 'Ya contesté', yaLoHice: 'Ya lo hice', masPuntos: (n: number) => (n === 1 ? '+1 punto' : `+${n} puntos`), paso: 'Paso, sin perder puntos', escoge: 'Escoge una. Si la carta no te late, puedes pasar.', sigues: 'Después sigues tú.', sigue: (n: string) => `Después sigue ${n}.`, saltar: (n: string) => `Saltar el turno de ${n}`,

  terminar: 'Terminar la partida', terminarSeguro: '¿Terminar la partida?', terminarSub: 'Se acaba para todos y sale quién ganó. Lo que quedó pendiente ya no cuenta.', siTerminar: 'Sí, terminar', seguimos: 'Seguimos jugando',
  salirPartida: 'Salir de la partida', salirSeguro: '¿Salir de la partida?', salirSub: 'Pierdes tus cartas y ya no puedes volver a esta sala.', siSalir: 'Sí, salir', meQuedo: 'Me quedo',

  fin: (n: string | null) => (n ? `Se acabó ${n}` : 'Se acabó'), gano: (n: string) => `Ganó ${n}`, ganaste: '¡Ganaste!', empate: 'Empate', cumplio: (n: number) => (n === 1 ? 'Cumplió 1 carta' : `Cumplió ${n} cartas`),
  revancha: 'Revancha', revanchaLista: 'Entrar a la revancha',
  versionNueva: 'Hay una versión nueva', versionNuevaSub: 'Tarda un segundo y tu partida sigue igual.', actualizar: 'Actualizar', masTarde: 'Más tarde',
  appNueva: 'Actualiza la app', appNuevaSub: 'Se descarga un archivo. Ábrelo cuando termine y toca Actualizar. Tu partida sigue igual.', descargarVersion: (v: string) => `Descargar versión ${v}`,
  instalar: 'Instalar en mi celular', instalarCorto: 'Con su icono, como una app', instalarSub: 'Queda con su icono, como cualquier app, y siempre está al día.', instalarYa: 'Instalar',
  instalarMenu: 'Abre el menú de tu navegador y toca "Agregar a pantalla de inicio".',
  descargarApk: (v: string) => `Descargar el APK (${v})`, apkSub: 'Al abrirlo, Android te pide permiso para instalar apps que no vienen de Play Store.',
  pasosIphone: ['Abre esta página en Safari.', 'Toca Compartir.', 'Escoge "Agregar a inicio".'], pasoPase: 'Abre el juego desde su icono nuevo, toca "Tengo un pase" y escribe este:',
  pase: 'Tu pase', paseSub: 'Con él pasas tus salas de aquí a la app. Vale 30 minutos y una sola vez.', copiarPase: 'Copiar el pase', paseCopiado: 'Listo, pase copiado',
  tengoPase: 'Tengo un pase', tengoPaseCorto: 'Trae tus partidas de Safari', tengoPaseSub: 'Es el que te salió en Safari. Con él sigues tus partidas aquí.', escribePase: 'Escribe tu pase', usarPase: 'Traer mis partidas',

  tuCuenta: 'Tu cuenta', entrarGoogle: 'Entrar con Google', abriendoGoogle: 'Abriendo Google…', googleSub: 'Es opcional. Así no pierdes tus salas si cambias de celular, y nadie más ve tu correo.',
  googleOtroNavegador: 'Para entrar con Google, abre esta página en Chrome o Safari.', entrasteCon: 'Entraste con Google como ',
  salirCuenta: 'Salir de la cuenta', salirCuentaSeguro: '¿Salir de tu cuenta?', salirCuentaSub: 'Tus salas se quedan guardadas. Para verlas otra vez, entra con la misma cuenta de Google.',

  avisos: 'Avisos', avisosSub: 'Cuando te lancen una carta o te toque, aunque tengas el juego cerrado.', recibirAvisos: 'Recibir avisos', avisosIphone: 'En iPhone los avisos llegan solo si el juego está en tu pantalla de inicio.',
  avisosViejo: 'Para recibir avisos, actualiza tu iPhone a iOS 16.4 o más nuevo.',
  avisosBloqueados: { app: 'Los bloqueaste. Préndelos en los ajustes de tu celular: Aplicaciones, Me Debes Una, Notificaciones.', iphone: 'Los bloqueaste. Préndelos en los ajustes de tu iPhone: Notificaciones, Me Debes Una.', web: 'Los bloqueaste. Toca el icono junto a la dirección de la página, luego Permisos, y permite las notificaciones.' },
  avisameEntren: 'Avísame cuando entren', teAviso: 'Te avisamos cuando entren.',
  teAvisamos: '¿Te avisamos?', teAvisamosSub: (n: string | null) => `Cuando ${n ? `${n} te conteste o te lance` : 'te contesten o te lancen'} una carta, te llega un aviso aunque tengas el juego cerrado.`, siAvisen: 'Sí, avísame', ahoraNo: 'Ahora no',
  sinConexion: 'Sin conexión. Tu partida está a salvo; intento de nuevo.',
  cargando: 'Abriendo tu sala…',
  yaNoEsta: 'Esa carta ya no está en juego.',
};

/** Frase corta de lo que pasó con una carta. `yo` es mi id; los nombres ya vienen resueltos. */
export function cronica(g: Jugada, yo: string, nombre: (id: string) => string, carta: (num: number) => string): string {
  const para = g.para === yo ? 'Tú' : nombre(g.para), de = g.de === yo ? 'Tú' : nombre(g.de);
  const v = (tu: string, otro: string) => (g.para === yo ? tu : otro);
  const c = carta(g.carta), r = g.respuesta ? carta(g.respuesta) : '';
  switch (g.estado) {
    case 'lanzada': return `${de} ${g.de === yo ? 'lanzaste' : 'lanzó'} ${c}`;
    case 'aceptada': return r ? `${para} ${v('respondiste', 'respondió')} ${c} con ${r}` : `${para} ${v('aceptaste', 'aceptó')} ${c}`;
    case 'por_confirmar': return `${para} ${v('avisaste', 'dice')} que ya ${v('cumpliste', 'cumplió')} ${c}`;
    case 'cumplida': return `${para} ${v('cumpliste', 'cumplió')} ${c}`;
    case 'cancelada': return r ? `${para} ${v('cancelaste', 'canceló')} ${c} con ${r}` : `${c} se canceló`;
    case 'rebotada': return `${para} ${v('rebotaste', 'rebotó')} ${c}`;
    case 'suplida': return `${para} ${v('pasaste', 'pasó')} ${c} a alguien más`;
    case 'pasada': return `${para} ${v('dijiste', 'dijo')} "Esta no" a ${c}`;
    case 'vencida': return `${para} no ${v('contestaste', 'contestó')} ${c} a tiempo`;
    case 'no_cumplida': return `${para} no ${v('cumpliste', 'cumplió')} ${c} a tiempo`;
    case 'terminada': return `${c} quedó abierta`;
  }
}

/** Lo que pasó en un turno de Pregunta o reto. */
export function cronicaTurno(g: Jugada, yo: string, nombre: (id: string) => string, carta: { nombre: string; familia: Familia }): string {
  const mia = g.para === yo, n = mia ? 'Tú' : nombre(g.para);
  switch (g.estado) {
    case 'cumplida': return carta.familia === 'pregunta' ? `${n} ${mia ? 'contestaste' : 'contestó'} ${carta.nombre}` : `${n} ${mia ? 'cumpliste' : 'cumplió'} ${carta.nombre}`;
    case 'pasada': return `${n} ${mia ? 'pasaste' : 'pasó'} ${carta.nombre}`;
    case 'vencida': return `A ${mia ? 'ti' : n} ${mia ? 'te' : 'le'} saltaron el turno con ${carta.nombre}`;
    default: return `${carta.nombre} se quedó en la mesa`;
  }
}
