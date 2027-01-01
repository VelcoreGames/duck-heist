/** Textos del modo familiar, los equipos, los premios de la noche y "Esta no me gustó". */
export const F = {
  // Modo familiar.
  familiar: 'Modo familiar', familiarSub: 'Para jugar con niños o abuelos', familiarSi: 'Sin alcohol, sin ligue y sin preguntas incómodas.', familiarPropias: 'Las preguntas que escribe el grupo tampoco salen.', noVa: 'No en modo familiar',
  // Equipos.
  equipos: 'Jugar por equipos', equiposEn: 'En Mímica, Palabra prohibida, ¡Basta! y Papelitos', equiposSub: 'Sol contra Luna. Sirve en Mímica, Palabra prohibida, ¡Basta! y Papelitos; en los demás juegos cada quien va por su lado.', seSortean: 'Si no los hacen, se sortean', vasCon: (e: string) => `Vas con ${e}`, equiposPocos: 'Se necesitan 4 personas o más. Con menos, cada quien juega por su lado.', hacer: 'Hacer los equipos', revolver: 'Revolver', pasarme: (e: string) => `Pasarme a ${e}`, deshacer: 'Jugar sin equipos', enLaQueSigue: 'Lo que muevan cuenta desde la siguiente ronda.',
  nombre: (i: number) => (i === 0 ? 'Equipo Sol' : 'Equipo Luna'), corto: (i: number) => (i === 0 ? 'Sol' : 'Luna'), gano: (i: number) => `Ganó el ${i === 0 ? 'Equipo Sol' : 'Equipo Luna'}`, ganamos: '¡Ganó tu equipo!', empate: 'Empataron los equipos', mas: (n: number) => `+${n}`,
  leToca: (i: number) => `Turno del ${i === 0 ? 'Equipo Sol' : 'Equipo Luna'}`, adivinaTu: 'Tu equipo adivina: digan en voz alta lo que crean que es.', adivinanEllos: 'Adivina el otro equipo. Ustedes cuiden que no haga trampa.', preparate: 'Te toca adivinar con tu equipo.', soloTuEquipo: 'Solo adivina tu equipo.', atinaron: '¡Le atinaron!', laAtinaron: 'Le atinaron', sumo: (i: number, n: number) => (n ? `El ${i === 0 ? 'Equipo Sol' : 'Equipo Luna'} suma ${n}.` : `El ${i === 0 ? 'Equipo Sol' : 'Equipo Luna'} no suma.`),
  hojaDe: (i: number) => `La mejor hoja fue la del ${i === 0 ? 'Equipo Sol' : 'Equipo Luna'}`, hojasIguales: 'Las dos hojas quedaron iguales', hojas: (a: number, b: number) => `Sol juntó ${a} y Luna ${b}.`,
  reglaBasta: 'Por equipos, de cada columna cuenta la mejor palabra del equipo, y repetir con los tuyos no quita puntos. La mejor hoja gana 3.', reglaTurnos: 'Por equipos, va una vez cada uno y solo adivina el equipo de quien tiene el celular. Cada palabra es 1 punto para todo el equipo.',
  // Premios.
  premios: 'Premios de la noche', presumirPremios: 'Presumir los premios',
  // Esta no me gustó.
  noGusto: 'No me gustó', noGustoVoz: 'Esta no me gustó: que ya no nos salga', yaNoSale: 'Ya no les sale',
};
