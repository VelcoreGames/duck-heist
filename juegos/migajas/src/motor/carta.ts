// El mar y sus islas. Todo sale de la semilla: cuántas hay, dónde están, qué clima tiene cada una y cómo se llama. No se guarda: se vuelve a sacar igual.
import { acomoda, Azar, coseno, fijo, largo, ruido, seno } from './azar.ts';
import { BIOMA, type Bioma } from './biomas.ts';
import { ISLAS, N, type Isla } from './datos.ts';

/** El mar mide esto por lado, en casillas de mar; su centro y hasta dónde deja navegar la bruma. */
export const MAR = 320, CENTRO = MAR / 2, BRUMA = 134, MURO = 156;
/** Cuántas casillas de isla caben en una de mar: así se ven las islas desde el barco. */
export const ESCALA = 6, MEDIO = N / 2;
export type Molde = 'redonda' | 'larga' | 'luna' | 'doble' | 'atolon' | 'rota';
export interface Jabali { nombre: string; vida: number; golpe: number; rapido: number; tope: number }
/** Un lugar en la carta. */
export interface Sitio { /** De qué versión es su mapa, desde la 3.3: dice de dónde salen su pueblo y su gente. */ gen?: number; isla: Isla; bioma: Bioma; nombre: string; dice: string; x: number; y: number; molde: Molde; /** Hacia dónde está volteada su forma. */ giro: number; /** De 0 a 4. */ peligro: number; jabali: Jabali; /** Mineral que hay de más: las islas sin historia traen poco. */ veta?: 'cobre' | 'hierro' }
export interface Arrecife { x: number; y: number; r: number; v: number }
export interface Carta { semilla: number; gen: number; l: Sitio[]; de: Partial<Record<Isla, Sitio>>; arrecifes: Arrecife[] }

const GOLPES: Omit<Jabali, 'nombre'>[] = [{ vida: 14, golpe: 9, rapido: 2.5, tope: 2 }, { vida: 20, golpe: 11, rapido: 2.65, tope: 2 }, { vida: 24, golpe: 13, rapido: 2.8, tope: 3 }, { vida: 30, golpe: 16, rapido: 2.9, tope: 3 }, { vida: 38, golpe: 18, rapido: 3, tope: 4 }];
const DICE: Partial<Record<Isla, string>> = { naufragio: 'Donde te dejó Don Rancio', cobre: 'Hay cobre en sus peñas', hierro: 'Hay hierro, y jabalíes de los bravos', puerto: 'Aquí se esconde Don Rancio' };
const MANSOS: Bioma[] = ['bosque', 'tropical', 'sakura', 'otono', 'sabana'], BRAVOS: Bioma[] = ['desierto', 'pantano', 'nevado', 'volcan', 'sierra'];
export const EXTRAS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
const lejos = (a: { x: number; y: number }, b: { x: number; y: number }) => largo(a.x - b.x, a.y - b.y);

/** La versión de los mapas que empiezan hoy. 1: antes de la 3.0. 2: archipiélago, con la gente de siempre. 3: también la gente, sus casas y sus pueblos salen de la semilla. 4: y alguno, muy raro, trae el pelo pintado. */
export const GEN = 4;
let ultima: Carta | null = null;
/** La carta de un mapa. `gen` 1 son los mapas de antes: sus cuatro islas de siempre, más el mar y las islas nuevas. */
export function carta(semilla: number, gen = GEN): Carta { if (ultima && ultima.semilla === semilla && ultima.gen === gen) return ultima; return ultima = traza(semilla, gen); }

