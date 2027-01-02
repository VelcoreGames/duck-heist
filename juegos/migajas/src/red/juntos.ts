// Jugar en el mapa de un amigo. Quien abrió el mapa lleva el juego; los demás ven un espejo, mueven a su panadero en su
// aparato y mandan lo que quieren hacer. Cada panadero es de su dueño: al salir se lleva su mochila, como en Terraria.
import { completa } from '../motor/aspecto.ts';
import { MAR } from '../motor/carta.ts';
import { C, ISLAS, LISTA_EFECTOS, type Bolsa, type Efecto, type Encargo, type Isla, type Niveles } from '../motor/datos.ts';
import { guardaPanadero, Motor, nuevoMapa, r2 } from '../motor/motor.ts';
import { aTira, abreTierra, guardaTierra, ij, lejos, libre, techa, type TierraGuardada } from '../motor/mundo.ts';
import type { Aspecto, Clima, Criatura, Estado, Jugador, Mapa, Orden, Panadero, Pose, Suceso } from '../motor/tipos.ts';
import { choca } from '../motor/navega.ts';
import { revisaPanadero } from '../nube/junta.ts';
import type { Avisos, Papel, Via } from './cable.ts';
import { Enlace, type Paquete } from './enlace.ts';

/** Lo que se usa del cable. Las pruebas ponen uno de mentiras. */
export interface Linea { manda(id: string, p: Paquete): void; via(id: string): Via; readonly porServidor: number; readonly enCanal: boolean; cierra(callado?: boolean): void }
export type Tiende = (codigo: string, papel: Papel, yo: string, avisos: Avisos) => Linea;

const POSES: Pose[] = ['quieto', 'hacha', 'pico', 'mano', 'lanza', 'espada', 'pesca', 'come', 'puno'], CLIMAS: Clima[] = ['despejado', 'lluvia', 'tormenta'];
const ESTADOS: Estado[] = ['vaga', 'mira', 'sigue', 'trabaja', 'espera', 'busca', 'avisa', 'carga', 'aturde', 'huye', 'ronda', 'tira', 'pala', 'llama', 'vencido', 'hoyo'], TIPOS: Criatura['tipo'][] = ['jabali', 'chango', 'rancio'];
/** id, isla, x, y, hacia dónde, si anda, pose, hace cuánto, vida, caído, cama, [pesca]. */
type FGente = [string, number, number, number, number, number, number, number, number, number, number, number];
/** id, tipo, x, y, hacia dónde, si anda, estado, tiempo, vida, herido, furia, cansancio, vida completa. */
type FAnimal = [number, number, number, number, number, number, number, number, number, number, number, number, number];
/** quién, hasta cuándo, x, y, hacia dónde: la gente del pueblo que se detuvo a hablar con alguien. */
type FParado = [number, number, number, number, number];
/** Cómo va el mapa de quien lo abrió. `y`: vida, hambre, golpe reciente, espera, cama y [pesca]; `e`: los efectos que trae y cuánto les queda. */
interface FCasa { t: number; c: [number, number, number]; y: number[]; e: [number, number][]; j: FGente[]; a: FAnimal[]; b: [number, number, number][]; v: FParado[]; m: number }
/** Dónde anda el invitado. `m`: el último cambio de lugar que ya hizo. */
interface FVisita { x: number; y: number; d: number; a: number; m: number }
type Cuentas = Pick<Mapa, 'nombre' | 'pistas' | 'planos' | 'vencio' | 'barco' | 'hitos' | 'lazos' | 'vistas' | 'pisadas' | 'restos'>;
const cuentas = (m: Mapa): Cuentas => ({ nombre: m.nombre, pistas: m.pistas, planos: m.planos, vencio: m.vencio, barco: m.barco, hitos: m.hitos, lazos: m.lazos ?? {}, vistas: m.vistas ?? 0, pisadas: m.pisadas ?? 0, restos: m.restos ?? [] });
const CADA = { directa: 50, servidor: 170 };
/** Callado más que esto, su panadero se va del mapa hasta que se vuelva a oír. */
const CALLADO = 7000;

