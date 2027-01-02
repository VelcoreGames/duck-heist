// Alguien que juega solo: camina, junta, hornea, duerme, viaja y pelea usando las mismas órdenes que una persona.
// Sirve para saber que la historia completa se puede terminar y cuánto tarda.
import { bocado } from '../src/motor/acciones.ts';
import { BITACORA, C, esAgua, N, NATURAL, PIEZA, RECETAS, S, UTIL, type Bolsa, type Cosa, type Isla, type Pieza, type Receta, type Util } from '../src/motor/datos.ts';
import { camina, ij, lejos, libre, OCHO, px, py, VECINOS } from '../src/motor/mundo.ts';
import type { Motor } from '../src/motor/motor.ts';
import { costaCerca, timon } from '../src/motor/navega.ts';
import type { Jugador, Orden } from '../src/motor/tipos.ts';

export type Paso = { mx: number; my: number };
const QUIETO: Paso = { mx: 0, my: 0 };
export class Piloto {
  diario: string[] = []; muertes = 0; m: Motor; j: Jugador; private g: Generator<Paso>; listo = false; /** Lo que va haciendo. */ tarea = '';
  constructor(m: Motor, j: Jugador) { this.m = m; this.j = j; this.g = this.historia(); }
  /** Lo que haría con el joystick en este paso. */
  paso(): Paso { if (this.listo) return QUIETO; if (this.j.caido) return QUIETO; const r = this.g.next(); if (r.done) { this.listo = true; return QUIETO; } return r.value; }
  private get t() { return this.m.tierra(this.j.isla); }
  private ya(s: string) { this.diario.push(`${Math.round(this.m.mapa.t)}s día ${this.m.dia} · vida ${Math.round(this.j.vida)} hambre ${Math.round(this.j.hambre)} · ${s}`); }
  manda(o: Orden) { const r = this.m.ordena(this.j.id, o); return r; }
  tiene(b: Bolsa) { return Object.entries(b).every(([c, n]) => (this.j.bolsa[c as Cosa] ?? 0) >= n); }

