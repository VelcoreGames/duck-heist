import { NOMBRE } from './casa';
import { segun } from './lugar';

const aparato = segun({ pc: 'esta computadora', cel: 'este celular', app: 'este celular' }), otro = segun({ pc: 'computadora', cel: 'celular', app: 'celular' });
/** Los textos de la app que no son de un juego. Cada lugar enseña solo lo suyo. */
export const T = {
  cerrar: 'Cerrar', volver: 'Volver', listo: 'Listo', salir: 'Salir',
  sonidos: 'Sonidos', sonidosSub: 'Con vibración',
  versionNueva: 'Hay una versión nueva', versionNuevaSub: (v?: string) => `${v ? `Es la ${v}. ` : ''}Tarda un segundo y tu partida sigue igual.`, actualizar: 'Actualizar', masTarde: 'Más tarde',
  appNueva: 'Actualiza la app', appNuevaSub: (v: string) => `Ya salió la ${v}. Se descarga un archivo: ábrelo cuando termine y toca Actualizar. Tus partidas siguen igual.`, descargarVersion: (v: string) => `Descargar versión ${v}`,
  version: (v: string) => `Versión ${v}`, actualizaApp: (v: string) => `Actualiza la app a la ${v}`,
  instalar: segun({ pc: 'Instalar en esta computadora', cel: 'Instalar en mi celular', app: '' }), instalarCorto: segun({ pc: 'Se abre en su propia ventana', cel: 'Con su icono, como una app', app: '' }),
  instalarSub: segun({ pc: `${NOMBRE} queda entre tus programas y se abre en su propia ventana.`, cel: 'Queda con su icono, como cualquier app, y siempre está al día.', app: '' }), instalarYa: 'Instalar',
  instalarMenu: 'Abre el menú de tu navegador y toca "Agregar a pantalla de inicio".',
  descargarApk: (v: string) => `Descargar el APK (${v})`, apkSub: 'Al abrirlo, Android te pide permiso para instalar apps que no vienen de Play Store.',
  pasosIphone: ['Abre esta página en Safari.', 'Toca Compartir.', 'Escoge "Agregar a inicio".'],

  entrar: 'Entrar', entrarGoogle: 'Entrar con Google', perfil: 'Tu perfil', abrePerfil: (c: string) => `Tu perfil: ${c}`, conSesion: 'Sesión iniciada', sinSesion: 'Sin sesión',
  guarda: 'Guarda tus marcas', guardaSub: `Entra con Google y tu historial te sigue a cualquier ${segun({ pc: 'computadora o celular', cel: 'celular o computadora', app: 'celular' })}.`,
  sinSesionSub: `Por ahora tus marcas viven solo en ${aparato}. Con tu cuenta no se pierden si cambias de ${otro}.`,
  conSesionSub: 'Tus marcas y tu historial se guardan en esta cuenta.', ultimaVez: (t: string) => `Guardado ${t}.`, guardando: 'Guardando…', sinInternet: 'Sin internet. Se guarda en cuanto regrese.',
  salirCuenta: 'Salir de la cuenta', salirSeguro: '¿Salir de tu cuenta?', salirSub: 'Se cierra en todos los juegos de Velcore Games. Tus marcas se quedan guardadas: para verlas otra vez, entra con la misma cuenta.', meQuedo: 'Me quedo', siSalir: 'Sí, salir',
  jugadas: 'Partidas', ganadas: 'Ganadas', juegosProbados: 'Juegos probados', racha: 'Mejor racha', historial: 'Lo último que jugaste', masJugados: 'Los que más juegas', vacio: 'Aún no terminas ninguna partida. La primera sale aquí.',
  gano: 'Ganaste', perdio: 'Perdiste', empato: 'Empate', termino: 'Terminaste', otroAparato: 'en otro aparato',

  menu: 'Menú', alAzar: 'A la suerte', alAzarSub: 'Escoge por mí', siguen: 'Sigue donde ibas', hace: 'Empezado', grupos: 'Ir a un grupo', sinRed: 'Ya puedes jugar sin internet.',
};
/** Los de apostar fichas de mentiras. */
export const B = { apostar: (n: number) => (n ? `Apostar ${n}` : 'Apuesta algo'), apostaste: (n: number) => `Apostaste ${n}`, cambiar: 'Cambiar', ficha: (n: number) => `Ficha de ${n}`, quitar: 'Quitar', todo: 'Todo', tuApuesta: (n: number) => `Tu apuesta: ${n}` };