function traza(semilla: number, gen: number): Carta {
  const a = new Azar((semilla ^ 0x2f6e2b1) >>> 0), extras = a.entero(4, 6), ids: Isla[] = ['naufragio', EXTRAS[0], 'cobre', ...EXTRAS.slice(1, extras), 'hierro', 'puerto'];
  // Dónde: la primera isla cerca, el cobre a media distancia, el hierro lejos y el puerto hasta el fondo. Ninguna queda sola.
  let l: { isla: Isla; x: number; y: number }[] = []; for (let v = 0; v < 400 && l.length < ids.length; v++) {
    const g0 = a.entre(0, 6.283), r0 = a.entre(10, 74), casa = { x: CENTRO + coseno(g0) * r0, y: CENTRO + seno(g0) * r0 }; l = [{ isla: 'naufragio', ...casa }]; const flojo = v * .06;
    for (const isla of ids.slice(1)) {
      let m: { x: number; y: number } | null = null, n = -1e9; for (let k = 0; k < 60; k++) {
        const g = a.entre(0, 6.283), r = Math.sqrt(a.n()) * 114, p = { x: CENTRO + coseno(g) * r, y: CENTRO + seno(g) * r }, d = lejos(p, casa), cerca = Math.min(...l.map(q => lejos(q, p))); if (cerca < 46 - flojo * .3 || cerca > 74 + flojo) continue;
        if (isla === 'a' ? d > 66 : isla === 'cobre' ? d < 56 || d > 104 + flojo : isla === 'hierro' ? d < 96 - flojo : isla === 'puerto' ? d < 120 - flojo : false) continue;
        const nota = (isla === 'puerto' ? d : isla === 'a' ? -d : 0) + a.entre(0, 26); if (nota > n) { n = nota; m = p; }
      } if (!m) break; l.push({ isla, ...m });
    }
  }
  // Qué clima: los cinco bravos y los cinco mansos se reparten sin repetir mientras alcancen. Siempre salen bosque, desierto, sakura, pantano y nevado.
  const baraja = (q: Bioma[]) => { const r = [...q]; for (let k = r.length - 1; k > 0; k--) { const j = a.entero(0, k); [r[k], r[j]] = [r[j], r[k]]; } return r; }, clima: Partial<Record<Isla, Bioma>> = { puerto: 'ceniza' };
  const faltan = l.filter(q => q.isla !== 'puerto').map(q => q.isla), casa = l[0], deLejos = (q: Isla) => lejos(casa, l.find(p => p.isla === q)!);
  if (gen < 2) { clima.naufragio = 'bosque'; clima.cobre = 'sabana'; clima.hierro = 'sierra'; const r = [...baraja(['desierto', 'sakura', 'pantano', 'nevado']), ...baraja(['tropical', 'otono', 'volcan'])]; for (const q of EXTRAS.slice(0, extras)) clima[q] = r.shift()!; } else {
    const fijos: Bioma[] = ['bosque', 'desierto', 'sakura', 'pantano', 'nevado'], resto = baraja(['tropical', 'sabana', 'otono', 'sierra', 'volcan']), lista = [...fijos, ...resto].slice(0, faltan.length), mansos = baraja(lista.filter(b => MANSOS.includes(b))), bravos = baraja(lista.filter(b => BRAVOS.includes(b)));
    clima.naufragio = mansos.shift()!; clima.hierro = bravos.splice(Math.max(0, bravos.findIndex(b => b !== 'desierto')), 1)[0]; const orden = acomoda(faltan.filter(q => !clima[q]), (p, q) => deLejos(p) - deLejos(q) + a.entre(-18, 18)); for (const q of orden) clima[q] = mansos.length ? mansos.shift()! : bravos.shift()!;
    // Que no salgan todos los mansos cerca y todos los bravos lejos: se cambian un par.
    for (let k = 0; k < 2 && orden.length > 3; k++) { const p = orden[a.entero(0, orden.length - 1)], q = orden[a.entero(1, orden.length - 1)]; if (p !== EXTRAS[0] && q !== EXTRAS[0]) [clima[p], clima[q]] = [clima[q], clima[p]]; }
  }
  const usados = new Set<string>(), sitios: Sitio[] = l.map(({ isla, x, y }) => {
    const bioma = clima[isla]!, B = BIOMA[bioma], viejo = gen < 2 && ISLAS.indexOf(isla) < 4, libres = B.nombres.filter(q => !usados.has(q)), nombre = viejo ? ({ naufragio: 'Isla del Naufragio', cobre: 'Isla del Cobre', hierro: 'Isla de Hierro', puerto: 'Puerto del Traidor' } as Record<string, string>)[isla] : a.de(libres.length ? libres : B.nombres); usados.add(nombre);
    const d = lejos(casa, { x, y }), peligro = isla === 'naufragio' ? 0 : isla === 'cobre' ? 2 : isla === 'hierro' ? 4 : isla === 'puerto' ? 3 : Math.min(4, (d < 70 ? 1 : d < 120 ? 2 : 3) + (bioma === 'nevado' || bioma === 'volcan' ? 1 : 0));
    const molde: Molde = viejo ? 'redonda' : isla === 'puerto' ? 'redonda' : a.de(['redonda', 'redonda', 'larga', 'luna', 'doble', 'atolon', 'rota'] as const), extra = ISLAS.indexOf(isla) > 3;
    return { isla, bioma, nombre, dice: DICE[isla] ?? B.dice, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, molde, giro: Math.round(a.entre(0, 6.283) * 100) / 100, peligro, jabali: isla === 'puerto' ? { nombre: B.jabali, vida: 34, golpe: 16, rapido: 3.1, tope: 3 } : { nombre: B.jabali, ...GOLPES[peligro] }, ...(extra && (bioma === 'volcan' ? { veta: 'hierro' as const } : bioma === 'sierra' || bioma === 'nevado' || bioma === 'desierto' ? { veta: 'cobre' as const } : {})), ...(gen > 2 && { gen }) };
  });
  const arrecifes: Arrecife[] = []; for (let k = 0; k < 600 && arrecifes.length < 34; k++) { const g = a.entre(0, 6.283), r = Math.sqrt(a.n()) * (BRUMA - 4), p = { x: CENTRO + coseno(g) * r, y: CENTRO + seno(g) * r }; if (sitios.some(q => lejos(q, p) < 14.5) || arrecifes.some(q => lejos(q, p) < 15)) continue; arrecifes.push({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, r: Math.round(a.entre(.9, 1.7) * 10) / 10, v: a.entero(0, 3) }); }
  const mar: Sitio = { isla: 'mar', bioma: 'mar', nombre: 'Mar abierto', dice: '', x: CENTRO, y: CENTRO, molde: 'redonda', giro: 0, peligro: 0, jabali: { nombre: '', ...GOLPES[0] } };
  return { semilla, gen, l: sitios, de: { ...Object.fromEntries(sitios.map(q => [q.isla, q])), mar }, arrecifes };
}

