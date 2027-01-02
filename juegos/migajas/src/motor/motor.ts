// El juego, sin pantalla. Avanza de paso en paso (60 por segundo) y cambia solo con las órdenes de las personas.
// Con la misma semilla y las mismas órdenes sale siempre el mismo juego. El dibujo y los menús nada más leen de aquí.
import { gentePueblo, seMuda, trata } from './amores.ts';
import { aldea, type Aldea, type Marchante } from './aldeas.ts';
import { clave, completa } from './aspecto.ts';
import { Azar } from './azar.ts';
import {
  ALCANCE, C, CHANGO, COMIDA, CUBRE, cuantas, DETALLES, DIA, ENCARGOS, esAgua, esSolida, GOLPE, HAMBRE_MAX, HAMBRE_POR_SEGUNDO, ISLAS, N, NATURAL, NOMBRE_COSA, nombreUtil, PASO, PERLA, PICA, PIEZA, PIEZA_DE, PISTAS, RANCIO, pisable, RECETAS, S, UTIL, VIDA_MAX, VUELTA,
  type Bolsa, type Cosa, type Efecto, type Encargo, type Isla, type Isleno, type Pieza, type Plano,
} from './datos.ts';
import { BIOMA } from './biomas.ts';
import { cardumenes, carta, CUADRO, CUADROS, GEN, restos, type Carta, type Sitio } from './carta.ts';
import { aTira, abreTierra, cambia, camina, copia, deTira, guardaTierra, ij, lejos, libre, molde, OCHO, px, py, techa, vacia, VECINOS, type Tierra } from './mundo.ts';
import { atraque, choca, costaCerca, navega, salida, zafa } from './navega.ts';
import { funda } from './pueblo.ts';
import type { Donde, Persona, Quien } from './vecinos.ts';
import { voces, type Suyo } from './voces.ts';
import type { Aspecto, Clima, Criatura, Jugador, Mapa, MapaGuardado, Orden, Panadero, Pose, Queja, Suceso } from './tipos.ts';

/** Con qué trabaja cada orden. */
const CON: Partial<Record<Encargo, 'hacha' | 'pico' | 'mano'>> = { tala: 'hacha', pica: 'pico', junta: 'mano' };
const CUERPO = .27, CAMINA = 3.7, ALCANZA = 2.3, GOLPE_CADA = .42;
const giro = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const faltan = (b: Bolsa, pide: Bolsa) => (Object.entries(pide) as [Cosa, number][]).map(([c, n]) => [c, n - (b[c] ?? 0)] as const).filter(([, n]) => n > 0);
export const alcanza = (b: Bolsa, pide: Bolsa) => !faltan(b, pide).length;
export const diceFaltan = (b: Bolsa, pide: Bolsa) => { const l = faltan(b, pide); return `Te falta${l.length > 1 || l[0]?.[1] > 1 ? 'n' : ''} ${l.map(([c, n]) => cuantas(c, n)).join(', ').replace(/, ([^,]*)$/, ' y $1')}`; };
const suma = (b: Bolsa, c: Cosa, n: number) => { const v = (b[c] ?? 0) + n; if (v > 0) b[c] = v; else delete b[c]; };
const paga = (b: Bolsa, pide: Bolsa) => { for (const [c, n] of Object.entries(pide) as [Cosa, number][]) suma(b, c, -n); };

export const sinNada = () => ({ hacha: 0, pico: 0, lanza: 0, cana: 0, espada: 0, armadura: 0 });
export const nuevoPanadero = (id: string, nombre: string, aspecto: Aspecto, ahora = 0): Panadero => ({ id, nombre, aspecto, vida: VIDA_MAX, hambre: HAMBRE_MAX, bolsa: {}, niv: sinNada(), efectos: {}, creado: ahora, cuando: ahora });
export const nuevoMapa = (id: string, nombre: string, semilla: number, ahora = 0): Mapa => ({ v: 1, gen: GEN, id, nombre, semilla, t: 0, azar: semilla ^ 0x5bd1e995, clima: { que: 'despejado', hasta: 190, sigue: 'lluvia' }, islas: {}, pistas: 0, planos: { trampa: false, platanar: false }, vencio: false, barco: false, changos: [], donde: {}, creado: ahora, cuando: ahora, cofre: null, hitos: {}, lazos: {}, vistas: 0, pisadas: 0 });
/** El mar no tiene casillas: esto es lo que contesta cuando alguien pregunta por su suelo. */
const EL_MAR = vacia('mar', 'mar');
/** Las primeras veces que se apuntan en el mapa. */
const HITO = new Set(['pone', 'hornea', 'util', 'viaja', 'amigo', 'hoja', 'durmieron', 'trueque', 'plano', 'da', 'da:pescado', 'da:cobre', 'da:hierro', 'da:platano', 'da:trigo', 'da:petalo', 'da:calabaza', 'da:tuna', 'da:hongo', 'da:pinon', 'da:chile', 'zarpa', 'baul', 'saluda', 'pareja', 'boda', 'manda']);
const APODOS = ['Bolillo', 'Concha', 'Telera', 'Birote', 'Cuerno', 'Polvorón', 'Garibaldi', 'Oreja', 'Campechana', 'Semita', 'Puerquito', 'Chilindrina', 'Ojo de buey', 'Cocol', 'Panqué', 'Rosca'];

/** Mueve un cuerpo sin atravesar lo sólido. Si topa de canto con una esquina, se resbala. Dice si topó. */
export function desliza(t: Tierra, q: { x: number; y: number }, dx: number, dy: number, abre: boolean, r = CUERPO): boolean {
  const cabe = (x: number, y: number) => { for (const X of [x - r, x + r]) for (const Y of [y - r * .8, y + r * .6]) { if (X < 0 || Y < 0 || X >= N || Y >= N || !libre(t, ij(X, Y), abre)) return false; } return true; };
  let topo = false; const ya = cabe(q.x, q.y); if (!ya) { q.x += dx; q.y += dy; if (!cabe(q.x, q.y)) { saca(t, q, abre); } return true; }
  if (dx) { if (cabe(q.x + dx, q.y)) q.x += dx; else { topo = true; if (!dy) for (const s of [.35, -.35]) if (cabe(q.x + dx, q.y + s)) { const v = Math.sign(s) * Math.min(Math.abs(dx) * .8, .35); if (cabe(q.x, q.y + v)) q.y += v; break; } } }
  if (dy) { if (cabe(q.x, q.y + dy)) q.y += dy; else { topo = true; if (!dx) for (const s of [.35, -.35]) if (cabe(q.x + s, q.y + dy)) { const v = Math.sign(s) * Math.min(Math.abs(dy) * .8, .35); if (cabe(q.x + v, q.y)) q.x += v; break; } } }
  return topo;
}
/** Quien quedó metido en algo sólido sale a la casilla libre más cercana. */
export function saca(t: Tierra, q: { x: number; y: number }, abre = true) {
  const i = ij(q.x, q.y); let m = -1, d = 1e9; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const j = i + a + b * N; if (j < 0 || j >= N * N || Math.abs(j % N - i % N) > 6 || !libre(t, j, abre)) continue; const v = lejos(px(j), py(j), q.x, q.y); if (v < d) { d = v; m = j; } }
  const k = m < 0 ? t.llegada : m; q.x = px(k); q.y = py(k);
}

export class Motor {
  mapa: Mapa; gente = new Map<string, Jugador>(); animales: Criatura[] = []; tiros: { id: number; isla: Isla; x: number; y: number; vx: number; vy: number; t: number; golpe: number }[] = [];
  /** Lo que pasó desde la última vez que se leyó. Quien lo lee, lo vacía. */
  sucesos: Suceso[] = []; azar: Azar; fin: { causa: string } | null = null;
  /** En el mapa de un amigo: aquí solo se ve, las cosas pasan en su aparato. */ espejo = false;
  /** Quien está platicando se queda quieto donde lo agarraron. */ parados = new Map<Quien, { hasta: number; d: Donde }>(); private vecindad: { t: number; isla: Isla; l: Donde[] } | null = null;
  private id = 1; private tic = 0; private oleada = new Map<string, number>(); private campos = new Map<string, { t: number; d: Int16Array }>(); private reloj = 0;
  /** Cuadros de la carta que ya se destaparon. */ niebla = new Uint8Array(CUADROS * CUADROS); nieblaV = 0;
  constructor(mapa: Mapa) { this.mapa = mapa; this.azar = new Azar(mapa.azar); if (mapa.mar) try { this.niebla = deTira(mapa.mar, CUADROS * CUADROS); } catch { /* se vuelve a navegar */ } for (const c of mapa.changos) { c.id = this.id++; this.animales.push(c); } }

