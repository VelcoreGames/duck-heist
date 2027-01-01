import type { Temporada } from './temporada';

const veces = (n: number, t: string) => (n === 1 ? `1 ${t}` : `${n} ${t}s`);
/** Textos de las explicaciones, el historial, las invitaciones, las cartas de temporada, el buscador, el dorso y jugar sin internet. */
export const G = {
  // Cómo se juega.
  cualQuieres: 'Cómo se juega', cualQuieresSub: 'Escoge un juego y te lo explico en tres pasos.', verComo: 'Ver cómo se juega', enTres: 'Te lo explico en tres pasos',
  // El buscador.
  buscar: 'Buscar un juego', limpiar: 'Borrar lo que escribiste', nadaAsi: (q: string) => `No hay ningún juego con “${q}”.`, hallados: (n: number) => (n === 1 ? '1 juego' : `${n} juegos`),
  // El dorso.
  dorso: 'El dorso de tus cartas', dorsoSub: 'Solo cambia en tu celular', dorsos: { '': 'Zafo', rayas: 'Rayas', talavera: 'Talavera', papel: 'Papel picado', escamas: 'Escamas', oro: 'Oro' } as Record<string, string>,
  // Sin internet.
  unoSinInternet: 'Se lo van pasando. También sin internet.', estasSin: 'Estás sin internet', estasSinSub: 'Con un solo celular sí pueden jugar: hay 13 juegos, como Mímica, Yo nunca y La bomba.', jugarUno: 'Jugar con un solo celular',
  // El historial.
  historial: 'Historial', historialSub: 'Quién gana más y en qué', historialSala: 'Entre quienes están aquí', buscando: 'Buscando sus partidas…', quienGana: 'Quién gana más', ultimas: 'Las últimas partidas',
  gano: (g: number, j: number) => `Ganó ${g} de ${veces(j, 'juego')}`, tuGano: (g: number, j: number) => `Ganaste ${g} de ${veces(j, 'juego')}`, noches: (n: number) => veces(n, 'noche'), nochesVoz: (n: number) => (n === 1 ? 'Ganó 1 noche' : `Ganó ${n} noches`),
  mejorEn: (t: string) => `Lo suyo: ${t}`, tuMejor: (t: string) => `Lo tuyo: ${t}`, unaNoche: 'Noche de juegos', ganaron: (n: string, varios: boolean) => `${varios ? 'Ganaron' : 'Ganó'} ${n}`, ganaste: 'Ganaste', ganasteCon: (n: string) => `Ganaste con ${n}`, sinGanador: 'Nadie ganó', con: (n: string) => `Con ${n}`, tu: 'Tú',
  vacio: 'Todavía no hay partidas', vacioSub: 'Cuando terminen un juego entre dos o más, aquí queda quién ganó.', vacioSala: 'Cuando terminen un juego en esta sala, aquí queda quién ganó.',
  conGoogle: 'Entra con Google para que no se pierda si cambias de celular.', guardadoEn: 'Se guarda en tu cuenta, aunque borren la sala.', guardadoAqui: 'Se guarda aunque borren la sala.', calientesNo: 'Los juegos de pareja calientes nunca se guardan.',
  borrarMio: 'Borrar mi historial', borrarSeguro: '¿Borrar tu historial?', borrarMioSub: 'Se quitan tus partidas para siempre. A los demás les quedan las suyas, ya sin tu nombre.', siBorrar: 'Sí, borrar', borrando: 'Borrando…',
  hoy: 'Hoy', ayer: 'Ayer',
  // Invitar con un toque.
  yaJugaron: 'Con quienes ya jugaste', tocaInvitar: 'Toca para invitar', losDeAntes: 'A todos los de la última vez', verTodos: 'Ver a todos', invitar: 'Invitar', invitarA: (n: string) => `Invitar a ${n}`, enviada: 'Invitación enviada', enviadaCorta: 'Enviada', ahoritaNo: 'Ahorita no puede', yaEsta: 'Ya está aquí',
  jugaron: (n: number) => (n === 1 ? 'Jugaron una vez' : `Jugaron ${n} veces`), quitar: (n: string) => `Quitar a ${n} de tu lista`, leLlego: (n: string) => `A ${n} le llegó el aviso.`, enviadas: 'Listo, ya se les avisó.',
  sinAviso: (n: string) => `${n} la va a ver cuando abra Zafo. Si urge, mándale el enlace.`, faltaQue: 'Falta que entre', invitacionesDe: 'Invitaciones',
  teInvita: (n: string) => `${n} te invita a jugar`, yaSon: (n: number) => (n === 1 ? 'Hay 1 persona esperando' : `Ya son ${n}`), yaJuegan: 'Ya están jugando', entrar: 'Entrar', ahoraNo: 'Ahora no', callar: (n: string) => `No recibir más de ${n}`, callado: (n: string) => `Ya no te van a llegar invitaciones de ${n}.`,
  // Las cartas de temporada.
  temporadas: { anonuevo: 'Año Nuevo y Reyes', amor: 'San Valentín', patrias: 'Fiestas patrias', muertos: 'Día de Muertos', posadas: 'Posadas' } as Record<Temporada, string>,
  hayCartas: (t: string) => `Cartas de ${t}`, hasta: (d: string) => `Hasta el ${d}`,
};
