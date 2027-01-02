// Las marcas de tus amigos: cuándo se pregunta, qué falta mandar de lo tuyo y quién te pasó desde la última vez que viste la tabla.
// Se pregunta solo con la pantalla a la vista: cada 20 segundos en el Diario, cada minuto en el inicio y en Con amigos, y al terminar
// un intento. A media partida no se pregunta nada. Las reglas viven en la base (supabase/migrations/20270105_marcas.sql).
import { useSyncExternalStore } from 'react';
import { amigos, aTiempo, ropa } from '../amigos/amigos';
import { CloudAuthError, getCachedSession, llamaCuenta } from '../cloud/cloudClient';
import { dailyKey, refreshDailyRuntime } from '../game/dailyChallenge';
import { GameState } from '../game/constants';
import type { GameEngine, RunStats } from '../game/types';
import { DIFICULTAD_DE } from '../menus/textos';
import { miDia, misRecords, tabla, type Fila, type Sabido } from './tabla';

export interface Marcas extends Sabido {
  /** `no-hay`: la base todavía no tiene las funciones. `sin-senal` y `cargando` conservan lo último que se supo. */
  estado: 'sin-cuenta' | 'cargando' | 'lista' | 'no-hay' | 'sin-senal';
  /** A quién acabas de pasar en Sin fin. Se quita solo. */
  pasaste: { quienes: string[]; dice: string } | null;
}
interface Respuesta { ok: boolean; code?: string; dia?: string; ayer?: string | null; gente?: Fila[] }
interface Visto { dia: string; /** Tenías puntos cuando la viste. */ tenia: boolean; arriba: string[]; sabe: string[] }
/** Lo que se guarda en este aparato, de quien tiene la sesión: qué días faltan por mandar, los récords que ya mandó, lo último que supo y lo que ya vio. */
interface Caja { u: string; dias: Record<string, { puntos: number; piso: number; ya: boolean }>; records: string; sabido: Sabido | null; visto: Visto | null }

const VACIA: Marcas = { estado: 'sin-cuenta', dia: '', ayer: '', gente: [], pasaste: null };
/** Fuera de `duckheist_`: no sube a la nube, no cuenta como avance y no se mezcla con otra cuenta. */
export const CAJON = 'dh_marcas';
const CADA: Record<string, number> = { diario: 20, guarida: 60, amigos: 60 };
const nueva = (u: string): Caja => ({ u, dias: {}, records: '', sabido: null, visto: null });
function leeCaja(u: string): Caja {
  try { const g = JSON.parse(localStorage.getItem(CAJON) ?? 'null') as Caja | null; return g && g.u === u && g.dias && typeof g.dias === 'object' ? { ...nueva(u), ...g } : nueva(u); } catch { return nueva(u); }
}

/** Qué pantalla de menú se ve y si estás fuera de la partida. */
export interface Donde { pantalla(): string | null; casa(): boolean }

class Tablero {
  private m = VACIA; private oyentes = new Set<() => void>(); private e: GameEngine | null = null; private donde: Donde = { pantalla: () => null, casa: () => false };
  private caja = nueva(''); private reloj = 0; private quita = 0; private turno = 0; private ocupado = false; private espera = 0; private esperaManda = 0; private fallas = 0; private ultima = -1e9;
  private estaba = ''; private conQuien: unknown = null; private corrida: RunStats | null = null; private ronda = 0;

  get marcas() { return this.m; }
  suscribe = (f: () => void) => { this.oyentes.add(f); return () => { this.oyentes.delete(f); }; };
  private pon(m: Partial<Marcas>) { this.m = { ...this.m, ...m }; this.oyentes.forEach(f => f()); }
  /** Para revisar las pantallas sin cuenta ni servidor. `visto`: cómo estaba la tabla la última vez que la viste. */
  finge(m: Partial<Marcas> | null, visto: Visto | null = null) { this.caja = { ...nueva(''), visto }; this.corrida = null; this.m = VACIA; this.pon(m ?? {}); }

