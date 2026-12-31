// Tus amigos: quién está, quién te quiere agregar y quién te invita a su sala. Una sola llamada cada pocos segundos dice
// que estás aquí y trae todo; con la ventana escondida o sin cuenta no se pregunta nada. Las reglas viven en la base
// (supabase/migrations/20261231_amigos.sql).
import { useSyncExternalStore } from 'react';
import { BANDA } from '../banda/banda';
import { CloudAuthError, getCachedSession, llamaCuenta } from '../cloud/cloudClient';
import { SKINS } from '../game/data';

export type Donde = 'guarida' | 'atraco' | 'sinfin' | 'diario' | 'juntos';
/** `invite`: qué pasó con la invitación que le mandaste. `viene` es que la aceptó y va en camino. */
export interface Amigo { u: string; aspecto: string; haciendo: Donde | ''; invite: 'mandada' | 'no' | 'viene' | null }
export interface Persona { u: string; aspecto: string }
export interface Invitacion extends Persona { codigo: string }
export interface Lista {
  /** `no-hay`: la base todavía no tiene las funciones de amigos. `sin-senal` conserva lo último que se supo. */
  estado: 'sin-cuenta' | 'cargando' | 'lista' | 'no-hay' | 'sin-senal';
  yo: string; amigos: Amigo[]; piden: Persona[]; pedi: string[]; invitan: Invitacion[];
  /** Quien te acaba de invitar mientras juegas. Se quita solo. */
  letrero: string;
}
/** Dónde andas, cómo te ves y cada cuántos segundos hay que preguntar. */
export interface Vivo { haciendo: Donde; aspecto: string; cada: number }
export interface Oye { invita?(i: Invitacion): void; /** Le avisaste y dijo que ahora no. */ no?(u: string): void; pide?(u: string): void; amigos?(u: string): void }
interface Respuesta { ok: boolean; code?: string; codigo?: string; amigos?: Amigo[]; piden?: Persona[]; pedi?: string[]; invitan?: Invitacion[] }

const VACIA: Lista = { estado: 'sin-cuenta', yo: '', amigos: [], piden: [], pedi: [], invitan: [], letrero: '' };
const ESPERA = 12000, VIENE = 40000, DURA = 570000;
const ASPECTOS = new Set([...SKINS, ...BANDA].map(q => q.id));
/** Quien trae un aspecto que esta versión no conoce sale con el de siempre. */
export const ropa = <T extends Persona>(q: T): T => ASPECTOS.has(q.aspecto) ? q : { ...q, aspecto: 'robber' };
/** Un nombre de usuario como los de las cuentas, o vacío. */
export const limpiaUsuario = (t: unknown) => typeof t === 'string' && /^@?[A-Za-z0-9_]{3,20}$/.test(t.trim()) ? t.trim().replace('@', '') : '';
export const mismo = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

class Amigos {
  private l = VACIA; private oyentes = new Set<() => void>(); private reloj = 0; private quita = 0;
  private vivo: (() => Vivo) | null = null; private oye: Oye = {}; private turno = 0; private fallas = 0; private ultima = -1e9;
  private mandadas = new Map<string, number>(); private vienen = new Map<string, number>(); private salas = new Set<string>(); private fija = false;

  get lista() { return this.l; }
  suscribe = (f: () => void) => { this.oyentes.add(f); return () => { this.oyentes.delete(f); }; };
  private pon(l: Partial<Lista>) { this.l = { ...this.l, ...l }; this.oyentes.forEach(f => f()); }
  /** Para revisar las pantallas sin cuenta ni servidor. */
  finge(l: Partial<Lista> | null) { this.fija = !!l; this.l = VACIA; this.pon(l ?? {}); }