// ---- de quien abre el mapa
interface Visita { id: string; cable: string; enlace: Enlace<FVisita>; p: Panadero | null; islas: Set<Isla>; muda: number; hizo: number; dicho: string; cuentas: string; changos: string; proxima: number; dentro: boolean; pesca: number }
export class Anfitrion {
  visitas = new Map<string, Visita>(); cable: Linea; private m: Motor; private nombre: () => string; private cambio: () => void;
  constructor(m: Motor, codigo: string, tiende: Tiende, yo: string, nombre: () => string, cambio: () => void) {
    this.m = m; this.nombre = nombre; this.cambio = cambio;
    this.cable = tiende(codigo, 'abre', yo, {
      entra: (id, s) => { const ya = this.visitas.get(id); if (ya) this.aparta(ya); this.visitas.set(id, { id: '', cable: id, enlace: new Enlace(s), p: ya?.p ?? null, islas: new Set(), muda: 1, hizo: 0, dicho: '', cuentas: '', changos: '', proxima: 0, dentro: false, pesca: 0 }); },
      llega: (id, p) => this.llega(id, p), noEntra: () => {}, seFue: id => { const v = this.visitas.get(id); if (v) { this.aparta(v); this.visitas.delete(id); this.cambio(); } },
    });
  }
  get adentro() { return [...this.visitas.values()].filter(v => v.dentro).length; }
  private aparta(v: Visita) { const j = this.m.gente.get(v.id); if (!v.dentro || !j) return; v.p = guardaPanadero(j); this.m.pasa('se_fue', { c: j.nombre }); this.m.sale(v.id); v.dentro = false; this.cambio(); }
  private mete(v: Visita) {
    const p = v.p!; const j = this.m.entra(p, true); v.id = j.id; v.dentro = true; v.muda++; v.dicho = v.cuentas = v.changos = ''; v.islas.clear();
    v.enlace.pasa('mapa', { ...cuentas(this.m.mapa), id: this.m.mapa.id, semilla: this.m.mapa.semilla, gen: this.m.mapa.gen ?? 1, mar: aTira(this.m.niebla), t: r2(this.m.mapa.t), de: this.nombre() }, guardaPanadero(j)); this.muda(v, j); this.presenta(); this.m.pasa('llego', { c: j.nombre, j: j.id }); this.cambio();
  }
  /** Le manda la isla si no la conoce, y lo pone en su lugar. */
  private muda(v: Visita, j: Jugador) { if (j.isla !== 'mar' && !v.islas.has(j.isla)) { v.islas.add(j.isla); v.enlace.pasa('isla', j.isla, guardaTierra(this.m.tierra(j.isla))); } v.enlace.pasa('muda', ++v.muda, j.isla, r2(j.x), r2(j.y)); }
  /** Quién es quién: nombres, caras y equipo. */
  private presenta() { const g = [...this.m.gente.values()].map(j => [j.id, j.nombre, j.aspecto, j.niv]); for (const v of this.visitas.values()) if (v.dentro) v.enlace.pasa('gente', g); }

