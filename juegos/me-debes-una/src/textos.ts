import type { Duracion, Jugada } from './tipos';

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
  sin_verde: 'Esta carta ya no se responde con otra verde.',
};
export const mensajeError = (codigo: string) => ERRORES[codigo] ?? ERRORES.servidor;

export const DURACIONES: { id: Duracion; t: string }[] = [
  { id: 'noche', t: 'Una noche' }, { id: 'semana', t: 'Una semana' }, { id: 'mes', t: 'Un mes' },
];
export const duracionTexto = (d: Duracion) => ({ noche: 'una noche', semana: 'una semana', mes: 'un mes' })[d];

export const T = {
  nombre: 'Me Debes Una',
  lema: 'Cartas para pedir favores, planes y retos en la vida real.',
  crearSala: 'Crear una sala',
  tienesCodigo: '¿Te pasaron un código? Entra sin correo',
  teInvitaron: (c: string) => `Te invitaron a la sala ${c}`,
  otroCodigo: 'Tengo otro código',
  codigo: 'Código', tuNombre: 'Tu nombre', entrar: 'Entrar a la sala', entrando: 'Entrando…',
  tusSalas: 'Tus salas',
  salaSola: 'Sala nueva', esperando: 'Sin empezar', terminada: 'Terminada', quedan: (t: string) => `Quedan ${t}`,
  porResponder: (n: number) => (n === 1 ? '1 carta por responder' : `${n} cartas por responder`),
  volver: 'Volver', irInicio: 'Ir al inicio (la partida sigue)', cerrar: 'Cerrar',

  conQuien: '¿Con quién juegas?', pareja: 'Pareja', parejaSub: '2 personas', amigos: 'Amigos', amigosSub: 'De 2 a 10 personas',
  cuantoDura: '¿Cuánto dura la partida?', comoTeDicen: '¿Cómo te dicen?', nombreSalaOpcional: 'Nombre de la sala (opcional)', nombreSalaEj: 'Ej. Operación Tacos', crear: 'Crear sala', creando: 'Creando…',

  pasaCodigo: 'Pasa el código', compartir: 'Compartir enlace', copiado: 'Listo, enlace copiado', verQr: 'Mostrar QR',
  qrSub: 'Que lo escaneen con la cámara del cel.',
  noCopio: (c: string) => `No se pudo copiar. Pásales el código ${c}.`,
  invitacion: (n: string, sala: string | null) => `${n} te invita a ${sala ? `${sala}, una partida de` : 'jugar'} Me Debes Una. Entra aquí, sin correo ni descargas:`,
  nombreSala: 'Nombre de la sala', ponleNombre: 'Ponle nombre a la sala', cambiarElNombre: 'Cambiar nombre', cambiarNombre: (n: string) => `Cambiar nombre: ${n}`, nombreSalaSub: 'Lo ven todos los de la sala y cualquiera lo puede cambiar.', guardar: 'Guardar', guardando: 'Guardando…',
  yaEstanLosDos: 'Ya están los dos', faltaPareja: 'Falta tu pareja', vanDe10: (n: number) => (n === 10 ? 'Sala llena' : `Van ${n} de 10`),
  tu: (n: string) => `${n} (tú)`, sacar: (n: string) => `Sacar a ${n}`,
  repartir: 'Repartir cartas', repartiendo: 'Repartiendo…', faltaAlguien: 'Falta que entre alguien',
  esperaA: (n: string) => `${n} reparte cuando estén todos.`,
  dura: (d: string) => `La partida dura ${d}.`,
  picantes: 'Cartas picantes', picantesSub: 'Coquetas, no explícitas. Salen solo si los dos aceptan. Al activarlas dices que eres mayor de edad.',
  picantesFalta: (n: string) => `Falta que ${n} acepte.`, picantesListas: 'Los dos aceptaron.', picantesElla: (n: string) => `${n} ya aceptó.`,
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
  invitaMas: 'Todavía caben más', invitaMasSub: (c: string) => `Con el código ${c} entran y reciben sus cartas.`,
  proximaCarta: (t: string) => `Tu próxima carta llega en ${t}.`,
  comoSeJuega: 'Cómo se juega', verGuia: 'Ver la explicación',
  guia: {
    pasos: [
      { titulo: 'Lanza una carta', texto: () => 'Escoge una de tu mano y lánzasela a alguien. Lo que pide se cumple en la vida real.' },
      { titulo: 'Responde a tu modo', texto: () => 'Si te lanzan una, la cumples, pasas o usas una verde para cancelar o cambiar el trato.' },
      { titulo: 'Junta puntos', texto: (d: Duracion) => `Gana quien tenga más puntos cuando se acabe ${{ noche: 'la noche', semana: 'la semana', mes: 'el mes' }[d]}.` },
    ],
    puntos: [
      { n: '+3', t: 'Cumples una carta', color: 'verde' },
      { n: '+1', t: 'Te cumplen una', color: 'favor' },
      { n: '−1', t: 'Pasas sin responder con verde', color: 'carino' },
    ],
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
  salirPartida: 'Salir de la partida', salirSeguro: '¿Salir de la partida?', salirSub: 'Pierdes tus cartas y ya no puedes volver a esta sala.', siSalir: 'Sí, salir', meQuedo: 'Me quedo',

  fin: (n: string | null) => (n ? `Se acabó ${n}` : 'Se acabó'), gano: (n: string) => `Ganó ${n}`, ganaste: '¡Ganaste!', empate: 'Empate', cumplio: (n: number) => (n === 1 ? 'Cumplió 1 carta' : `Cumplió ${n} cartas`),
  revancha: 'Revancha', revanchaLista: 'Entrar a la revancha', inicio: 'Ir al inicio',
  versionNueva: 'Hay una versión nueva', versionNuevaSub: 'Tarda un segundo y tu partida sigue igual.', actualizar: 'Actualizar', masTarde: 'Más tarde',
  appNueva: 'Actualiza la app', appNuevaSub: 'Se descarga un archivo. Ábrelo cuando termine y toca Actualizar. Tu partida sigue igual.', descargarVersion: (v: string) => `Descargar versión ${v}`,
  instalar: 'Instalar en mi celular', instalarSub: 'Queda con su icono, como cualquier app, y siempre está al día.', instalarYa: 'Instalar',
  instalarMenu: 'Abre el menú de tu navegador y toca "Agregar a pantalla de inicio".',
  descargarApk: (v: string) => `Descargar el APK (${v})`, apkSub: 'Al abrirlo, Android te pide permiso para instalar apps que no vienen de Play Store.',
  pasosIphone: ['Abre esta página en Safari.', 'Toca Compartir.', 'Escoge "Agregar a inicio".'],
  iphoneAntes: 'Instálala antes de entrar a una sala. En iPhone, la app no conserva las salas que abriste en Safari.',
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
