// Lo que pasa entre un panadero y la gente de los pueblos: saludar, platicar, regalar, coquetear, andar, casarse y también tronar.
import { CELOS } from './charlas.ts';
import { C, ISLAS, N, NOMBRE_COSA, type Bolsa, type Cosa, type Isla } from './datos.ts';
import type { Motor } from './motor.ts';
import { ij, lejos, libre, px, py } from './mundo.ts';
import type { Jugador, Orden, Queja } from './tipos.ts';
import { coqueteo, dondeEnCasa, dondeEnPueblo, liga, MINIMO, nuevoLazo, regalo, type Donde, type Lazo, type Quien } from './vecinos.ts';

export type OrdenAmor = Extract<Orden, { v: Quien }>;
/** Hasta dónde se puede platicar con alguien. */
export const CERCA = 2.9;
const suma = (b: Bolsa, c: Cosa, n: number) => { const v = (b[c] ?? 0) + n; if (v > 0) b[c] = v; else delete b[c]; };
const tope = (n: number) => Math.max(0, Math.min(100, n));

export const lazoDe = (m: Motor, id: string, v: Quien): Lazo | undefined => m.mapa.lazos?.[id]?.[v];
function suLazo(m: Motor, id: string, v: Quien): Lazo { const l = m.mapa.lazos ??= {}, q = l[id] ??= {}; return q[v] ??= nuevoLazo(); }
/** Con quién anda este panadero, si anda con alguien. */
export function parejaDe(m: Motor, id: string): Quien | null { const q = m.mapa.lazos?.[id]; return q ? m.aldea.quienes.find(v => q[v] && q[v]!.e >= 1 && q[v]!.e <= 3) ?? null : null; }
/** Qué panadero anda con esta persona. */
export function deQuien(m: Motor, v: Quien): string | null { for (const [id, q] of Object.entries(m.mapa.lazos ?? {})) { const e = q[v]?.e ?? 0; if (e >= 1 && e <= 3) return id; } return null; }
const hogar = (m: Motor, v: Quien): { isla: Isla; i: number } | null => { const id = deQuien(m, v), l = id ? lazoDe(m, id, v) : undefined, c = l?.e === 3 ? l.casa : undefined, t = c && m.mapa.islas[c.isla]; return c && t && t.cosa[c.i] === C.cama ? c : null; };
/** Con bollo de cerezo, lo que cae bien cae mejor. */
const hondo = (j: Jugador, n: number) => j.efectos.encanto && n > 0 ? Math.round(n * 1.5) : n;
/** Dónde anda alguien ahora mismo, en la isla que sea. */
export function dondeEsta(m: Motor, v: Quien, isla: Isla): Donde | null {
  const P = m.persona(v), casa = hogar(m, v), donde = casa?.isla ?? P?.isla; if (!P || donde !== isla) return null; const t = m.mapa.islas[isla]; if (!t) return null;
  const quieto = m.parados.get(v); if (quieto && quieto.hasta > m.mapa.t && quieto.hasta - m.mapa.t < 200) return quieto.d; if (casa) { const d = dondeEnCasa(t, v, casa.i, m.mapa.t, m.hora); if (d) return d; } return dondeEnPueblo(t, v, P, m.hora);
}
export const gentePueblo = (m: Motor, isla: Isla): Donde[] => m.aldea.quienes.map(v => dondeEsta(m, v, isla)).filter(d => d !== null);
/** Una cama bajo techo donde puedan vivir dos. Primero en la isla de la boda. */
export function buscaHogar(m: Motor, isla: Isla): { isla: Isla; i: number } | null {
  const usadas = new Set<string>(); for (const q of Object.values(m.mapa.lazos ?? {})) for (const l of Object.values(q)) if (l?.e === 3 && l.casa) usadas.add(`${l.casa.isla}${l.casa.i}`);
  for (const k of [isla, ...ISLAS.filter(q => q !== isla)]) { const t = m.mapa.islas[k]; if (!t) continue; for (let i = 0; i < N * N; i++) if (t.cosa[i] === C.cama && t.techo[i] && !usadas.has(`${k}${i}`)) return { isla: k, i }; } return null;
}