  /** Empieza a preguntar. Regresa cómo apagarlo. */
  prende(vivo: () => Vivo, oye: Oye): () => void {
    this.vivo = vivo; this.oye = oye; this.fallas = 0; this.ultima = -1e9;
    this.pon({ ...VACIA, estado: 'cargando', yo: getCachedSession()?.username ?? '' });
    const alVer = () => { if (!document.hidden) this.fresca(); };
    document.addEventListener('visibilitychange', alVer); window.addEventListener('online', alVer); void this.pregunta();
    return () => {
      document.removeEventListener('visibilitychange', alVer); window.removeEventListener('online', alVer); clearTimeout(this.reloj); clearTimeout(this.quita);
      if (this.vivo === vivo) { this.vivo = null; this.oye = {}; this.turno++; this.pon(VACIA); }
    };
  }
  /** Pregunta ahora, si lo último que se supo ya tiene unos segundos. */
  fresca() { if (this.vivo && this.l.estado !== 'no-hay' && performance.now() - this.ultima > 2500) void this.pregunta(); }

  private async pregunta(): Promise<void> {
    clearTimeout(this.reloj); const vivo = this.vivo; if (!vivo || document.hidden) return;
    const n = ++this.turno, { haciendo, aspecto } = vivo(); this.ultima = performance.now(); let sigue = 0;
    try {
      const r = await llama('ver', { p_haciendo: haciendo, p_aspecto: aspecto }); if (n !== this.turno) return;
      this.fallas = 0; if (r?.ok) { this.recibe(r); sigue = vivo().cada; } else this.pon({ ...VACIA });
    } catch (e) {
      if (n !== this.turno) return;
      if (e instanceof CloudAuthError && e.status === 404) { this.pon({ ...VACIA, estado: 'no-hay' }); return; }
      this.pon({ estado: 'sin-senal' }); sigue = Math.min(60, 12 * ++this.fallas);
    }
    if (sigue) this.reloj = window.setTimeout(() => void this.pregunta(), sigue * 1000);
  }
  private recibe(r: Respuesta) {
    const antes = this.l, ahora = performance.now(), primera = antes.estado === 'cargando';
    const amigos = (r.amigos ?? []).map(q => {
      const era = this.mandadas.get(q.u);
      if (q.invite === 'mandada') { if (!era) this.mandadas.set(q.u, ahora); this.vienen.delete(q.u); }
      else if (era) { this.mandadas.delete(q.u); if (!q.invite && ahora - era < DURA) this.vienen.set(q.u, ahora + VIENE); }
      return ropa(!q.invite && (this.vienen.get(q.u) ?? 0) > ahora ? { ...q, invite: 'viene' as const } : q);
    });
    const piden = (r.piden ?? []).map(ropa), invitan = (r.invitan ?? []).map(ropa), pedi = r.pedi ?? [];
    this.pon({ estado: 'lista', amigos, piden, pedi, invitan });
    if (primera) return;
    for (const i of invitan) if (!antes.invitan.some(q => q.u === i.u && q.codigo === i.codigo)) this.oye.invita?.(i);
    for (const q of piden) if (!antes.piden.some(x => x.u === q.u)) this.oye.pide?.(q.u);
    for (const q of amigos) { if (antes.pedi.includes(q.u)) this.oye.amigos?.(q.u); if (q.invite === 'no' && antes.amigos.some(x => x.u === q.u && x.invite !== 'no')) this.oye.no?.(q.u); }
  }

