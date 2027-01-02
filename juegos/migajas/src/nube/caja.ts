// Lo que se guarda en este aparato: tus panaderos, tus mapas y los mapas de tus amigos. Cada mapa va en su propio cajón.
import { avisos, nuevoId } from '../casa.ts';
import { carta } from '../motor/carta.ts';
import { VUELTA, type Isla } from '../motor/datos.ts';
import { nuevoMapa, nuevoPanadero, Motor } from '../motor/motor.ts';
import type { Aspecto, MapaGuardado, Panadero } from '../motor/tipos.ts';
import { nuevoCodigo } from '../red/codigo.ts';
import { borrado, desempaca, empaca, esMapa, junta, limpia, revisaPanadero, type Ajeno, type Borrado, type Bulto, type Doc, type Guardado } from './junta.ts';

export interface Ficha { id: string; nombre: string; cuando: number; creado: number; dia: number; isla: Isla; /** Cómo se llama donde se quedó, y de qué semilla salió. */ lugar?: string; semilla?: number; pistas: number; vencio: boolean; codigo: string; abierto: boolean }
export const CABEN_MAPAS = 12, CABEN_PANADEROS = 8;
const lee = <X>(k: string, si: X): X => { try { const v = JSON.parse(localStorage.getItem(k) ?? 'null') as X | null; return v && typeof v === 'object' ? v : si; } catch { return si; } };
/** Dice si sí se pudo: sin espacio o en modo privado, el juego sigue pero hay que avisar. */
const pon = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const P = 'mg_panaderos', M = 'mg_mapas', A = 'mg_ajenos', U = 'mg_ultimo', S = 'mg_sincro', cajon = (id: string) => `mg_mapa_${id}`;
const { oye, avisa } = avisos();
export const oyeCaja = oye; let vez = 0; export const vezCaja = () => vez; const cambio = () => { vez++; avisa(); };

export const panaderosTodos = () => lee<Guardado<Panadero>>(P, {});
const nuevos = (a: { cuando: number }, b: { cuando: number }) => b.cuando - a.cuando;
export const panaderos = (): Panadero[] => Object.values(panaderosTodos()).filter(x => !borrado(x)).map(revisaPanadero).filter(p => !!p).sort(nuevos);
export function ponPanadero(p: Panadero) { const si = pon(P, { ...panaderosTodos(), [p.id]: p }); cambio(); return si; }
export function creaPanadero(nombre: string, aspecto: Aspecto) { const p = nuevoPanadero(nuevoId(), nombre, aspecto, Date.now()); ponPanadero(p); return p; }
export function borraPanadero(id: string) { pon(P, { ...panaderosTodos(), [id]: { borrado: Date.now() } }); cambio(); }

const fichasTodas = () => lee<Guardado<Ficha>>(M, {});
export const mapas = (): Ficha[] => Object.values(fichasTodas()).filter((x): x is Ficha => !borrado(x)).sort(nuevos);
const ficha = (g: MapaGuardado): Ficha => { const q = Object.values(g.donde ?? {}); return { id: g.id, nombre: g.nombre, cuando: g.cuando, creado: g.creado, dia: Math.floor(g.t / VUELTA) + 1, isla: q[0]?.isla ?? 'naufragio', lugar: (carta(g.semilla, g.gen ?? 1).de[q[0]?.isla ?? 'naufragio'] ?? carta(g.semilla, g.gen ?? 1).de.naufragio!).nombre, semilla: g.semilla, pistas: [0, 1, 2].filter(k => g.pistas >> k & 1).length, vencio: !!g.vencio, codigo: g.codigo ?? '', abierto: !!g.abierto }; };
export function leeMapa(id: string): MapaGuardado | null { const g = lee<unknown>(cajon(id), null); return esMapa(g) ? g : null; }
export function ponMapa(g: MapaGuardado) { const si = pon(cajon(g.id), g) && pon(M, { ...fichasTodas(), [g.id]: ficha(g) }); cambio(); return si; }
/** Nueve cifras o menos: así cabe en la pantalla y se puede dictar. */
export const semillaAlAzar = () => crypto.getRandomValues(new Uint32Array(1))[0] % 999999999 + 1;
export function creaMapa(nombre: string, semilla = semillaAlAzar()) { const m = nuevoMapa(nuevoId(), nombre, semilla, Date.now()); m.codigo = nuevoCodigo(); const g = new Motor(m).guarda(); ponMapa(g); return g.id; }
export function borraMapa(id: string) { try { localStorage.removeItem(cajon(id)); } catch { /* sin almacenamiento */ } pon(M, { ...fichasTodas(), [id]: { borrado: Date.now() } }); cambio(); }
export function nombraMapa(id: string, nombre: string) { const g = leeMapa(id); if (g) ponMapa({ ...g, nombre, cuando: Date.now() }); }