  get carta(): Carta { return carta(this.mapa.semilla, this.mapa.gen ?? 1); }
  /** Los pueblos de este mapa y su gente. */
  get aldea(): Aldea { return aldea(this.mapa.semilla, this.mapa.gen ?? 1); }
  persona(v: Quien): Persona | undefined { return this.aldea.de[v]; }
  /** Lo que dice alguien y lo que le gusta. */
  suyo(v: Quien): Suyo { return voces(this.aldea).de[v] ?? {}; }
  /** Quien hace trueque en una isla. */
  marchante(isla: Isla): Marchante | null { return Object.values(this.aldea.trato).find(q => q.isla === isla) ?? null; }
  saludo(o: Isleno): string { const l = voces(this.aldea).saludo[o]; return l[this.dia % l.length]; }
  /** Lo que dice la carta de una isla: su clima, su nombre y sus jabalíes. */
  sitio(isla: Isla): Sitio { return this.carta.de[isla] ?? this.carta.de.naufragio!; }
  vista(isla: Isla) { return !!((this.mapa.vistas ?? 0) >> ISLAS.indexOf(isla) & 1); }
  pisada(isla: Isla) { return !!((this.mapa.pisadas ?? 0) >> ISLAS.indexOf(isla) & 1); }
  /** Destapa la carta alrededor de un barco. */
  despeja(x: number, y: number) { const X = Math.floor(x / CUADRO), Y = Math.floor(y / CUADRO); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const i = (Y + b) * CUADROS + X + a; if (a * a + b * b > 10 || X + a < 0 || Y + b < 0 || X + a >= CUADROS || Y + b >= CUADROS || this.niebla[i]) continue; this.niebla[i] = 1; this.nieblaV++; } }
  tierra(isla: Isla): Tierra {
    if (isla === 'mar') return EL_MAR; const ya = this.mapa.islas[isla]; if (ya) return ya;
    const t = this.mapa.islas[isla] = copia(molde(this.sitio(isla), this.mapa.semilla));
    for (const i of t.monte) this.animales.push(this.nace('chango', isla, px(i), py(i), 20, { casa: i, nombre: this.apodo() }));
    return t;
  }
  private nace(tipo: Criatura['tipo'], isla: Isla, x: number, y: number, vida: number, o: Partial<Criatura> = {}): Criatura { return { id: this.id++, tipo, isla, x, y, dir: Math.PI / 2, vida, max: vida, est: tipo === 'jabali' ? 'busca' : 'vaga', t: 1, anda: false, herido: 0, ex: 0, ey: 0, cansa: 0, ...o }; }
  pasa(q: string, o: Omit<Suceso, 'q'> = {}) { this.sucesos.push({ q, ...o }); if (HITO.has(q)) { const k = q === 'pone' || q === 'viaja' || q === 'da' || q === 'util' ? `${q}:${o.c}` : q; if (q === 'da' && !HITO.has(k)) return; this.mapa.hitos[k] = 1; } }

  // ---- el tiempo
  get dia() { return Math.floor(this.mapa.t / VUELTA) + 1; }
  get hora() { return this.mapa.t % VUELTA; }
  get deNoche() { return this.hora >= DIA; }
  get llueve() { return this.mapa.clima.que !== 'despejado'; }
  /** La gente del pueblo que anda en una isla en este momento. */
  vecinos(isla: Isla): Donde[] { const v = this.vecindad; if (v && v.isla === isla && Math.abs(v.t - this.mapa.t) < .001) return v.l; const l = gentePueblo(this, isla); this.vecindad = { t: this.mapa.t, isla, l }; return l; }
  olvidaVecinos() { this.vecindad = null; }
  get despiertos() { return [...this.gente.values()].filter(j => !j.caido); }

  // ---- quién está
  /** Entra un panadero: donde se quedó la última vez, o en la playa. */
  entra(p: Panadero, lejos_ = false): Jugador {
    const d = this.mapa.donde[p.id], isla = d && (d.isla === 'mar' || this.carta.de[d.isla]) ? d.isla : 'naufragio', t = this.tierra(isla), base = d ?? { x: px(t.llegada), y: py(t.llegada) - .2 };
    const j: Jugador = { ...structuredClone(p), isla, x: base.x, y: base.y, dir: Math.PI / 2, anda: false, pose: 'quieto', poseT: 9, cansa: 0, herido: 0, sano: 9, ex: 0, ey: 0, caido: false, espera: 0, duerme: -1, duermeT: 0, pesca: null, oficio: null, techado: false, alFuego: false, causa: '', ...(isla === 'mar' && { vx: 0, vy: 0, desde: d!.desde ?? 'naufragio' }), ...(lejos_ && { lejos: true }) };
    if (j.vida <= 0) j.vida = 50; if (isla === 'mar') { if (choca(this, j.x, j.y)) zafa(this, j); } else if (!libre(t, ij(j.x, j.y))) saca(t, j); this.gente.set(j.id, j); this.llegaA(j); return j;
  }
  sale(id: string) { const j = this.gente.get(id); if (!j) return; this.mapa.donde[id] = aqui(j); this.gente.delete(id); this.oleada.delete(id); }
  private llegaA(j: Jugador) {
    const m = this.mapa, k = 1 << ISLAS.indexOf(j.isla); if (j.isla === 'mar') return; if (!this.pisada(j.isla)) { const s = this.sitio(j.isla); m.pisadas = (m.pisadas ?? 0) | k; m.vistas = (m.vistas ?? 0) | k; this.despeja(s.x, s.y); this.pasa('pisa', { j: j.id, c: j.isla }); }
    const t = this.tierra(j.isla); if (this.mapa.barco && t.cosa[t.orilla] !== C.barco && !t.cosa.includes(C.barco)) { t.cosa[t.orilla] = C.barco; cambia(t, t.orilla); }
    if (j.isla === 'puerto' && !this.animales.some(a => a.tipo === 'rancio')) this.animales.push(this.nace('rancio', 'puerto', px(t.gente), py(t.gente), RANCIO.vida, { est: this.mapa.vencio ? 'vencido' : 'espera', casa: t.gente }));
  }

  // ---- un paso
  /** Mueve a quien juega en este aparato. `mx` y `my` van de -1 a 1. */
  camina(j: Jugador, mx: number, my: number) {
    if (j.isla === 'mar') return navega(this, j, mx, my); const t = this.tierra(j.isla), m = Math.hypot(mx, my), k = m > 1 ? 1 / m : 1; j.anda = false;
    if (j.ex || j.ey) { desliza(t, j, j.ex * PASO, j.ey * PASO, true); j.ex *= .86; j.ey *= .86; if (Math.hypot(j.ex, j.ey) < .2) j.ex = j.ey = 0; }
    if (j.caido || m < .12) return; if (j.duerme >= 0) { if (j.duermeT > .5) this.ordena(j.id, { q: 'levanta' }); return; }
    if (j.efectos.alegre) { const g = Math.sin(this.mapa.t * 2.1) * .42 + Math.sin(this.mapa.t * 5.3) * .12, c = Math.cos(g), s = Math.sin(g); [mx, my] = [mx * c - my * s, mx * s + my * c]; }
    const v = CAMINA * (j.efectos.veloz ? 1.38 : 1) * (j.cansa > .12 && j.pose !== 'quieto' ? .55 : 1) * (j.hambre <= 0 ? .8 : 1) * (t.suelo[ij(j.x, j.y)] === S.lodo ? .6 : 1) * PASO * Math.min(1, m * 1.15);
    desliza(t, j, mx * k * v / Math.min(1, m), my * k * v / Math.min(1, m), true); j.dir = Math.atan2(my, mx); j.anda = true; if (j.pesca) { j.pesca = null; j.pose = 'quieto'; }
  }
  /** Lo que avanza igual en cualquier aparato: las manos y los golpes recientes. */
  manos(j: Jugador) { j.poseT += PASO; if (j.cansa > 0) j.cansa -= PASO; if (j.herido > 0) j.herido -= PASO; if (j.pose !== 'quieto' && j.pose !== 'pesca' && j.poseT > .34) j.pose = 'quieto'; }
  paso() {
    if (this.fin) return; const m = this.mapa, antes = this.hora; m.t += PASO; this.reloj += PASO;
    if (antes < DIA && this.hora >= DIA) this.pasa('anochece'); if (this.hora < antes) this.pasa('amanece', { n: this.dia });
    if (m.t >= m.clima.hasta) this.cambiaClima(); else if (m.clima.sigue === 'tormenta' && m.clima.hasta - m.t < 12 && m.clima.hasta - m.t >= 12 - PASO) this.pasa('avisa_tormenta');
    if (++this.tic >= 60) { this.tic = 0; this.cadaSegundo(); }
    for (const j of this.gente.values()) this.vive(j);
    this.juntosDuermen(); this.llegan();
    for (const a of this.animales) this.mueveAnimal(a); this.mueveTiros();
    if (this.animales.some(a => a.vida <= 0)) this.animales = this.animales.filter(a => a.vida > 0);
  }
  private cambiaClima() {
    const c = this.mapa.clima, a = this.azar; c.que = c.sigue; c.hasta = this.mapa.t + (c.que === 'despejado' ? a.entre(70, 140) : c.que === 'lluvia' ? a.entre(40, 70) : a.entre(28, 42));
    c.sigue = c.que === 'despejado' ? (a.si(.62) ? 'lluvia' : 'tormenta') : c.que === 'lluvia' ? (a.si(.3) ? 'tormenta' : 'despejado') : 'despejado'; this.pasa('clima', { c: c.que });
  }
  private cadaSegundo() {
    const mas = this.llueve ? 2 : 1; for (const isla of ISLAS) { const t = this.mapa.islas[isla]; if (t) this.crece(t, mas); }
  }
  /** Avanza lo que está creciendo. Con lluvia, los campos crecen el doble. */
  private crece(t: Tierra, mas: number) {
    for (const [i, v] of t.crece) {
      const campo = t.cosa[i] === C.trigal || t.cosa[i] === C.platanar; v[0] -= campo ? mas : 1; if (v[0] > 0) continue;
      if (campo) { t.crece.delete(i); cambia(t, i); continue; }
      // Nada vuelve a crecer encima de alguien, de un piso o de algo que ya se puso ahí.
      if (t.piso[i] || t.cosa[i] !== C.nada && t.cosa[i] !== C.tocon && t.cosa[i] !== C.palmera_sola && t.cosa[i] !== C.arbusto_solo && t.cosa[i] !== C.fruto_solo) { t.crece.delete(i); continue; }
      if (this.ocupada(t.isla, i, 1.2)) { v[0] = 20; continue; } t.crece.delete(i); t.cosa[i] = v[1]; cambia(t, i);
    }
    for (const [i, d] of t.dano) if (d.hasta < this.mapa.t) t.dano.delete(i);
  }
  private ocupada(isla: Isla, i: number, r: number) { for (const q of [...this.gente.values(), ...this.animales]) if (q.isla === isla && lejos(q.x, q.y, px(i), py(i)) < r) return true; return false; }

  private vive(j: Jugador) {
    const t = this.tierra(j.isla); this.manos(j); j.sano += PASO;
    if (j.caido) { j.espera -= PASO; if (j.espera <= 0) this.regresa(j); return; }
    j.techado = t.techo[ij(j.x, j.y)] === 1; j.alFuego = this.cercaDe(t, j.x, j.y, C.fogata, 2.6);
    for (const k of Object.keys(j.efectos) as Efecto[]) { j.efectos[k]! -= PASO; if (j.efectos[k]! <= 0) { delete j.efectos[k]; this.pasa('se_pasa', { j: j.id, c: k }); } }
    const siente = this.siente(j); j.hambre = Math.max(0, j.hambre - HAMBRE_POR_SEGUNDO * (siente === 'calor' ? 1.8 : 1) * (j.efectos.fresco ? .5 : 1) * PASO); const moja = this.mapa.clima.que === 'tormenta' && !this.cubierto(j);
    if (j.hambre <= 0) this.quita(j, 1 * PASO, 'hambre'); else if (j.hambre > 45 && j.sano > 5 && !moja && siente !== 'frio') j.vida = Math.min(VIDA_MAX, j.vida + (j.efectos.enamorado ? 1.5 : .55) * PASO);
    if (moja) this.quita(j, 1 * PASO, 'tormenta'); else if (siente === 'frio') this.quita(j, .6 * PASO, 'frio'); if (j.caido) return; if (j.isla === 'mar') this.enMar(j);
    if (j.duerme >= 0) j.duermeT += PASO;
    if (j.pesca) { j.pesca.falta -= PASO; if (j.pesca.falta <= 0) { const mar = j.isla === 'mar', n = (this.llueve ? 2 : 1) * (mar && this.hayPeces(j.x, j.y) ? 2 : 1), x = mar ? j.x : px(j.pesca.i), y = mar ? j.y : py(j.pesca.i); suma(j.bolsa, 'pescado', n); this.pasa('da', { j: j.id, isla: j.isla, x, y, c: 'pescado', n }); if (this.azar.si(PERLA * (mar ? 1.6 : 1))) { suma(j.bolsa, 'perla', 1); this.pasa('da', { j: j.id, isla: j.isla, x, y, c: 'perla', n: 1 }); this.pasa('perla', { j: j.id }); } j.pesca = null; j.pose = 'quieto'; j.cansa = .3; } }
  }
  /** Lo que el lugar le hace a quien anda afuera: calor de día en el desierto, frío de noche o con nevada en la nieve. */
  siente(j: Jugador): 'calor' | 'frio' | null {
    const b = j.isla === 'mar' ? 'mar' : this.sitio(j.isla).bioma; if (b === 'desierto') return this.hora > 22 && this.hora < 128 && !this.llueve && !j.techado && !j.efectos.fresco ? 'calor' : null;
    return b === 'nevado' && (this.deNoche || this.llueve) && !this.cubierto(j) && !j.efectos.enchilado && !this.tierra(j.isla).zona[ij(j.x, j.y)] ? 'frio' : null;
  }
  hayPeces(x: number, y: number) { return cardumenes(this.carta, this.dia).some(q => lejos(q.x, q.y, x, y) < 3.2); }
  /** Lo que flota y todavía nadie recoge. */
  get flotan() { const ya = this.mapa.restos ?? []; return restos(this.carta, this.dia).filter(q => !ya.includes(q.id)); }
  /** Lo que pasa mientras se navega: se destapa la carta, se ven islas y se recoge lo que flota. */
  private enMar(j: Jugador) {
    if (j.choque) { const f = j.choque; j.choque = undefined; this.ordena(j.id, { q: 'choca', f }); } if (this.tic % 12 || j.caido) return; const m = this.mapa; this.despeja(j.x, j.y); for (const s of this.carta.l) if (!this.vista(s.isla) && lejos(s.x, s.y, j.x, j.y) < 23 && (s.isla !== 'puerto' || this.pistasLeidas() >= PISTAS)) { m.vistas = (m.vistas ?? 0) | 1 << ISLAS.indexOf(s.isla); this.pasa('avista', { j: j.id, c: s.isla }); }
    for (const q of this.flotan) if (lejos(q.x, q.y, j.x, j.y) < 1.7) {
      m.restos = [...(m.restos ?? []).filter(k => k >= this.dia * 64), q.id]; const a = this.azar, l: [Cosa, number][] = q.que === 'caja' ? [['madera', a.entero(3, 5)], ['fibra', a.entero(1, 3)]] : q.que === 'barril' ? [a.si(.4) ? ['vino', 1] : ['trigo', a.entero(2, 4)], ['madera', 1]] : q.que === 'red' ? [['pescado', a.entero(2, 4)], ['fibra', a.entero(1, 3)]] : [a.si(.5) ? ['cobre', a.entero(2, 4)] : ['hierro', a.entero(1, 3)], ['perla', 1]];
      for (const [c, n] of l) { suma(j.bolsa, c, n); this.pasa('da', { j: j.id, isla: 'mar', x: q.x, y: q.y, c, n }); } this.pasa('resto', { j: j.id, isla: 'mar', x: q.x, y: q.y, c: q.que });
    }
  }
  /** La tormenta no le hace nada: techo, fuego o empanada. */
  cubierto(j: Jugador) { return j.techado || j.alFuego || !!j.efectos.abrigado; }
  cercaDe(t: Tierra, x: number, y: number, que: number, r: number) { const R = Math.ceil(r), X = Math.floor(x), Y = Math.floor(y); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const i = (Y + b) * N + X + a; if (t.cosa[i] === que && lejos(x, y, X + a + .5, Y + b + .5) <= r) return true; } return false; }
  /** Quita vida despacio, sin empujón. */
  private quita(j: Jugador, n: number, causa: string) { j.vida -= n; j.causa = causa; if (j.vida <= 0) this.cae(j); }
  /** Un golpe de verdad: la armadura lo ablanda. */
  hiere(j: Jugador, n: number, x: number, y: number, causa: string) {
    if (j.caido || j.herido > 0) return false; const q = Math.max(1, Math.round(n * (1 - CUBRE[j.niv.armadura]) * (j.efectos.recio ? .5 : 1))), d = lejos(j.x, j.y, x, y) || 1;
    j.vida -= q; j.herido = .75; j.sano = 0; j.ex = (j.x - x) / d * 9; j.ey = (j.y - y) / d * 9; j.causa = causa; j.pesca = null; if (j.duerme >= 0) { j.duerme = -1; j.duermeT = 0; }
    this.pasa('golpe', { j: j.id, isla: j.isla, x: j.x, y: j.y, n: q }); if (j.vida <= 0) this.cae(j); return true;
  }
  private cae(j: Jugador) {
    j.vida = 0; j.caido = true; j.pesca = null; j.duerme = -1; j.pose = 'quieto'; j.efectos = {}; this.pasa('cae', { j: j.id, isla: j.isla, x: j.x, y: j.y, c: j.causa });
    const hay = !!this.cofreDe(j); j.espera = hay ? 3.2 : this.despiertos.length ? 8 : 3.2; if (!hay && !this.despiertos.some(q => q !== j)) { j.bolsa = {}; this.fin = { causa: j.causa }; this.pasa('fin', { c: j.causa }); }
  }
  /** El cofre junto al que despierta: el más cercano de su isla, o el último que se puso. */
  cofreDe(j: Jugador): { isla: Isla; i: number } | null {
    const busca = (isla: Isla) => { const t = this.mapa.islas[isla]; if (!t) return null; let m = -1, d = 1e9; for (const i of t.cofres.keys()) { const v = lejos(px(i), py(i), j.x, j.y); if (v < d) { d = v; m = i; } } return m < 0 ? null : { isla, i: m }; };
    const aqui = busca(j.isla); if (aqui) return aqui; const c = this.mapa.cofre; if (c && this.mapa.islas[c.isla]?.cofres.has(c.i)) return c;
    for (const isla of ISLAS) { const q = busca(isla); if (q) return q; } return null;
  }
  private regresa(j: Jugador) {
    const c = this.cofreDe(j); if (!c && !this.despiertos.length) { this.fin = { causa: j.causa }; return; }
    if (j.isla === 'mar') { j.isla = j.desde ?? 'naufragio'; j.vx = j.vy = 0; } j.bolsa = {}; j.vida = 60; j.hambre = Math.max(55, j.hambre); j.caido = false; j.herido = 2; j.sano = 9; j.ex = j.ey = 0;
    if (c) { j.isla = c.isla; const t = this.tierra(c.isla); j.x = px(c.i); j.y = py(c.i) + 1; if (!libre(t, ij(j.x, j.y))) saca(t, j); } else { const t = this.tierra(j.isla); j.x = px(t.llegada); j.y = py(t.llegada); saca(t, j); }
    this.pasa('despierta', { j: j.id, isla: j.isla, x: j.x, y: j.y, c: c ? 'cofre' : 'playa' }); this.pasa('mudanza', { j: j.id });
  }

  // ---- dormir
  private juntosDuermen() {
    const g = this.despiertos; if (!g.length || !g.every(j => j.duerme >= 0 && j.duermeT > 1.3)) return;
    const salto = VUELTA - this.hora; this.mapa.t += salto; for (const isla of ISLAS) { const t = this.mapa.islas[isla]; if (t) for (let k = 0; k < Math.floor(salto); k++) this.crece(t, 1); }
    this.parados.clear(); for (const j of g) { seMuda(this, j, j.duerme); j.duerme = -1; j.duermeT = 0; j.vida = Math.min(VIDA_MAX, j.vida + 40); j.hambre = Math.max(5, j.hambre - 14); for (const k of Object.keys(j.efectos) as Efecto[]) { j.efectos[k]! -= salto; if (j.efectos[k]! <= 0) delete j.efectos[k]; } }
    this.animales = this.animales.filter(a => a.tipo !== 'jabali'); const c = this.mapa.clima; if (c.hasta < this.mapa.t || c.que === 'tormenta') { c.que = 'despejado'; c.hasta = this.mapa.t + this.azar.entre(60, 110); c.sigue = this.azar.si(.6) ? 'lluvia' : 'tormenta'; }
    this.pasa('durmieron', { n: this.dia }); this.pasa('amanece', { n: this.dia });
  }

  // ---- jabalíes de noche
  private llegan() {
    for (const j of this.gente.values()) {
      if (!this.deNoche || j.caido || j.isla === 'mar' || j.efectos.sigiloso || this.tierra(j.isla).zona[ij(j.x, j.y)]) { this.oleada.set(j.id, 7); continue; }
      const falta = (this.oleada.get(j.id) ?? 7) - PASO; this.oleada.set(j.id, falta); if (falta > 0) continue;
      const s = this.sitio(j.isla), d = s.jabali, tope = Math.min(d.tope, this.dia + s.peligro), aqui = this.animales.filter(a => a.tipo === 'jabali' && a.isla === j.isla && lejos(a.x, a.y, j.x, j.y) < 22).length; this.oleada.set(j.id, this.azar.entre(9, 16)); if (aqui >= tope) continue;
      const t = this.tierra(j.isla), campo = this.campo(j, false); for (let k = 0; k < 30; k++) {
        const g = this.azar.entre(0, Math.PI * 2), r = this.azar.entre(8.5, 13), x = Math.floor(j.x + Math.cos(g) * r), y = Math.floor(j.y + Math.sin(g) * r), i = y * N + x; if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1 || !libre(t, i, false) || t.piso[i] || t.zona[i] || k < 20 && campo[i] < 0 || this.cercaDe(t, x + .5, y + .5, C.fogata, 6)) continue;
        this.animales.push(this.nace('jabali', j.isla, x + .5, y + .5, d.vida, { est: 'hoyo', t: .7 })); this.pasa('jabali', { isla: j.isla, x, y }); break;
      }
    }
  }
  /** Por dónde se llega a alguien: distancia desde cada casilla. Se vuelve a sacar tres veces por segundo. */
  private campo(j: Jugador, abre: boolean): Int16Array {
    const k = `${j.id}|${abre}`, ya = this.campos.get(k); if (ya && this.reloj - ya.t < .33) return ya.d; const t = this.tierra(j.isla), i = ij(j.x, j.y), d = camina(t, i, q => libre(t, q, abre), 24); this.campos.set(k, { t: this.reloj, d }); return d;
  }
  /** Camina un paso hacia donde baja el número. Dice si ya no hay a dónde. */
  private sigue(t: Tierra, a: Criatura, d: Int16Array, v: number, abre: boolean, esquiva?: (i: number) => boolean): boolean {
    const i = ij(a.x, a.y), x = i % N, y = Math.floor(i / N); let m = -1, n = d[i] < 0 ? 1e9 : d[i];
    for (const [p, q] of OCHO) { const j = (y + q) * N + x + p; if (d[j] < 0 || !libre(t, j, abre) || esquiva?.(j)) continue; if (p && q && (!libre(t, y * N + x + p, abre) || !libre(t, (y + q) * N + x, abre))) continue; const c = d[j] + (p && q ? .41 : 0) - (p && q ? .5 : 0); if (c < n) { n = c; m = j; } }
    if (m < 0) { a.anda = false; return true; } this.hacia(t, a, px(m), py(m), v, abre); return false;
  }
  private hacia(t: Tierra, a: Criatura, x: number, y: number, v: number, abre: boolean): boolean { const d = lejos(a.x, a.y, x, y); if (d < .05) return false; a.dir = Math.atan2(y - a.y, x - a.x); a.anda = true; const k = Math.min(d, v * PASO); return desliza(t, a, (x - a.x) / d * k, (y - a.y) / d * k, abre, .24); }
  private recto(t: Tierra, a: { x: number; y: number }, b: { x: number; y: number }, abre: boolean) { const d = lejos(a.x, a.y, b.x, b.y), n = Math.ceil(d * 3); for (let k = 1; k < n; k++) if (!libre(t, ij(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n), abre)) return false; return true; }
  private cercano(a: Criatura, r: number): Jugador | null { let m: Jugador | null = null, d = r; for (const j of this.gente.values()) { if (j.caido || j.isla !== a.isla || a.tipo === 'jabali' && !a.furia && j.efectos.sigiloso) continue; const v = lejos(j.x, j.y, a.x, a.y); if (v < d) { d = v; m = j; } } return m; }

  private mueveAnimal(a: Criatura) {
    if (a.herido > 0) a.herido -= PASO; if (a.cansa > 0) a.cansa -= PASO; a.t -= PASO; a.anda = false;
    // A bordo: va donde va su panadero, y si él ya no navega, lo alcanza.
    if (a.isla === 'mar') { const j = a.dueno ? this.gente.get(a.dueno) : undefined; if (!j) return; a.est = 'sigue'; a.meta = undefined; a.ruta = undefined; a.dir = j.dir; if (j.isla === 'mar') { a.x = j.x; a.y = j.y; } else if (!j.caido) { a.isla = j.isla; a.x = j.x; a.y = j.y; saca(this.tierra(j.isla), a); } return; }
    if (!this.gente.size || ![...this.gente.values()].some(j => j.isla === a.isla)) { if (a.tipo === 'jabali') a.vida = 0; return; }
    const t = this.tierra(a.isla); if (a.ex || a.ey) { desliza(t, a, a.ex * PASO, a.ey * PASO, false, .24); a.ex *= .85; a.ey *= .85; if (Math.hypot(a.ex, a.ey) < .2) a.ex = a.ey = 0; }
    if (a.tipo === 'jabali') this.jabali(a, t); else if (a.tipo === 'chango') this.chango(a, t); else this.rancio(a, t);
  }
  private jabali(a: Criatura, t: Tierra) {
    const d = this.sitio(a.isla).jabali; if (a.est === 'hoyo') { if (a.t <= 0) a.est = 'busca'; return; }
    if (t.cosa[ij(a.x, a.y)] === C.trampa && a.cansa <= 0) { a.cansa = 1.1; this.pasa('trampa', { isla: a.isla, x: a.x, y: a.y }); this.lastima(a, PIEZA.trampa.duele!, a.x, a.y + .01, null); if (a.vida <= 0) return; }
    if (t.zona[ij(a.x, a.y)] && a.est !== 'huye' && a.est !== 'aturde') { a.est = 'huye'; a.t = 5; } if (!this.deNoche && !a.furia && a.est !== 'huye') { a.est = 'huye'; a.t = 4; }
    const j = this.cercano(a, 26);
    if (a.est === 'huye') { if (a.t <= 0) { a.vida = 0; this.pasa('se_va', { isla: a.isla, x: a.x, y: a.y }); return; } if (j) { const g = Math.atan2(a.y - j.y, a.x - j.x); this.hacia(t, a, a.x + Math.cos(g), a.y + Math.sin(g), d.rapido * 1.2, false); } return; }
    if (a.est === 'aturde') { if (a.t <= 0) a.est = 'busca'; return; }
    if (a.est === 'avisa') { if (j) a.dir = Math.atan2(j.y - a.y, j.x - a.x); if (a.t <= 0) { a.est = 'carga'; a.t = .62; this.pasa('carga', { isla: a.isla, x: a.x, y: a.y }); } return; }
    if (a.est === 'carga') {
      a.anda = true; const v = d.rapido * 2.9 * PASO, topo = desliza(t, a, Math.cos(a.dir) * v, Math.sin(a.dir) * v, false, .24);
      for (const q of this.gente.values()) if (!q.caido && q.isla === a.isla && lejos(q.x, q.y, a.x, a.y) < .72 && this.hiere(q, d.golpe, a.x, a.y, 'jabali')) { a.est = 'aturde'; a.t = .8; return; }
      if (topo) { a.est = 'aturde'; a.t = 1.5; this.pasa('topa', { isla: a.isla, x: a.x, y: a.y }); } else if (a.t <= 0) { a.est = 'aturde'; a.t = .7; } return;
    }
    if (!j) return; const miedo = (i: number) => t.zona[i] === 1 || this.cercaDe(t, px(i), py(i), C.fogata, 2.7), r = lejos(j.x, j.y, a.x, a.y);
    if (miedo(ij(a.x, a.y))) { const g = Math.atan2(a.y - j.y, a.x - j.x); this.hacia(t, a, a.x + Math.cos(g), a.y + Math.sin(g), d.rapido, false); return; }
    if (r < 3.7 && !t.zona[ij(j.x, j.y)] && a.cansa <= 0 && j.herido <= 0 && !j.alFuego && this.recto(t, a, j, false)) { a.est = 'avisa'; a.t = .55; return; }
    if (this.sigue(t, a, this.campo(j, false), d.rapido, false, miedo) && a.t <= 0) { a.t = this.azar.entre(.8, 2); a.meta = this.azar.entre(0, Math.PI * 2); }
    // No hay por dónde llegar: da vueltas afuera.
    if (!a.anda && a.meta !== undefined && a.t > .4) this.hacia(t, a, a.x + Math.cos(a.meta), a.y + Math.sin(a.meta), d.rapido * .5, false);
  }

  // ---- changos
  private chango(a: Criatura, t: Tierra) {
    const due = a.dueno ? this.gente.get(a.dueno) : undefined;
    if (!a.dueno) {
      const j = this.cercano(a, 4.2); if (j && (j.bolsa.platano ?? 0) > 0) { a.est = 'mira'; a.dir = Math.atan2(j.y - a.y, j.x - a.x); return; } a.est = 'vaga';
      if (a.t <= 0) { a.t = this.azar.entre(1.2, 4); a.meta = this.azar.si(.55) ? this.azar.entre(0, Math.PI * 2) : -9; if (a.meta > -9 && lejos(a.x, a.y, px(a.casa!), py(a.casa!)) > 4) a.meta = Math.atan2(py(a.casa!) - a.y, px(a.casa!) - a.x); }
      if (a.meta !== undefined && a.meta > -9 && a.t > .5) this.hacia(t, a, a.x + Math.cos(a.meta), a.y + Math.sin(a.meta), 1.1, false); return;
    }
    if (a.orden === 'espera') return this.cuida(a, t, due ?? null);
    if (!due || due.isla !== a.isla || due.caido) { a.est = 'espera'; a.meta = undefined; a.ruta = undefined; return; }
    const d = lejos(a.x, a.y, due.x, due.y);
    if (d > 15) { a.meta = undefined; a.ruta = undefined; a.x = due.x; a.y = due.y; saca(t, a); this.pasa('se_va', { isla: a.isla, x: a.x, y: a.y }); return; }
    // Primero, lo que ataca a su panadero.
    const malo = this.peligro(a.isla, due.x, due.y, 6.5); if (malo) return this.defiende(a, t, malo, due);
    // Luego, lo que se le mandó. Con «ayúdame» imita lo que su panadero estaba haciendo; sin orden no trabaja.
    const o = due.oficio, que = a.orden === 'ayuda' ? o && o.hasta > this.mapa.t ? o.que : null : a.orden ? CON[a.orden] : null; if (que) {
      if (a.meta === undefined && a.t <= 0) { this.escogeTarea(a, t, due, que); a.t = a.meta === undefined ? 1.6 : .8; }
      if (a.meta !== undefined) {
        const i = a.meta; if (!this.sirve(t, i, due, que) || lejos(px(i), py(i), due.x, due.y) > 10 || !a.ruta) { a.meta = undefined; a.ruta = undefined; return; } a.est = 'trabaja';
        if (lejos(a.x, a.y, px(i), py(i)) < 1.15) { a.dir = Math.atan2(py(i) - a.y, px(i) - a.x); if (a.cansa <= 0) { a.cansa = CHANGO.cada; this.pasa('chango_pega', { isla: a.isla, x: a.x, y: a.y, i: a.id, d: a.dir }); if (NATURAL[t.cosa[i] as 1]) this.golpea(t, i, CHANGO.trabajo + (due.efectos.fuerte ? 1 : 0), due); else this.cosecha(t, i, due); } }
        /* Ya en la casilla de junto, se arrima hasta alcanzarlo. */ else if (this.sigue(t, a, a.ruta, CHANGO.rapido, true)) { const { x, y } = a; if (a.ruta[ij(x, y)] === 1) this.hacia(t, a, px(i), py(i), CHANGO.rapido, true); if (lejos(a.x, a.y, x, y) < .004) { a.meta = undefined; a.ruta = undefined; } } return;
      }
    } else { a.meta = undefined; a.ruta = undefined; }
    a.est = 'sigue'; const fila = this.animales.filter(q => q.tipo === 'chango' && q.dueno === a.dueno && q.isla === a.isla).indexOf(a); if (d > 1.5 + fila * .55) this.sigue(t, a, this.campo(due, true), d > 4 ? CHANGO.rapido * 1.35 : CHANGO.rapido * .95, true); else a.dir = Math.atan2(due.y - a.y, due.x - a.x);
  }
  /** Un nombre para un chango nuevo que no traiga ya otro: así se sabe a quién se le manda. */
  private apodo(): string { const k = APODOS.indexOf(this.azar.de(APODOS)), ya = new Set(this.animales.map(a => a.nombre)); return APODOS.map((_, n) => APODOS[(k + n) % APODOS.length]).find(n => !ya.has(n)) ?? APODOS[k]; }
  /** Lo más cercano que ataca, alrededor de un punto. */
  private peligro(isla: Isla, x: number, y: number, r: number): Criatura | null { let malo: Criatura | null = null; for (const q of this.animales) if (q.tipo !== 'chango' && q.isla === isla && q.est !== 'vencido' && q.est !== 'espera' && q.est !== 'hoyo' && q.est !== 'huye') { const v = lejos(q.x, q.y, x, y); if (v < r) { r = v; malo = q; } } return malo; }
  private defiende(a: Criatura, t: Tierra, malo: Criatura, de: Jugador | null) { a.est = 'sigue'; a.meta = undefined; a.ruta = undefined; const v = lejos(a.x, a.y, malo.x, malo.y); if (v > .95) this.hacia(t, a, malo.x, malo.y, CHANGO.rapido, true); else if (a.cansa <= 0) { a.cansa = CHANGO.cada; a.dir = Math.atan2(malo.y - a.y, malo.x - a.x); this.pasa('chango_pega', { isla: a.isla, x: a.x, y: a.y, i: a.id, d: a.dir }); this.lastima(malo, CHANGO.golpe, a.x, a.y, de, .35); } }
  /** Se queda en su lugar: sale a espantar lo que se acerque y regresa. */
  private cuida(a: Criatura, t: Tierra, due: Jugador | null) {
    const x = px(a.casa!), y = py(a.casa!), malo = this.peligro(a.isla, x, y, 5); if (malo) return this.defiende(a, t, malo, due); a.est = 'espera'; a.meta = undefined;
    if (lejos(a.x, a.y, x, y) < .2) { a.ruta = undefined; return; } if (ij(a.x, a.y) === a.casa) { this.hacia(t, a, x, y, CHANGO.rapido * .8, true); return; }
    a.ruta ??= camina(t, a.casa!, q => libre(t, q), 26); if (!this.sigue(t, a, a.ruta, CHANGO.rapido, true)) return;
    // No hay por dónde llegar, o ya pusieron algo ahí: aparece en lo libre más cercano y ese es su lugar.
    a.x = x; a.y = y; saca(t, a); a.casa = ij(a.x, a.y); a.ruta = undefined; this.pasa('se_va', { isla: a.isla, x: a.x, y: a.y });
  }
  private sirve(t: Tierra, i: number, j: Jugador, que: 'hacha' | 'pico' | 'mano') {
    const c = t.cosa[i]; if (que === 'hacha') return c === C.arbol || c === C.palmera_sola; if (que === 'pico') return c === C.roca || (c === C.veta_cobre || c === C.veta_hierro) && j.niv.pico >= (NATURAL[c as 1]!.pide ?? 0);
    return c === C.arbusto || c === C.fruto || c === C.hierba || c === C.trigo || c === C.palmera || (c === C.trigal || c === C.platanar) && !t.crece.has(i);
  }
  private escogeTarea(a: Criatura, t: Tierra, due: Jugador, que: 'hacha' | 'pico' | 'mano') {
    const X = Math.floor(due.x), Y = Math.floor(due.y), otros = new Set(this.animales.filter(q => q !== a && q.tipo === 'chango').map(q => q.meta)), l: [number, number][] = [];
    for (let b = -7; b <= 7; b++) for (let p = -7; p <= 7; p++) { const i = (Y + b) * N + X + p; if (i >= 0 && i < N * N && !otros.has(i) && !t.zona[i] && this.sirve(t, i, due, que)) l.push([i, lejos(px(i), py(i), a.x, a.y) + lejos(px(i), py(i), due.x, due.y) * .6]); }
    l.sort((p, q) => p[1] - q[1]); const yo = ij(a.x, a.y); for (const [i] of l.slice(0, 4)) { const d = camina(t, i, q => libre(t, q), 22); if (d[yo] >= 0 || VECINOS.some(([p, q]) => d[yo + p + q * N] >= 0)) { a.meta = i; a.ruta = d; return; } }
  }

  // ---- Don Rancio
  private rancio(a: Criatura, t: Tierra) {
    if (a.est === 'vencido' || a.est === 'espera') { const j = this.cercano(a, 6); if (j) a.dir = Math.atan2(j.y - a.y, j.x - a.x); return; }
    const j = this.cercano(a, 20), R = RANCIO;
    if (!j) { a.est = 'espera'; a.vida = a.max = R.vida; a.furia = false; a.x = px(a.casa!); a.y = py(a.casa!); this.tiros = []; for (const q of this.animales) if (q.tipo === 'jabali' && q.isla === 'puerto') q.furia = false; this.pasa('rancio_gana'); return; }
    const r = lejos(a.x, a.y, j.x, j.y), rabia = a.vida <= a.max / 2; if (rabia && !a.furia) { a.furia = true; a.est = 'llama'; a.t = 1.1; this.pasa('rancio_furia', { isla: a.isla, x: a.x, y: a.y }); return; }
    if (a.est === 'llama') { if (a.t <= 0) { for (const s of [-3, 3]) { const q = this.nace('jabali', 'puerto', a.x + s, a.y + 1, 16, { est: 'hoyo', t: .5, furia: true }); saca(t, q); this.animales.push(q); } a.est = 'busca'; a.t = .5; } return; }
    if (a.est === 'pala') { if (a.t <= 0) { this.pasa('pala', { isla: a.isla, x: a.x, y: a.y, d: a.dir }); for (const q of this.gente.values()) if (!q.caido && q.isla === a.isla && lejos(q.x, q.y, a.x, a.y) < 2.15 && Math.abs(giro(Math.atan2(q.y - a.y, q.x - a.x), a.dir)) < 1.15) this.hiere(q, R.golpe, a.x, a.y, 'rancio'); a.est = 'aturde'; a.t = rabia ? .55 : .9; } return; }
    if (a.est === 'tira') { a.dir = Math.atan2(j.y - a.y, j.x - a.x); if (a.t <= 0) { const n = rabia ? 5 : 3; for (let k = 0; k < n; k++) { const g = a.dir + (k - (n - 1) / 2) * .3, v = 5.2; this.tiros.push({ id: this.id++, isla: a.isla, x: a.x + Math.cos(g) * .5, y: a.y + Math.sin(g) * .5 - .2, vx: Math.cos(g) * v, vy: Math.sin(g) * v, t: 2.2, golpe: R.golpe / 2 }); } this.pasa('avienta', { isla: a.isla, x: a.x, y: a.y }); a.est = 'aturde'; a.t = rabia ? .6 : .95; } return; }
    if (a.est === 'avisa') { if (a.t <= 0) { a.est = 'carga'; a.t = .5; this.pasa('carga', { isla: a.isla, x: a.x, y: a.y }); } return; }
    if (a.est === 'carga') { a.anda = true; const topo = desliza(t, a, Math.cos(a.dir) * 9 * PASO, Math.sin(a.dir) * 9 * PASO, false, .3); for (const q of this.gente.values()) if (!q.caido && q.isla === a.isla && lejos(q.x, q.y, a.x, a.y) < .85) this.hiere(q, R.golpe, a.x, a.y, 'rancio'); if (topo || a.t <= 0) { a.est = 'aturde'; a.t = topo ? 1.4 : .8; } return; }
    if (a.est === 'aturde') { if (a.t <= 0) { a.est = 'busca'; a.t = rabia ? this.azar.entre(.6, 1.3) : this.azar.entre(1, 2); } return; } a.abierto = 0;
    if (r < 1.7 && a.t < (rabia ? .9 : 1.3)) { a.est = 'pala'; a.t = rabia ? .42 : .58; a.dir = Math.atan2(j.y - a.y, j.x - a.x); return; }
    if (a.t <= 0) { if (r > 3 && this.azar.si(.6)) { a.est = 'tira'; a.t = .6; } else if (this.recto(t, a, j, false)) { a.est = 'avisa'; a.t = .6; a.dir = Math.atan2(j.y - a.y, j.x - a.x); } else a.t = .5; return; }
    this.sigue(t, a, this.campo(j, false), R.rapido * (rabia ? 1.3 : 1), false);
  }
  private mueveTiros() {
    if (!this.tiros.length) return; for (const b of this.tiros) { b.t -= PASO; b.x += b.vx * PASO; b.y += b.vy * PASO; const t = this.tierra(b.isla), c = t.cosa[ij(b.x, b.y)]; if (c && esSolida(c) || b.t <= 0) { b.t = 0; this.pasa('migas', { isla: b.isla, x: b.x, y: b.y }); continue; } for (const j of this.gente.values()) if (!j.caido && j.isla === b.isla && lejos(j.x, j.y - .2, b.x, b.y) < .5) { this.hiere(j, b.golpe, b.x - b.vx * .1, b.y - b.vy * .1, 'rancio'); b.t = 0; break; } }
    this.tiros = this.tiros.filter(b => b.t > 0);
  }
  /** Le pega a un animal. `de` es quien se lleva lo que suelte. */
  lastima(a: Criatura, n: number, x: number, y: number, de: Jugador | null, empuja = 1) {
    if (a.vida <= 0 || a.est === 'vencido' || a.est === 'espera' || a.est === 'hoyo') return; const d = lejos(a.x, a.y, x, y) || 1;
    // Don Rancio se cubre con la charola: solo queda abierto un momento después de atacar, y en cada descuido aguanta hasta cierto daño.
    if (a.tipo === 'rancio') { const queda = a.est === 'aturde' ? RANCIO.descuido - (a.abierto ?? 0) : 0; if (queda <= 0) { this.pasa('charola', { isla: a.isla, x: a.x, y: a.y }); return; } n = Math.min(n, queda); a.abierto = (a.abierto ?? 0) + n; if (a.abierto >= RANCIO.descuido) a.t = Math.min(a.t, .25); }
    a.vida -= n; a.herido = .18; if (a.tipo === 'jabali') { a.ex = (a.x - x) / d * 7 * empuja; a.ey = (a.y - y) / d * 7 * empuja; if (a.est === 'avisa' && empuja >= 1) { a.est = 'aturde'; a.t = .45; } }
    this.pasa('pega', { isla: a.isla, x: a.x, y: a.y, n, i: a.id }); if (a.vida > 0) return;
    if (a.tipo === 'rancio') {
      a.vida = 1; a.est = 'vencido'; a.furia = false; this.mapa.vencio = true; this.tiros = []; for (const q of this.animales) if (q.tipo === 'jabali' && q.isla === 'puerto') q.vida = 0; for (const j of this.gente.values()) j.gano = true; this.pasa('gana', { isla: a.isla, x: a.x, y: a.y }); return;
    }
    this.pasa('muere', { isla: a.isla, x: a.x, y: a.y }); const para = de ?? this.cercano(a, 9); if (para) { const k = this.azar.entero(1, 2); suma(para.bolsa, 'trigo', k); this.pasa('da', { j: para.id, isla: a.isla, x: a.x, y: a.y, c: 'trigo', n: k }); }
  }

  // ---- el terreno
  /** Golpes que le quedan a lo que hay en una casilla, de 0 a 1. */
  entero(t: Tierra, i: number) { const d = t.dano.get(i), n = NATURAL[t.cosa[i] as 1]; return d && n ? d.vida / n.vida : 1; }
  private golpea(t: Tierra, i: number, n: number, j: Jugador) {
    const c = t.cosa[i], q = NATURAL[c as 1]; if (!q) return; const d = t.dano.get(i) ?? { vida: q.vida, hasta: 0 }; d.vida -= n; d.hasta = this.mapa.t + 9;
    if (d.vida > 0) { t.dano.set(i, d); this.pasa('toque', { isla: t.isla, x: px(i), y: py(i), i, c: q.con, n: c, d: d.vida }); return; }
    t.dano.delete(i); t.crece.delete(i); t.cosa[i] = q.queda ?? 0; if (q.tarda) t.crece.set(i, [Math.round(q.tarda * this.azar.entre(.8, 1.25)), q.vuelve!]); cambia(t, i); this.pasa('rompe', { isla: t.isla, x: px(i), y: py(i), i, c: q.con, n: c });
    const f = c === C.fruto ? BIOMA[t.bioma].fruto : undefined, da: [Cosa, number, number][] = f ? [[f.cosa, ...f.da]] : q.da; if (c === C.fruto && !f) return;
    for (const [cosa, a, b] of da) { const k = this.azar.entero(a, b); if (k) { suma(j.bolsa, cosa, k); this.pasa('da', { j: j.id, isla: t.isla, x: px(i), y: py(i), c: cosa, n: k }); } }
  }
  private cosecha(t: Tierra, i: number, j: Jugador) { const p = PIEZA_DE[t.cosa[i]], d = p && PIEZA[p]; if (!d?.da || t.crece.has(i)) return; t.crece.set(i, [d.tarda!, t.cosa[i]]); cambia(t, i); suma(j.bolsa, d.da[0], d.da[1]); this.pasa('rompe', { isla: t.isla, x: px(i), y: py(i), i, c: 'mano', n: t.cosa[i] }); this.pasa('da', { j: j.id, isla: t.isla, x: px(i), y: py(i), c: d.da[0], n: d.da[1] }); }

  // ---- órdenes
  private posa(j: Jugador, p: Pose, cansa = GOLPE_CADA) { j.pose = p; j.poseT = 0; j.cansa = cansa; }
  hay(isla: Isla, c: number) { return this.tierra(isla).cosa.includes(c); }
  pistasLeidas() { let n = 0; for (let k = 0; k < PISTAS; k++) if (this.mapa.pistas >> k & 1) n++; return n; }
  /** Por qué no se puede poner una pieza ahí, o nada si sí se puede. */
  noCabe(j: Jugador, p: Pieza, i: number): Queja {
    if (j.isla === 'mar') return 'En el barco no se construye'; const t = this.tierra(j.isla), d = PIEZA[p], u = t.suelo[i], c = t.cosa[i]; const no = this.noSabe(j, p); if (no) return no; if (!alcanza(j.bolsa, d.pide)) return diceFaltan(j.bolsa, d.pide);
    if (i < 0 || i >= N * N || lejos(px(i), py(i), j.x, j.y) > 4.6) return 'Queda muy lejos';
    if (d.agua) return u !== S.agua || c ? 'El barco va en el agua' : !VECINOS.some(([a, b]) => libre(t, i + a + b * N)) ? 'Ponlo junto a la orilla' : null;
    if (t.zona[i]) return 'Eso es del pueblo. Construye afuera'; if (esAgua(u)) return 'Ahí hay agua'; if (!pisable(u)) return 'Ahí hay lava'; if (u === S.hielo) return 'El hielo no aguanta'; if (j.isla === 'puerto' && (u === S.empedrado || u === S.tablas)) return 'Don Rancio no te deja construir en su plaza';
    const estorba = c !== C.nada && c !== C.hierba && c !== C.flor && c !== C.piedrita && c !== C.trigo;
    if (p === 'piso') return t.piso[i] ? 'Ahí ya hay piso' : c && NATURAL[c as 1] && estorba ? 'Primero quita lo que hay' : c === C.trigal || c === C.platanar ? 'Ahí hay un campo' : null;
    if (estorba) return 'Ahí ya hay algo'; if (d.campo && (t.piso[i] || u === S.arena || u === S.roca || u === S.lodo || u === S.empedrado || u === S.tablas)) return 'Siembra en pasto o tierra';
    if (d.solida && this.pisan(j.isla, i)) return 'Alguien está parado ahí'; return null;
  }
  private pisan(isla: Isla, i: number) { const x = px(i), y = py(i); for (const q of [...this.gente.values(), ...this.animales]) if (q.isla === isla && !(q as Jugador).caido && Math.abs(q.x - x) < .5 + CUERPO && Math.abs(q.y - y) < .5 + CUERPO * .7) return true; return false; }
  /** Lo que falta para poder hacer una pieza, sin contar materiales. */
  noSabe(j: Jugador, p: Pieza): Queja { const d = PIEZA[p]; if (d.plano && !this.mapa.planos[d.plano]) return d.plano === 'trampa' ? 'Doña Marea tiene el plano. Vive donde hay cobre' : 'El Herrero Tuerto tiene las semillas. Vive donde hay hierro'; if (d.banco && !this.hay(j.isla, C.banco)) return 'Pon una mesa de trabajo en esta isla'; return null; }
  noForja(j: Jugador, u: keyof typeof UTIL): Queja {
    const d = UTIL[u], n = Math.max(d.desde, j.niv[u] + 1); if (n > 3) return 'Ya es de lo mejor'; if (d.fragua && !this.cercaDe(this.tierra(j.isla), j.x, j.y, C.fragua, 3.2)) return 'Se forja junto a la fragua'; return alcanza(j.bolsa, d.pide[n]!) ? null : diceFaltan(j.bolsa, d.pide[n]!);
  }
  /** Por qué no puede salir al mar. */
  noZarpa(j: Jugador): Queja { return j.isla === 'mar' ? 'Ya andas en el mar' : this.cercaDe(this.tierra(j.isla), j.x, j.y, C.barco, 2.6) ? null : 'Acércate al barco'; }
  /** Por qué no puede bajar en esa isla. */
  noBaja(j: Jugador, a: Isla): Queja { if (j.isla !== 'mar') return 'No andas en el mar'; if (costaCerca(this, j.x, j.y)?.isla !== a) return 'Acércate a la costa'; return a === 'puerto' && this.pistasLeidas() < PISTAS ? `La bruma no te deja pasar. Junta las ${PISTAS} hojas de la bitácora: llevas ${this.pistasLeidas()}` : null; }

  /** Alguien hace algo. Regresa por qué no se pudo, o nada si salió bien. */
  ordena(id: string, o: Orden): Queja {
    const j = this.gente.get(id); if (!j || this.fin) return 'No estás en este mapa'; if (j.caido) return 'Espera tantito'; const t = this.tierra(j.isla), m = this.mapa;
    const lejosDe = (i: number, r = ALCANZA) => !(i >= 0 && i < N * N) || lejos(px(i), py(i), j.x, j.y) > r, aqui = { j: j.id, isla: j.isla };
    if (j.duerme >= 0 && o.q !== 'levanta') { j.duerme = -1; j.duermeT = 0; }
    if (o.q !== 'pesca' && o.q !== 'manda') j.pesca = null; if (j.isla === 'mar' && !EN_MAR.has(o.q)) return 'Primero baja a tierra';
    switch (o.q) {
      case 'pica': {
        if (lejosDe(o.i)) return 'Queda muy lejos'; const c = t.cosa[o.i], q = NATURAL[c as 1], fuerte = j.efectos.fuerte ? 1 : 0; j.dir = Math.atan2(py(o.i) - j.y, px(o.i) - j.x);
        if (c === C.trigal || c === C.platanar) { if (t.crece.has(o.i)) return 'Todavía no está listo'; this.posa(j, 'mano', .3); j.oficio = { que: 'mano', hasta: m.t + 25 }; this.cosecha(t, o.i, j); return null; }
        if (!q) return 'Ahí no hay nada que picar'; if (t.zona[o.i] && c !== C.flor) return 'Eso es del pueblo'; if (q.pide && j.niv.pico < q.pide) { return `Necesitas un pico de ${['', 'piedra', 'cobre'][q.pide]}`; }
        const util = q.con !== 'mano' && j.niv[q.con] > 0; this.posa(j, util ? q.con as Pose : 'mano', q.con === 'mano' ? .26 : GOLPE_CADA); j.oficio = { que: q.con, hasta: m.t + 25 };
        this.golpea(t, o.i, q.con === 'mano' ? GOLPE.mano + fuerte : GOLPE[q.con][j.niv[q.con]] + fuerte, j); return null;
      }
      case 'ataca': {
        const arma = j.niv.espada ? 'espada' : j.niv.lanza ? 'lanza' : 'puno', alc = arma === 'puno' ? ALCANCE.mano : ALCANCE[arma], n = (arma === 'puno' ? GOLPE.puno : GOLPE[arma][j.niv[arma]]) * (j.efectos.fuerte ? 1.5 : 1) * (j.efectos.enchilado ? 1.35 : 1); j.dir = o.d; this.posa(j, arma, arma === 'espada' ? .38 : arma === 'lanza' ? .48 : .36);
        let dio = false; for (const a of [...this.animales]) { if (a.isla !== j.isla || a.tipo === 'chango') continue; const r = lejos(a.x, a.y, j.x, j.y); if (r > alc + .35 || r > .5 && Math.abs(giro(Math.atan2(a.y - j.y, a.x - j.x), o.d)) > (arma === 'lanza' ? .55 : 1.1)) continue; this.lastima(a, n, j.x, j.y, j); dio = true; if (arma !== 'espada') break; }
        this.pasa('tajo', { ...aqui, x: j.x, y: j.y, c: arma, n: dio ? 1 : 0, d: o.d }); return null;
      }
      case 'pesca': { if (!j.niv.cana) return 'Necesitas una caña'; if (j.isla === 'mar') { if (j.pesca) return null; if (!j.lejos && Math.hypot(j.vx ?? 0, j.vy ?? 0) > 1.6) return 'Frena el barco para pescar'; const p = PICA[j.niv.cana] as readonly [number, number]; j.pesca = { i: 0, falta: this.azar.entre(p[0], p[1]) }; this.posa(j, 'pesca', .5); this.pasa('lanza_cana', { ...aqui, x: j.x, y: j.y }); return null; } if (!esAgua(t.suelo[o.i] ?? 9) || t.cosa[o.i] || lejosDe(o.i, 3.4)) return 'Párate frente al agua'; if (j.pesca) return null; const p = PICA[j.niv.cana] as readonly [number, number]; j.pesca = { i: o.i, falta: this.azar.entre(p[0], p[1]) }; j.dir = Math.atan2(py(o.i) - j.y, px(o.i) - j.x); this.posa(j, 'pesca', .5); this.pasa('lanza_cana', { ...aqui, x: px(o.i), y: py(o.i) }); return null; }
      case 'dale': { const a = this.animales.find(q => q.id === o.c && q.tipo === 'chango' && q.isla === j.isla); if (!a || lejos(a.x, a.y, j.x, j.y) > ALCANZA + .6) return 'El chango ya no está cerca'; if (a.dueno) return `${a.nombre} ya tiene panadero`; if ((j.bolsa.platano ?? 0) < CHANGO.pide) return `Pide ${CHANGO.pide} plátanos. Llevas ${j.bolsa.platano ?? 0}`; suma(j.bolsa, 'platano', -CHANGO.pide); a.dueno = j.id; a.est = 'sigue'; a.meta = undefined; a.t = .5; this.posa(j, 'mano'); this.pasa('amigo', { ...aqui, x: a.x, y: a.y, c: a.nombre, i: a.id }); return null; }
      case 'suelta': { const a = this.animales.find(q => q.id === o.c && q.dueno === j.id); if (!a) return 'Ese chango no es tuyo'; delete a.dueno; delete a.orden; a.casa = ij(a.x, a.y); a.est = 'vaga'; a.t = 1; return null; }
      case 'manda': {
        if (!ENCARGOS.includes(o.e)) return 'Esa orden no la entiende'; const l = this.animales.filter(a => a.tipo === 'chango' && a.dueno === j.id && a.isla === j.isla && (o.c < 0 || a.id === o.c)); if (!l.length) return o.c < 0 ? 'No tienes changos en esta isla' : 'Ese chango no es tuyo';
        // Los que se quedan se reparten alrededor de su panadero, cada quien en su casilla.
        const d = o.e === 'espera' ? this.campo(j, true) : null, X = Math.floor(j.x), Y = Math.floor(j.y), sitios: number[] = []; if (d) { const ya = new Set(this.animales.filter(a => a.orden === 'espera' && a.isla === j.isla && !l.includes(a)).map(a => a.casa)); for (let b = -3; b <= 3; b++) for (let p = -3; p <= 3; p++) { const i = (Y + b) * N + X + p; if (i >= 0 && i < N * N && d[i] > 0 && d[i] < 5 && libre(t, i, false) && !ya.has(i)) sitios.push(i); } sitios.sort((p, q) => lejos(px(p), py(p), j.x, j.y) - lejos(px(q), py(q), j.x, j.y)); }
        l.forEach((a, k) => { if (o.e === 'sigue') delete a.orden; else a.orden = o.e; a.meta = undefined; a.ruta = undefined; a.t = 0; if (d) a.casa = sitios[k] ?? ij(j.x, j.y); }); this.pasa('manda', { ...aqui, x: l[0].x, y: l[0].y, c: o.e, n: l.length, i: l[0].id }); return null;
      }
      case 'botella': { if (t.cosa[o.i] !== C.botella || lejosDe(o.i)) return 'Ahí no hay botella'; const k = ISLAS.indexOf(j.isla); t.cosa[o.i] = 0; cambia(t, o.i); m.pistas |= 1 << k; this.posa(j, 'mano'); this.pasa('hoja', { ...aqui, x: px(o.i), y: py(o.i), n: k }); return null; }
      case 'duerme': {
        if (t.cosa[o.i] !== C.cama || lejosDe(o.i)) return 'Acércate a la cama'; if (this.hora < DIA - 12) return 'Todavía no tienes sueño. Duerme cuando anochezca';
        if (!t.techo[o.i] && this.animales.some(a => a.tipo === 'jabali' && a.isla === j.isla && lejos(a.x, a.y, j.x, j.y) < 8)) return 'Hay jabalíes cerca'; j.duerme = o.i; j.duermeT = 0; this.pasa('se_acuesta', { ...aqui }); return null;
      }
      case 'levanta': if (j.duerme >= 0) { j.duerme = -1; j.duermeT = 0; } return null;
      case 'construye': {
        const no = this.noCabe(j, o.p, o.i); if (no) return no; const d = PIEZA[o.p]; paga(j.bolsa, d.pide); t.dano.delete(o.i); j.dir = Math.atan2(py(o.i) - j.y, px(o.i) - j.x); this.posa(j, 'mano', .1);
        if (o.p === 'piso') { t.piso[o.i] = 1; if (NATURAL[t.cosa[o.i] as 1]) t.cosa[o.i] = 0; t.crece.delete(o.i); } else { t.cosa[o.i] = d.cosa; t.crece.delete(o.i); if (d.tarda) t.crece.set(o.i, [d.tarda, d.cosa]); if (o.p === 'cofre') { t.cofres.set(o.i, {}); m.cofre = { isla: j.isla, i: o.i }; } if (o.p === 'barco') m.barco = true; }
        techa(t); cambia(t, o.i); this.pasa('pone', { ...aqui, x: px(o.i), y: py(o.i), c: o.p, i: o.i }); return null;
      }
      case 'quita': {
        if (lejosDe(o.i, 4.6)) return 'Queda muy lejos'; const p = PIEZA_DE[t.cosa[o.i]]; if (!p && !t.piso[o.i]) return 'Solo quitas lo que alguien construyó'; const c = t.cofres.get(o.i); if (c && Object.keys(c).length) return 'Vacía el cofre antes de quitarlo';
        const pide = PIEZA[p ?? 'piso'].pide; if (p) { t.cosa[o.i] = 0; t.crece.delete(o.i); t.cofres.delete(o.i); } else t.piso[o.i] = 0; for (const [k, n] of Object.entries(pide) as [Cosa, number][]) { suma(j.bolsa, k, n); this.pasa('da', { ...aqui, x: px(o.i), y: py(o.i), c: k, n }); }
        if (p === 'barco') m.barco = ISLAS.some(q => m.islas[q]?.cosa.includes(C.barco)); techa(t); cambia(t, o.i); this.posa(j, 'mano', .1); this.pasa('quita', { ...aqui, x: px(o.i), y: py(o.i), c: p ?? 'piso', i: o.i }); return null;
      }
      case 'hornea': { if (t.cosa[o.i] !== C.horno || lejosDe(o.i, 2.8)) return 'Acércate al horno'; const r = RECETAS[o.r]; if (!alcanza(j.bolsa, r.pide)) return diceFaltan(j.bolsa, r.pide); paga(j.bolsa, r.pide); const n = m.vencio ? 2 : 1; suma(j.bolsa, o.r, n); this.pasa('hornea', { ...aqui, x: px(o.i), y: py(o.i), c: o.r, n, i: o.i }); return null; }
      case 'util': { const no = this.noForja(j, o.u); if (no) return no; const d = UTIL[o.u], n = Math.max(d.desde, j.niv[o.u] + 1); paga(j.bolsa, d.pide[n]!); j.niv[o.u] = n; this.pasa('util', { ...aqui, x: j.x, y: j.y, c: nombreUtil(o.u, n), n }); return null; }
      case 'trueca': {
        const q = this.aldea.trato[o.o], r = q.tratos[o.n]; if (!r || j.isla !== q.isla || lejos(j.x, j.y, px(t.gente), py(t.gente)) > 3.4) return `Acércate a ${q.nombre}`; if (r.plano && m.planos[r.plano]) return 'Ya lo tienes'; if (!alcanza(j.bolsa, r.da)) return diceFaltan(j.bolsa, r.da);
        paga(j.bolsa, r.da); if (r.recibe) for (const [k, n] of Object.entries(r.recibe) as [Cosa, number][]) { suma(j.bolsa, k, n); this.pasa('da', { ...aqui, x: px(t.gente), y: py(t.gente), c: k, n }); } if (r.plano) { m.planos[r.plano as Plano] = true; this.pasa('plano', { ...aqui, c: r.plano }); } this.pasa('trueque', aqui); return null;
      }
      case 'come': {
        const c = COMIDA[o.c]; if (!c) return 'Eso no se come'; if (!(j.bolsa[o.c]! > 0)) return `Ya no te queda ${NOMBRE_COSA[o.c][0]}`; if (j.hambre > HAMBRE_MAX - 2 && j.vida > VIDA_MAX - 1 && !c.efecto) return 'Ya no te cabe más'; suma(j.bolsa, o.c, -1);
        const mesa = t.cosa[ij(j.x, j.y)] === C.silla && VECINOS.some(([a, b]) => t.cosa[ij(j.x, j.y) + a + b * N] === C.mesa) ? 1.3 : 1; j.hambre = Math.min(HAMBRE_MAX, j.hambre + c.hambre * mesa); j.vida = Math.min(VIDA_MAX, j.vida + c.vida * mesa); if (c.efecto) j.efectos[c.efecto] = c.dura!; this.posa(j, 'come', .35); this.pasa('come', { ...aqui, x: j.x, y: j.y, c: o.c }); return null;
      }
      case 'guarda': case 'saca': {
        const b = t.cofres.get(o.i); if (!b || lejosDe(o.i, 2.8)) return 'Acércate al cofre'; const [de, a] = o.q === 'guarda' ? [j.bolsa, b] : [b, j.bolsa], n = Math.min(Math.floor(o.n), de[o.c] ?? 0); if (!(n > 0)) return 'Ya no queda'; suma(de, o.c, -n); suma(a, o.c, n); t.cambios.add(o.i); this.pasa(o.q, { ...aqui, c: o.c, n }); return null;
      }
      case 'zarpa': {
        const no = this.noZarpa(j); if (no) return no; const de = j.isla, s = this.sitio(de); let b = -1, n = 9; const X = Math.floor(j.x), Y = Math.floor(j.y); for (let q = -3; q <= 3; q++) for (let p = -3; p <= 3; p++) { const i = (Y + q) * N + X + p, v = lejos(px(i), py(i), j.x, j.y); if (t.cosa[i] === C.barco && v < n) { n = v; b = i; } }
        const van = this.animales.filter(a => a.tipo === 'chango' && a.dueno === j.id && a.isla === de && a.orden !== 'espera' && lejos(a.x, a.y, j.x, j.y) < 12), quedan = this.animales.filter(a => a.tipo === 'chango' && a.dueno === j.id && a.isla === de && a.orden === 'espera').length, p = salida(this, s, b); j.desde = de; j.isla = 'mar'; j.x = p.x; j.y = p.y; j.dir = p.dir; j.vx = Math.cos(p.dir); j.vy = Math.sin(p.dir); j.ex = j.ey = 0; j.oficio = null; j.techado = j.alFuego = false; j.pose = 'quieto';
        for (const a of van) { a.isla = 'mar'; a.x = j.x; a.y = j.y; a.meta = undefined; a.ruta = undefined; } this.campos.clear(); this.pasa('zarpa', { j: j.id, c: de, ...(quedan && { n: quedan }) }); this.pasa('mudanza', { j: j.id }); return null;
      }
      case 'desembarca': {
        const no = this.noBaja(j, o.a); if (no) return no; const s = this.sitio(o.a), u = this.tierra(o.a), { pie, barco } = atraque(u, s, j.x, j.y); if (u.orilla !== barco && u.cosa[u.orilla] === C.barco) { u.cosa[u.orilla] = 0; cambia(u, u.orilla); } u.orilla = barco; if (u.cosa[barco] !== C.barco) { u.cosa[barco] = C.barco; cambia(u, barco); } m.barco = true;
        j.isla = o.a; j.x = px(pie); j.y = py(pie); j.vx = j.vy = 0; saca(u, j); j.dir = Math.atan2(py(pie) - py(barco), px(pie) - px(barco)); j.ex = j.ey = 0; this.llegaA(j);
        for (const a of this.animales) if (a.tipo === 'chango' && a.dueno === j.id && a.isla === 'mar') { a.isla = o.a; a.x = j.x + this.azar.entre(-1, 1); a.y = j.y - .5; saca(u, a); a.meta = undefined; a.ruta = undefined; } this.campos.clear(); this.pasa('viaja', { j: j.id, isla: o.a, c: o.a }); this.pasa('mudanza', { j: j.id }); return null;
      }
      case 'choca': { if (j.isla !== 'mar') return null; if (j.herido > 0) return null; const n = Math.round(Math.min(12, Math.max(4, o.f * 1.6)) * (1 - CUBRE[j.niv.armadura])); j.herido = 1.2; j.sano = 0; this.pasa('encalla', { ...aqui, x: j.x, y: j.y, n }); this.pasa('golpe', { ...aqui, x: j.x, y: j.y, n }); this.quita(j, n, 'mar'); return null; }
      case 'baul': {
        if (t.cosa[o.i] !== C.baul || lejosDe(o.i)) return 'Ahí no hay baúl'; t.cosa[o.i] = 0; cambia(t, o.i); this.posa(j, 'mano'); const a = this.azar, p = this.sitio(j.isla).peligro, l: [Cosa, number][] = [['cobre', a.entero(3, 5) + p], [a.si(.5) ? 'vino' : 'trigo', a.entero(2, 4)]]; if (p > 1) l.push(['hierro', a.entero(1, 3) + p]); if (a.si(.35 + p * .12)) l.push(['perla', 1]);
        for (const [c, n] of l) { suma(j.bolsa, c, n); this.pasa('da', { ...aqui, x: px(o.i), y: py(o.i), c, n }); } this.pasa('baul', { ...aqui, x: px(o.i), y: py(o.i) }); return null;
      }
      case 'detalle': { const d = DETALLES[o.d]; if (!d) return 'Eso no se puede hacer'; if (d.fragua && !this.cercaDe(t, j.x, j.y, C.fragua, 3.2)) return 'Se forja junto a la fragua'; if (!alcanza(j.bolsa, d.pide)) return diceFaltan(j.bolsa, d.pide); paga(j.bolsa, d.pide); suma(j.bolsa, o.d, 1); this.posa(j, 'mano', .3); this.pasa('detalle', { ...aqui, x: j.x, y: j.y, c: o.d }); return null; }
      case 'aspecto': { const a = completa(o.a); if (clave(a) === clave(j.aspecto)) return null; j.aspecto = a; this.pasa('aspecto', { j: j.id }); return null; }
      case 'saluda': case 'platica': case 'regala': case 'coquetea': case 'declara': case 'propone': case 'boda': case 'besa': case 'termina': case 'celos': { const no = trata(this, j, o); this.vecindad = null; if (!no && o.q === 'saluda') this.pasa('saluda', { j: j.id, c: o.v }); return no; }
      case 'reta': { const a = this.animales.find(q => q.tipo === 'rancio'); if (!a || j.isla !== 'puerto' || a.est !== 'espera') return 'Ahora no'; const n = this.despiertos.filter(q => q.isla === 'puerto').length; a.max = a.vida = RANCIO.vida + RANCIO.porAmigo * (n - 1); a.est = 'busca'; a.t = 1.2; a.furia = false; this.pasa('reta', { isla: 'puerto', x: a.x, y: a.y }); return null; }
    }
  }

  // ---- guardar
  guarda(ahora = Date.now()): MapaGuardado {
    const m = this.mapa; for (const j of this.gente.values()) m.donde[j.id] = aqui(j); if (this.nieblaV || m.mar) m.mar = aTira(this.niebla); m.azar = this.azar.s; m.cuando = ahora;
    return { ...m, clima: { ...m.clima }, t: r2(m.t), islas: Object.fromEntries(Object.entries(m.islas).map(([k, t]) => [k, guardaTierra(t)])), changos: this.animales.filter(a => a.tipo === 'chango').map(a => [a.casa ?? 0, a.isla, r2(a.x), r2(a.y), a.dueno ?? '', a.nombre ?? '', ENCARGOS.indexOf(a.orden ?? 'sigue')]) };
  }
}
/** Lo único que se puede hacer a bordo. */
const EN_MAR = new Set(['pesca', 'come', 'desembarca', 'choca', 'suelta', 'aspecto', 'levanta', 'util', 'detalle']);
const aqui = (j: Jugador) => ({ isla: j.isla, x: r2(j.x), y: r2(j.y), ...(j.isla === 'mar' && { desde: j.desde ?? 'naufragio' }) });
export const r2 = (n: number) => Math.round(n * 100) / 100;
export const guardaPanadero = (j: Jugador, ahora = Date.now()): Panadero => ({ id: j.id, nombre: j.nombre, aspecto: j.aspecto, vida: Math.max(1, Math.round(j.vida)), hambre: Math.round(j.hambre), bolsa: { ...j.bolsa }, niv: { ...j.niv }, efectos: Object.fromEntries(Object.entries(j.efectos).map(([k, v]) => [k, Math.round(v)])), creado: j.creado, cuando: ahora, ...(j.gano && { gano: true }) });
/** Abre un mapa guardado. Si algo no cuadra, truena: quien llama decide qué hacer. */
export function abreMapa(g: MapaGuardado): Mapa {
  if (g?.v !== 1 || typeof g.id !== 'string' || typeof g.semilla !== 'number' || typeof g.t !== 'number') throw new Error('mapa raro');
  const clima = g.clima?.que && ['despejado', 'lluvia', 'tormenta'].includes(g.clima.que) ? { ...g.clima } : { que: 'despejado' as Clima, hasta: g.t + 60, sigue: 'lluvia' as Clima };
  const c = carta(g.semilla, g.gen ?? 1), pisadas = ISLAS.reduce((n, k, i) => n | (g.islas?.[k] && k !== 'mar' ? 1 << i : 0), 0);
  return { ...structuredClone(g), pisadas: (g.pisadas ?? 0) | pisadas, vistas: (g.vistas ?? 0) | pisadas, hitos: g.hitos && typeof g.hitos === 'object' ? { ...g.hitos } : {}, clima, lazos: g.lazos && typeof g.lazos === 'object' ? structuredClone(g.lazos) : {}, islas: Object.fromEntries(ISLAS.filter(k => g.islas[k] && k !== 'mar' && c.de[k]).map(k => { const t = abreTierra(c.de[k]!, g.islas[k]!, g.semilla); if (!t.pueblo) funda(t, g.semilla, aldea(g.semilla, g.gen ?? 1).plano[k]); return [k, t]; })), changos: (g.changos ?? []).filter(([, k]) => k === 'mar' || !!c.de[k]).map(([casa, isla, x, y, dueno, nombre, orden]) => ({ id: 0, tipo: 'chango' as const, isla, x, y, dir: Math.PI / 2, vida: 20, max: 20, est: dueno ? 'sigue' as const : 'vaga' as const, t: 1, anda: false, herido: 0, ex: 0, ey: 0, cansa: 0, casa, nombre, ...(dueno && { dueno }), ...(dueno && orden && ENCARGOS[orden] && { orden: ENCARGOS[orden] }) })) };
}
