import type { Ambiente } from './gustos';
import type { Porque } from './sugerir';
import type { MazoPropio } from './tipos';

const juegos = (n: number) => (n === 1 ? '1 juego' : `${n} juegos`);
/** Textos de la noche de juegos, ¿Qué jugamos?, las caras, las reacciones, las preguntas del grupo y presumir. */
export const H = {
  // Caras y reacciones.
  tuCara: 'Tu cara', tuCaraSub: 'Así te ven los demás', cambiarCara: 'Cambiar tu cara', escogeCara: 'Escoge tu cara', ocupada: (t: string) => `${t}, ya la trae alguien`,
  reaccionar: 'Mandar una reacción', reacciones: 'Reacciones', reacciono: (n: string, g: string) => `${n}: ${g}`,
  // La noche.
  noche: 'Noche de juegos', nocheSub: 'Hagan su lista y los puntos se van sumando', nocheVa: (n: number) => `Van ${juegos(n)}`, tabla: 'Así va la noche', juegos, mas: (n: number) => `+${n}`, gano: (n: number) => (n === 1 ? 'Ganó 1 juego' : `Ganó ${juegos(n)}`),
  comoSuma: 'En cada juego, el primer lugar suma 3 puntos, el segundo 2 y el tercero 1.', lista: 'Lista de juegos', listaCorta: 'Lista', armar: 'Armar la lista', editar: 'Cambiar la lista', siguen: 'Siguen', listaSub: 'Tócalos en el orden en que los van a jugar. Al acabar uno, empieza el que sigue.', listaN: (n: number) => (n ? `Guardar ${juegos(n)}` : 'Guardar sin lista'), armala: 'Ármala por mí', vaciar: 'Quitar todos', hasta12: 'La lista es de hasta 12 juegos.',
  empieza: (s: number) => `Empieza en ${s}`, jugarSigue: (t: string) => `Jugar ${t}`, esperen: 'Esperen', enPausa: 'En pausa, sigue',
  verCampeon: 'Ver quién ganó la noche', terminarNoche: 'Terminar la noche', ganoNoche: (n: string) => `${n} ganó la noche`, ganasteNoche: '¡Ganaste la noche!', empateNoche: 'Empate en la noche', jugaron: (n: number) => `Jugaron ${juegos(n)}.`, otraNoche: 'Otra noche', sigamos: 'Todavía no acaba',
  primero: 'Con este empiezan', ahorita: 'Lo juegan ahorita',
  // ¿Qué jugamos?
  queJugamos: '¿Qué jugamos?', queJugamosSub: 'Dime cuántos son y te propongo uno.', queJugamosSala: 'Te propongo uno para los que están.', cuantos: '¿Cuántos son?', menos: 'Uno menos', masGente: 'Uno más', ambientes: { tranquilo: 'Tranquilo', fiesta: 'De fiesta', pareja: 'En pareja' } as Record<Ambiente, string>, comoViene: '¿Cómo viene la cosa?',
  porque: { favorito: 'De tus favoritos', nuevo: 'Todavía no lo juegan', gente: 'Queda bien para los que son' } as Record<Porque, string>, este: 'Jugar este', otro: 'Otro', ninguno: 'Para esa cantidad no tengo ninguno así. Cambia el ambiente.',
  favoritos: 'Tus favoritos', ultimos: 'Los últimos', favorito: 'Guardar en favoritos', noFavorito: 'Quitar de favoritos',
  // Presumir.
  presumir: 'Presumir', presumirTitulo: 'Presume el resultado', mandar: 'Mandar', guardarImagen: 'Guardar imagen', haciendo: 'Haciendo tu imagen…', noSalio: 'No se pudo hacer la imagen. Intenta otra vez.', imagenDe: (t: string) => `Imagen para compartir: ${t}`, enJuego: (t: string, j: string) => `${t} en ${j}. Jueguen ustedes también:`, enNoche: (t: string) => `${t} en Zafo. Jueguen ustedes también:`, pieImagen: 'Júntense y jueguen en',
  // Un solo celular.
  unoSolo: 'Jugar con un solo celular', unoSoloSub: 'Se lo van pasando.', unoTitulo: 'Un solo celular', unoComo: 'Para cuando a alguien no le queda pila o datos. Se lo van pasando entre todos.', quienesJuegan: '¿Quiénes juegan?', persona: (n: number) => `Persona ${n}`, otraPersona: 'Agregar a alguien', quitarA: (n: string) => `Quitar a ${n}`, empezar: 'Empezar', faltan: (n: number) => `Se juega con ${n} personas o más.`, repetido: 'Hay dos personas con el mismo nombre.', seguir: 'Seguir donde se quedaron', llevan: (va: number, de: number) => `${va} de ${de}`, otroJuego: 'Otro juego', misma: 'Jugar otra vez', dejar: '¿Dejar la partida?', dejarSub: 'Se queda guardada en este celular para seguirla después.', terminarYa: 'Terminar y ver quién ganó', salirSin: 'Salir', vaAsi: 'Así van',
  reglas: { nunca: 'Alguien lee la frase en voz alta y tocan la cara de quienes sí lo han hecho. Cada "yo sí" suma 1 punto.', verdad: 'Le toca a una persona a la vez: escoge pregunta (1 punto) o reto (2 puntos). Pasar no quita nada.', impostor: 'El celular va de mano en mano para que cada quien vea su carta en secreto. Luego dan pistas y señalan.' },
  quienesSi: '¿Quiénes sí lo han hecho?', quienesSiSub: 'Toquen su cara.', nadie: 'Nadie', siguiente: 'Siguiente',
  pasalo: (n: string) => `Pásale el celular a ${n}`, manten: 'Mantén apretado para ver tu carta', suelta: 'Suelta para esconderla.', queNadie: 'Que nadie más la vea.', yaLaVi: 'Ya la vi', empiezaAlguien: (n: string) => `Empieza ${n}`, aSenalar: 'Ya dimos pistas, a señalar', senalen: 'A la de tres, señalen al impostor', senalenSub: '¿A quién señalaron más?', sinAcuerdo: 'No nos pusimos de acuerdo', atraparon: (n: string) => `¡Atraparon a ${n}!`, adivinaCel: 'Tiene una oportunidad: ¿cuál era la palabra?', escapo: (n: string) => `Se escapó ${n}`, loSupo: (n: string) => `${n} adivinó la palabra`, noSupo: (n: string) => `${n} no supo la palabra`, eraPalabra: 'La palabra era', otraPalabra: 'Otra palabra', verGanador: 'Ver quién ganó',
  // Preguntas del grupo.
  propias: 'Preguntas del grupo', propiasSub: 'Escribe las tuyas y salen en el juego', delGrupo: 'Del grupo', preguntaGrupo: 'Pregunta del grupo', retoGrupo: 'Reto del grupo', propiasComo: 'Salen revueltas con las del juego, sin decir quién las escribió.', paraCual: '¿Para qué juego?', agregar: 'Agregar', tuyas: 'Las tuyas', sinPropias: 'Todavía no escribes ninguna.', enSala: (n: number) => (n === 1 ? 'Entre todos llevan 1.' : `Entre todos llevan ${n}.`), quitar: (t: string) => `Quitar: ${t}`, agregada: 'Listo, ya puede salir.', cargando: 'Buscando las tuyas…', guardadas: 'Se quedan guardadas para tus otras salas.',
  mazos: {
    nunca: { t: 'Yo nunca', antes: 'Yo nunca', ej: 'me he dormido en una junta' }, probable: { t: 'Más probable', antes: '¿Quién es más probable que…', ej: 'llegue tarde a su boda' },
    pregunta: { t: 'Pregunta', antes: 'Pregunta para quien le toque', ej: '¿Cuál fue tu peor cita?' }, reto: { t: 'Reto', antes: 'Reto para quien le toque', ej: 'Imita a tu jefe un minuto' },
    paranoia: { t: 'Paranoia', antes: 'Se contesta con el nombre de alguien', ej: '¿Quién de aquí miente mejor?' }, fondo: { t: 'Más a fondo', antes: 'Pregunta para platicar', ej: '¿Qué harías con un año libre?' },
  } as Record<MazoPropio, { t: string; antes: string; ej: string }>,
};