const ajenosTodos = () => lee<Record<string, Ajeno | Borrado>>(A, {});
export const ajenos = (): Ajeno[] => Object.values(ajenosTodos()).filter((x): x is Ajeno => !borrado(x)).sort(nuevos).slice(0, 20);
export function ponAjeno(a: Ajeno) { pon(A, { ...ajenosTodos(), [a.codigo]: a }); cambio(); }
export function olvidaAjeno(codigo: string) { pon(A, { ...ajenosTodos(), [codigo]: { borrado: Date.now() } }); cambio(); }

/** Con quién y en dónde se jugó la última vez. */
export interface Ultimo { panadero: string; mapa?: string; codigo?: string }
export const ultimo = () => lee<Ultimo | null>(U, null); export const ponUltimo = (u: Ultimo) => pon(U, u);

// ---- ida y vuelta con la cuenta
/** Qué tan nuevo era cada mapa la última vez que se junto con la cuenta. Así se sabe si avanzó en los dos lados. */
interface Sincro { de: string; mapas: Record<string, number> }
/** El mapa que se está jugando ahora no se cambia por debajo. */
let enUso = ''; export const usando = (id: string) => { enUso = id; };
/** Este aparato, listo para compararse con la cuenta. */
export async function empacaTodo(ya: Doc | null): Promise<Doc> {
  const ahora = Date.now(), mapasZ: Guardado<Bulto> = {}; for (const [id, f] of Object.entries(fichasTodas())) { if (borrado(f)) { mapasZ[id] = f; continue; } const igual = ya?.mapas[id]; if (igual && !borrado(igual) && igual.cuando === f.cuando) { mapasZ[id] = igual; continue; } const g = leeMapa(id); if (g) mapasZ[id] = { cuando: g.cuando, nombre: g.nombre, z: await empaca(g) }; }
  return { v: 1, panaderos: limpia(panaderosTodos(), ahora), mapas: limpia(mapasZ, ahora), ajenos: limpia(ajenosTodos() as Guardado<Ajeno>, ahora) };
}
/** Trae lo que la cuenta tenga más nuevo. Regresa si algo cambió aquí. */
export async function trae(d: Doc, quien: string): Promise<boolean> {
  let cambia = false; const p0 = panaderosTodos(), p = junta(p0, d.panaderos ?? {}); if (JSON.stringify(p) !== JSON.stringify(p0)) { pon(P, p); cambia = true; }
  const a0 = ajenosTodos() as Guardado<Ajeno>, a = junta(a0, (d.ajenos ?? {}) as Guardado<Ajeno>); if (JSON.stringify(a) !== JSON.stringify(a0)) { pon(A, a); cambia = true; }
  const s = lee<Sincro | null>(S, null), base = s?.de === quien ? s.mapas : {};
  for (const [id, x] of Object.entries(d.mapas ?? {})) {
    if (id === enUso) continue; const f = fichasTodas()[id];
    if (borrado(x)) { if (f && !borrado(f) && x.borrado > f.cuando) { try { localStorage.removeItem(cajon(id)); } catch { /* nada */ } pon(M, { ...fichasTodas(), [id]: x }); cambia = true; } continue; }
    const mio = f ? (borrado(f) ? f.borrado : f.cuando) : 0; if (x.cuando <= mio) continue;
    const g = await desempaca<unknown>(x.z).catch(() => null); if (!esMapa(g)) continue;
    // Avanzó en los dos aparatos sin internet: lo de aquí se queda como copia.
    if (f && !borrado(f) && base[id] !== undefined && f.cuando > base[id] && x.cuando > base[id]) { const q = leeMapa(id); if (q) ponMapa({ ...q, id: nuevoId(), nombre: `${q.nombre.slice(0, 16)} (copia)`, codigo: nuevoCodigo(), abierto: false }); }
    ponMapa(g); cambia = true;
  }
  if (cambia) cambio(); return cambia;
}
export function yaJuntos(quien: string, d: Doc) { pon(S, { de: quien, mapas: Object.fromEntries(Object.entries(d.mapas).filter(([, x]) => !borrado(x)).map(([k, x]) => [k, (x as Bulto).cuando])) }); }
/** Una partida que se trajo por su nombre: el panadero y su mapa. */
export function metePartida(p: Panadero, g: MapaGuardado) { const q = panaderosTodos()[p.id]; if (!q || borrado(q) || q.cuando < p.cuando) ponPanadero(p); const f = fichasTodas()[g.id]; if (!f || borrado(f) || f.cuando < g.cuando) ponMapa(g); }
