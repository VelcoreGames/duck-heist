import type { Largo, Tipo } from './tipos';

/** En qué se cuenta cada juego: "8 cartas", "3 manos". Lo que no está va por cartas. */
const EN: Partial<Record<Tipo, string>> = {
  basta: 'letras', paranoia: 'turnos', tres: 'turnos', prohibida: 'turnos', mimica: 'turnos', dibujado: 'vueltas', fondo: 'preguntas', ardientes: 'preguntas', antojos: 'ideas',
  ultima: 'manos', piedad: 'manos', mentirosa: 'manos', burro: 'manos', veintiuna: 'manos', siete: 'manos', poker: 'manos', mayor: 'manos', presidente: 'manos', conquian: 'manos', piramide: 'manos', autobus: 'manos', caballos: 'carreras', loteria: 'juegos', memorama: 'juegos', verdad: 'turnos',
};
/** Estos se acaban cuando alguien gana, no al juntar tantas: no se alargan ni se acortan. */
const SIN_LARGO: Tipo[] = ['clasico', 'turbo', 'infinito', 'caliente', 'verdad', 'lobo', 'dudo'];
export const conLargo = (t: Tipo) => !SIN_LARGO.includes(t);

/** Textos de lo que trae la 2.4: cuánto dura, la voz, la letra grande y las opiniones. */
export const A = {
  cuanto: 'Cuánto dura', largos: { '-1': 'Corta', '0': 'Normal', '1': 'Larga' } as Record<`${Largo}`, string>,
  cuantoSub: 'Vale para todos. Si ya empezaron, se ajusta en este mismo juego.', listo: 'Listo',
  son: (t: Tipo, n: number) => (t === 'pirinola' ? `hasta ${n} giros` : t === 'papelitos' ? `${n} papelitos cada quien` : n === 1 ? `1 ${(EN[t] ?? 'cartas').replace(/s$/, '')}` : `${n} ${EN[t] ?? 'cartas'}`),
  reglaLargo: (son: string) => `Esta partida es de ${son}. Se puede hacer más corta o más larga en el menú, en "Cuánto dura".`,
  ajustes: 'Ajustes de este celular',
  // La voz.
  voz: 'Leer en voz alta', vozSub: 'Este celular lee las preguntas. Con uno que lea, basta.', vozSolo: 'El celular lee las preguntas', otraVez: 'Leerla otra vez', vozPrueba: 'Listo. Yo leo las preguntas.',
  // La letra.
  letra: 'Letra grande', letraSub: 'Para leer sin lentes',
  // Opiniones.
  opinion: 'Danos tu opinión', opinionSub: 'Qué te gusta y qué le cambiarías', queTal: '¿Qué te pareció?', opinionDe: (t: string) => `¿Qué te pareció ${t}?`,
  caras: ['No me gustó', 'Más o menos', 'Me gustó'], cuentanos: 'Cuéntanos más, si quieres', cuentanosEj: 'Qué le cambiarías, qué falló, qué juego falta…', mandar: 'Mandar', mandando: 'Mandando…', escogeCara: 'Escoge una cara',
  sinNombre: 'Llega sin tu nombre, así que no podemos contestarte por aquí. Si quieres respuesta, escribe a', correo: 'contacto@velcore.com.mx', gracias: '¡Gracias!', graciasSub: 'Ya nos llegó. Con esto sabemos qué mejorar.',
  // Cómo va Zafo: solo lo ve quien hizo el juego.
  comoVa: 'Cómo va Zafo', comoVaSub: 'Qué se juega y qué opinan', soloTu: 'Solo lo ves tú. Se cuentan partidas, no personas: nadie sale con su nombre, y los juegos calientes no se cuentan.', periodo: 'De cuándo', dias: (n: number) => `${n} días`, cuantoEscogen: 'Qué tan largas las escogen', cargando: 'Juntando los números…', nadaAun: 'Todavía no hay partidas en estos días.',
  partidas: 'Partidas', completas: 'Llegaron al final', enUno: 'Con un solo celular', porJuego: 'Por juego', porJuegoSub: 'La barra es cuántas llegaron al final.', detalle: (emp: number, aca: number, dej: number) => `${emp} ${emp === 1 ? 'partida' : 'partidas'}: ${aca} hasta el final, ${dej} a medias`, gente: (n: number) => `${n} personas en promedio`, seDejan: (n: number) => `Las que se dejan van en el ${n}%`, sigue: 'sin terminar todavía',
  opiniones: 'Opiniones', sinOpiniones: 'Todavía no hay opiniones en estos días.', sinTexto: 'Sin comentario', deZafo: 'Zafo', version: (v: string) => `versión ${v}`, malas: 'Las que no gustaron', malasSub: 'Preguntas que alguien pidió que ya no salgan.', veces: (n: number) => (n === 1 ? '1 vez' : `${n} veces`),
};
