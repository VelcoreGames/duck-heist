import type { Duracion, Familia, Jugada, Jugo, Juego, JuegoMesa, Sala, Tipo } from './tipos';
import { segun } from './lugar.ts';
import { PALOS, nombreNaipe, valorDe } from './naipes.ts';
import { REGLAS_BARAJA } from './textosBaraja.ts';
import { COMO_MESAS } from './textosMesas.ts';
import { COMO_NUEVOS, QUE_VA, REGLAS_NUEVAS, SIGUE_CON } from './textosNuevos.ts';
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
  invitacion_vencida: 'Esa invitación ya no sirve. Pídele el código a quien te invitó.',
  demasiadas_invitaciones: 'Van muchas invitaciones en una hora. Mándales el enlace.',
  solo_para_otra_persona: 'Esta carta es solo para quien te la quedó debiendo.',
  tiene_escudo: 'Esa persona tiene escudo por ahora.',
  ya_tiene_dos: 'Esa persona ya tiene 2 cartas pendientes.',
  ya_respondida: 'Esa carta ya se respondió o se venció.',
  ya_cerrada: 'Esa carta ya se cerró.',
  falta_trato: 'Escribe qué cambias.',
  solo_pareja: 'Ese juego es solo para una sala de pareja.',
  solo_amigos: 'Ese juego es de 3 personas o más.',
  faltan_tres: 'Ese juego es de 3 personas o más.',
  faltan_cuatro: 'Ese juego es de 4 personas o más.',
  faltan_cinco: 'Ese juego es de 5 personas o más.',
  sobran: 'Son demasiadas personas para ese juego.',
  tragos_no: 'Con las cartas calientes no se juega con tragos.',
  cambia_de_juego: 'Primero cambien de juego: este es de cartas calientes.',
  datos_invalidos: 'Eso no se puede ahorita. Intenta otra vez.',
  opinion_vacia: 'Escoge una cara o escríbenos algo.',
  muchas_opiniones: 'Ya nos mandaste varias hoy. Mañana puedes mandar más.',
  solo_dueno: 'Esto solo lo ve quien hizo el juego.',
  familia_no: 'Ese juego no va en modo familiar.',
  familia_tragos: 'En modo familiar no se juega con tragos.',
  falta_llenar: 'Todavía te falta llenar.',
  cara_ocupada: 'Esa cara ya la trae alguien. Escoge otra.',
  pregunta_corta: 'Escríbela un poco más larga.',
  pregunta_repetida: 'Esa ya la tienes.',
  muchas_preguntas: 'Ya tienes 80 preguntas. Quita alguna para agregar otra.',
  abre_tu: 'Abres tú, así que no puedes pasar.',
  todas_iguales: 'Tienen que ser del mismo número.',
  misma_cantidad: 'Tira la misma cantidad que hay en la mesa.',
  mas_alta: 'Tiene que ser más alta que la de la mesa.',
  sube_mas: 'Tienes que decir más que eso.',
  falta_tirar: 'Primero tira una de tus cartas.',
  no_es_juego: 'Eso no es un juego: 3 o más iguales, o seguidas del mismo palo.',
  ya_volteada: 'Esa ya está volteada.',
  ronda_cerrada: 'Esa carta ya se cerró.',
  entras_luego: 'Todavía no juegas. Entras en la que sigue.',
  ya_jugaste: 'Ya jugaste. Espera a los demás.',
  falta_aceptar: 'Falta que los dos escojan hasta dónde llegar.',
  no_es_tu_turno: 'Ya no es tu turno.',
  ya_escogiste: 'Ya escogiste en este turno.',
  falta_escoger: 'Primero escoge pregunta o reto.',
  aun_no: 'Dale chance, todavía no se puede.',
  sin_verde: 'Esta carta ya no se responde con otra verde.',
  mano_cerrada: 'Esa mano ya se acabó.',
  ya_tomaste: 'Ya tomaste una. Juégala o pasa.',
  toma_primero: 'Primero toma una carta.',
  no_se_puede: 'Esa carta no va: tiene que ser del mismo color o número.',
  falta_color: 'Escoge qué color sigue.',
  no_alcanza: 'Contesta con una que sume lo mismo o más, o toma las que van.',
  sin_pasar: 'Aquí no se pasa: juega la que te salió.',
  apuesta_invalida: 'Esa apuesta no se puede: son mínimo 5 y hasta lo que tengas.',
  falta_caballo: 'Escoge un caballo.',
  hay_que_igualar: 'Alguien ya apostó: iguala, sube o vete.',
  subida_invalida: 'Esa subida no se puede. Prueba con otra.',
  si_tienes: 'Sí tienes de ese palo. Tírala.',
  sigue_el_palo: 'Tira una del mismo palo.',
  sin_loteria: 'Todavía no se te hace. Revisa tu tabla.',
  loteria_espera: 'Cantaste en falso. Espera a que salgan tres cartas más.',
  falta_destapar: 'Primero destapa tu carta.',
  usa_la_del_pozo: 'Primero baja la que tomaste de en medio del pozo.',
  no_te_sirve: 'Esa no te sirve ahorita. De en medio del pozo solo se toma la que vas a usar.',
  ahi_no_queda: 'Ahí no queda.',
  cabe_en_dos: 'Cabe en dos lugares. Ponla en el juego donde la quieres.',
  tira_solo_una: 'Al pozo se tira solo una.',
  falta_regla: 'Escribe tu regla.',
  pase_invalido: 'Ese pase no sirve o ya se venció. Pide otro.',
  pase_corto: 'El pase tiene 8 letras o números.',
  google_fallo: 'No se pudo entrar con Google. Intenta otra vez.',
  google_cancelado: 'No entraste con Google. Todo sigue como estaba.',
  faltan_salas: 'Ya entraste, pero faltan las salas que tenías en este celular. Se pasan solas la próxima vez que abras el juego.',
  avisos_no_listos: 'Los avisos no están listos todavía. Intenta más tarde.',
  avisos_fallo: 'No se pudieron prender los avisos. Intenta otra vez.',
};
export const mensajeError = (codigo: string) => ERRORES[codigo] ?? ERRORES.servidor;