  prende(e: GameEngine, donde: Donde): () => void {
    const u = getCachedSession()?.username ?? ''; this.e = e; this.donde = donde; this.caja = leeCaja(u); this.estaba = ''; this.conQuien = this.records = null; this.espera = this.esperaManda = this.fallas = 0; this.ultima = -1e9; this.ocupado = false;
    this.pon({ ...VACIA, ...(this.caja.sabido ?? {}), estado: 'cargando' });
    const alVer = () => { if (document.hidden) return; this.espera = Math.min(this.espera, performance.now()); this.fresca(); };
    document.addEventListener('visibilitychange', alVer); window.addEventListener('online', alVer); this.reloj = window.setInterval(() => this.pulso(), 1000); this.pulso();
    return () => {
      document.removeEventListener('visibilitychange', alVer); window.removeEventListener('online', alVer);
      if (this.e !== e || this.donde !== donde) return; clearInterval(this.reloj); clearTimeout(this.quita); this.turno++; this.e = null; this.caja = nueva(''); this.pon(VACIA);
    };
  }
  /** Una vez por segundo: qué cambió en el juego y si ya toca mandar o preguntar. */
  private pulso() {
    const e = this.e; if (!e) return; this.cuentaRonda(e); if (document.hidden) return;
    const p = this.donde.pantalla(), casa = this.donde.casa(), va = `${casa}${e.state}`, hoy = dailyKey();
    // Dejaste abierto el Diario y ya es otro día: la pantalla cambia al banco que sigue.
    if (e.state === GameState.DAILY_BRIEF && e.daily.key !== hoy) { refreshDailyRuntime(e); this.pon({}); }
    if (casa && va !== this.estaba) this.apunta(e); this.estaba = va;
    if (!casa || this.ocupado || performance.now() < this.espera) return;
    if (this.falta()) { void this.manda(); return; }
    // Alguien entró a tu lista o salió de ella.
    const lista = amigos.lista.amigos, cambio = lista !== this.conQuien && amigos.lista.estado === 'lista' && this.m.estado === 'lista' && lista.length !== this.m.gente.length - 1; this.conQuien = lista;
    const cada = CADA[p ?? '']; if (cada && (cambio || this.m.dia !== hoy || performance.now() - this.ultima > cada * 1000)) void this.pregunta();
  }
  /** Al abrir una pantalla que las enseña: manda lo que falte o pregunta, si lo último ya tiene unos segundos. */
  fresca() {
    const e = this.e; if (!e || this.m.estado === 'no-hay') return; if (this.donde.casa()) this.apunta(e);
    if (this.ocupado || performance.now() < this.espera) return; if (this.falta()) void this.manda(); else if (performance.now() - this.ultima > 3000) void this.pregunta();
  }

  private guarda() { if (this.caja.u) try { localStorage.setItem(CAJON, JSON.stringify(this.caja)); } catch { /* sin almacenamiento */ } }
  /** Anota lo mejor de tu día. Se queda anotado aunque cambie el día, hasta que la base conteste. */
  private apunta(e: GameEngine) {
    const key = e.dailyProfile.current.key, d = miDia(e, key), g = this.caja.dias[key];
    if (d && (!g || d.puntos > g.puntos || d.piso > g.piso)) {
      this.caja.dias[key] = { puntos: Math.max(d.puntos, g?.puntos ?? 0), piso: Math.max(d.piso, g?.piso ?? 0), ya: false };
      for (const k of Object.keys(this.caja.dias).sort().slice(0, -3)) delete this.caja.dias[k]; this.guarda();
    }
    this.records = misRecords(e);
  }
  private records: ReturnType<typeof misRecords> | null = null;
  private falta(): { dia: string | null } | null {
    if (this.m.estado === 'no-hay' || performance.now() < this.esperaManda) return null; const dia = Object.keys(this.caja.dias).sort().find(k => !this.caja.dias[k].ya); if (dia) return { dia };
    const r = JSON.stringify(this.records); return this.records && r !== this.caja.records && r !== NADA ? { dia: null } : null;
  }
  private async manda() {
    const f = this.falta(); if (!f) return; const d = f.dia ? this.caja.dias[f.dia] : null, que = JSON.stringify(this.records ?? {});
    const r = await this.llama('poner', { p_dia: f.dia, p_puntos: d?.puntos ?? null, p_piso: d?.piso ?? null, p_records: this.records ?? {} }); if (!r) return;
    if (r.code === 'muchas') { this.esperaManda = performance.now() + 6e5; return; }
    // Un día que la base ya no acepta no se vuelve a mandar.
    if (d && this.caja.dias[f.dia!] === d) d.ya = true; if (r.ok) this.caja.records = que; else if (!d) this.caja.records = que; this.guarda(); if (r.ok) this.recibe(r);
  }
  private async pregunta() {
    const r = await this.llama('ver', { p_dia: dailyKey() }); if (!r) return; if (r.ok) { this.ultima = performance.now(); this.recibe(r); return; }
    // El reloj de este aparato está en otra fecha: queda solo tu renglón.
    this.espera = performance.now() + 6e5; this.pon({ ...VACIA, estado: 'no-hay' });
  }
  /** Una llamada a la vez. Nulo si no hubo respuesta que sirva; lo que pasó queda en `estado`. */
  private async llama(que: string, args: Record<string, unknown>): Promise<Respuesta | null> {
    const n = ++this.turno; this.ocupado = true;
    try {
      const r = await aTiempo(llamaCuenta<Respuesta>('vg_marcas_' + que, args)); if (n !== this.turno) return null; this.fallas = 0;
      if (r && r.code !== 'invalid_session' && r.code !== 'sin_usuario') return r;
      this.espera = performance.now() + 6e4; this.pon({ ...VACIA }); return null;
    } catch (x) {
      if (n !== this.turno) return null;
      if (x instanceof CloudAuthError && x.status === 404) { this.espera = Infinity; this.pon({ ...VACIA, estado: 'no-hay' }); return null; }
      this.espera = performance.now() + Math.min(60, 12 * ++this.fallas) * 1000; this.pon({ estado: 'sin-senal' }); return null;
    } finally { if (n === this.turno) this.ocupado = false; }
  }
  private recibe(r: Respuesta) {
    // Al mandar lo de ayer contesta la tabla de ayer, que ya no se enseña.
    if (!r.gente || r.dia !== dailyKey()) return; const s: Sabido = { dia: r.dia, ayer: r.ayer ?? '', gente: r.gente.map(ropa) };
    this.ultima = performance.now(); this.caja.sabido = s; this.guarda(); this.pon({ ...s, estado: 'lista' });
    const v = this.caja.visto; if (!v || v.dia !== s.dia || !v.tenia) this.vi();
  }

