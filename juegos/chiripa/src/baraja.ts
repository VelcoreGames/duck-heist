// La baraja inglesa y la española.

/** Inglesa: de 52 en 52. Primero el palo (picas, corazones, tréboles, diamantes) y luego del 2 al as. */
export const paloIngles = (n: number) => Math.floor((n % 52) / 13);
export const numIngles = (n: number) => n % 13;
const LETRAS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const letraInglesa = (n: number) => LETRAS[numIngles(n)];
const DICHO = [...LETRAS.slice(0, 9), 'Jota', 'Reina', 'Rey', 'As'];
export const nombreIngles = (n: number) => `${DICHO[numIngles(n)]} de ${['picas', 'corazones', 'tréboles', 'diamantes'][paloIngles(n)]}`;

/** Española: 40 cartas. Oros, copas, espadas y bastos; del as al 7, sota, caballo y rey. */
export const paloEspanol = (n: number) => Math.floor((n % 40) / 10);
export const numEspanol = (n: number) => n % 10;
export const PALOS_ES = [{ t: 'Oros', color: 'oros' }, { t: 'Copas', color: 'copas' }, { t: 'Espadas', color: 'espadas' }, { t: 'Bastos', color: 'bastos' }] as const;
/** Lo que trae la carta en la esquina: la sota es 10, el caballo 11 y el rey 12. */
export const cifra = (i: number) => (i < 7 ? i + 1 : i + 3);
export const NUMEROS = ['As', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Sota', 'Caballo', 'Rey'];
export const nombreEspanol = (n: number) => `${NUMEROS[numEspanol(n)]} de ${PALOS_ES[paloEspanol(n)].t.toLowerCase()}`;

/** Cuánto vale una mano de veintiuna. Las tapadas (-1) no cuentan. */
export function vale(cartas: number[]): number {
  let ases = 0, s = 0;
  for (const c of cartas) { if (c < 0) continue; const i = numIngles(c); if (i === 12) { ases++; s += 11; } else s += Math.min(i + 2, 10); }
  while (s > 21 && ases-- > 0) s -= 10;
  return s;
}

const POKER = ['doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'ochos', 'nueves', 'dieces', 'jotas', 'reinas', 'reyes', 'ases'], UNO = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'jota', 'reina', 'rey', 'as'];
/** Lo que traigo en Póker, dicho en palabras. Viene como lista: el juego y sus números (del 2 al 14). */
export function manoDePoker([que, a, b]: number[]): string {
  const p = (n: number) => POKER[n - 2];
  switch (que) {
    case 8: return a === 14 ? 'Escalera real' : 'Escalera de color';
    case 7: return `Póker de ${p(a)}`;
    case 6: return `Full de ${p(a)} y ${p(b)}`;
    case 5: return 'Color';
    case 4: return `Escalera al ${UNO[a - 2]}`;
    case 3: return `Tercia de ${p(a)}`;
    case 2: return `Dos pares: ${p(a)} y ${p(b)}`;
    case 1: return `Par de ${p(a)}`;
    default: return `Carta alta: ${UNO[a - 2]}`;
  }
}

/** Conquián: 3 o más del mismo número, o seguidas del mismo palo. */
export const esJuego = (l: number[]) => l.length > 2 && new Set(l).size === l.length && (new Set(l.map(numEspanol)).size === 1 || (new Set(l.map(paloEspanol)).size === 1 && Math.max(...l) - Math.min(...l) === l.length - 1));