export type Color = Familia | 'ultima' | 'piedad' | JuegoMesa | Exclude<Juego, 'nunca' | 'probable'>;
/**
 * Los modos de juego, en el orden en que se ofrecen. `color` pinta sus cartas.
 * `juntos`: todos con su celular en la mano, sin mano de favores; entre esos se puede cambiar a media partida.
 * `minimo` y `maximo`: para cuántas personas es, si no es de 2 a 10. `adultos`: de cama, solo en pareja y solo si los dos quieren.
 */
export const MODOS: { id: Tipo; t: string; sub: string; gente: string; color: Color; juntos?: boolean; minimo?: number; /** Para el encabezado, cuando el nombre completo no cabe. */ corto?: string; maximo?: number; adultos?: boolean }[] = [
  { id: 'ultima', t: 'Última carta', sub: 'Quédate sin cartas', gente: '2 a 10', color: 'ultima', juntos: true },
  { id: 'piedad', t: 'Sin piedad', sub: 'La salvaje: +10 y fuera', gente: '2 a 10', color: 'piedad', juntos: true },
  { id: 'mentirosa', t: 'Mentirosa', sub: 'Miente sin que te cachen', gente: '3 a 10', color: 'mentirosa', juntos: true, minimo: 3 },
  { id: 'burro', t: 'Burro castigado', sub: 'Sigue el palo o toma', gente: '2 a 10', color: 'burro', juntos: true },
  { id: 'presidente', t: 'Presidente', sub: 'Sal primero y mandas', gente: '3 a 10', color: 'presidente', juntos: true, minimo: 3 },
  { id: 'conquian', t: 'Conquián', sub: 'Baja 9 cartas en juegos', gente: '2 a 3', color: 'conquian', juntos: true, maximo: 3 },
  { id: 'rummy', t: 'Rummy 500', sub: 'Toma, baja juegos y tira', gente: '2 a 8', color: 'rummy', juntos: true, maximo: 8 },
  { id: 'veintiuna', t: 'Veintiuna', sub: 'Blackjack contra la casa', gente: '2 a 10', color: 'veintiuna', juntos: true },
  { id: 'poker', t: 'Póker', sub: 'Texas, con fichas', gente: '2 a 10', color: 'poker', juntos: true },
  { id: 'siete', t: 'Siete y media', sub: 'Con baraja española', gente: '2 a 10', color: 'siete', juntos: true },
  { id: 'mayor', t: 'Mayor o menor', sub: 'Adivina la que sigue', gente: '2 a 10', color: 'mayor', juntos: true },
  { id: 'piramide', t: 'La pirámide', sub: 'Reparte castigos, o miente', gente: '3 a 10', color: 'piramide', juntos: true, minimo: 3 },
  { id: 'autobus', t: 'El autobús', sub: 'Adivina o te subes', gente: '2 a 10', color: 'autobus', juntos: true },
  { id: 'pirinola', t: 'La pirinola', sub: 'Toma, pon o toma todo', gente: '2 a 10', color: 'pirinola', juntos: true },
  { id: 'dudo', t: 'Dudo', sub: 'Dados tapados y mentiras', gente: '2 a 10', color: 'dudo', juntos: true },
  { id: 'loteria', t: 'Lotería', sub: 'Tu tabla y tus frijolitos', gente: '2 a 10', color: 'loteria', juntos: true },
  { id: 'caballos', t: 'Carrera de caballos', sub: 'Apuéstale a uno', gente: '2 a 10', color: 'caballos', juntos: true },
  { id: 'rey', t: 'El Rey manda', sub: 'Cada carta es un reto', gente: '2 a 10', color: 'rey', juntos: true },
  { id: 'bomba', t: 'La bomba', sub: 'Contesta y pasa la bomba', gente: '2 a 10', color: 'bomba', juntos: true },
  { id: 'basta', t: '¡Basta!', sub: 'Una letra, cinco palabras', gente: '2 a 10', color: 'basta', juntos: true },
  { id: 'tres', t: 'Di 3 en 5', sub: 'Tres cosas en 5 segundos', gente: '2 a 10', color: 'tres', juntos: true },
  { id: 'piensen', t: 'Piensen igual', sub: 'Contesta como la mayoría', gente: '3 a 10', color: 'piensen', juntos: true, minimo: 3 },
  { id: 'dibujado', t: 'Teléfono dibujado', sub: 'Dibuja lo que te llegue', gente: '3 a 10', color: 'dibujado', juntos: true, minimo: 3 },
  { id: 'papelitos', t: 'Papelitos', sub: 'En equipos, tres vueltas', gente: '4 a 10', color: 'papelitos', juntos: true, minimo: 4 },
  { id: 'impostor', t: 'El Impostor', sub: 'Alguien no sabe la palabra', gente: '3 a 10', color: 'impostor', juntos: true, minimo: 3 },
  { id: 'lobo', t: 'El lobo', sub: 'Descubran quién es', gente: '5 a 10', color: 'lobo', juntos: true, minimo: 5 },
  { id: 'prohibida', t: 'Palabra prohibida', sub: 'Explica sin decirla', gente: '2 a 10', color: 'prohibida', juntos: true },
  { id: 'mimica', t: 'Mímica', sub: 'Actúa sin hablar', gente: '2 a 10', color: 'mimica', juntos: true },
  { id: 'sintonia', t: 'Sintonía', sub: 'Una pista, un punto', gente: '2 a 10', color: 'sintonia', juntos: true },
  { id: 'cuento', t: 'Puro cuento', sub: '¿Le crees o no?', gente: '2 a 10', color: 'cuento', juntos: true },
  { id: 'conoces', t: '¿Me conoces?', sub: 'Adivinen qué contestó', gente: '2 a 10', color: 'conoces', juntos: true },
  { id: 'nunca', t: 'Yo nunca', sub: 'Confiesen todos a la vez', gente: '2 a 10', color: 'verde', juntos: true },
  { id: 'verdad', t: 'Pregunta o reto', sub: 'Contestas o cumples', gente: '2 a 10', color: 'pregunta', juntos: true },
  { id: 'probable', t: 'Más probable', sub: 'Voten quién lo haría', gente: '3 a 10', color: 'reto', juntos: true, minimo: 3 },
  { id: 'paranoia', t: 'Paranoia', sub: '¿Por qué dijo tu nombre?', gente: '3 a 10', color: 'paranoia', juntos: true, minimo: 3 },
  { id: 'telepatia', t: 'Telepatía', sub: 'Piensen lo mismo', gente: '2', color: 'telepatia', juntos: true, maximo: 2 },
  { id: 'fondo', t: 'Más a fondo', sub: 'Preguntas para conocerse', gente: '2 a 10', color: 'fondo', juntos: true },
  { id: 'ardientes', t: 'Preguntas calientes', sub: 'De cama y sin rodeos', gente: '2', color: 'ardientes', juntos: true, maximo: 2, adultos: true },
  { id: 'antojos', t: 'Antojos', sub: 'Solo se ve si coinciden', gente: '2', color: 'antojos', juntos: true, maximo: 2, adultos: true },
  { id: 'memorama', t: 'Memorama con premio', corto: 'Memorama', sub: 'Cada par es un favor', gente: '2 a 4', color: 'memorama', juntos: true, maximo: 4 },
  { id: 'frase', t: 'La mejor respuesta', sub: 'Completen la frase y voten', gente: '3 a 10', color: 'frase', juntos: true, minimo: 3 },
  { id: 'clasico', t: 'Clásico', sub: 'Favores, planes y retos', gente: '2 a 10', color: 'favor' },
  { id: 'turbo', t: 'Turbo', sub: 'Rápido, a 20 puntos', gente: '2 a 10', color: 'mando' },
  { id: 'infinito', t: 'Infinito', sub: 'Una carta nueva cada día', gente: '2 a 10', color: 'juntos' },
  { id: 'caliente', t: 'Calientes', sub: 'Retos de cama para los dos', gente: '2', color: 'carino', maximo: 2, adultos: true },
];
/** Cómo se acomodan en el menú. Van de dos en dos; si un grupo es non, el último cuadro ocupa todo el renglón. "familia": cómo se llama el grupo en modo familiar. */
export const GRUPOS: { t: string; corto: string; modos: Tipo[]; familia?: { t: string; corto: string } }[] = [
  { t: 'Quédate sin cartas', corto: 'Cartas', modos: ['ultima', 'piedad', 'mentirosa', 'burro', 'presidente', 'conquian', 'rummy'] },
  { t: 'De casino', corto: 'Casino', modos: ['veintiuna', 'poker', 'siete', 'mayor'] },
  { t: 'Para la peda', corto: 'Peda', familia: { t: 'De suerte y maña', corto: 'Suerte' }, modos: ['piramide', 'autobus', 'pirinola', 'dudo', 'rey', 'caballos'] },
  { t: 'De fiesta', corto: 'Fiesta', modos: ['loteria', 'bomba', 'basta', 'tres', 'dibujado', 'papelitos', 'piensen', 'frase'] },
  { t: 'Para adivinar', corto: 'Adivinar', modos: ['impostor', 'lobo', 'prohibida', 'mimica', 'sintonia', 'cuento'] },
  { t: 'Para confesar', corto: 'Confesar', modos: ['nunca', 'verdad', 'probable', 'paranoia'] },
  { t: 'De novios', corto: 'Pareja', familia: { t: 'Para conocerse', corto: 'Charla' }, modos: ['telepatia', 'conoces', 'fondo', 'caliente', 'ardientes', 'antojos'] },
  { t: 'Para deberse favores', corto: 'Favores', modos: ['clasico', 'turbo', 'infinito', 'memorama'] },
];
export const modoDe = (t: Tipo) => MODOS.find(m => m.id === t) ?? MODOS.find(m => m.id === 'clasico')!;
export const esJuntos = (t: Tipo) => !!modoDe(t).juntos;
export const minimoDe = (t: Tipo) => modoDe(t).minimo ?? 2;
export const maximoDe = (t: Tipo) => modoDe(t).maximo ?? 10;
/** Los que hablan de cama: solo en pareja, solo si los dos quieren, y nunca con tragos. */
export const esCaliente = (t: Tipo) => !!modoDe(t).adultos;
/** Los que no van en modo familiar. */
export const esDeGrandes = (t: Tipo) => esCaliente(t) || t === 'paranoia';
/** Los que se pueden jugar por equipos. */
export const EN_EQUIPOS: Tipo[] = ['mimica', 'prohibida', 'basta', 'papelitos'];