/** Por qué no se puede pedir eso ahora, o nada si sí. Lo usan los botones y también la orden. */
export function noPuede(m: Motor, j: Jugador, q: OrdenAmor['q'], v: Quien): Queja {
  const l = lazoDe(m, j.id, v), dia = m.dia, P = m.persona(v); if (!P) return 'Aquí no hay nadie así'; if (q === 'saluda') return null; if (!liga(P)) return `${P.corto} no anda buscando eso`;
  if (!l) return 'Primero saluda'; if (l.celos && q !== 'celos' && q !== 'termina') return `${P.corto} espera una explicación`; const otra = parejaDe(m, j.id), suyo = deQuien(m, v);
  switch (q) {
    case 'platica': return l.dia === dia ? 'Ya platicaron hoy' : null;
    case 'regala': return l.reg === dia ? 'Ya le diste algo hoy' : null;
    case 'coquetea': return l.p < MINIMO.coquetea ? 'Todavía no hay confianza' : suyo && suyo !== j.id ? `${P.corto} ya anda con alguien` : l.coq === dia ? 'Por hoy ya fue suficiente' : null;
    case 'declara': return l.e >= 1 && l.e <= 3 ? 'Ya andan juntos' : suyo ? `${P.corto} ya anda con alguien` : otra ? `Ya andas con ${m.persona(otra)!.corto}` : !j.bolsa.ramo ? 'Necesitas un ramo de flores' : null;
    case 'propone': return l.e === 3 ? 'Ya se casaron' : l.e === 2 ? 'Ya se comprometieron' : l.e !== 1 ? 'Primero tienen que andar juntos' : !j.bolsa.anillo ? 'Necesitas un anillo de bodas' : null;
    case 'boda': return l.e !== 2 ? 'Primero hay que comprometerse' : m.deNoche ? 'Las bodas son de día' : !buscaHogar(m, j.isla) ? 'Les falta un hogar: pon una cama bajo techo' : null;
    case 'besa': return l.e >= 1 && l.e <= 3 ? null : 'Todavía no andan juntos';
    case 'termina': return l.e >= 1 && l.e <= 3 ? null : 'No andan juntos';
    case 'celos': return l.celos ? null : 'No hay nada que explicar';
  }
}
/** Cuántos puntos le tiene que tener para decir que sí. */
export const diria = (l: Lazo | undefined, q: 'declara' | 'propone') => (l?.p ?? 0) >= MINIMO[q];