  /** Un instante: se defiende, come y cuida que no lo agarre la noche afuera. */
  private *tic(p: Paso = QUIETO): Generator<Paso> {
    const j = this.j; if (j.caido) { this.muertes++; while (j.caido) yield QUIETO; }
    if (j.hambre < 55 && j.cansa <= 0) { const c = bocado(j); if (c) this.manda({ q: 'come', c }); }
    const alc = j.niv.espada ? 1.9 : j.niv.lanza ? 2.3 : 1.3; let malo = null as null | { x: number; y: number; est: string }, d = 5;
    for (const a of this.m.animales) if (a.isla === j.isla && a.tipo !== 'chango' && a.est !== 'espera' && a.est !== 'vencido' && a.est !== 'hoyo' && a.est !== 'huye') { const r = lejos(a.x, a.y, j.x, j.y); if (r < d) { d = r; malo = a; } }
    if (malo) {
      const g = Math.atan2(malo.y - j.y, malo.x - j.x); if (d < alc && j.cansa <= 0) this.manda({ q: 'ataca', d: g });
      // De una embestida se quita de lado, como lo haría cualquiera.
      if (malo.est === 'avisa' || malo.est === 'carga') { yield { mx: Math.cos(g + 1.5), my: Math.sin(g + 1.5) }; return; } if (malo.est === 'pala') { yield { mx: -Math.cos(g), my: -Math.sin(g) }; return; }
      if (d < 3.5) { yield d > alc - .3 ? { mx: Math.cos(g), my: Math.sin(g) } : QUIETO; return; }
    }
    yield p;
  }
  *espera(s: number): Generator<Paso> { for (let k = 0; k < s * 60; k++) yield* this.tic(); }
  /** Camina hasta estar junto a una casilla (o encima, si se puede). */
  *ve(i: number, cerca = 1.5): Generator<Paso, boolean> {
    const isla = this.j.isla; let d: Int16Array | null = null, ver = -1;
    for (let k = 0; k < 60 * 70; k++) {
      const j = this.j, t = this.t; if (j.isla !== isla) return false; if (lejos(j.x, j.y, px(i), py(i)) <= cerca) return true;
      if (!d || ver !== t.ver && k % 30 === 0) { d = camina(t, i, q => libre(t, q)); ver = t.ver; }
      const a = ij(j.x, j.y), x = a % N, y = Math.floor(a / N); let m = -1, n = d[a] < 0 ? 1e9 : d[a];
      for (const [p, q] of OCHO) { const b = (y + q) * N + x + p; if (d[b] < 0 || !libre(t, b)) continue; if (p && q && (!libre(t, y * N + x + p) || !libre(t, (y + q) * N + x))) continue; const v = d[b] - (p && q ? .1 : 0); if (v < n) { n = v; m = b; } }
      if (m < 0) { if (yield* this.abre(i)) { d = null; continue; } return false; } const X = px(m) - j.x, Y = py(m) - j.y, r = Math.hypot(X, Y) || 1; yield* this.tic({ mx: X / r, my: Y / r });
    }
    return false;
  }
  /** No hay paso: quita lo que estorba, como haría cualquiera con su hacha y su pico. */
  private *abre(i: number): Generator<Paso, boolean> {
    const t = this.t, puede = (k: number) => { const q = NATURAL[t.cosa[k] as 1]; return libre(t, k) || !esAgua(t.suelo[k]) && (!!q && (q.pide ?? 0) <= this.j.niv.pico || t.cosa[k] === C.fogata || t.cosa[k] === C.cama); }, d = camina(t, i, puede), a = ij(this.j.x, this.j.y); if (d[a] < 0) return false;
    const b = VECINOS.map(([p, q]) => a + p + q * N).filter(k => d[k] >= 0 && d[k] < d[a]).sort((p, q) => Number(libre(t, q)) - Number(libre(t, p)))[0]; if (b === undefined) return false;
    if (libre(t, b)) { for (let k = 0; k < 40 && ij(this.j.x, this.j.y) !== b; k++) { const X = px(b) - this.j.x, Y = py(b) - this.j.y, r = Math.hypot(X, Y) || 1; yield* this.tic({ mx: X / r, my: Y / r }); } return true; }
    const q = NATURAL[t.cosa[b] as 1]; if (!q) return !this.manda({ q: 'quita', i: b }); for (let k = 0; k < 900 && !libre(t, b); k++) { if (this.j.cansa <= 0 && this.manda({ q: 'pica', i: b })) return false; yield* this.tic(); } return true;
  }
  private cercana(q: (i: number) => boolean) { const t = this.t, d = camina(t, ij(this.j.x, this.j.y), i => libre(t, i)); let m = -1, n = 1e9; for (let i = N; i < N * (N - 1); i++) { if (!q(i)) continue; let v = d[i] < 0 ? 1e9 : d[i]; for (const [a, b] of VECINOS) { const e = d[i + a + b * N]; if (e >= 0) v = Math.min(v, e + 1); } if (v < n) { n = v; m = i; } } return m; }
  /** Junta hasta tener tantas de una cosa. */
  *junta(c: Cosa, n: number): Generator<Paso, boolean> {
    this.tarea = `juntar ${n} ${c}`; for (let v = 0; v < 90 && (this.j.bolsa[c] ?? 0) < n; v++) {
      const i = this.cercana(k => { const t = this.t, q = NATURAL[t.cosa[k] as 1]; if (c === 'trigo' && t.cosa[k] === C.trigal || c === 'platano' && t.cosa[k] === C.platanar) return !t.crece.has(k); return !!q && q.da.some(([d, a]) => d === c && a > 0) && (q.pide ?? 0) <= this.j.niv.pico && t.cosa[k] !== C.botella; }); if (i < 0) return false;
      if (!(yield* this.ve(i))) { yield* this.espera(.5); continue; } const era = this.t.cosa[i]; for (let k = 0; k < 60 * 15 && this.t.cosa[i] === era && !(era === C.trigal && this.t.crece.has(i)); k++) { if (this.j.cansa <= 0) { const no = this.manda({ q: 'pica', i }); if (no) break; } yield* this.tic(); }
    }
    return (this.j.bolsa[c] ?? 0) >= n;
  }
  *juntaTodo(b: Bolsa): Generator<Paso, boolean> { for (let v = 0; v < 6 && !this.tiene(b); v++) for (const [c, n] of Object.entries(b) as [Cosa, number][]) yield* this.junta(c, n); return this.tiene(b); }
  *util(u: Util): Generator<Paso> { const d = UTIL[u], n = Math.max(d.desde, this.j.niv[u] + 1), era = this.j.niv[u]; for (let v = 0; v < 5 && this.j.niv[u] === era; v++) { yield* this.juntaTodo(d.pide[n]!); if (d.fragua) { const f = this.t.cosa.indexOf(C.fragua); if (f >= 0) yield* this.ve(f, 2); } const no = this.manda({ q: 'util', u }); if (no) { this.ya(`no pudo ${u}: ${no}`); yield* this.espera(1); } } if (this.j.niv[u] > era) this.ya(`${u} nivel ${this.j.niv[u]}`); }
  *pon(p: Pieza, donde?: number): Generator<Paso, number> {
    const t = this.t; for (let v = 0; v < 6; v++) {
      yield* this.juntaTodo(PIEZA[p].pide); let i = donde ?? -1; if (PIEZA[p].agua) { i = this.cercana(k => t.suelo[k] === S.agua && !t.cosa[k] && VECINOS.some(([a, b]) => libre(t, k + a + b * N))); yield* this.ve(i, 2.5); }
      if (i >= 0) { yield* this.ve(i, 3); } else { const c = ij(this.j.x, this.j.y); for (let r = 1; r <= 3 && i < 0; r++) for (let b = -r; b <= r && i < 0; b++) for (let a = -r; a <= r; a++) { const k = c + a + b * N; if (!this.m.noCabe(this.j, p, k)) { i = k; break; } } if (i < 0) { yield* this.ve(this.cercana(k => t.suelo[k] === S.pasto && !t.cosa[k] && lejos(px(k), py(k), this.j.x, this.j.y) > 3), .6); continue; } }
      const no = this.manda({ q: 'construye', p, i }); if (!no) { this.ya(`puso ${p}`); return i; } this.ya(`no puso ${p}: ${no}`); yield* this.espera(1);
    } return -1;
  }
  *hornea(r: Receta, n: number): Generator<Paso> { this.tarea = `hornear ${r}`; for (let k = 0; k < n; k++) { yield* this.juntaTodo(RECETAS[r].pide); const h = this.cercana(i => this.t.cosa[i] === C.horno); if (h < 0) return; yield* this.ve(h, 2); this.manda({ q: 'hornea', r, i: h }); yield* this.espera(.3); } this.ya(`horneó ${n} ${r}, lleva ${this.j.bolsa[r] ?? 0}`); }
  *botella(): Generator<Paso> { this.tarea = 'botella'; for (let v = 0; v < 5; v++) { const i = this.t.cosa.indexOf(C.botella); if (i < 0) return; if (yield* this.ve(i)) { this.manda({ q: 'botella', i }); this.ya(`leyó la hoja ${this.m.pistasLeidas()} de ${BITACORA.length}`); } } }
  *viaja(a: Isla): Generator<Paso> {
    this.tarea = `viajar a ${a}`; for (let v = 0; v < 8 && this.j.isla !== a; v++) {
      if (this.j.isla !== 'mar') { const b = this.t.cosa.indexOf(C.barco); yield* this.ve(b, 2); while (this.m.mapa.clima.que === 'tormenta' || this.m.deNoche && this.j.vida < 60) yield* this.tic(); const no = this.manda({ q: 'zarpa' }); if (no) { this.ya(`no zarpó: ${no}`); yield* this.espera(2); continue; } }
      const t0 = this.m.mapa.t; for (let k = 0; k < 60 * 150 && this.j.isla === 'mar'; k++) { if (costaCerca(this.m, this.j.x, this.j.y)?.isla === a) { const no = this.manda({ q: 'desembarca', a }); if (no) { this.ya(`no bajó: ${no}`); yield* this.espera(1); } else { this.ya(`navegó ${Math.round(this.m.mapa.t - t0)} s`); break; } } const [mx, my] = timon(this.m, this.j, a); yield* this.tic({ mx, my }); }
    } this.ya(`llegó a ${this.j.isla}`);
  }
  *pesca(n: number): Generator<Paso> { this.tarea = 'pescar'; const t = this.t, i = this.cercana(k => esAgua(t.suelo[k]) && !t.cosa[k]); for (let v = 0; v < 40 && (this.j.bolsa.pescado ?? 0) < n; v++) { yield* this.ve(i, 2); if (!this.j.pesca) this.manda({ q: 'pesca', i }); while (this.j.pesca) yield* this.tic(); yield* this.tic(); } this.ya(`pescó ${this.j.bolsa.pescado ?? 0}`); }
  *duerme(): Generator<Paso> { this.tarea = 'dormir'; const c = this.cercana(i => this.t.cosa[i] === C.cama); if (c < 0) return; const dia = this.m.dia; yield* this.ve(c, 1.5); for (let k = 0; k < 60 * 90 && this.m.dia === dia; k++) { if (this.j.duerme < 0 && k % 60 === 0) this.manda({ q: 'duerme', i: c }); yield* this.tic(); } this.ya(this.m.dia > dia ? 'durmió' : 'no pudo dormir'); }
  *siNoche(): Generator<Paso> { if (this.m.hora > 138) yield* this.duerme(); }
  *campamento(): Generator<Paso> { const c = this.t; if (!c.cosa.includes(C.fogata)) yield* this.pon('fogata'); if (!c.cosa.includes(C.cama)) yield* this.pon('cama'); }