  /** Ya viste la tabla así como está: lo que cambie de aquí en adelante es nuevo. */
  vi(e = this.e) {
    const hoy = dailyKey(); if (!e || this.m.dia !== hoy) return; const t = tabla(e, this.m, hoy), v: Visto = { dia: hoy, tenia: t.lugar > 0, arriba: t.filas.slice(0, t.lugar ? t.lugar - 1 : undefined).map(q => q.u), sabe: this.m.gente.map(q => q.u) };
    if (JSON.stringify(v) === JSON.stringify(this.caja.visto)) return; this.caja.visto = v; this.guarda(); this.pon({});
  }
  /** Quién estaba debajo de ti la última vez que la viste y ya no. Alguien recién agregado que ya iba arriba no te pasó. */
  pasaron(e: GameEngine): string[] {
    const v = this.caja.visto, hoy = dailyKey(); if (!v?.tenia || v.dia !== hoy || this.m.dia !== hoy) return []; const t = tabla(e, this.m, hoy);
    return t.lugar ? t.filas.slice(0, t.lugar - 1).map(q => q.u).filter(u => v.sabe.includes(u) && !v.arriba.includes(u)) : [];
  }

  /** Sin fin: la ronda de un amigo que acabas de dejar atrás. A quien ya ibas arriba al empezar no se le menciona. */
  cuentaRonda(e: GameEngine) {
    if (e.gameMode !== 'endless' || e.endless.jefes || e.juntos || e.state !== GameState.PLAYING) return; const r = Math.max(1, e.endless.round), antes = this.ronda;
    if (this.corrida !== e.run) { this.corrida = e.run; this.ronda = r; return; } if (r <= antes) return; this.ronda = r;
    const quienes = this.m.gente.filter(q => { const s = q.sinfin?.[e.difficulty] ?? 0; return !q.yo && s >= antes && s < r; }); if (!quienes.length) return;
    clearTimeout(this.quita); this.pon({ pasaste: { quienes: quienes.map(q => q.u), dice: quienes.length > 1 ? `Ya vas en la ronda ${r}.` : `Su récord en ${DIFICULTAD_DE[e.difficulty]} es la ronda ${quienes[0].sinfin![e.difficulty]}.` } });
    this.quita = window.setTimeout(() => this.pon({ pasaste: null }), 6000);
  }
}
const NADA = JSON.stringify({ sinfin: {}, banco: {}, tren: {}, sebusca: 0 });
export const marcas = new Tablero();
export const useMarcas = () => useSyncExternalStore(marcas.suscribe, () => marcas.marcas);