/** Algo entre dos personas. Regresa por qué no se pudo. Cómo lo tomó se lee después en el suceso `amor`. */
export function trata(m: Motor, j: Jugador, o: OrdenAmor): Queja {
  const v = o.v, P = m.persona(v); if (!P) return 'Aquí no hay nadie así'; const d = dondeEsta(m, v, j.isla); if (!d || lejos(d.x, d.y, j.x, j.y) > CERCA + 1.2) return `Acércate a ${P.corto}`;
  if (o.q === 'saluda') {
    if (d.duerme) return `${P.corto} está durmiendo`; const l = suLazo(m, j.id, v), dir = Math.atan2(j.y - d.y, j.x - d.x); m.parados.set(v, { hasta: m.mapa.t + 45, d: { ...d, dir, anda: false } }); j.dir = Math.atan2(d.y - j.y, d.x - j.x);
    // En la casa, lo primero del día es lo que te trajo.
    if (liga(P) && l.e === 3 && l.ayu !== m.dia && hogar(m, v)) { l.ayu = m.dia; for (const [c, n] of Object.entries(m.suyo(v).gusto!.ayuda) as [Cosa, number][]) { suma(j.bolsa, c, n); m.pasa('da', { j: j.id, isla: j.isla, x: d.x, y: d.y, c, n }); } m.pasa('amor', { j: j.id, isla: j.isla, x: d.x, y: d.y, c: `ayuda:${v}`, n: 0 }); } return null;
  }
  const no = noPuede(m, j, o.q, v); if (no) return no; const { voz, gusto } = m.suyo(v); if (!voz || !gusto) return null; const l = suLazo(m, j.id, v), antes = l.p, dia = m.dia; m.parados.set(v, { hasta: m.mapa.t + 45, d: { ...d, dir: Math.atan2(j.y - d.y, j.x - d.x), anda: false } });
  const queda = (c: string) => { l.p = tope(l.p); m.pasa('amor', { j: j.id, isla: j.isla, x: d.x, y: d.y, c: `${c}:${v}`, n: l.p - antes }); };
  switch (o.q) {
    case 'platica': { const k = voz.charlas[l.n % voz.charlas.length].r[o.r]; if (!k) return 'Eso no se entendió'; const otra = l.n >= voz.charlas.length; l.n++; l.dia = dia; l.p += k[1] > 0 ? otra ? 4 : 7 : k[1] < 0 ? -4 : 2; queda('platica'); return null; }
    case 'regala': { if (o.c === 'ramo' || o.c === 'anillo') return 'Eso se da de otra manera'; if (!(j.bolsa[o.c]! > 0)) return `Ya no te queda ${NOMBRE_COSA[o.c]?.[0] ?? 'eso'}`; suma(j.bolsa, o.c, -1); l.reg = dia; l.p += hondo(j, regalo(gusto, o.c)[1]); queda('regala'); return null; }
    case 'coquetea': { const [, n] = coqueteo(gusto, o.e, !!j.efectos.alegre); l.coq = dia; l.p += hondo(j, n); queda('coquetea'); const otra = parejaDe(m, j.id); if (otra && otra !== v) { const q = suLazo(m, j.id, otra); if (!q.celos) { q.celos = v; m.pasa('celos', { j: j.id, c: otra }); } } return null; }
    case 'declara': { if (!diria(l, 'declara')) { queda('ramo_no'); return null; } suma(j.bolsa, 'ramo', -1); l.e = 1; l.p += 5; queda('pareja'); return null; }
    case 'propone': { if (!diria(l, 'propone')) { queda('anillo_no'); return null; } suma(j.bolsa, 'anillo', -1); l.e = 2; l.p += 5; queda('prometidos'); return null; }
    case 'boda': {
      const t = m.tierra(j.isla); l.casa = buscaHogar(m, j.isla)!; l.e = 3; l.p = 100; l.ayu = dia; const a = t.pueblo?.arco; if (a) { const k = a + N; j.x = px(k) - .55; j.y = py(k); if (!libre(t, ij(j.x, j.y))) { j.x = px(k); } j.dir = 0; m.parados.set(v, { hasta: m.mapa.t + 20, d: { ...d, x: j.x + 1.1, y: j.y, dir: Math.PI, anda: false } }); } j.efectos.enamorado = 240; queda('boda'); return null;
    }
    case 'besa': { if (l.beso !== dia) { l.beso = dia; l.p += 2; j.efectos.enamorado = Math.max(j.efectos.enamorado ?? 0, 120); } queda('besa'); return null; }
    case 'celos': { const k = CELOS[o.r]; if (!k) return 'Eso no se entendió'; delete l.celos; l.p += k[1] > 0 ? -6 : -22; if (k[1] < 0 && l.p < 55) { l.e = 4; delete l.casa; queda('truena'); } else queda(k[1] > 0 ? 'perdona' : 'enojo'); return null; }
    case 'termina': { l.e = 4; l.p -= 45; delete l.celos; delete l.casa; queda('termina'); return null; }
  }
}
/** Donde duerme su panadero, ahí vive: si cambiaron de casa, se muda también. */
export function seMuda(m: Motor, j: Jugador, i: number) { const v = parejaDe(m, j.id), l = v && lazoDe(m, j.id, v); if (v && l && l.e === 3 && m.tierra(j.isla).techo[i] && (l.casa?.i !== i || l.casa.isla !== j.isla)) { l.casa = { isla: j.isla, i }; m.parados.delete(v); } }