// ---- el mar
/** De la isla al mar y del mar a la isla. */
export const aMar = (s: Sitio, x: number, y: number): [number, number] => [s.x + (x - MEDIO) / ESCALA, s.y + (y - MEDIO) / ESCALA];
export const aIsla = (s: Sitio, x: number, y: number): [number, number] => [(x - s.x) * ESCALA + MEDIO, (y - s.y) * ESCALA + MEDIO];
export const RUMBOS = ['este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste', 'norte', 'noreste'] as const;
/** Hacia dónde queda un lugar visto desde otro, en palabras. */
export const rumboDe = (de: { x: number; y: number }, a: { x: number; y: number }) => RUMBOS[((Math.round(Math.atan2(a.y - de.y, a.x - de.x) / (Math.PI / 4)) % 8) + 8) % 8];
/** El viento cambia despacio y es el mismo para todos. `f` va de .35 a 1. */
export function viento(semilla: number, t: number, tormenta = false): { a: number; f: number } { const s = semilla % 9973, a = ruido(t / 95, 3.5, s, 2) * Math.PI * 4, f = .35 + ruido(t / 60, 9.5, s + 7, 2) * .65; return { a, f: tormenta ? Math.min(1.4, f + .5) : f }; }
/** Qué tan metido en la bruma está un punto: 0 afuera, 1 en el muro. */
export const enBruma = (x: number, y: number) => Math.max(0, Math.min(1, (largo(x - CENTRO, y - CENTRO) - BRUMA) / (MURO - BRUMA)));
export interface Resto { id: number; x: number; y: number; que: 'caja' | 'barril' | 'red' | 'cofre' }
/** Lo que flota hoy: cada día sale en otro lado. */
export function restos(c: Carta, dia: number): Resto[] {
  const l: Resto[] = []; for (let k = 0; k < 60 && l.length < 12; k++) { const g = fijo(k, dia, c.semilla % 99991) * 6.283, r = Math.sqrt(fijo(k, dia, c.semilla % 99989 + 5)) * (BRUMA - 8), x = CENTRO + coseno(g) * r, y = CENTRO + seno(g) * r, q = fijo(k, dia, 31); if (c.l.some(s => lejos(s, { x, y }) < 12) || c.arrecifes.some(s => lejos(s, { x, y }) < 3)) continue; l.push({ id: dia * 64 + k, x, y, que: q < .38 ? 'caja' : q < .7 ? 'barril' : q < .93 ? 'red' : 'cofre' }); } return l;
}
/** Bancos de peces: ahí la pesca sale doble. */
export function cardumenes(c: Carta, dia: number): { x: number; y: number }[] { const l: { x: number; y: number }[] = []; for (let k = 0; k < 40 && l.length < 9; k++) { const g = fijo(k, dia, c.semilla % 99971) * 6.283, r = Math.sqrt(fijo(k, dia, c.semilla % 99961 + 9)) * (BRUMA - 10), x = CENTRO + coseno(g) * r, y = CENTRO + seno(g) * r; if (c.l.some(s => lejos(s, { x, y }) < 11)) continue; l.push({ x, y }); } return l; }
/** La carta se destapa por cuadros conforme se navega. */
export const CUADRO = 8, CUADROS = MAR / CUADRO;
