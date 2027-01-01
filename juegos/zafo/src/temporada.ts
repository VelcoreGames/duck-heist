// Las fechas de las cartas de temporada, con la hora del centro de México. Son las mismas que private.mdu_temporada en la base.
export type Temporada = 'anonuevo' | 'amor' | 'patrias' | 'muertos' | 'posadas';
/** Del primer al último día, los dos incluidos, como mes y día: 1227 es el 27 de diciembre. */
export const TEMPORADAS: [Temporada, number, number][] = [['anonuevo', 1227, 107], ['amor', 201, 215], ['patrias', 901, 917], ['muertos', 1025, 1103], ['posadas', 1212, 1226]];

export function temporadaDe(cuando: Date = new Date()): Temporada | null {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', month: 'numeric', day: 'numeric' }).formatToParts(cuando).map(x => [x.type, Number(x.value)])), d = p.month * 100 + p.day;
  return TEMPORADAS.find(([, de, a]) => (de <= a ? d >= de && d <= a : d >= de || d <= a))?.[0] ?? null;
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** "7 de enero": el último día en que salen. */
export const acaba = (t: Temporada) => { const a = TEMPORADAS.find(([id]) => id === t)![2]; return `${a % 100} de ${MESES[Math.floor(a / 100) - 1]}`; };