  private llega(id: string, p: Paquete) {
    const v = this.visitas.get(id); if (!v) return; const nuevos = v.enlace.llega(p); if (!nuevos) return;
    for (const [q, , ...d] of nuevos) try {
      if (q === 'yo') {
        // Si recargó la página, vale lo que ya llevaba aquí; si no, lo que trae.
        const trae = revisaPanadero(d[0]); if (!trae) continue; if (v.p?.id !== trae.id) v.p = trae; if (this.m.gente.has(v.p!.id)) { v.enlace.pasa('repetido'); continue; } this.mete(v);
      } else if (q === 'o' && v.dentro) { const no = this.m.ordena(v.id, d[1] as Orden); if (no) v.enlace.pasa('no', no); }
    } catch { /* una orden mal hecha no tira el mapa */ }
    if (!v.dentro) { if (v.p && v.id) this.mete(v); return; }
    const f = v.enlace.reciente, j = this.m.gente.get(v.id); if (!f || !j || f.m !== v.muda || j.caido || ![f.x, f.y, f.d].every(Number.isFinite)) return;
    if (lejos(f.x, f.y, j.x, j.y) < 6 && f.x > 0 && f.y > 0 && (j.isla === 'mar' ? f.x < MAR && f.y < MAR && !choca(this.m, f.x, f.y, .3) : f.x < 96 && f.y < 96 && libre(this.m.tierra(j.isla), ij(f.x, f.y)))) { j.x = f.x; j.y = f.y; } else if (lejos(f.x, f.y, j.x, j.y) > 1.5) this.muda(v, j);
    j.anda = !!f.a; if (j.duerme < 0 && (f.a || j.pose === 'quieto')) j.dir = f.d; if (f.a && j.pesca) { j.pesca = null; j.pose = 'quieto'; }
  }
  /** Lo que acaba de pasar, antes de que el dibujo lo vacíe. */
  reparte(l: Suceso[]) {
    if (!this.visitas.size) return;
    for (const s of l) {
      if (s.q === 'mudanza') { const v = [...this.visitas.values()].find(q => q.dentro && q.id === s.j), j = v && this.m.gente.get(v.id); if (v && j) this.muda(v, j); continue; }
      if (s.q === 'util' || s.q === 'aspecto') this.presenta();
      for (const v of this.visitas.values()) { const j = v.dentro && this.m.gente.get(v.id); if (j && (!s.isla || s.isla === j.isla || s.j === j.id)) v.enlace.pasa('s', { ...s, ...(s.x !== undefined && { x: r2(s.x), y: r2(s.y!) }) }); }
    }
  }
  late() {
    const t = performance.now(), m = this.m;
    for (const isla of ISLAS) { const u = m.mapa.islas[isla]; if (!u?.cambios.size) continue; const l = [...u.cambios].map(i => [i, u.cosa[i], u.piso[i], u.crece.get(i) ?? 0, u.cofres.get(i) ?? 0]); u.cambios.clear(); for (const v of this.visitas.values()) if (v.dentro && v.islas.has(isla)) v.enlace.pasa('c', isla, l); }
    for (const v of this.visitas.values()) {
      if (v.dentro && t - v.enlace.ultimo > CALLADO && v.enlace.ultimo > 0) { this.aparta(v); continue; }
      const via = this.cable.via(v.cable); if (t < v.proxima) continue; v.proxima = t + (via === 'directa' ? CADA.directa : CADA.servidor + 65 * Math.max(0, this.cable.porServidor - 1));
      const j = v.dentro ? m.gente.get(v.id) : undefined; if (!j) { this.cable.manda(v.cable, v.enlace.arma(null, via)); continue; }
      if (j.ex || j.ey) { v.enlace.pasa('empuja', r2(j.ex), r2(j.ey)); j.ex = j.ey = 0; }
      const d = JSON.stringify([j.bolsa, j.niv]); if (d !== v.dicho) { v.dicho = d; v.enlace.pasa('bolsa', j.bolsa, j.niv); } const k = JSON.stringify(cuentas(m.mapa)); if (k !== v.cuentas) { v.cuentas = k; v.enlace.pasa('cuentas', cuentas(m.mapa)); }
      const ch = m.animales.filter(a => a.tipo === 'chango' && a.isla === j.isla).map(a => [a.id, a.nombre ?? '', a.dueno ?? '', a.orden ?? '']), kc = JSON.stringify(ch); if (kc !== v.changos) { v.changos = kc; v.enlace.pasa('changos', ch); }
      this.cable.manda(v.cable, v.enlace.arma(this.foto(j, v), via));
    }
  }
  private foto(yo: Jugador, v: Visita): FCasa {
    const m = this.m, c = m.mapa.clima, cerca = (q: { isla: Isla; x: number; y: number }) => q.isla === yo.isla && Math.abs(q.x - yo.x) < 21 && Math.abs(q.y - yo.y) < 21;
    return { t: r2(m.mapa.t), c: [CLIMAS.indexOf(c.que), Math.round(c.hasta), CLIMAS.indexOf(c.sigue)], m: v.muda, y: [r2(yo.vida), r2(yo.hambre), yo.herido > 0 ? r2(yo.herido) : 0, yo.caido ? r2(yo.espera) : -1, yo.duerme].map(n => Math.round(n * 10) / 10).concat(yo.pesca ? [yo.pesca.i, r2(yo.pesca.falta)] : []), e: LISTA_EFECTOS.flatMap((k, n) => yo.efectos[k] ? [[n, Math.round(yo.efectos[k]! * 10) / 10] as [number, number]] : []),
      j: [...m.gente.values()].filter(j => j !== yo).map(j => [j.id, ISLAS.indexOf(j.isla), r2(j.x), r2(j.y), r2(j.dir), j.anda ? 1 : 0, POSES.indexOf(j.pose), r2(Math.min(9, j.poseT)), Math.ceil(j.vida), j.caido ? 1 : 0, j.duerme, j.pesca?.i ?? -1]),
      a: m.animales.filter(cerca).map(a => [a.id, TIPOS.indexOf(a.tipo), r2(a.x), r2(a.y), r2(a.dir), a.anda ? 1 : 0, ESTADOS.indexOf(a.est), r2(a.t), r2(a.vida), a.herido > .08 ? 1 : 0, a.furia ? 1 : 0, a.cansa > .45 ? 1 : 0, a.max]),
      b: m.tiros.filter(cerca).map(b => [b.id, r2(b.x), r2(b.y)]), v: [...m.parados].filter(([, q]) => q.hasta > m.mapa.t).map(([k, q]) => [m.aldea.quienes.indexOf(k), r2(q.hasta), r2(q.d.x), r2(q.d.y), r2(q.d.dir)]) };
  }
  /** Saca a alguien y no lo deja volver a entrar solo por seguir tocando. */
  cierra(callado = false) { for (const v of this.visitas.values()) if (v.dentro) { v.p = guardaPanadero(this.m.gente.get(v.id)!); this.m.sale(v.id); v.dentro = false; } this.cable.cierra(callado); this.visitas.clear(); }
}