export const DURACIONES: { id: Duracion; t: string }[] = [
  { id: 'noche', t: 'Una noche' }, { id: 'semana', t: 'Una semana' }, { id: 'mes', t: 'Un mes' },
];
const duracionTexto = (d: Duracion) => ({ noche: 'una noche', semana: 'una semana', mes: 'un mes', turbo: 'una noche', infinito: 'lo que ustedes quieran' })[d];

/** De qué se trata la partida, en una o dos frases. */
export function comoVa({ tipo, duracion, meta }: Pick<Sala, 'tipo' | 'duracion' | 'meta'>): string {
  if (tipo in COMO_NUEVOS) return COMO_NUEVOS[tipo as keyof typeof COMO_NUEVOS];
  if (tipo in COMO_MESAS) return COMO_MESAS[tipo as keyof typeof COMO_MESAS];
  switch (tipo) {
    case 'turbo': return `Contestas en 3 minutos y cumples en 10. Se acaba cuando alguien llega a ${meta} puntos.`;
    case 'infinito': return 'No tiene final. Robas una carta al día y se acaba cuando ustedes digan.';
    case 'caliente': return `Favores y retos de cama, hasta donde quieran los dos. La partida dura ${duracionTexto(duracion)}.`;
    case 'verdad': return 'En tu turno escoges pregunta o reto. Todos ven la carta en su pantalla.';
    case 'impostor': return 'Todos ven la misma palabra, menos una persona. Den pistas, voten y descubran quién es.';
    case 'probable': return 'Cada quien vota en secreto por alguien. Suma quien coincide con la mayoría.';
    case 'nunca': return 'Contestan en secreto y se revela a la vez. Suma un punto quien sí lo ha hecho.';
    case 'conoces': return 'Una persona contesta sobre sí misma y las demás le adivinan. Se van turnando.';
    case 'frase': return 'Completa la frase con una de tus cartas y voten por la mejor. Cada voto es un punto.';
    case 'ultima': return 'Pones una carta del mismo color o número. Gana quien se queda sin cartas, y quien acaba con más le debe un favor.';
    case 'bomba': return 'Sale un tema. Cada quien dice algo y pasa la bomba antes de que explote.';
    case 'prohibida': return 'Una persona explica palabras sin decir las prohibidas. Tiene un minuto para que le adivinen.';
    case 'mimica': return 'Una persona actúa sin hablar. Tiene un minuto para que le adivinen.';
    case 'sintonia': return 'Una persona ve un punto entre dos extremos y da una pista. Las demás lo buscan.';
    case 'cuento': return 'Una persona cuenta algo, de verdad o inventado, y las demás dicen si le creen.';
    case 'piedad': return 'Última carta sin compasión: las de tomar se juntan, el 7 cambia manos y con 25 cartas quedas fuera.';
    case 'mentirosa': return 'Pones cartas tapadas y dices qué son, aunque no sea cierto. Si te cachan, te llevas el montón.';
    case 'burro': return 'Tiras del palo que se abrió. Si no tienes, tomas hasta que te salga. El último con cartas es el burro.';
    case 'veintiuna': return 'Júntale 21 a tus cartas sin pasarte, todos contra la casa. Se apuesta con fichas de mentiras.';
    case 'siete': return 'Junta siete y media sin pasarte, con baraja española. Se apuesta con fichas de mentiras.';
    case 'poker': return 'Texas Hold\'em con fichas de mentiras: 2 cartas tuyas, 5 al centro y a ver quién se raja.';
    case 'mayor': return 'Sale una carta y dices si la que sigue es mayor o menor. Entre más aguantas, más ganas.';
    case 'caballos': return 'Cada palo es un caballo. Apuéstale a uno y vean la carrera en todas las pantallas.';
    case 'loteria': return 'Cada quien tiene su tabla. Van saliendo las cartas, pones tus frijolitos y gritas ¡Lotería!';
    case 'rey': return 'Por turnos voltean una carta y cada número es un reto para todos. El rey inventa reglas.';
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

/** A qué entra quien llega a media partida, si no es a la siguiente mano ni a la siguiente carta. */
const ENTRAN_A: Partial<Record<Tipo, string>> = { caballos: 'carrera', pirinola: 'partida', dudo: 'partida', lobo: 'partida', dibujado: 'vuelta', papelitos: 'vuelta', basta: 'letra' };
/** Textos de los juegos por rondas. */
export const R = {
  carta: (va: number, de: number, j: Juego) => `${QUE_VA[j] ?? 'Carta'} ${va} de ${de}`,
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
  selloVerdad: '¡Verdad!', selloCuento: '¡Cuento!', entrasLuego: 'Entras en la siguiente carta.', seCambio: 'Salió otra carta porque faltaba alguien.', ahoraJuegan: (m: string) => `Ahora juegan ${m}`,
  // Resultados.
  nadieHa: 'Nadie lo ha hecho', todosHan: 'Todos lo han hecho', hanN: (n: number, de: number) => `${n} de ${de} sí lo han hecho`,
  gana: (n: string) => `Ganó ${n}`, ganaste: 'Ganaste tú', empatan: (n: string[]) => `Empate: ${lista(n)}`, sinAcuerdo: 'No se pusieron de acuerdo', sinAcuerdoSub: 'Nadie suma esta vez.',
  contesto: (n: string) => `Esto contestó ${n}`, contestaste: 'Esto contestaste tú',
  eraImpostor: (n: string) => `El impostor era ${n}`, erasImpostor: 'El impostor eras tú',
  escapo: 'Se escapó y gana 3 puntos.', escapaste: 'Te escapaste y ganas 3 puntos.', adivino: 'Pero adivinó la palabra y gana 2 puntos.', adivinaste: 'Adivinaste la palabra y ganas 2 puntos.', atrapado: 'No adivinó la palabra: ganan los demás.', atrapadoTu: 'No le atinaste: ganan los demás.', laPalabra: 'La palabra era',
  mejor: (n: string) => `Ganó la de ${n}`, mejorTuya: 'Ganó la tuya', sinVotos: 'Nadie votó esta vez',
  deQuien: (n: string) => `De ${n}`, tuya: 'La tuya', votaron: (n: string[]) => (n.length ? `Votó ${lista(n)}` : ''), votaronVarios: (n: string[]) => `Votaron ${lista(n)}`, dijeron: (n: string[]) => lista(n), voto: (n: number) => (n === 1 ? '1 voto' : `${n} votos`),
  sumaste: (n: number) => (n === 1 ? '+1 punto para ti' : `+${n} puntos para ti`),
  siguiente: (j: Juego) => SIGUE_CON[j] ?? 'Siguiente carta', verGanador: 'Ver quién ganó',
  // Los juegos donde una persona prepara primero.
  leToca: (n: string) => `Le toca a ${n}`, otroTema: 'Otro tema', cuentame: 'Cuéntalo en voz alta',
  teTocaExplicar: 'Te toca explicar', teTocaActuar: 'Te toca actuar', preparense: 'Prepárense para adivinar.',
  explicaTu: 'Explica cada palabra sin decirla y sin decir las 4 prohibidas.', actuaTu: 'Actúa lo que te salga, sin hablar y sin hacer sonidos.',
  explica: (n: string) => `${n} explica. Digan en voz alta lo que crean que es.`, actua: (n: string) => `${n} actúa. Digan en voz alta lo que crean que es.`,
  minuto: 'Empezar, tienes 1 minuto', adivinen: 'Adivinen', segundos: (n: number) => (n === 1 ? 'Queda 1 segundo' : `Quedan ${n} segundos`), seAcabo: 'Se acabó el tiempo',
  sinDecir: 'Sin decir', quienAtino: '¿Quién le atinó?', leAtino: '¡Le atinó!', pasar: 'Pasar esta', deshacer: 'Deshacer', llevas: (n: number) => (n === 1 ? 'Va 1' : `Van ${n}`),
  laUltima: (p: string) => `¿Alcanzaron a decir ${p}?`, laUltimaSi: 'Sí, le atinó', laUltimaNo: 'No, nadie', contando: 'Contando los puntos…', otraVezEnviar: 'Intentar otra vez',
  adivinaron: (n: number) => (n === 0 ? 'No adivinaron ninguna' : n === 1 ? 'Adivinaron 1' : `Adivinaron ${n}`), explico: (n: string) => `Explicó ${n}.`, actuo: (n: string) => `Actuó ${n}.`, explicaste: 'Explicaste tú.', actuaste: 'Actuaste tú.',
  leAtinoA: (n: string) => (n === 'tú' ? 'Le atinaste tú' : `Le atinó ${n}`), nadieAtino: 'Nadie le atinó',
  tienesBomba: 'Tienes la bomba', tieneBomba: (n: string) => `${n} tiene la bomba`, bombaTu: 'Di algo del tema y pasa este celular. A quien le explote, pierde.', bombaOtros: 'Júntense: la bomba está en su pantalla.',
  prender: 'Prender la mecha', diYPasa: 'Di algo y pasa el celular', sinRepetir: 'Sin repetir lo que ya dijeron.', laBombaEs: (n: string) => `La bomba está con ${n}`, bum: '¡Pum!', aQuienExploto: '¿A quién le explotó?',
  leExploto: (n: string) => `Le explotó a ${n}`, teExploto: 'Te explotó a ti', demasGanan: 'Los demás ganan 1 punto.',
  daPista: 'Da una pista', daPistaSub: 'Que lleguen a la marca. No se vale decir números.', tuPista: 'Tu pista', tuPistaEj: 'Una palabra o frase corta', mandarPista: 'Mandar la pista',
  pensandoPista: (n: string) => `${n} está pensando su pista`, dondeVa: '¿Dónde va?', dondeVaSub: (n: string) => `Mueve la marca a donde crees que lo puso ${n}.`, aqui: 'Aquí va', moverla: 'Cambiarla', laPista: (p: string) => `“${p}”`, buscando: 'Están buscando tu marca',
  sintoniaDe: (n: number) => (n === 3 ? '¡En sintonía!' : n === 2 ? 'Muy cerca' : n === 1 ? 'Cerca' : 'En otro canal'), lejos: (n: number) => (n === 0 ? 'Justo en la marca' : `A ${n} de la marca`), laPistaDe: (n: string) => (n === 'tú' ? 'La pista fue tuya.' : `La pista fue de ${n}.`), marcaDe: (n: string, v: number) => `${n}: ${v} de 100`, laMarca: (v: number) => `La marca está en ${v} de 100`,
  quePasa: '¿Qué les vas a contar?', quePasaSub: 'Escoge sin que te vean.', seraVerdad: 'Una verdad', seraCuento: 'Un cuento', pensandoCuento: (n: string) => `${n} está pensando qué contar`,
  cuentaVerdad: 'Escogiste contar una verdad.', cuentaCuento: 'Escogiste contar un cuento. Que te crean.', leCrees: (n: string) => `¿Le crees a ${n}?`, leCreesSub: 'Oye su historia y pregúntale lo que quieras.', leCreo: 'Le creo', puroCuento: 'Puro cuento',
  eraVerdad: 'Era verdad', eraCuento: 'Era puro cuento', engano: (n: string, k: number) => (k ? `${n} engañó a ${personas(k)}.` : `${n} no engañó a nadie.`), enganaste: (k: number) => (k ? `Engañaste a ${personas(k)}.` : 'No engañaste a nadie.'), leCreyeron: 'Le creyeron', noLeCreyeron: 'No le creyeron',
  // Cambiar de juego.
  grupos: 'Tipos de juego', cambiar: 'Cambiar de juego', ahorita: (m: string) => `Ahorita: ${m}`, cambiarCorto: 'Cambiar', cambiarJugando: 'Con la misma gente y sin perder sus puntos.', cambiarFinal: 'Con la misma gente, y los puntos empiezan de cero.', cambiarEspera: 'El código sigue siendo el mismo.', deTres: 'Faltan personas', sobran: 'Son demasiados', soloPareja: 'Solo en pareja', faltaNivel: 'Primero escojan su nivel en el menú', caben: (n: number) => `Este juego es de hasta ${n} personas`, jugando: 'Es el de ahorita',
  otraVez: 'Jugar otra vez', faltanPersonas: (n: number) => (n === 1 ? 'Falta 1 persona' : `Faltan ${n} personas`),
  invitaMas: (c: string, t: Tipo) => `Con el código ${c} entran a la siguiente ${ENTRAN_A[t] ?? (t === 'ultima' || t in REGLAS_BARAJA ? 'mano' : 'carta')}.`,
  reglas: {
    impostor: ['Todos reciben la misma palabra, menos el impostor. Él solo sabe de qué tema es.', 'Por turnos dicen una palabra que tenga que ver, sin delatar la suya. Luego votan en secreto.', 'Votar por el impostor da 1 punto. Si lo atrapan y no adivina la palabra, los demás ganan 1 más.', 'El impostor gana 3 si se escapa, también con empate, y 2 si lo atrapan pero adivina.'],
    probable: ['Sale una pregunta y cada quien vota en secreto. Se vale votar por ti.', 'Suma 1 punto quien votó igual que la mayoría.', 'Si cada quien votó por alguien distinto, nadie suma.'],
    nunca: ['Sale una frase y cada quien contesta en secreto: "Yo sí" o "Yo nunca".', 'Cada "Yo sí" da 1 punto. Gana quien ha hecho más cosas.', 'Lo mejor es la historia: a quien dijo "Yo sí" le toca contarla.'],
    conoces: ['En cada carta, una persona contesta sobre sí misma y las demás le adivinan.', 'Atinarle da 1 punto. Se van turnando para que a todos les toque igual.'],
    frase: ['Cada quien tiene 5 cartas. Escoge la que mejor completa la frase.', 'Luego salen todas sin decir de quién son y cada quien vota por una que no sea la suya.', 'Cada voto que recibe tu carta es 1 punto.'],
    ultima: ['En tu turno pones una carta del mismo color o del mismo número. Si no tienes, tomas una.', 'Hay cartas que saltan a quien sigue, cambian la dirección, dan 2 cartas o cambian el color. Entre dos, la de dirección te da otro turno.', 'Con "Me debes una" escoges el color y a quién le tocan 3 cartas.', 'Cuando te quede una, toca "¡Última carta!". Si se te olvida y te cachan, tomas 2.', 'Quedarte sin cartas da 3 puntos. Desde 3 personas, quien queda con menos gana 1.', 'Quien acaba con más cartas le debe a quien ganó el favor que salga, y lo cumple ahí mismo.'],
    bomba: ['Sale un tema. Quien tiene la bomba prende la mecha, dice algo del tema y pasa ese mismo celular.', 'Va de mano en mano, sin repetir respuestas, hasta que explota. Nadie sabe cuánto dura.', 'Los demás ganan 1 punto. A quien le explotó, nada.'],
    prohibida: ['A quien le toca ve una palabra y la explica sin decirla y sin decir las 4 prohibidas.', 'Cuando alguien le atina, toca su nombre y sale otra. Tiene 1 minuto.', 'Cada palabra da 1 punto a quien la explica y 1 a quien le atina.', 'Si se te sale una prohibida, esa no cuenta: pásala.'],
    mimica: ['A quien le toca actúa lo que le sale, sin hablar y sin hacer sonidos. Se vale decir de qué tipo es.', 'Cuando alguien le atina, toca su nombre y sale otra. Tiene 1 minuto.', 'Cada una da 1 punto a quien actúa y 1 a quien le atina.'],
    sintonia: ['Una persona ve una marca secreta entre dos extremos, como Frío y Caliente, y da una pista corta.', 'Las demás mueven la suya a donde creen que está.', 'Entre más cerca, más puntos: 3, 2 o 1. Quien dio la pista gana lo mismo que quien quedó más cerca.'],
    cuento: ['Sale un tema y a quien le toca escoge en secreto si cuenta una verdad o un cuento.', 'Lo cuenta en voz alta y se vale hacerle preguntas. Luego cada quien dice si le cree.', 'Atinarle da 1 punto. Quien cuenta gana 1 por cada persona que engañó.'],
    ...REGLAS_NUEVAS, ...REGLAS_BARAJA,
  } as Record<Juego | 'ultima' | 'piedad' | JuegoMesa, string[]>,
  reglasFin: ['Si alguien se distrae, los demás pueden seguir y regresa en la siguiente.', 'Todo es en buena onda. Si algo te incomoda, cambien de carta y ya.'],
};

/** Textos de Última carta. */
export const U = {
  mano: (va: number, de: number) => `Mano ${va} de ${de}`, jugadores: 'Quién juega', mesa: 'La mesa', tuMano: 'Tus cartas', quedan: (n: string, k: number) => `${n}: ${T.cartasMano(k)}`,
  teToca: 'Te toca', leToca: (n: string) => `Le toca a ${n}`, sigue: (n: string) => (n === 'tú' ? 'Después sigues tú.' : `Después sigue ${n}.`), entras: 'Entras en la siguiente mano.',
  tomar: 'Tomar una', monton: (k: number) => `Tomar una carta. Quedan ${k} en el montón`, noTienes: 'No tienes con qué. Toma una.', ponOToma: 'Pon una del mismo color o número. Si no tienes, toma.', escoge: 'Toca una carta que se pueda poner.', teSalio: (c: string) => `Te salió ${c}. Tócala para jugarla.`, quedarmela: 'Quedármela y pasar',
  va: (c: string) => `Va ${c}`, queColor: '¿Qué color sigue?', quienToma: '¿Quién toma 3 cartas?',
  // Sin piedad.
  conQuien: '¿Con quién cambias tu mano?', contesta: (da: number, n: number) => `Contesta con +${da} o más, o toma las ${n}.`, sinContestar: (n: number) => `No tienes con qué contestar. Toma las ${n}.`, tomarHasta: 'Toma hasta que te salga una.', tomarPila: (n: number) => `Tomar ${n}`, seJuntan: (n: number) => `Se han juntado ${n} cartas`, estasFuera: 'Juntaste 25 cartas. Regresas en la siguiente mano.', fuera: 'Fuera', quedoFuera: 'Llegó a 25 y quedó fuera',
  ultima: '¡Última carta!', noCanto: (n: string) => `¡A ${n} se le olvidó!`, cachar: 'Que tome 2', saltar: (n: string) => `Saltar a ${n}`,
  ganasteMano: 'Ganaste la mano', ganoMano: (n: string) => `${n} ganó la mano`, teDebe: (n: string) => `${n} se quedó con más cartas y te debe una:`, debes: (n: string) => `Te quedaste con más cartas y le debes una a ${n}:`, leDebe: (a: string, b: string) => `${a} se quedó con más cartas y le debe una a ${b}:`,
  siguiente: 'Siguiente mano', gritos: { salta: '¡Salta!', voltea: '¡Voltea!', color: '¡Cambia!', canto: '¡Última!', cacho: '¡Te vi!', cambio: '¡Dame tu mano!', pasan: '¡Pásenlas!', tira: '¡Ahí van todas!', todos: '¡Otra vez!', fuera: '¡Fuera!' } as Record<string, string>, sinCartas: (mio: boolean) => (mio ? 'Te quedaste sin cartas' : 'Se quedó sin cartas'), mas: (n: number) => `+${n}`,
};
/** Lo último que pasó en la mesa. */
export function cronicaUltima(x: Jugo, yo: string, nombre: (id: string) => string, entreDos: boolean, piedad = false): string {
  const mio = x.quien === yo, q = mio ? 'Tú' : nombre(x.quien), a = x.a === yo ? 'tú' : nombre(x.a ?? ''), toma = x.a === yo ? 'tomas' : 'toma';
  const v = (tu: string, otro: string) => (mio ? tu : otro);
  if (x.fuera) return x.fuera === yo ? 'Juntaste 25 cartas y quedaste fuera de esta mano.' : `${nombre(x.fuera)} juntó 25 cartas y queda fuera de esta mano.`;
  switch (x.que) {
    case 'jugo': {
      const n = x.naipe!, valor = valorDe(n), va = `${q} ${v('pusiste', 'puso')} ${nombreNaipe(n)}`;
      if (piedad) switch (valor) {
        case 12: case 17: case 18: case 19: return `${va}. ${x.a === yo ? `Contestas o tomas ${x.n}` : `${a} contesta o toma ${x.n}`}.`;
        case 7: return !x.a ? `${va}.` : mio ? `Cambiaste tu mano por la de ${a}.` : `${q} cambió su mano por la ${x.a === yo ? 'tuya' : `de ${a}`}.`;
        case 0: return `${va}. Todos pasan su mano.`;
        case 15: return `${v('Tiraste todas tus', `${q} tiró todas sus`)} cartas de ${PALOS[x.color!].t}.`;
        case 16: return `${va}. ${v('Juegas', 'Juega')} otra vez.`;
      }
      return valor === 10 ? `${va}. ${x.a === yo ? 'Pierdes tu turno' : `${a} pierde su turno`}.` : valor === 11 ? `${va}. ${entreDos ? `${v('Juegas', 'Juega')} otra vez` : 'Cambia la dirección'}.`
        : valor === 12 ? `${va}. ${a === 'tú' ? 'Tú' : a} ${toma} ${x.n}.` : valor === 13 ? `${va}. Sigue ${PALOS[x.color!].t}.` : valor === 14 ? `${q} ${v('pusiste', 'puso')} Me debes una. ${a === 'tú' ? 'Tú' : a} ${toma} ${x.n}.` : `${va}.`;
    }
    case 'pila': return `${q} ${v('tomaste', 'tomó')} ${x.n} cartas.`;
    case 'tomo': return `${q} ${v('tomaste', 'tomó')} ${(x.n ?? 1) > 1 ? `${x.n} cartas` : 'una carta'}.`;
    case 'paso': return x.n ? `${q} ${v('tomaste', 'tomó')} ${x.n > 1 ? x.n : 'una'} y ${v('pasas', 'pasa')}.` : `${q} ${v('pasaste', 'pasó')}.`;
    case 'salto': return `${mio ? 'Te saltaron el turno' : `A ${q} le saltaron el turno`}.`;
    case 'canto': return `${q} ${v('dijiste', 'dijo')} ¡Última carta!`;
    case 'cacho': return x.a === yo ? `${q} te cachó: tomas ${x.n}.` : `${q} ${v('cachaste', 'cachó')} a ${a}: toma ${x.n}.`;
  }
}

const AUNQUE = segun({ cel: 'aunque tengas el juego cerrado', app: 'aunque tengas la app cerrada' });
export const T = {
  sonidos: 'Sonidos', sonidosSub: 'Y que vibre cuando te toca', oirSonidos: 'Los sonidos del juego', oirSonidosSub: 'Toca uno para oírlo.',
  nombre: 'Zafo',
  lema: 'Juegos de cartas para tu pareja o tus amigos. El último que diga zafo, pierde.',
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

  aQueJuegan: '¿A qué juegan?', personas: (n: string) => `, ${n} personas`, modoSala: 'Modo de juego', paraDos: 'Es para dos personas mayores de edad. Antes de empezar, cada quien escoge en secreto hasta dónde quiere llegar.',
  conQuien: '¿Con quién juegas?', pareja: 'Pareja', parejaSub: 'Son dos', amigos: 'Amigos', amigosSub: 'De 2 a 10', clasicoSub: 'Lanzas cartas con favores, planes y retos, y se cumplen en la vida real.',
  cuantoDura: '¿Cuánto dura la partida?', comoTeDicen: '¿Cómo te dicen?', nombreSalaOpcional: 'Nombre de la sala (opcional)', nombreSalaEj: 'Ej. Operación Tacos', crear: 'Crear sala', creando: 'Creando…',

  pasaCodigo: 'Pasa el código', compartir: 'Compartir enlace', copiado: 'Listo, enlace copiado', verQr: 'Mostrar QR', qr: 'QR', lugarVacio: 'Lugar libre',
  qrSub: 'Que lo escaneen con la cámara del cel.',
  noCopio: (c: string) => `No se pudo copiar. Pásales el código ${c}.`,
  invitacion: (n: string, sala: string | null) => `${n} te invita a ${sala ? `${sala}, una partida de` : 'jugar'} Zafo. Entra aquí, sin correo ni descargas:`,
  nombreSala: 'Nombre de la sala', ponleNombre: 'Ponle nombre a la sala', cambiarElNombre: 'Cambiar nombre', cambiarNombre: (n: string) => `Cambiar nombre: ${n}`, nombreSalaCorto: 'Lo ven todos', nombreSalaSub: 'Lo ven todos los de la sala y cualquiera lo puede cambiar.', guardar: 'Guardar', guardando: 'Guardando…',
  yaEstanLosDos: 'Ya están los dos', faltaPareja: 'Falta tu pareja', vanDe10: (n: number) => (n === 10 ? 'Sala llena' : `Van ${n} de 10`),
  tu: (n: string) => `${n} (tú)`, sacar: (n: string) => `Sacar a ${n}`,
  repartir: 'Repartir cartas', empezar: 'Empezar', repartiendo: 'Repartiendo…', faltaAlguien: 'Falta que entre alguien',
  esperaA: (n: string) => `${n} reparte cuando estén todos.`, empiezaA: (n: string) => `${n} empieza cuando estén todos.`,
  faltaAceptar: 'Falta que los dos escojan',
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
  aviso: (c: string) => `Te lancé ${c} en Zafo. Contesta antes de que se venza:`,

  lugar: (n: number) => `${n}º`, cartasMano: (n: number) => (n === 1 ? '1 carta' : `${n} cartas`),
  invitaMasSub: (c: string) => `Con el código ${c} entran y reciben sus cartas.`,
  invitaMasTurno: (c: string) => `Con el código ${c} entran y agarran turno.`,
  proximaCarta: (t: string) => `Tu próxima carta llega en ${t}.`,
  comoSeJuega: 'Cómo se juega', verGuia: 'Ver la explicación',
  guia: {
    avance: (n: number, de: number) => `Paso ${n} de ${de}`,
    siguiente: 'Siguiente', antes: 'Volver al paso anterior', saltar: 'Saltar', listo: 'Listo',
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

  fin: (n: string | null) => (n ? `Se acabó ${n}` : 'Se acabó'), gano: (n: string) => `Ganó ${n}`, ganaste: '¡Ganaste!', empate: 'Empate', equipo: '¡Qué buen equipo!', equipoSub: (n: number) => `Entre los dos juntaron ${n} puntos.`, cumplio: (n: number) => (n === 1 ? 'Cumplió 1 carta' : `Cumplió ${n} cartas`),
  revancha: 'Revancha', revanchaLista: 'Entrar a la revancha',
  versionNueva: 'Hay una versión nueva', versionNuevaSub: (v?: string) => `${v ? `Es la ${v}. ` : ''}Tarda un segundo y tu partida sigue igual.`, actualizar: 'Actualizar', actualizando: 'Actualizando…', masTarde: 'Más tarde',
  appNueva: 'Actualiza la app', appNuevaSub: (v: string) => `Ya salió la ${v}. Se descarga un archivo: ábrelo cuando termine y toca Actualizar. Tu partida sigue igual.`, descargarVersion: (v: string) => `Descargar versión ${v}`,
  version: (v: string) => `Versión ${v}`, actualizaApp: (v: string) => `Actualiza la app a la ${v}`,
  instalar: 'Instalar en mi celular', instalarCorto: 'Con su icono, como una app', instalarSub: 'Queda con su icono, como cualquier app, y siempre está al día.', instalarYa: 'Instalar',
  instalarMenu: 'Abre el menú de tu navegador y toca "Agregar a pantalla de inicio".',
  descargarApk: (v: string) => `Descargar el APK (${v})`, apkSub: 'Al abrirlo, Android te pide permiso para instalar apps que no vienen de Play Store.',
  pasosIphone: ['Abre esta página en Safari.', 'Toca Compartir.', 'Escoge "Agregar a inicio".'], pasoPase: 'Abre el juego desde su icono nuevo, toca "Tengo un pase" y escribe este:',
  soloCel: 'Zafo se juega en el celular', soloCelSub: 'Apunta la cámara de tu celular a este código y el juego se abre ahí.',
  soloCelSala: (c: string) => `Te invitaron a la sala ${c}. Apunta la cámara de tu celular a este código y entras directo.`,
  mudanza: (n: number) => `Apunta la cámara de tu celular a este código. ${n === 1 ? 'La sala que tienes aquí se pasa' : `Las ${n} salas que tienes aquí se pasan`} a ese celular.`, mudanzaLista: 'Listo, tus salas ya están en tu celular.', trayendo: 'Trayendo tus salas…',
  copiarEnlace: 'Copiar enlace', conocer: 'Conocer el juego', qrCel: 'Código QR que abre Zafo en tu celular',
  pase: 'Tu pase', paseSub: 'Con él pasas tus salas de aquí a la app. Vale 30 minutos y una sola vez.', copiarPase: 'Copiar el pase', paseCopiado: 'Listo, pase copiado',
  tengoPase: 'Tengo un pase', tengoPaseCorto: 'Trae tus partidas de Safari', tengoPaseSub: 'Es el que te salió en Safari. Con él sigues tus partidas aquí.', escribePase: 'Escribe tu pase', usarPase: 'Traer mis partidas',

  tuCuenta: 'Tu cuenta', entrarGoogle: 'Entrar con Google', abriendoGoogle: 'Abriendo Google…', googleSub: `Es opcional. Así no pierdes tus salas si cambias de celular, y nadie más ve tu correo.`,
  googleOtroNavegador: 'Para entrar con Google, abre esta página en Chrome o Safari.', entrasteCon: 'Entraste como ',
  guardaSalas: 'Guarda tus salas', guardaSalasSub: `Entra con Google y abre tus salas en cualquier celular. Es la misma cuenta para todos los juegos de Velcore Games.`,
  miPerfil: 'Tu perfil', tuPerfil: (c: string) => `Tu perfil: ${c}. Sesión iniciada`, entrarPerfil: 'Sin sesión. Abrir tu cuenta', conSesion: 'Sesión iniciada', entrarCuenta: 'Entrar', sinSesion: 'Sin sesión', perfilSub: 'Tus salas se guardan en esta cuenta. Ábrelas en cualquier celular entrando con la misma.',
  salirCuenta: 'Salir de la cuenta', salirCuentaSeguro: '¿Salir de tu cuenta?', salirCuentaSub: 'Se cierra en todos los juegos de Velcore Games. Tus salas se quedan guardadas: para verlas otra vez, entra con la misma cuenta.',

  avisos: 'Avisos', avisosSub: `Cuando te lancen una carta o te toque, ${AUNQUE}.`, recibirAvisos: 'Recibir avisos', avisosIphone: 'En iPhone los avisos llegan solo si el juego está en tu pantalla de inicio.',
  avisosViejo: 'Para recibir avisos, actualiza tu iPhone a iOS 16.4 o más nuevo.',
  avisosBloqueados: { app: (icono: string) => `Los bloqueaste. Préndelos en los ajustes de tu celular: Aplicaciones, ${icono}, Notificaciones.`, iphone: (icono: string) => `Los bloqueaste. Préndelos en los ajustes de tu iPhone: Notificaciones, ${icono}.`, web: () => 'Los bloqueaste. Toca el icono junto a la dirección de la página, luego Permisos, y permite las notificaciones.' },
  avisameEntren: 'Avísame cuando entren', teAviso: 'Te avisamos cuando entren.',
  teAvisamos: '¿Te avisamos?', teAvisamosSub: (n: string | null) => `Cuando ${n ? `${n} te conteste o te lance` : 'te contesten o te lancen'} una carta, te llega un aviso ${AUNQUE}.`, siAvisen: 'Sí, avísame', ahoraNo: 'Ahora no',
  sinConexion: 'Sin conexión. Tu partida está a salvo; intento de nuevo.',
  cargando: 'Abriendo…', noAbrio: 'No se pudo abrir esta parte. Revisa tu internet.', reintentar: 'Intentar de nuevo',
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
