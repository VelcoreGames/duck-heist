// La cuenta de Velcore Games, la misma para la página y todos los juegos. Lo compartido está en /cuenta.js (sitio/codigo/cuenta-velcore.js).
import { avisos } from '../casa.ts';
import { empacaTodo, oyeCaja, trae, yaJuntos } from './caja.ts';
import { junta, type Ajeno, type Doc, type Guardado } from './junta.ts';

interface Sesion { userId: string; email: string; username?: string }
interface Nube {
  LOGO: string; config(): Promise<{ url: string; llave: string }>; sesion(): Sesion | null; guardaSesion(s: unknown): void; deRespuesta(b: unknown, username?: string): Sesion; google(): Promise<boolean>; entrar(volver?: string): void; salir(): Promise<void>;
  pide(ruta: string, cuerpo: object, permiso?: string): Promise<unknown>; llamar(funcion: string, args?: object): Promise<unknown>; invita(lugar: string, o?: { titulo?: string; texto?: string; suelta?: boolean }): Promise<boolean>;
  cargar(juego: string): Promise<{ datos: Doc | null; revision: number } | null>; guardar(juego: string, datos: Doc, revision?: number): Promise<{ revision: number } | { choque: { datos: Doc | null; revision: number } }>;
}
declare const VelcoreCuenta: Nube;
const JUEGO = 'migajas', TOPE = 500_000;
let baja: Promise<Nube | null> | null = null;
/** Se baja aparte y sin estorbar: sin internet, el juego abre igual. */
export const nube = (): Promise<Nube | null> => baja ??= new Promise(si => {
  const s = document.createElement('script'); s.src = '/cuenta.js'; s.async = true;
  s.onload = () => { try { si(VelcoreCuenta); } catch { baja = null; si(null); } }; s.onerror = () => { s.remove(); baja = null; si(null); }; document.head.append(s);
});
function leeSesion(): Sesion | null { try { const s = JSON.parse(localStorage.getItem('vg_account_session_v2') ?? 'null') as (Sesion & { accessToken?: string; refreshToken?: string }) | null; return s?.accessToken && s.refreshToken && s.userId ? s : null; } catch { return null; } }
export interface Estado { quien: string; nombre: string; correo: string; va: 'quieta' | 'guardando' | 'lista' | 'sin_red' | 'llena'; cuando: number }
const de = (s: Sesion | null) => ({ quien: s?.userId ?? '', nombre: s ? s.username || s.email.split('@')[0] : '', correo: s?.email ?? '' });
let estado: Estado = { ...de(globalThis.localStorage ? leeSesion() : null), va: 'quieta', cuando: 0 }; const { oye, avisa } = avisos();
export const oyeCuenta = oye, estadoCuenta = () => estado; const pon = (e: Partial<Estado>) => { estado = { ...estado, ...e }; avisa(); };

let va: Promise<void> | null = null, otra = false, llega = false;
/** Junta lo de aquí con lo de la cuenta. Si se pide mientras va una, al acabar va otra. */
export function sincroniza(): Promise<void> { if (va) { otra = true; return va; } return va = hazlo().finally(() => { va = null; if (otra) { otra = false; void sincroniza(); } }); }
async function hazlo() {
  const s0 = leeSesion(); if (s0?.userId !== (estado.quien || undefined)) pon(de(s0)); if (!s0) return; pon({ va: 'guardando' });
  const N = await nube(); if (!N) return pon({ va: 'sin_red' });
  try {
    let n = await N.cargar(JUEGO);
    for (let k = 0; k < 4; k++) {
      if (N.sesion()?.userId !== s0.userId) return pon({ ...de(N.sesion()), va: 'quieta' });
      const alla = n?.datos?.v === 1 ? n.datos : null; if (alla) { llega = true; try { await trae(alla, s0.userId); } finally { llega = false; } }
      const mio = await empacaTodo(alla), todo: Doc = { v: 1, panaderos: junta(mio.panaderos, alla?.panaderos ?? {}), mapas: junta(mio.mapas, alla?.mapas ?? {}), ajenos: junta((mio.ajenos ?? {}) as Guardado<Ajeno>, (alla?.ajenos ?? {}) as Guardado<Ajeno>) };
      if (alla && iguales(alla, todo) || !alla && !Object.keys(todo.panaderos).length && !Object.keys(todo.mapas).length) { yaJuntos(s0.userId, todo); break; }
      if (JSON.stringify(todo).length > TOPE) return pon({ va: 'llena' });
      const r = await N.guardar(JUEGO, todo, n?.revision ?? 0); if (!('choque' in r)) { yaJuntos(s0.userId, todo); break; } if (k === 3) throw new Error('choque'); n = r.choque;
    }
    pon({ va: 'lista', cuando: Date.now() });
  } catch { pon({ ...de(leeSesion()), va: leeSesion() ? 'sin_red' : 'quieta' }); }
}
/** La base puede devolver las llaves en otro orden. */
const orden = (x: unknown): unknown => Array.isArray(x) ? x.map(orden) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => [k, orden(v)])) : x;
const iguales = (a: unknown, b: unknown) => JSON.stringify(orden(a)) === JSON.stringify(orden(b));

export const hayGoogle = async () => !!await (await nube())?.google();
export async function entrarGoogle() { const N = await nube(); if (!N) return false; N.entrar(); return true; }
/** Con el usuario y la contraseña de Velcore Games. Regresa qué falló, o nada si entró. */
export async function entrarUsuario(usuario: string, clave: string): Promise<string | null> {
  const N = await nube(); if (!N) return 'No hay internet'; const u = usuario.trim();
  try { N.guardaSesion(N.deRespuesta(await N.pide('/functions/v1/vg-login', { username: u, password: clave }), u)); pon({ ...de(leeSesion()) }); void sincroniza(); return null; }
  catch (e) { const f = e as { codigo?: string; estado?: number }; return f.codigo === 'sin_internet' ? 'No hay internet. Intenta otra vez' : f.estado === 429 ? 'Demasiados intentos. Espera unos minutos' : f.estado && f.estado < 500 ? 'El usuario o la contraseña no coinciden' : 'No se pudo entrar. Intenta otra vez'; }
}
export async function salir() { await sincroniza().catch(() => {}); await (await nube())?.salir(); pon({ ...de(leeSesion()), va: 'quieta', cuando: 0 }); }
export async function invitaCuenta() { await (await nube())?.invita(JUEGO, { titulo: 'Guarda tus mapas', texto: 'Entra con Google y sigue tu partida en la computadora o en el celular.' }); }
/** Al abrir, al volver, cuando regresa el internet, y un ratito después de cada cambio. */
export function escuchaCuenta() {
  void sincroniza(); addEventListener('online', () => void sincroniza()); document.addEventListener('visibilitychange', () => { if (!document.hidden) void sincroniza(); });
  let r = 0; oyeCaja(() => { if (llega || !estado.quien || r) return; r = window.setTimeout(() => { r = 0; void sincroniza(); }, 25000); });
}