// ---- de quien entra
export type Va = 'tocando' | 'bajando' | 'dentro' | 'perdido' | 'llena' | 'version' | 'repetido' | 'cerrado';
export class Invitado {
  va: Va = 'tocando'; motor: Motor | null = null; yo: Jugador | null = null; de = ''; cable: Linea; private enlace: Enlace<FCasa> | null = null; private p: Panadero; private cambio: (v: Va) => void; private muda = 0; private proxima = 0; private n = 0; private casa = ''; private quejas: string[] = []; private animales = new Map<number, Criatura>(); private nombres = new Map<number, [nombre: string, dueno: string, orden: Encargo | '']>(); private nace = performance.now(); private cuadro = 0;
  constructor(p: Panadero, codigo: string, tiende: Tiende, yo: string, cambio: (v: Va) => void) {
    this.p = p; this.cambio = cambio;
    this.cable = tiende(codigo, 'entra', yo, { entra: (id, s) => { this.casa = id; this.enlace = new Enlace(s); this.proxima = 0; this.enlace.pasa('yo', this.yo ? guardaPanadero(this.yo) : this.p); if (this.va !== 'dentro') this.pon('bajando'); }, llega: (_, q) => this.llega(q), noEntra: q => this.pon(q), seFue: () => this.pon('cerrado') });
  }
  private pon(v: Va) { if (this.va !== v) { this.va = v; this.cambio(v); } }
  manda(o: Orden) { if (o?.q === 'aspecto' && this.yo) this.yo.aspecto = completa(o.a); this.enlace?.pasa('o', ++this.n, o); }
  /** Lo que no se pudo, dicho por el otro aparato. */
  queja() { return this.quejas.shift() ?? null; }
  /** Milisegundos desde lo último que se oyó. */
  get callado() { return performance.now() - Math.max(this.nace, this.enlace?.ultimo ?? 0); }