  private *historia(): Generator<Paso> {
    for (const u of ['hacha', 'pico', 'lanza'] as const) yield* this.util(u); yield* this.campamento(); yield* this.siNoche(); yield* this.botella(); yield* this.pon('horno'); yield* this.siNoche(); yield* this.hornea('pan', 3); yield* this.siNoche(); yield* this.pon('trigal'); yield* this.pon('banco'); yield* this.pon('cofre'); yield* this.siNoche();
    const ch = this.cercanoChango(); if (ch) { yield* this.junta('platano', 3); for (let k = 0; k < 20 && !ch.dueno; k++) { yield* this.ve(ij(ch.x, ch.y), 1.6); this.manda({ q: 'dale', c: ch.id }); yield* this.espera(.3); } this.ya(`chango ${ch.nombre} ${ch.dueno ? 'amigo' : 'no quiso'}`); } yield* this.siNoche();
    yield* this.util('cana'); yield* this.pesca(2); yield* this.hornea('empanada', 1); yield* this.hornea('pan_bayas', 2); yield* this.hornea('pan_platano', 1); yield* this.siNoche(); yield* this.hornea('pan', 6); yield* this.siNoche(); yield* this.pon('barco'); yield* this.juntaTodo({ madera: 24, piedra: 20, fibra: 14 }); yield* this.siNoche();
    yield* this.viaja('cobre'); yield* this.campamento(); yield* this.siNoche(); yield* this.botella(); yield* this.trueca('marea', 0); yield* this.siNoche(); yield* this.util('pico'); yield* this.util('lanza'); yield* this.siNoche(); yield* this.junta('cobre', 14); yield* this.siNoche(); yield* this.pon('fragua'); yield* this.util('espada'); yield* this.siNoche(); yield* this.util('armadura'); yield* this.siNoche(); yield* this.util('hacha'); yield* this.juntaTodo({ madera: 20, piedra: 20, fibra: 14 });
    yield* this.viaja('hierro'); yield* this.campamento(); yield* this.siNoche(); yield* this.botella(); yield* this.trueca('herrero', 2); yield* this.siNoche(); yield* this.junta('hierro', 20); yield* this.siNoche(); yield* this.pon('fragua'); yield* this.util('espada'); yield* this.siNoche(); yield* this.util('armadura'); yield* this.siNoche(); yield* this.pon('horno'); yield* this.hornea('pan', 4); yield* this.hornea('pan_bayas', 2); yield* this.siNoche();
    yield* this.viaja('puerto'); const r = this.m.animales.find(a => a.tipo === 'rancio'); if (!r) return; for (let v = 0; v < 6 && !this.m.mapa.vencio; v++) { yield* this.ve(ij(r.x, r.y), 2.4); if (this.j.bolsa.pan_bayas) this.manda({ q: 'come', c: 'pan_bayas' }); this.manda({ q: 'reta' }); this.ya('reta a Don Rancio'); for (let k = 0; k < 60 * 120 && !this.m.mapa.vencio && !this.j.caido; k++) { const g = Math.atan2(r.y - this.j.y, r.x - this.j.x), d = lejos(r.x, r.y, this.j.x, this.j.y); if (this.j.vida < 45) { const c = bocado(this.j); if (c && this.j.cansa <= 0) this.manda({ q: 'come', c }); } yield* this.tic(d > 1.6 ? { mx: Math.cos(g), my: Math.sin(g) } : QUIETO); } } this.ya(this.m.mapa.vencio ? 'venció a Don Rancio' : 'no pudo con Don Rancio');
  }
  private cercanoChango() { return this.m.animales.filter(a => a.tipo === 'chango' && a.isla === this.j.isla && !a.dueno).sort((a, b) => lejos(a.x, a.y, this.j.x, this.j.y) - lejos(b.x, b.y, this.j.x, this.j.y))[0]; }
  *trueca(o: 'marea' | 'herrero', n: number): Generator<Paso> { const q = this.m.aldea.trato[o], r = q.tratos[n]; if (!this.tiene(r.da)) { this.ya(`no traía para truecar con ${o}`); return; } yield* this.ve(this.t.gente, 2.4); const no = this.manda({ q: 'trueca', o, n }); this.ya(no ?? `truecó con ${q.nombre}`); }
}
/** Juega hasta terminar, o hasta que pasen tantos minutos de juego. */
export function termina(m: Motor, j: Jugador, minutos = 90) { const p = new Piloto(m, j); for (let k = 0; k < minutos * 3600 && !p.listo && !m.fin; k++) { const { mx, my } = p.paso(); m.camina(j, mx, my); m.paso(); if (m.sucesos.length > 400) m.sucesos.length = 0; } return p; }