  /** Hace algo en la base y vuelve a preguntar. Regresa lo que contestó; sin conexión, `error`. */
  private async haz(que: string, args: Record<string, unknown>): Promise<Respuesta> {
    if (this.fija) return { ok: true, code: 'ok' };
    try { const r = await llama(que, args) ?? { ok: false, code: 'invalid_session' }; await this.pregunta(); return r; } catch { return { ok: false, code: 'error' }; }
  }
  pedir(u: string) { return this.haz('pedir', { p_usuario: u }); }
  contestar(u: string, si: boolean) { return this.haz('contestar', { p_usuario: u, p_si: si }); }
  quitar(u: string) { return this.haz('quitar', { p_usuario: u }); }
  invitar(u: string, codigo: string) { this.salas.add(codigo); return this.haz('invitar', { p_usuario: u, p_codigo: codigo }); }
  invitacion(u: string, si: boolean) { return this.haz('invitacion', { p_usuario: u, p_si: si }); }
  /** Te fuiste de la sala: quien la tenía pendiente ya no la ve. */
  cerrar(codigo: string) { this.mandadas.clear(); this.vienen.clear(); if (this.salas.delete(codigo)) void this.haz('cerrar', { p_codigo: codigo }); }
  avisa(u: string) { clearTimeout(this.quita); this.pon({ letrero: u }); this.quita = window.setTimeout(() => this.pon({ letrero: '' }), 6000); }
}
function llama(que: string, args: Record<string, unknown>): Promise<Respuesta | null> {
  return aTiempo(llamaCuenta<Respuesta>('vg_amigos_' + que, args));
}
/** Lo que tarda de más cuenta como que no hay señal. */
export const aTiempo = <T>(p: Promise<T>): Promise<T> => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('tarda')), ESPERA))]);
export const amigos = new Amigos();
export const useAmigos = () => useSyncExternalStore(amigos.suscribe, () => amigos.lista);

/** Lo que dice cada respuesta de la base. */
export function dice(code: string | undefined, u: string): string {
  switch (code) {
    case 'mandada': return `Listo. Falta que ${u} te acepte.`;
    case 'amigos': case 'ya': return `Tú y ${u} ya son amigos.`;
    case 'tu': return 'Ese es tu propio usuario.';
    case 'no_existe': return `Nadie se llama ${u}. Revisa cómo se escribe.`;
    case 'muchas': return 'Mandaste muchas seguidas. Espera un rato.';
    case 'pendientes': return 'Tienes 30 solicitudes sin contestar. Retira alguna para mandar otra.';
    case 'lleno': return 'Ya tienes 100 amigos. Quita a alguien para agregar a otra persona.';
    case 'lleno_otro': return `${u} ya no tiene lugar en su lista.`;
    case 'no_hay': return 'Esa solicitud ya no está.';
    case 'no_amigos': return `${u} ya no está en tu lista.`;
    case 'vencida': return `Esa invitación ya no sirve. Pídele otra a ${u}.`;
    case 'invalid_session': return 'Tu sesión venció. Entra otra vez a tu cuenta.';
    default: return 'No se pudo. Revisa tu conexión y prueba otra vez.';
  }
}
export const andaEn = (h: Donde | '') => ({ guarida: 'En la guarida', atraco: 'En un atraco', sinfin: 'En Sin fin', diario: 'En el desafío diario', juntos: 'Jugando con amigos', '': 'Sin conexión' })[h] ?? 'En la guarida';

// ---- tu enlace para que te agreguen: /duck-heist?amigo=TuNombre
const ENLACE = 'dh_amigo', VALE = 7 * 864e5;
export const enlaceMio = (yo: string) => `${location.origin}/duck-heist?amigo=${yo}`;
export function guardaEnlace(u: string) { try { if (u) localStorage.setItem(ENLACE, JSON.stringify({ u, t: Date.now() })); else localStorage.removeItem(ENLACE); } catch { /* opcional */ } }
let recienLlega = false;
/** Lo llama RouteApp cuando la dirección trae ?amigo=, o ?amigos al salir de una sala. */
export function abreEnlace(t: string | null) { const u = limpiaUsuario(t); if (u) guardaEnlace(u); recienLlega = true; }
/** Verdadero una sola vez: la primera pantalla después de abrir un enlace o de salir de una sala. */
export function llegoEnlace() { const si = recienLlega; recienLlega = false; return si; }
/** De quién es el enlace que abriste. Espera unos días por si primero tienes que crear tu cuenta. */
export function delEnlace(): string {
  try { const g = JSON.parse(localStorage.getItem(ENLACE) ?? 'null') as { u?: unknown; t?: number } | null; return g && Date.now() - Number(g.t) < VALE ? limpiaUsuario(g.u) : ''; } catch { return ''; }
}