  private llega(p: Paquete) {
    const e = this.enlace; if (!e) return; const nuevos = e.llega(p); if (!nuevos) return; if (this.va === 'perdido') this.pon('dentro');
    for (const [q, , ...d] of nuevos) this.evento(q, d); const f = e.reciente; if (f && this.yo && this.motor) this.mio(f);
  }
  private evento(q: string, d: unknown[]) {
    if (q === 'mapa') {
      const [c, p] = d as [Cuentas & { id: string; semilla: number; gen: number; mar: string; t: number; de: string }, Panadero], m = nuevoMapa(c.id, c.nombre, c.semilla); Object.assign(m, { gen: c.gen, mar: c.mar, vistas: c.vistas, pisadas: c.pisadas, restos: c.restos, pistas: c.pistas, planos: c.planos, vencio: c.vencio, barco: c.barco, hitos: c.hitos, lazos: c.lazos ?? {}, t: c.t }); this.de = c.de;
      this.motor = new Motor(m); this.motor.espejo = true; this.animales.clear(); this.p = p; this.yo = null; return;
    }
    const m = this.motor; if (q === 'repetido') return this.pon('repetido'); if (!m) return;
    if (q === 'isla') { m.mapa.islas[d[0] as Isla] = abreTierra(m.sitio(d[0] as Isla), d[1] as TierraGuardada, m.mapa.semilla); return; }
    if (q === 'muda') { const [n, isla, x, y] = d as [number, Isla, number, number]; if (!this.yo) { m.mapa.donde[this.p.id] = { isla, x, y }; this.yo = m.entra(this.p); } const j = this.yo; if (j.isla !== isla) { this.animales.clear(); m.animales = []; } if (isla === 'mar' && j.isla !== 'mar') { j.vx = j.vy = 0; j.desde = j.isla; } j.isla = isla; j.x = x; j.y = y; j.ex = j.ey = 0; this.muda = n; m.pasa('mudanza', { j: j.id }); this.pon('dentro'); return; }
    if (q === 'gente') { const ids = new Set<string>(); for (const [id, nombre, aspecto, niv] of d[0] as [string, string, Aspecto, Niveles][]) { ids.add(id); if (id === this.yo?.id) continue; const j = m.gente.get(id) ?? this.otro(m, id, nombre, aspecto); j.nombre = nombre; j.aspecto = aspecto; j.niv = niv; } for (const id of m.gente.keys()) if (!ids.has(id) && id !== this.yo?.id) m.gente.delete(id); return; }
    if (q === 'changos') { for (const [id, nombre, dueno, orden] of d[0] as [number, string, string, Encargo | ''][]) { this.nombres.set(id, [nombre, dueno, orden]); const c = this.animales.get(id); if (c) { c.nombre = nombre; if (dueno) c.dueno = dueno; else delete c.dueno; if (orden) c.orden = orden; else delete c.orden; } } return; }
    const j = this.yo; if (!j) return;
    if (q === 'bolsa') { j.bolsa = d[0] as Bolsa; j.niv = d[1] as Niveles; } else if (q === 'cuentas') Object.assign(m.mapa, d[0]); else if (q === 'no') this.quejas.push(String(d[0])); else if (q === 'empuja') { j.ex = d[0] as number; j.ey = d[1] as number; }
    else if (q === 'c') { const t = m.mapa.islas[d[0] as Isla]; if (!t) return; for (const [i, c, p, cr, co] of d[1] as [number, number, number, [number, number] | 0, Bolsa | 0][]) { t.cosa[i] = c; t.piso[i] = p; if (cr) t.crece.set(i, cr); else t.crece.delete(i); if (co) t.cofres.set(i, co); else t.cofres.delete(i); t.dano.delete(i); } techa(t); t.ver++; }
    else if (q === 's') { const s = d[0] as Suceso; if (s.q === 'toque') { const t = m.mapa.islas[s.isla!]; if (t) t.dano.set(s.i!, { vida: s.d!, hasta: m.mapa.t + 9 }); } if (s.q === 'gana') j.gano = true; if (s.q === 'se_fue') for (const [id, k] of m.gente) if (k.nombre === s.c && k !== j) m.gente.delete(id); m.sucesos.push(s); }
  }
  private otro(m: Motor, id: string, nombre: string, aspecto: Aspecto): Jugador { const j = { ...structuredClone(this.yo ?? m.entra(this.p)), id, nombre, aspecto, bolsa: {}, efectos: {}, lejos: true, x: -99, y: -99 }; m.gente.set(id, j); return j; }
  /** Lo que de mí lleva el otro aparato: vida, hambre y efectos. */
  private mio(f: FCasa) {
    const j = this.yo!, [v, h, he, esp, du, pi, pf] = f.y; j.vida = v; j.hambre = h; j.herido = he; j.caido = esp >= 0; j.espera = Math.max(0, esp); if (j.duerme !== du) { j.duerme = du; j.duermeT = 0; } j.efectos = Object.fromEntries(f.e.flatMap(([k, q]) => LISTA_EFECTOS[k] ? [[LISTA_EFECTOS[k], q]] : [])) as Partial<Record<Efecto, number>>;
    const pa = this.motor!.parados; pa.clear(); for (const [k, hasta, x, y, dir] of f.v ?? []) { const q = this.motor!.aldea.quienes[k]; if (q) pa.set(q, { hasta, d: { v: q, x, y, dir, anda: false, duerme: false, cama: -1 } }); }
    j.pesca = pi !== undefined ? { i: pi, falta: pf } : null; if (j.pesca) j.pose = 'pesca'; else if (j.pose === 'pesca' && j.poseT > .6) j.pose = 'quieto'; const c = this.motor!.mapa.clima; c.que = CLIMAS[f.c[0]] ?? 'despejado'; c.hasta = f.c[1]; c.sigue = CLIMAS[f.c[2]] ?? 'despejado';
  }
  /** Un cuadro: pone a los demás entre las dos últimas fotos y manda dónde ando. */
  late(dt: number) {
    const t = performance.now(), e = this.enlace, m = this.motor, j = this.yo;
    if (this.va === 'dentro' && this.callado > 5000) this.pon('perdido');
    if (e && m && j) {
      const q = e.par(e.hora()); if (q?.a.f) {
        const { a, b, k } = q, B = b.f ?? a.f, mez = (x: number, y: number) => Math.abs(x - y) > 4 ? y : x + (y - x) * k; m.mapa.t = mez(a.f.t, B.t);
        const antesJ = new Map(a.f.j.map(g => [g[0], g])); for (const g of B.j) { const o = m.gente.get(g[0]); if (!o) continue; const p = antesJ.get(g[0]) ?? g; o.isla = ISLAS[g[1]] ?? o.isla; o.x = mez(p[2], g[2]); o.y = mez(p[3], g[3]); o.dir = g[4]; o.anda = !!g[5]; const po = POSES[g[6]] ?? 'quieto'; if (po !== o.pose || g[7] < o.poseT - .2) o.poseT = g[7]; else o.poseT += dt; o.pose = po; o.vida = g[8]; o.caido = !!g[9]; o.duerme = g[10]; o.pesca = g[11] >= 0 ? { i: g[11], falta: 1 } : null; }
        const antes = new Map(a.f.a.map(g => [g[0], g])), hay = new Set<number>(); for (const g of B.a) {
          hay.add(g[0]); const p = antes.get(g[0]) ?? g; let c = this.animales.get(g[0]); if (!c) { const n = this.nombres.get(g[0]); c = { id: g[0], tipo: TIPOS[g[1]] ?? 'jabali', isla: j.isla, x: g[2], y: g[3], dir: g[4], vida: g[8], max: g[12], est: 'vaga', t: 0, anda: false, herido: 0, ex: 0, ey: 0, cansa: 0, ...(n && { nombre: n[0], ...(n[1] && { dueno: n[1] }), ...(n[2] && { orden: n[2] }) }) }; this.animales.set(g[0], c); }
          c.isla = j.isla; c.x = mez(p[2], g[2]); c.y = mez(p[3], g[3]); c.dir = g[4]; c.anda = !!g[5]; c.est = ESTADOS[g[6]] ?? 'vaga'; c.t = g[7]; c.vida = g[8]; c.max = g[12]; c.herido = g[9] ? .18 : 0; c.furia = !!g[10]; c.cansa = g[11] ? .6 : 0;
        }
        for (const id of this.animales.keys()) if (!hay.has(id)) this.animales.delete(id); m.animales = [...this.animales.values()]; const at = new Map(a.f.b.map(g => [g[0], g])); m.tiros = B.b.map(g => { const p = at.get(g[0]) ?? g; return { id: g[0], isla: j.isla, x: mez(p[1], g[1]), y: mez(p[2], g[2]), vx: 0, vy: 0, t: 1, golpe: 0 }; });
      }
      if (j.isla === 'mar') { j.techado = j.alFuego = false; if (++this.cuadro % 12 === 0) m.despeja(j.x, j.y); for (const g of m.gente.values()) if (g !== j && g.isla === 'mar' && this.cuadro % 30 === 0) m.despeja(g.x, g.y); } else { j.techado = m.tierra(j.isla).techo[ij(j.x, j.y)] === 1; j.alFuego = m.cercaDe(m.tierra(j.isla), j.x, j.y, C.fogata, 2.6); } if (j.duerme >= 0) j.duermeT += dt;
    }
    if (e && t >= this.proxima) { const via = this.cable.via(this.casa); this.proxima = t + (via === 'directa' ? CADA.directa : CADA.servidor); this.cable.manda(this.casa, e.arma(j ? { x: r2(j.x), y: r2(j.y), d: r2(j.dir), a: j.anda ? 1 : 0, m: this.muda } : null, via)); }
  }
  /** El panadero como va, para guardarlo en este aparato. */
  saca(): Panadero | null { return this.yo ? guardaPanadero(this.yo) : null; }
  cierra(callado = false) { this.cable.cierra(callado); }
}
