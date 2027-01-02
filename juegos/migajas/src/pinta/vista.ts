// Lo que se ve: toma el motor y lo dibuja. No cambia nada del juego, solo lee.
// Todo se pinta en un lienzo chico (un punto = un punto de arte) que se agranda parejo; las letras van en otro lienzo, nítidas.
import { enBruma } from '../motor/carta.ts';
import { ALCANCE, C, DIA, N, NATURAL, PIEZA, S as SUELO, type Cosa, type Isla, type Pieza } from '../motor/datos.ts';
import { clave, type Aspecto } from '../motor/aspecto.ts';
import { lazoDe } from '../motor/amores.ts';
import { fijo } from '../motor/azar.ts';
import { BIOMA, type Bioma } from '../motor/biomas.ts';
import type { Motor } from '../motor/motor.ts';
import { ij, lejos, px, py, type Tierra } from '../motor/mundo.ts';
import type { Blanco } from '../motor/acciones.ts';
import type { Criatura, Jugador, Suceso } from '../motor/tipos.ts';
import type { Donde, Quien } from '../motor/vecinos.ts';
import { icono } from './iconos.ts';
import { aire, pavesas, type Aire } from './aire.ts';
import * as animales from './animales.ts';
import * as cosas from './cosas.ts';
import { T } from './cosas.ts';
import * as gente from './gente.ts';
import { aLamina, lamina, laminaIcono, type Lamina } from './laminas.ts';
import { css, hex, Lienzo, R, type Rampa } from './lienzo.ts';
import { bolillo, brazo, enMano, MANO, type Mano } from './mano.ts';
import { Mar, type Cuadro } from './mar.ts';
import { Suelos } from './pisos.ts';
import { PUEBLO } from './pueblos.ts';
import { LADO, OLAS } from './suelo.ts';
import { TINTES } from './tintes.ts';

const tejados = new Map<string, { l: Lamina; sube: number; humo: readonly [number, number] | null }>();

interface Mota { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; dura: number; c: string; g: number; cae: number; icono?: Cosa; a?: string; /** Humo: crece y se deshace. */ humo?: boolean }
interface Letrero { x: number; y: number; t: number; texto: string; color: string; cosa?: Cosa }
interface Tramo { a: number; b: number; w: number; h: number; casa: number; pueblo: boolean }
/** Por dónde va cada vecino en la pantalla: persigue a su lugar sin dar brincos. */
interface Anda { x: number; y: number; dir: number; anda: boolean; paso: number }
const LUZ: [number, [number, number, number]][] = [[0, [232, 196, 176]], [10, [255, 240, 222]], [26, [255, 255, 252]], [112, [255, 252, 244]], [134, [255, 226, 184]], [146, [246, 172, 122]], [156, [128, 104, 138]], [167, [64, 78, 118]], [212, [60, 74, 114]], [224, [134, 118, 142]], [230, [232, 196, 176]]];
const bloque = (c: number) => c === C.pena || c === C.veta_cobre || c === C.veta_hierro, tabla = (c: number) => c === C.pared || c === C.puerta, tapia = (c: number) => c === C.muro_p || c === C.puerta_p, pared = (c: number) => tabla(c) || tapia(c);
/** Qué tan anchas y altas son las cosas que pueden tapar a alguien. */
const ALTAS = new Map<number, [number, number]>([[C.arbol, [46, 114]], [C.palmera, [46, 114]], [C.palmera_sola, [46, 114]], [C.fruto, [34, 76]], [C.fruto_solo, [34, 76]], [C.faro, [66, 300]], [C.pozo, [40, 98]], [C.arco, [48, 98]], [C.puesto, [48, 76]]]);
/** Donde no hay luciérnagas. */
const PELONES = new Set<Bioma>(['nevado', 'desierto', 'volcan', 'ceniza', 'sierra']);
const iguales = (q: number) => (c: number) => c === q;

/** A cuántas casillas del suelo va el nombre de la gente, arriba de la cabeza. */ const ALTO_NOMBRE = 2 - gente.BAJA / T;
export interface Extra { blanco: Blanco | null; fantasma: { pieza: Pieza | 'quitar'; i: number; no: string | null } | null; /** Sin sacudidas ni destellos. */ quieto: boolean; /** Letras de este tamaño. */ letra: number; nombres: boolean; /** A qué altura de la pantalla deben quedar los pies, para que un cuadro de abajo no tape a quien platica. */ pies?: number }

export class Vista {
  private c: HTMLCanvasElement; private cg: CanvasRenderingContext2D; private g: CanvasRenderingContext2D; private r: HTMLCanvasElement; private rg: CanvasRenderingContext2D; private luz = document.createElement('canvas'); private lg = this.luz.getContext('2d')!; private arte = document.createElement('canvas');
  /** Puntos de pantalla por punto de arte. */ e = 2; private w = 0; private h = 0; private dpr = 1; cx = 48 * T; cy = 48 * T; private ox = 0; private oy = 0; private mira = false; t = 0;
  private suelos = new Suelos(); private mar = new Mar(); private isla: Isla | null = null; private motas: Mota[] = []; private letreros: Letrero[] = []; private sacude = 0; private rayo = 0; private proxRayo = 3; private tiembla = new Map<number, number>(); private prendidos = new Map<number, number>(); private tajos: { x: number; y: number; d: number; t: number; c: string }[] = []; private paso = new Map<string | number, number>(); private semilla = 0; private andan = new Map<Quien, Anda>(); private cuerpos: [number, number][] = [];
  constructor(c: HTMLCanvasElement, r: HTMLCanvasElement) { this.c = c; this.r = r; this.cg = this.g = c.getContext('2d')!; this.rg = r.getContext('2d')!; }
  cierra() { this.suelos.cierra(); this.mar.cierra(); }

  /** Acomoda los lienzos al tamaño de la pantalla. `acerca`: -1 lejos, 0 normal, 1 cerca. */
  mide(W: number, H: number, acerca: -1 | 0 | 1 = 0) {
    const d = this.dpr = Math.min(4, window.devicePixelRatio || 1), A = W * d, B = H * d, e = Math.max(1, Math.min(Math.round(Math.sqrt(A * B / (172 * T * T)) * 2) / 2, Math.floor(Math.min(A, B) / (T * 8.2) * 2) / 2)), paso = e < 2 ? .25 : .5, q = Math.round(e * ([.8, 1, 1.25][acerca + 1] ?? 1) / paso) * paso;
    // Lejos y cerca siempre se notan: si al redondear cae en lo mismo, se mueve un paso.
    this.e = acerca && q === e ? e + acerca * paso : q; this.w = Math.ceil(A / this.e) + 2; this.h = Math.ceil(B / this.e) + 2;
    // A medios puntos, el dibujo se agranda primero al doble parejo y luego se encoge suave: así ningún punto sale más gordo que otro.
    const medio = this.e % 1 !== 0, k = medio ? Math.ceil(this.e) : 1; this.c.width = this.w * k; this.c.height = this.h * k; if (medio) { this.arte.width = this.w; this.arte.height = this.h; this.g = this.arte.getContext('2d')!; } else this.g = this.cg; this.c.style.imageRendering = medio ? 'auto' : 'pixelated';
    this.c.style.width = `${this.w * this.e / d}px`; this.c.style.height = `${this.h * this.e / d}px`; this.r.width = Math.round(A); this.r.height = Math.round(B); this.r.style.width = `${W}px`; this.r.style.height = `${H}px`; this.luz.width = Math.ceil(this.w / 4); this.luz.height = Math.ceil(this.h / 4); this.mira = false;
  }
  /** De un punto de la pantalla (en píxeles de la página) al mapa, en casillas. */
  alMapa(x: number, y: number): [number, number] { return [(this.ox + x * this.dpr / this.e) / T, (this.oy + y * this.dpr / this.e) / T]; }
  alaPantalla(x: number, y: number): [number, number] { return [(x * T - this.ox) * this.e / this.dpr, (y * T - this.oy) * this.e / this.dpr]; }
  get casilla() { return T * this.e / this.dpr; }
  centra() { this.mira = false; }

  /** Deja listo lo que se va a ver, para que al entrar no haya huecos. Dice si ya acabó. */
  prepara(m: Motor, j: Jugador): boolean {
    if (j.isla === 'mar') { const z = this.suelos.da('mar', m.tierra('mar'), -1, -1); this.suelos.avanza(24); return this.mar.prepara(m, j, !!z.cuadros.length); }
    const t = m.tierra(j.isla), X = j.x * T, Y = j.y * T, W = this.w / 2 + 40, H = this.h / 2 + 40; this.suelos.x = X / LADO; this.suelos.y = Y / LADO; let listo = true;
    for (let b = Math.floor((Y - H) / LADO); b <= (Y + H) / LADO; b++) for (let a = Math.floor((X - W) / LADO); a <= (X + W) / LADO; a++) if (!this.suelos.da(j.isla, t, a, b).cuadros.length) listo = false; this.suelos.avanza(24); return listo;
  }

  // ---- lo que acaba de pasar
  suceso(s: Suceso, yo: Jugador) {
    if (s.isla && s.isla !== yo.isla) return; const x = s.x ?? yo.x, y = s.y ?? yo.y, az = () => { this.semilla = (this.semilla * 16807 + 11) % 2147483647; return this.semilla / 2147483647; };
    const chispas = (n: number, R_: Rampa, v = 2.4, z = 8, g = 2, dura = .5) => { for (let k = 0; k < n * 1.5; k++) { const q = az() * 6.28, w = (.3 + az()) * v; this.motas.push({ x: x * T + (az() - .5) * 16, y: y * T + (az() - .5) * 10, z: z * 2 + az() * 12, vx: Math.cos(q) * w * 24, vy: Math.sin(q) * w * 14, vz: 60 + az() * 100, t: 0, dura: dura * (.6 + az() * .8), c: css(R_[1 + Math.floor(az() * 4)]), g: 1 + Math.floor(az() * g * 1.7), cae: 380 }); } };
    const humo = (n: number, c: string, sube = 14) => { for (let k = 0; k < n * 1.4; k++) this.motas.push({ x: x * T + (az() - .5) * 36, y: y * T + (az() - .5) * 16, z: 4 + az() * 10, vx: (az() - .5) * 44, vy: (az() - .5) * 20, vz: sube * 2 * (.5 + az()), t: 0, dura: .4 + az() * .6, c, g: 4 + Math.floor(az() * 5), cae: 0, humo: true }); };
    const corazones = (n: number) => { for (let k = 0; k < n; k++) this.motas.push({ x: x * T + (az() - .5) * 44, y: y * T, z: 34 + az() * 34, vx: (az() - .5) * 24, vy: 0, vz: 44 + az() * 30, t: 0, dura: 1.1 + az() * .6, c: '', g: 9, cae: 0 }); };
    const dice = (texto: string, color: string, cosa?: Cosa) => { const junto = this.letreros.filter(l => l.t < .5 && Math.abs(l.x - x) < 1.2 && Math.abs(l.y - y) < 1.5).length; this.letreros.push({ x, y: y - .9 - junto * .42, t: 0, texto, color, cosa }); };
    const SANGRE: Rampa = [R.rojo[0], R.rojo[0], R.rojo[1], R.rojo[1], R.rojo[2]], de = (c: number): Rampa => c === C.arbol || c === C.tronco || c === C.palmera_sola ? R.corteza : c === C.veta_cobre ? R.cobre : c === C.veta_hierro ? R.hierro : c === C.roca || c === C.piedrita ? R.piedra : c === C.pena ? TINTES[this.bioma].pena : c === C.trigo || c === C.trigal ? R.trigo : c === C.arbusto ? R.baya : c === C.baul ? R.madera : TINTES[this.bioma].verde;
    switch (s.q) {
      case 'encalla': chispas(16, R.madera, 3.4, 8, 3, .8); chispas(18, R.azul, 3.6, 4, 2, .7); this.sacude = 1.2; break; case 'resto': chispas(14, R.azul, 2.6, 4, 2, .6); break; case 'baul': chispas(22, R.oro, 3.2, 16, 2, 1); humo(5, 'rgb(236 226 206 / .4)'); break;
      case 'toque': this.tiembla.set(s.i!, this.t); chispas(s.c === 'mano' ? 3 : 5, de(s.n!), 2, s.n === C.arbol ? 14 : 8); if (s.n === C.arbol) for (let k = 0; k < 3; k++) this.hojita(x, y, az); break;
      case 'rompe': chispas(s.c === 'mano' ? 6 : 14, de(s.n!), 3, 10, 3, .7); if (s.n === C.arbol) for (let k = 0; k < 24; k++) this.hojita(x, y, az); humo(4, 'rgb(236 226 206 / .3)'); break;
      case 'da': if (s.j === yo.id) dice(`+${s.n}`, '#fff3d6', s.c as Cosa); this.motas.push({ x: x * T, y: y * T, z: 20, vx: 0, vy: 0, vz: 120, t: 0, dura: .55, c: '', g: 0, cae: 340, icono: s.c as Cosa, a: s.j }); break;
      case 'golpe': chispas(9, SANGRE, 3); dice(`-${s.n}`, s.j === yo.id ? '#ff8f7a' : '#ffd0a8'); if (s.j === yo.id) this.sacude = 1; break;
      case 'pega': chispas(6, SANGRE, 3, 10); dice(`${Math.round(s.n!)}`, '#ffe08a'); break; case 'charola': chispas(8, R.oro, 3, 14); dice('¡Se cubre!', '#cfe0ee'); break;
      case 'muere': humo(12, 'rgb(120 100 90 / .5)', 22); chispas(12, SANGRE, 3.4); break; case 'se_va': case 'jabali': humo(7, 'rgb(150 130 108 / .5)'); break;
      case 'pone': case 'quita': humo(9, 'rgb(206 184 146 / .5)', 8); if (s.c === 'barco') chispas(12, R.azul, 3); break;
      case 'hornea': this.prendidos.set(s.i!, this.t + 4); chispas(14, R.fuego, 2.4, 20); humo(6, 'rgb(236 226 206 / .4)', 40); dice(`+${s.n}`, '#ffe08a', s.c as Cosa); break;
      case 'come': chispas(7, s.c === 'vino' ? R.baya : R.pan, 1.6, 22); break; case 'amigo': corazones(6); break;
      case 'util': chispas(20, R.oro, 3.4, 22, 2, .8); break; case 'hoja': chispas(16, R.oro, 2.6, 10, 2, .9); break; case 'plano': chispas(16, R.azul, 2.6, 20, 2, .9); break; case 'perla': chispas(16, R.hueso, 2.6, 16, 2, .9); break; case 'detalle': chispas(14, s.c === 'ramo' ? R.rojo : R.oro, 2.4, 22, 2, .8); break;
      case 'tajo': if (s.c !== 'puno') this.tajos.push({ x, y, d: s.d!, t: 0, c: s.c! }); break; case 'chango_pega': chispas(2, R.tela, 2, 12); break;
      case 'topa': chispas(8, R.oro, 2.6, 18); if (lejos(x, y, yo.x, yo.y) < 8) this.sacude = Math.max(this.sacude, .5); break; case 'trampa': chispas(8, SANGRE, 3); break; case 'migas': chispas(6, R.hoja, 2.4, 6); break; case 'pala': humo(6, 'rgb(206 184 146 / .6)'); this.sacude = Math.max(this.sacude, .6); break;
      case 'lanza_cana': chispas(6, R.azul, 1.6, 2); break; case 'cae': humo(10, 'rgb(120 100 90 / .5)'); break; case 'despierta': chispas(16, R.oro, 2.6, 16, 2, .9); break; case 'rancio_furia': this.sacude = 1; chispas(20, R.rojo, 3.6, 24); break; case 'gana': for (let k = 0; k < 4; k++) chispas(18, [R.oro, R.rojo, R.azul, R.hoja][k], 5, 26, 3, 1.3); break;
      case 'amor': { const k = s.c!.split(':')[0]; if (k === 'besa') corazones(9); else if (k === 'pareja' || k === 'prometidos') corazones(14); else if (k === 'boda') { corazones(18); for (let q = 0; q < 3; q++) chispas(16, [R.hueso, R.rojo, R.tela][q], 4, 30, 3, 1.5); } else if ((s.n ?? 0) >= 4) corazones(Math.min(6, s.n! - 1)); break; }
    }
  }
  private hojita(x: number, y: number, az: () => number) { const L = TINTES[this.bioma].hojas, H = L[Math.floor(az() * L.length)]; this.motas.push({ x: x * T + (az() - .5) * 68, y: y * T - 4, z: 52 + az() * 48, vx: (az() - .5) * 40, vy: 0, vz: -8, t: 0, dura: .9 + az() * .9, c: css(H[1 + Math.floor(az() * 4)]), g: 3, cae: 52 }); }

  private bioma: Bioma = 'bosque'; private huellas: { x: number; y: number; d: number; t: number; s: number }[] = []; private pasos = new Map<string, { x: number; y: number; lado: number }>();
  private oscuro(m: Motor) { const h = m.hora; return h < 10 ? .5 - h / 20 : h < 134 ? 0 : h < 167 ? (h - 134) / 33 : h < 212 ? 1 : Math.max(.5, 1 - (h - 212) / 36); }
  private aireDe(m: Motor, b: Bioma, bx: number, by: number, x: Extra): Aire { return { g: this.g, b, que: m.mapa.clima.que, t: this.t, bx, by, w: this.w, h: this.h, noche: this.oscuro(m), quieto: x.quieto }; }
  /** Las pisadas que quedan en la nieve, la arena, la ceniza y el lodo. */
  private pisadas(m: Motor, yo: Jugador, t: Tierra, dt: number) {
    const b = t.bioma, g = this.g, marca = (s: number) => s === SUELO.arena || s === SUELO.lodo || (b === 'nevado' || b === 'desierto' || b === 'volcan') && (s === SUELO.pasto || s === SUELO.bosque);
    for (const j of m.gente.values()) { if (j.isla !== yo.isla || j.duerme >= 0) continue; const p = this.pasos.get(j.id); if (!p) { this.pasos.set(j.id, { x: j.x, y: j.y, lado: 1 }); continue; } const r = lejos(p.x, p.y, j.x, j.y); if (r < .46) continue; p.lado = -p.lado; p.x = j.x; p.y = j.y; if (r > 2) continue; const i = ij(j.x, j.y); if (!t.piso[i] && marca(t.suelo[i])) this.huellas.push({ x: j.x * T - Math.sin(j.dir) * p.lado * 6, y: j.y * T + 7 + Math.cos(j.dir) * p.lado * 4, d: j.dir, t: 0, s: t.suelo[i] }); if (this.huellas.length > 160) this.huellas.shift(); if (b === 'nevado' && p.lado > 0 && !j.techado) this.motas.push({ x: j.x * T + Math.cos(j.dir) * 12, y: j.y * T, z: 54 - gente.BAJA, vx: Math.cos(j.dir) * 10, vy: 0, vz: 10, t: 0, dura: .9, c: 'rgb(240 246 250 / .4)', g: 4, cae: 0, humo: true }); }
    const c = b === 'nevado' ? '70 98 130' : b === 'volcan' || b === 'ceniza' ? '14 12 14' : b === 'pantano' ? '20 16 10' : '92 58 30'; for (const q of this.huellas) { q.t += dt; const k = q.t / 16; if (k >= 1) continue; g.fillStyle = `rgb(${c} / ${(.34 * Math.min(1, (1 - k) * 2)).toFixed(2)})`; const ho = Math.abs(Math.cos(q.d)) > .7, X = Math.round(q.x), Y = Math.round(q.y); if (ho) { g.fillRect(X - 3, Y - 1, 7, 3); g.fillRect(X - 2, Y - 2, 5, 5); } else { g.fillRect(X - 1, Y - 3, 3, 6); g.fillRect(X - 2, Y - 2, 5, 4); } } this.huellas = this.huellas.filter(q => q.t < 16);
  }
  /** El cuadro cuando se anda en barco. */
  private alMar(m: Motor, yo: Jugador, t: Tierra, dt: number, x: Extra, bx: number, by: number, n: number) {
    const g = this.g, z = this.suelos.da('mar', t, -1, -1), W = this.w, H = this.h; this.suelos.avanza(6); g.save(); g.translate(-bx, -by); const q: Cuadro = { g, bx, by, w: W, h: H, t: this.t, dt, quieto: x.quieto, noche: this.oscuro(m) };
    this.mar.pinta(m, yo, (X, Y) => { if (z.cuadros.length) g.drawImage(z.cuadros[n % z.cuadros.length], X, Y); else { g.fillStyle = css(TINTES.mar.mar[3]); g.fillRect(X, Y, LADO, LADO); } }, q);
    this.vuela(m, dt); this.nubes(m, yo, bx, by, x); this.mar.bruma(m, q); this.clima(m, yo, bx, by, dt, x); this.noche(m, yo, t, bx, by, 0, 0, 0, 0); this.rotula(m, yo, dt, x, t, []); g.restore();
  }

  // ---- el cuadro completo
  pinta(m: Motor, yo: Jugador, dt: number, x: Extra) {
    this.t += dt; this.suelos.t = this.t; const g = this.g, t = m.tierra(yo.isla), e = this.e; if (this.isla !== yo.isla) { this.isla = yo.isla; this.mira = false; this.motas = []; this.letreros = []; this.tiembla.clear(); this.andan.clear(); this.huellas = []; this.suelos.limpia(yo.isla, 0); this.mar.suelta(); } this.bioma = t.bioma; const mar = yo.isla === 'mar';
    // La cámara sigue un poco adelantada hacia donde se camina
    const tx = yo.x * T + (mar ? (yo.vx ?? 0) * 22 : yo.anda ? Math.cos(yo.dir) * 28 : 0), ty = mar ? yo.y * T - 20 + (yo.vy ?? 0) * 15 : x.pies ? (yo.y + .4) * T + (this.h - 2) / 2 - x.pies * this.dpr / e : yo.y * T - 24 + (yo.anda ? Math.sin(yo.dir) * 20 : 0); if (!this.mira) { this.cx = tx; this.cy = ty; this.mira = true; } else { const k = 1 - Math.exp(-dt * (mar ? 3.2 : 5.5)); this.cx += (tx - this.cx) * k; this.cy += (ty - this.cy) * k; }
    let qx = 0, qy = 0; if (this.sacude > 0) { this.sacude = Math.max(0, this.sacude - dt * 3.4); if (!x.quieto) { qx = Math.sin(this.t * 71) * this.sacude * 6; qy = Math.cos(this.t * 57) * this.sacude * 6; } }
    this.ox = Math.round((this.cx + qx - (this.w - 2) / 2) * e) / e; this.oy = Math.round((this.cy + qy - (this.h - 2) / 2) * e) / e; const bx = Math.floor(this.ox), by = Math.floor(this.oy); this.c.style.transform = `translate(${-(this.ox - bx) * e / this.dpr}px, ${-(this.oy - by) * e / this.dpr}px)`;
    g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); const W = this.w, H = this.h, n = Math.floor(this.t * 5) % OLAS, S = this.suelos; S.x = this.cx / LADO; S.y = this.cy / LADO;
    if (mar) { this.alMar(m, yo, t, dt, x, bx, by, n); this.estira(); return; }
    for (let b = Math.floor(by / LADO); b * LADO < by + H; b++) for (let a = Math.floor(bx / LADO); a * LADO < bx + W; a++) { const z = S.da(yo.isla, t, a, b); if (z.cuadros.length) g.drawImage(z.cuadros[n % z.cuadros.length], a * LADO - bx, b * LADO - by); else if (z.boceto) { g.imageSmoothingEnabled = true; g.drawImage(z.boceto, a * LADO - bx, b * LADO - by, LADO, LADO); g.imageSmoothingEnabled = false; } }
    // Lo de alrededor se va pidiendo desde antes, y más lejos hacia donde se camina
    const Z = LADO * .45; for (let b = Math.floor((by - Z) / LADO); b * LADO < by + H + Z; b++) for (let a = Math.floor((bx - Z) / LADO); a * LADO < bx + W + Z; a++) S.da(yo.isla, t, a, b);
    for (const k of [-.5, .5]) S.da(yo.isla, t, Math.floor((this.cx + Math.cos(yo.dir) * (W / 2 + LADO * .6) - Math.sin(yo.dir) * k * W * .7) / LADO), Math.floor((this.cy + Math.sin(yo.dir) * (H / 2 + LADO * .6) + Math.cos(yo.dir) * k * H * .7) / LADO)); S.avanza(6); S.limpia(yo.isla, 34);
    g.translate(-bx, -by); const x0 = Math.max(0, Math.floor(bx / T) - 2), x1 = Math.min(N - 1, Math.floor((bx + W) / T) + 2), y0 = Math.max(0, Math.floor(by / T) - 1), y1 = Math.min(N - 1, Math.floor((by + H) / T) + 3);
    const P = PUEBLO[t.bioma]; for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) { const i = b * N + a; if (t.piso[i]) { const v = (a * 3 + b * 5) % 4, tipo = t.piso[i] === 2 && P.muro === 3 ? 1 : 0; g.drawImage(lamina(`piso${v}|${tipo}`, () => cosas.piso(v, tipo)), a * T, b * T); if (t.cosa[i] === C.tapete) { const l = this.lados(t, i, a, b, iguales(C.tapete)), q = fijo(this.casaDe(t, i), 4, 9) > .5 ? 1 : 0; g.drawImage(lamina(`tapete${l}|${v}|${t.bioma}${q}`, () => cosas.tapete(l, v, P.tapete[q])), a * T, b * T); } if (b && pared(t.cosa[i - N])) { g.fillStyle = 'rgb(28 14 20 / .34)'; g.fillRect(a * T, b * T, T, 7); g.fillStyle = 'rgb(28 14 20 / .16)'; g.fillRect(a * T, b * T + 7, T, 6); } } }
    this.nuevo = m.aldea.gen > 2; this.pisadas(m, yo, t, dt); this.marca(x);
    const l = m.vecinos(yo.isla).map(d => [d, this.sigue(d, dt)] as const); this.cuerpos = [...m.gente.values()].filter(j => j.isla === yo.isla).map(j => [j.x, j.y] as [number, number]); for (const [d, q] of l) if (!d.duerme) this.cuerpos.push([q.x, q.y]);
    const d: [number, () => void][] = []; for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) { const i = b * N + a, c = t.cosa[i]; if (c) this.cosa(d, t, i, a, b, c, yo, m); } if (t.sitioFaro === undefined) t.sitioFaro = t.cosa.indexOf(C.faro); if (t.sitioFaro >= 0) { const a = t.sitioFaro % N, b = Math.floor(t.sitioFaro / N); if (b > y1 && b < y1 + 6 && a >= x0 && a <= x1) this.cosa(d, t, t.sitioFaro, a, b, C.faro, yo, m); }
    const ve = (X: number, Y: number) => X * T > bx - 80 && X * T < bx + W + 80 && Y * T > by - 80 && Y * T < by + H + 140;
    for (const a of m.animales) if (a.isla === yo.isla && ve(a.x, a.y)) d.push([a.y * T, () => this.animal(a)]); for (const j of m.gente.values()) if (j.isla === yo.isla && ve(j.x, j.y)) d.push([j.duerme >= 0 ? py(j.duerme) * T + 26 : j.y * T + .2, () => this.persona(j, m)]);
    for (const [v, q] of l) if (ve(q.x, q.y)) d.push([v.duerme ? py(v.cama) * T + 25 : q.y * T + .1, () => this.vecino(v, q, t, m, yo)]);
    const o = m.marchante(yo.isla); if (o && ve(px(t.gente), py(t.gente))) d.push([py(t.gente) * T + 8, () => { const k = Math.floor(this.t * 1.1) % 2 ? -1 : -2, lado = lejos(yo.x, yo.y, px(t.gente), py(t.gente)) < 5 ? gente.ladoDe(Math.atan2(yo.y - py(t.gente), yo.x - px(t.gente))) : 0; this.pon(lamina(`${gente.claveDe(o)}${lado}${k}`, () => gente.persona(gente.deVecino(o), lado, k)), px(t.gente) * T, py(t.gente) * T + 8); }]);
    this.techos(d, t, yo, x0, x1, y0, y1, dt); d.sort((a, b) => a[0] - b[0]); for (const [, f] of d) f();
    for (const s of m.tiros) if (s.isla === yo.isla) { const l = lamina('bolillo', bolillo), X = Math.round(s.x * T), Y = Math.round(s.y * T); g.fillStyle = 'rgb(26 18 30 / .3)'; g.beginPath(); g.ellipse(X, Y + 11, 9, 3, 0, 0, 7); g.fill(); g.save(); g.translate(X, Y - 14); g.rotate(Math.floor(this.t * 20) * Math.PI / 4); g.drawImage(l, -l.ax, -l.ay); g.restore(); }
    for (const q of this.tajos) { q.t += dt; const k = q.t / .2; if (k > 1) continue; g.strokeStyle = `rgb(255 250 232 / ${(.8 * (1 - k)).toFixed(2)})`; g.lineWidth = q.c === 'espada' ? 7 : 3; g.beginPath(); const X = q.x * T, Y = q.y * T - 26; if (q.c === 'espada') g.arc(X, Y, ALCANCE.espada * 36, q.d - 1.1 + k * .5, q.d - .2 + k * 1.3); else { g.moveTo(X + Math.cos(q.d) * 40, Y + Math.sin(q.d) * 40); g.lineTo(X + Math.cos(q.d) * (66 + k * 44), Y + Math.sin(q.d) * (66 + k * 44)); } g.stroke(); } this.tajos = this.tajos.filter(q => q.t < .2);
    this.vuela(m, dt); if (x.fantasma) this.fantasma(x.fantasma); this.nubes(m, yo, bx, by, x); const ai = this.aireDe(m, t.bioma, bx, by, x); if (!yo.techado) aire(ai); this.clima(m, yo, bx, by, dt, x); this.noche(m, yo, t, bx, by, x0, x1, y0, y1); if (!yo.techado) pavesas(ai); this.rotula(m, yo, dt, x, t, l); this.estira();
  }
  /** A medios puntos, lo pintado pasa al lienzo de verdad. */
  private estira() { const e = this.e, W = this.w, H = this.h;
    if (e % 1) { const k = Math.ceil(e), c = this.cg; c.imageSmoothingEnabled = false; c.drawImage(this.arte, 0, 0, W * k, H * k); }
  }
  private pon(l: Lamina, x: number, y: number) { this.g.drawImage(l, Math.round(x - l.ax), Math.round(y - l.ay)); }
  private lados(t: Tierra, i: number, a: number, b: number, q: (c: number) => boolean) { return Number(b > 0 && q(t.cosa[i - N])) | Number(a < N - 1 && q(t.cosa[i + 1])) << 1 | Number(b < N - 1 && q(t.cosa[i + N])) << 2 | Number(a > 0 && q(t.cosa[i - 1])) << 3; }
  /** Un número que es el mismo para todo lo que está en una casa. */
  private casaDe(t: Tierra, i: number) { if (this.techoDe !== t || this.techoV !== t.techoV) this.trama(t); return this.casas[i]; }

  private esquinas: number[] = []; private nuevo = false;
  /** El número de esa casa, para escoger sus colores: sale de dónde está, así no cambia si alguien construye otra. Las de antes de la 3.3 se quedan como eran. */
  private tono(t: Tierra, casa: number) { const e = this.esquinas[casa]; return this.nuevo && casa && t.zona[e] ? Math.floor(fijo(e % N, Math.floor(e / N), 41) * 9973) : 0; }

  private cosa(d: [number, () => void][], t: Tierra, i: number, a: number, b: number, c: number, yo: Jugador, m: Motor) {
    const g = this.g, v = Math.floor(fijo(a, b, 77) * 97), X = a * T + T / 2, Y = b * T + T, isla = t.bioma, P = PUEBLO[isla], tem = this.tiembla.get(i); let dx = 0; if (tem !== undefined) { const q = this.t - tem; if (q < .22) dx = Math.round(Math.sin(q * 60) * 3 * (1 - q / .22)); else this.tiembla.delete(i); }
    const pon = (clave: string, f: () => Lienzo, y = Y, orden = Y - 4, al = 1) => { d.push([orden, () => { const l = lamina(clave, f); if (al < 1) { g.globalAlpha = al; this.pon(l, X + dx, y); g.globalAlpha = 1; } else this.pon(l, X + dx, y); }]); };
    // La pared de enfrente de la casa donde estás se hace de vidrio, menos su base: así se ve todo el cuarto.
    const k_ = pared(c) && b && t.techo[i - N] ? this.casaDe(t, i) : 0, abierta = k_ && k_ === this.mia ? 1 - (this.claros.get(k_) ?? 1) : 0;
    const muro = (clave: string, f: () => Lienzo, orden: number, al: number) => { if (!abierta) return pon(clave, f, Y, orden, al); d.push([orden, () => { const l = lamina(clave, f), X0 = Math.round(X + dx - l.ax), Y0 = Math.round(Y - l.ay), h = Math.max(1, l.ay - 24); g.globalAlpha = 1 - .78 * abierta; g.drawImage(l, 0, 0, l.width, h, X0, Y0, l.width, h); g.globalAlpha = 1; g.drawImage(l, 0, h, l.width, l.height - h, X0, Y0 + h, l.width, l.height - h); }]); };
    const cerca = (q: (c: number) => boolean) => this.lados(t, i, a, b, q), luz = m.hora > DIA - 16 || m.hora < 8, sx = yo.x * T - X, sy = yo.y * T - Y;
    // Lo alto se hace transparente cuando alguien queda detrás
    const q = ALTAS.get(c), tapa = q && Math.abs(sx) < q[0] && sy < -8 && sy > -q[1] ? .5 : 1, /* La pared de enfrente se aclara cuando estás justo detrás. */ tras = Math.abs(sx) < 70 && sy < -40 && sy > -T - cosas.ALTO ? .4 : 1, v6 = (a % 6) + (b % 6) * 6;
    const abre = () => this.cuerpos.some(([x, y]) => Math.abs(x * T - X) < 40 && Math.abs(y * T - Y + 24) < 50);
    switch (c) {
      case C.arbol: return pon(`arbol${v % 6}${isla}`, () => cosas.arbol(v % 6, isla), Y - 12, Y - 12, tapa); case C.palmera: case C.palmera_sola: return pon(`palma${v % 3}${c}${isla}`, () => cosas.palmera(v % 3, c === C.palmera, isla), Y - 12, Y - 12, tapa);
      case C.arbusto: case C.arbusto_solo: return pon(`arbusto${c}${isla}`, () => cosas.arbusto(c === C.arbusto, isla), Y - 6, Y - 8); case C.roca: return pon(`roca${v % 2}${isla}`, () => cosas.roca(v % 2, isla), Y - 6, Y - 8);
      case C.hierba: return pon(`hierba${v % 4}${isla}`, () => cosas.hierba(v % 4, isla), Y - 8, Y - 12); case C.trigo: return pon(`trigo${v % 4}`, () => cosas.trigo(v % 4), Y - 4, Y - 10); case C.flor: return pon(`flor${v % 4}`, () => cosas.flor(v % 4), Y - 10 - v % 7, Y - 16);
      case C.fruto: case C.fruto_solo: return pon(`fruto${isla}${c}`, () => cosas.fruto(isla, c === C.fruto), Y - 6, Y - 8, tapa); case C.baul: if (Math.floor(this.t * 2 + v) % 6 === 0) d.push([Y, () => { g.fillStyle = '#fffbe6'; g.fillRect(X + 11, Y - 38, 1, 9); g.fillRect(X + 7, Y - 34, 9, 1); g.fillRect(X + 10, Y - 35, 3, 3); }]); return pon('baul', cosas.baul, Y - 2, Y - 6);
      case C.tronco: return pon('tronco', cosas.tronco, Y - 12, Y - 20); case C.piedrita: return pon('piedrita', cosas.piedrita, Y - 14, Y - 20); case C.tocon: return pon('tocon', cosas.tocon, Y - 10, Y - 20); case C.botella: if (Math.floor(this.t * 2) % 5 === 0) d.push([Y, () => { g.fillStyle = '#fffbe6'; g.fillRect(X + 6, Y - 34, 1, 9); g.fillRect(X + 2, Y - 30, 9, 1); g.fillRect(X + 5, Y - 31, 3, 3); }]); return pon('botella', cosas.botella, Y - 8 + Math.round(Math.sin(this.t * 2) * 2), Y - 16);
      case C.pena: case C.veta_cobre: case C.veta_hierro: { const l = cerca(bloque), q = c === C.veta_cobre ? 1 : c === C.veta_hierro ? 2 : 0; return pon(`pena${l}|${v6}|${isla}${q}`, () => cosas.pena(l, v6, isla, q), Y, Y); }
      case C.pared: { const l = cerca(tabla), z = luz && !(l & 4) && !!t.techo[i - N]; return muro(`pared${l}|${v % 6}${z}`, () => cosas.pared(l, v % 6, 0, z), Y, tras); } case C.muro_p: { const l = cerca(tapia), z = luz && !(l & 4), n = this.tono(t, this.casaDe(t, i)), k = n % cosas.PINTAS[P.muro].length; return muro(`muro_p${l}|${v % 6}|${P.muro}${z}${k}`, () => cosas.pared(l, v % 6, P.muro, z, cosas.PINTAS[P.muro][k]), Y, tras); } case C.muro: { const l = cerca(q => q === C.muro); return pon(`muro${l}|${v % 6}`, () => cosas.muro(l, v % 6), Y, Y); }
      case C.puerta: case C.puerta_p: { const l = cerca(c === C.puerta ? tabla : tapia), ab = abre(), la = l & 10 ? 10 : l & 5 ? 5 : 10, tipo = c === C.puerta ? 0 : P.muro, n = tipo ? this.tono(t, this.casaDe(t, i)) : 0, k = n % cosas.PINTAS[tipo].length, h = (n >> 4) % cosas.PUERTAS.length; muro(`puerta${ab}${la}${tipo}${n ? `|${k}|${h}` : ''}`, () => n ? cosas.puerta(ab, la, tipo, tipo === 3 && !k ? undefined : cosas.PINTAS[tipo][k], cosas.PUERTAS[h]) : cosas.puerta(ab, la, tipo), ab ? Y - T + 1 : Y - 4, tras); if (tipo && this.cantina(t, i)) d.push([Y + .3, () => { g.globalAlpha = tras * (1 - .78 * abierta); this.pon(lamina('cartel', cosas.cartel), X + 42, Y - 24); g.globalAlpha = 1; }]); return; }
      case C.fogata: { const n = Math.floor(this.t * 9 + v) % 4; if (Math.random() < .05) this.motas.push({ x: X + (Math.random() - .5) * 10, y: Y - 8, z: 40, vx: 6, vy: 0, vz: 30, t: 0, dura: 1.6, c: 'rgb(190 180 168 / .22)', g: 6, cae: 0, humo: true }); return pon(`fogata${n}`, () => cosas.fogata(n), Y - 2, Y - 8); } case C.cama: return pon('cama', () => cosas.cama(), Y, Y - 40); case C.cama_p: { const k = v % P.cobija.length; return pon(`cama${isla}${k}`, () => cosas.cama(P.cobija[k]), Y, Y - 40); } case C.trampa: return pon('trampa', cosas.trampa, Y, Y - 46);
      case C.trigal: case C.platanar: { const falta = t.crece.get(i)?.[0] ?? 0, tarda = PIEZA[c === C.trigal ? 'trigal' : 'platanar'].tarda!, n = falta <= 0 ? 3 : Math.min(2, Math.floor((1 - falta / tarda) * 3)); return c === C.trigal ? pon(`trigal${n}`, () => cosas.trigal(n), Y, Y - 24) : pon(`platanar${n}`, () => cosas.platanar(n), Y + 4, Y - 12); }
      case C.horno: case C.horno_viejo: { const si = c === C.horno_viejo || (this.prendidos.get(i) ?? 0) > this.t, n = si ? Math.floor(this.t * 8) % 4 : 0; if (si && Math.random() < .07) this.motas.push({ x: X + 13, y: Y, z: 70, vx: 6, vy: 0, vz: 26, t: 0, dura: 1.5, c: 'rgb(226 216 200 / .34)', g: 6, cae: 0, humo: true }); return pon(`horno${n}${si}`, () => cosas.horno(n, si), Y, Y - 4); }
      case C.fragua: { const n = Math.floor(this.t * 7) % 4; return pon(`fragua${n}`, () => cosas.fragua(n), Y, Y - 4); } case C.barco: return pon('barco', cosas.barco, Y + 4 + Math.round(Math.sin(this.t * 1.5) * 2.6), Y - 2);
      case C.banco: case C.taller: return pon('banco', cosas.banco, Y, Y - 6); case C.cofre: { const ab = lejos(yo.x * T, yo.y * T, X, Y - 24) < 60; return pon(`cofre${ab}`, () => cosas.cofre(ab), Y - 2, Y - 6); } case C.mesa: return pon('mesa', cosas.mesa, Y, Y - 6); case C.mesa_p: { const k = this.cantina(t, i) ? 1 + v % 2 : v % 3; return pon(`mesa_p${k}`, () => cosas.mesa_p(k), Y, Y - 6); } case C.silla: case C.silla_p: return pon('silla', cosas.silla, Y - 4, Y - 36);
      case C.barril: return pon('barril', cosas.barril, Y - 2, Y - 8); case C.farol: { const n = Math.floor(this.t * 3 + v) % 7 ? 0 : 1; return pon(`farol${n}`, () => cosas.farol(n), Y - 6, Y - 12); } case C.puesto: return pon('puesto', () => cosas.puesto(P.tapete[0]), Y, Y - 6, tapa);
      case C.redes: return pon(`redes${v % 3}`, () => cosas.redes(v % 3), Y - 2, Y - 8); case C.carreta: return pon(`carreta${v % 2}`, () => cosas.carreta(v % 2), Y - 2, Y - 8); case C.lapida: return pon(`lapida${v % 3}`, () => cosas.lapida(v % 3), Y - 6, Y - 10); case C.estufa: { const n = Math.floor(this.t * 6 + v) % 3; return pon(`estufa${n}`, () => cosas.estufa(n), Y - 4, Y - 8); }
      case C.faro: { const n = Math.floor(this.t * 2) % 2; return pon(`faro${n}`, () => cosas.faro(n), Y + 4, Y - 6, tapa); } case C.yunque: return pon('yunque', cosas.yunque, Y - 4, Y - 8); case C.arco: return pon('arco', () => cosas.arco(), Y - 2, Y - 6, tapa); case C.pozo: return pon('pozo', cosas.pozo, Y + 2, Y - 6, tapa); case C.banca: { const l = cerca(iguales(C.banca)) & 10; return pon(`banca${l}`, () => cosas.banca(l), Y - 4, Y - 10); }
      case C.cerca: { const l = cerca(iguales(C.cerca)); return pon(`valla${l}|${v % 4}`, () => cosas.valla(l, v % 4), Y, Y - 10); } case C.maceta: return pon(`maceta${v % 4}`, () => cosas.maceta(v % 4), Y - 6, Y - 10); case C.barra: { const l = cerca(iguales(C.barra)) & 10, k = (a * 7 + b) % 5; return pon(`barra${l}|${k}`, () => cosas.barra(l, k), Y - 4, Y - 8); } case C.estante: { const l = cerca(iguales(C.estante)) & 10, q = this.cantina(t, i); return pon(`estante${l}|${v % 5}${q}`, () => cosas.estante(l, v % 5, q), Y - 12, Y - 20); } case C.letrero: return pon('letrero', cosas.letrero, Y - 6, Y - 10);
      case C.caballete: return pon(`caballete${v % 3}`, () => cosas.caballete(v % 3), Y - 4, Y - 8); case C.telar: { const k = v % P.cobija.length; return pon(`telar${isla}${k}`, () => cosas.telar(P.cobija[k]), Y - 4, Y - 8); } case C.colmena: { const n = Math.floor(this.t * 7 + v) % 8; return pon(`colmena${n}|${v % 2}`, () => cosas.colmena(n, v % 2), Y - 4, Y - 8); } case C.botica: return pon(`botica${v % 4}`, () => cosas.botica(v % 4), Y - 8, Y - 14);
    }
  }
  private barras = new Map<number, boolean>();
  /** Si una casilla es de la cantina: su casa tiene barra. */
  private cantina(t: Tierra, i: number) { const k = this.casaDe(t, i) || this.casaDe(t, i - N); return this.barras.get(k) ?? false; }
  private cuadro(id: string | number, anda: boolean, vel = 8.5) { if (!anda) { this.paso.delete(id); return -1; } const t0 = this.paso.get(id) ?? this.t; this.paso.set(id, t0); return Math.floor((this.t - t0) * vel * 1.5) % 8; }

  // ---- la gente
  private sigue(d: Donde, dt: number): Anda {
    let q = this.andan.get(d.v); if (!q) this.andan.set(d.v, q = { x: d.x, y: d.y, dir: d.dir, anda: d.anda, paso: 0 }); const a = d.x - q.x, b = d.y - q.y, r = Math.hypot(a, b); if (r > 6 || d.duerme) { q.x = d.x; q.y = d.y; q.anda = false; q.dir = d.dir; return q; }
    const n = Math.min(r, 4.4 * dt); if (r > .001) { q.x += a / r * n; q.y += b / r * n; } const va = d.anda || r > .12; q.anda = va; q.dir = r > .12 && !d.anda ? Math.atan2(b, a) : d.dir; return q;
  }
  /** Alguien acostado: la cabeza en la almohada y la cobija encima. */
  private acostado(c: string, tr: () => gente.Traje, i: number, cobija: Lamina, dx = 0) { const g = this.g, l = lamina(`${c}zzz`, () => gente.dormido(tr())), X = Math.round(px(i) * T), Y = Math.floor(i / N) * T + T; g.drawImage(l, X - 40 + dx, Y - 83); g.drawImage(cobija, 2, 38, cobija.width - 4, 31, X - cobija.ax + 2, Y - 39, cobija.width - 4, 31); if (Math.floor(this.t * 1.2) % 2) this.letra('z', px(i) + .5 + dx / T, py(i) - 1.5); }
  private vecino(d: Donde, q: Anda, t: Tierra, m: Motor, yo: Jugador) {
    const P = m.persona(d.v)!, cl = gente.claveDe(P), fa = d.v.charCodeAt(d.v.length - 1), tr = () => gente.deVecino(P); if (d.duerme) { const k = Math.floor(fijo(d.cama % N, Math.floor(d.cama / N), 77) * 97) % PUEBLO[t.bioma].cobija.length, pu = t.cosa[d.cama] === C.cama_p, doble = [...m.gente.values()].some(j => j.duerme === d.cama); return this.acostado(cl, tr, d.cama, pu ? lamina(`cama${t.bioma}${k}`, () => cosas.cama(PUEBLO[t.bioma].cobija[k])) : lamina('cama', () => cosas.cama()), doble ? 11 : 0); }
    const cerca = !q.anda && lejos(q.x, q.y, yo.x, yo.y) < 2.2, dir = cerca ? Math.atan2(yo.y - q.y, yo.x - q.x) : q.dir, lado = gente.ladoDe(dir), k0 = this.cuadro(`v${d.v}`, q.anda, 6.5), k = k0 < 0 && Math.floor(this.t * 1.1 + fa) % 3 === 2 ? -2 : k0, br = !q.anda && !cerca && Math.floor(this.t / 9 + fa) % 3 === 1 ? 'cruzados' : 'lados', pes = !q.anda && Math.floor(this.t * 5.3 + fa * 3) % 23 === 0; this.pon(lamina(`${cl}|${lado}|${k}|${br}${pes}`, () => gente.persona(tr(), lado, k, br, pes ? 'cerrados' : 'abiertos')), q.x * T, q.y * T + 10);
  }
  private persona(j: Jugador, m: Motor) {
    const g = this.g, tr = () => gente.traje(j.aspecto, j.niv.armadura), ap = clave(j.aspecto) + j.niv.armadura, X = j.x * T, Y = j.y * T + 10;
    if (j.duerme >= 0) { const con = m.vecinos(j.isla).some(d => d.duerme && d.cama === j.duerme); this.acostado(`p${ap}`, tr, j.duerme, lamina('cama', () => cosas.cama()), con ? -11 : 0); return; }
    if (j.caido) { const l = lamina(`p${ap}0-1c`, () => gente.persona(tr(), 0, -1, 'lados', 'cerrados')); g.save(); g.translate(Math.round(X), Math.round(Y - 12)); g.rotate(Math.PI / 2); g.drawImage(l, 0, 40, 80, 76, -48, -34, 80, 76); g.restore(); return; }
    const lado = gente.ladoDe(j.dir), k = this.cuadro(j.id, j.anda, j.efectos.veloz ? 11 : 8.5), usa = j.pose !== 'quieto', k2 = k < 0 && !usa && Math.floor(this.t * 1.1) % 3 === 2 ? -2 : k, br = usa ? 'uno' : 'lados', pes = !usa && k < 0 && Math.floor(this.t * 5) % 19 === 0, l = lamina(`p${ap}|${lado}|${k2}|${br}${pes}`, () => gente.persona(tr(), lado, k2, br, pes ? 'cerrados' : 'abiertos'));
    if (j.herido > 0 && Math.floor(this.t * 14) % 2) g.globalAlpha = .45; const arma = () => this.arma(j, ap, tr, X, Y); if (usa && lado === gente.ARRIBA) arma(); this.pon(l, X, Y); if (usa && lado !== gente.ARRIBA) arma(); g.globalAlpha = 1;
    if (j.efectos.veloz && j.anda && Math.random() < .35) this.motas.push({ x: X, y: Y, z: 4, vx: 0, vy: 0, vz: 12, t: 0, dura: .45, c: 'rgb(169 219 232 / .5)', g: 5, cae: 0, humo: true }); if (j.efectos.fuerte && Math.random() < .09) this.motas.push({ x: X + (Math.random() - .5) * 32, y: Y, z: 20, vx: 0, vy: 0, vz: 52, t: 0, dura: .7, c: css(R.fuego[2]), g: 2, cae: 0 });
    if (j.efectos.alegre && Math.random() < .03) this.motas.push({ x: X + (Math.random() - .5) * 16, y: Y, z: 92 - gente.BAJA, vx: (Math.random() - .5) * 14, vy: 0, vz: 20, t: 0, dura: .9, c: 'rgb(255 226 190 / .6)', g: 4, cae: 0, humo: true }); if (j.efectos.enamorado && Math.random() < .02) this.motas.push({ x: X + (Math.random() - .5) * 30, y: Y, z: 84 - gente.BAJA, vx: 0, vy: 0, vz: 24, t: 0, dura: 1.1, c: '', g: 9, cae: 0 });
  }
  /** El brazo, desde el hombro, y lo que lleva en la mano. */
  private empuna(c: string, tr: () => gente.Traje, X: number, Y: number, lado: number, ab: number, largo: number): [number, number] { const L = lado === gente.ABAJO ? Math.round(largo * .78) : largo, k = ((Math.round(ab / (Math.PI / 12)) % 24) + 24) % 24, a = k * Math.PI / 12, sx = X + (lado === gente.ABAJO || lado === gente.ARRIBA ? 11 : lado === gente.DERECHA ? 1 : -1), sy = Y - 36; this.pon(lamina(`b${c}|${k}|${L}`, () => brazo(tr(), a, L)), sx, sy); return [sx + Math.cos(a) * L, sy + Math.sin(a) * L]; }
  private util(u: Mano, n: number, a: number, s: number, x: number, y: number) { const k = ((Math.round(a / (Math.PI / 12)) % 24) + 24) % 24; this.pon(centro(`m${u}${n}|${k}|${s}`, () => enMano(u, n, k * Math.PI / 12, s < 0)), x, y); }
  private arma(j: Jugador, ap: string, tr: () => gente.Traje, X: number, Y: number) {
    const g = this.g, p = Math.min(1, j.poseT / .3), s = Math.cos(j.dir) >= -.01 ? 1 : -1, lado = gente.ladoDe(j.dir), c = `p${ap}`, baja = (a: number) => a + Math.cos(a) * .34, mano = (a: number, L = 22) => this.empuna(c, tr, X, Y, lado, baja(a), L);
    if (j.pose === 'hacha' || j.pose === 'pico' || j.pose === 'espada') { const a = j.dir + s * (-1.9 + 2.5 * (1 - (1 - p) ** 3)), [x, y] = mano(j.dir + (a - j.dir) * .6); this.util(j.pose, j.niv[j.pose], a, s, x, y); mano(j.dir + (a - j.dir) * .6); }
    else if (j.pose === 'lanza') { const L = 14 + Math.round(Math.sin(p * Math.PI) * 2) * 7, [x, y] = mano(j.dir, L); this.util('lanza', j.niv.lanza, j.dir, s, x, y); mano(j.dir, L); }
    else if (j.pose === 'pesca') {
      const a = j.dir - s * .55, [x, y] = mano(j.dir); this.util('pesca', j.niv.cana, a, s, x, y); mano(j.dir); if (j.pesca) { const bx = px(j.pesca.i) * T, by = py(j.pesca.i) * T + Math.round(Math.sin(this.t * 3) * 2), pica = j.pesca.falta < .5; g.strokeStyle = 'rgb(240 236 226 / .6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + Math.cos(a) * 27 * MANO, y + Math.sin(a) * 27 * MANO); g.quadraticCurveTo((x + bx) / 2, Math.max(y, by) - 8, bx + .5, by - 3); g.stroke(); g.strokeStyle = 'rgb(226 240 236 / .4)'; g.beginPath(); g.ellipse(bx + .5, by + 4, 7 + Math.sin(this.t * 3) * 2, 2.6, 0, 0, 7); g.stroke(); g.fillStyle = css(R.rojo[3]); g.fillRect(bx - 2, by - (pica ? 1 : 5), 5, 5); g.fillStyle = css(R.hueso[4]); g.fillRect(bx - 2, by + (pica ? 4 : 0), 5, 3); }
    }
    else if (j.pose === 'come') { const q = lado === gente.IZQUIERDA ? Math.PI + .9 : -.9, [x, y] = this.empuna(c, tr, X, Y, lado, q, 15), l = laminaIcono('cosa:pan'); g.drawImage(l, 0, 0, l.width, l.height, Math.round(x - 10), Math.round(y - 14 + Math.sin(p * 18) * 2), 20, 20); }
    else mano(j.dir, 14 + Math.round(Math.sin(p * Math.PI) * 2) * 6);
  }
  private animal(a: Criatura) {
    const g = this.g, X = a.x * T, Y = a.y * T + 10, lado = gente.ladoDe(a.dir), blanco = a.herido > .08;
    if (a.tipo === 'chango') { const k = this.cuadro(a.id, a.anda, 9), am = !!a.dueno, pega = a.cansa > .45, sube = am && !a.anda ? 0 : a.est === 'mira' ? Math.abs(Math.round(Math.sin(this.t * 7) * 6)) : 0; this.pon(lamina(`ch${lado}|${k}${am}${pega}`, () => animales.chango(lado, k, am, pega)), X, Y - sube); return; }
    if (a.tipo === 'jabali') {
      if (a.est === 'hoyo') { const q = Math.max(0, Math.min(1, 1 - a.t / .7)); g.fillStyle = 'rgb(20 10 14 / .55)'; g.beginPath(); g.ellipse(Math.round(X), Math.round(Y - 4), 21 * q, 8 * q, 0, 0, 7); g.fill(); return; }
      const est = a.est === 'avisa' ? 'avisa' : a.est === 'carga' ? 'carga' : a.est === 'aturde' ? 'aturde' : 'anda', k = est === 'avisa' ? Math.floor(this.t * 14) % 4 : this.cuadro(a.id, a.anda, est === 'carga' ? 16 : 8), ic = this.bioma, f = () => animales.jabali(lado, k, est, ic); this.pon(blanco ? lamina(`ja${lado}${k}${est}${ic}w`, () => f().tinte(hex('#ffffff'), .75)) : lamina(`ja${lado}${k}${est}${ic}`, f), X + (est === 'avisa' ? Math.round(Math.sin(this.t * 50) * 1.6) : 0), Y); if (est === 'aturde') this.estrellas(X, Y - 52); return;
    }
    if (a.est === 'vencido') { this.pon(lamina('vencido', gente.vencido), X, Y); return; } const tr = () => gente.RANCIO, k = this.cuadro(a.id, a.anda, a.est === 'carga' ? 14 : 8), usa = a.est !== 'espera' && a.est !== 'aturde', f = () => gente.persona(tr(), lado, k < 0 && a.est === 'espera' && Math.floor(this.t * 1.5) % 2 ? -2 : k, usa ? 'uno' : 'lados', 'enojo'), cl = `ra${lado}${k}${usa}${a.est === 'espera' && Math.floor(this.t * 1.5) % 2}`;
    const s = Math.cos(a.dir) >= 0 ? 1 : -1, mano = (an: number, L = 22) => this.empuna('ra', tr, X, Y - 4, lado, an + Math.cos(an) * .34, L), arma = () => { if (a.est === 'pala' || a.est === 'avisa') { const q = a.est === 'avisa' ? 1 : Math.max(0, a.t / .58), an = a.dir + s * (-2.2 * (q > .15 ? 1 : q / .15) + .5), [x, y] = mano(a.dir + (an - a.dir) * .6); this.util('rodillo', 1, an, s, x, y); mano(a.dir + (an - a.dir) * .6); } else if (a.est === 'tira') { const [x, y] = mano(a.dir - s * .8); this.pon(lamina('bolillo', bolillo), x, y - 6); } else if (usa) { const [x, y] = mano(a.dir, 18); this.util('charola', 1, a.dir, 1, x + Math.cos(a.dir) * 6, y + Math.sin(a.dir) * 5); } };
    if (a.est === 'pala') { g.fillStyle = `rgb(216 60 40 / ${(.18 + .14 * Math.sin(this.t * 30)).toFixed(2)})`; g.beginPath(); g.moveTo(X, Y - 8); g.arc(X, Y - 8, 2.15 * T, a.dir - 1.15, a.dir + 1.15); g.fill(); } if (a.est === 'avisa') { g.fillStyle = `rgb(216 60 40 / ${(.18 + .14 * Math.sin(this.t * 30)).toFixed(2)})`; g.save(); g.translate(X, Y - 8); g.rotate(a.dir); g.fillRect(0, -28, 216, 56); g.restore(); }
    if (lado === gente.ARRIBA) arma(); this.pon(blanco ? lamina(`${cl}w`, () => f().tinte(hex('#ffffff'), .7)) : a.furia && Math.floor(this.t * 6) % 2 ? lamina(`${cl}f`, () => f().tinte(hex('#ff5a3c'), .25)) : lamina(cl, f), X, Y); if (lado !== gente.ARRIBA) arma(); if (a.est === 'aturde') this.estrellas(X, Y - 106 + gente.BAJA);
  }
  private estrellas(X: number, Y: number) { const g = this.g; g.fillStyle = css(R.oro[3]); for (let k = 0; k < 3; k++) { const q = this.t * 5 + k * 2.1, x = Math.round(X + Math.cos(q) * 22), y = Math.round(Y + Math.sin(q) * 8); g.fillRect(x - 1, y - 3, 3, 7); g.fillRect(x - 3, y - 1, 7, 3); } }

  /** Esquinas que señalan lo que tocaría el botón. */
  private marca(x: Extra) {
    const b = x.blanco, g = this.g; if (!b || x.fantasma) return; const X = Math.round(b.x * T), de = b.quien ? 1 : 0, Y = Math.round(b.y * T) - (b.id ? 6 : 0) - de * 26, L = 26 + Math.round(Math.sin(this.t * 5) * 2), H = L + de * 15, q = (c: string, d: number) => { g.fillStyle = c; for (const [p, r] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = X + p * L - (p > 0 ? 2 : 0), e = Y + r * H - (r > 0 ? 2 : 0) + d; g.fillRect(p < 0 ? a : a - 8, e, 10, 2); g.fillRect(a, r < 0 ? e : e - 8, 2, 10); } }; q('rgb(20 10 12 / .45)', 2); q(b.malo ? '#e2684c' : b.no ? '#a99ca0' : '#f0d089', 0);
  }
  private fantasma(f: NonNullable<Extra['fantasma']>) {
    const g = this.g, a = f.i % N, b = Math.floor(f.i / N), mal = !!f.no; g.fillStyle = mal ? 'rgb(214 70 52 / .32)' : 'rgb(150 214 120 / .28)'; g.fillRect(a * T, b * T, T, T); g.strokeStyle = mal ? '#e2684c' : '#cfe8a0'; g.lineWidth = 2; g.strokeRect(a * T + 1, b * T + 1, T - 2, T - 2); if (f.pieza === 'quitar') { this.pon(centro('ic:quitar', () => icono('signo:quitar')), a * T + 24, b * T + 18); return; }
    const L: Record<Pieza, () => Lienzo> = { piso: () => cosas.piso(0), pared: () => cosas.pared(0, 0), puerta: () => cosas.puerta(false, 10), fogata: () => cosas.fogata(0), cama: () => cosas.cama(), trigal: () => cosas.trigal(2), horno: () => cosas.horno(0), barco: cosas.barco, trampa: cosas.trampa, platanar: () => cosas.platanar(2), banco: cosas.banco, cofre: () => cosas.cofre(), mesa: cosas.mesa, silla: cosas.silla, fragua: () => cosas.fragua(0) }, p = f.pieza; g.globalAlpha = .6 + .14 * Math.sin(this.t * 5); this.pon(lamina(`f${p}${mal}`, () => L[p]().tinte(hex(mal ? '#ff4030' : '#b8ff8a'), mal ? .45 : .18)), a * T + T / 2, b * T + T); g.globalAlpha = 1;
  }

  // ---- los techos
  private techoDe: Tierra | null = null; private techoV = -1; private tramos: Tramo[] = []; private casas = new Uint16Array(N * N); private claros = new Map<number, number>(); /** La casa donde estás. */ private mia = 0;
  /** Junta las columnas de techo en tramos y numera las casas: las partes que se tocan son la misma. */
  private trama(t: Tierra) {
    const mismo = this.techoDe === t; this.techoDe = t; this.techoV = t.techoV; this.tramos = []; this.casas.fill(0); this.barras.clear(); if (!mismo) this.claros.clear(); const es = (i: number): boolean => { if (i < 0 || i >= N * N) return false; if (t.techo[i]) return true; if (!pared(t.cosa[i])) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (t.techo[i + a + b * N]) return true; return false; }, casa = this.casas; let n = 0;
    for (let i = 0; i < N * N; i++) if (es(i) && !casa[i]) { n++; this.esquinas[n] = i; const p = [i]; casa[i] = n; for (let k = 0; k < p.length; k++) { if (t.cosa[p[k]] === C.barra) this.barras.set(n, true); for (const j of [p[k] + 1, p[k] - 1, p[k] + N, p[k] - N]) if (es(j) && !casa[j]) { casa[j] = n; p.push(j); } } }
    // Cada columna del techo va de una pared a otra; las columnas iguales que se tocan forman un tramo, y cada tramo es un tejado de una pieza.
    const abre = new Map<string, Tramo>(); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { if (!casa[b * N + a]) continue; let p = b; while (p < N && casa[p * N + a]) p++; const k = `${b}|${p}`, r = abre.get(k); if (r && r.a + r.w === a) r.w++; else { const q = { a, b, w: 1, h: p - b, casa: casa[b * N + a], pueblo: t.zona[b * N + a] === 1 }; this.tramos.push(q); abre.set(k, q); } b = p; }
  }
  /** El techo tapa lo que hay adentro y detrás de la casa, pero no a quien está parado enfrente: va a la altura de su pared de hasta abajo. Solo se abre la casa donde estás. */
  private techos(d: [number, () => void][], t: Tierra, yo: Jugador, x0: number, x1: number, y0: number, y1: number, dt: number) {
    if (this.techoDe !== t || this.techoV !== t.techoV) this.trama(t); const i0 = ij(yo.x, yo.y), mia = t.techo[i0] || t.cosa[i0] === C.puerta || t.cosa[i0] === C.puerta_p ? this.casas[i0] : 0, g = this.g, k = 1 - Math.exp(-dt * 8), P = PUEBLO[t.bioma]; this.mia = mia;
    for (const r of this.tramos) {
      if (r.a > x1 + 1 || r.a + r.w < x0 - 1 || r.b > y1 + 3 || r.b + r.h < y0 - 1) continue; const atras = yo.x > r.a - .3 && yo.x < r.a + r.w + .3 && yo.y < r.b + .2 && yo.y > r.b - (r.h < r.w ? 2.5 : 4.3), meta = r.casa === mia ? 0 : atras ? .55 : 1; let A = this.claros.get(r.casa) ?? meta; if (meta !== A) { A += (meta - A) * k; if (Math.abs(A - meta) < .01) A = meta; } this.claros.set(r.casa, A); if (A < .02) continue;
      const v = (r.a * 5 + r.b * 3) % 7, ch = r.w * r.h >= 20, n = this.tono(t, r.casa), ct = (n ? n >> 7 : r.a + r.b) % P.techo.length, C_ = r.pueblo ? P.techo[ct] : R.teja, kp = r.h < r.w ? 0 : n % cosas.PINTAS[P.muro].length, c = `${r.w}|${r.h}|${v}|${ch}|${r.pueblo ? t.bioma + ct + kp : ''}`; let L = tejados.get(c); if (!L) { const q = cosas.tejado(r.w, r.h, v, ch, C_, n && P.muro !== 2 ? cosas.PINTAS[P.muro][kp] : undefined), l = aLamina(q.f); L = { l, sube: q.sube, humo: q.humo }; if (tejados.size > 30) tejados.clear(); tejados.set(c, L); } const { l, sube, humo } = L, X = r.a * T - 10, Y = r.b * T - cosas.ALTO - sube;
      if (humo && Math.random() < .05) { const z = 60; this.motas.push({ x: X + humo[0], y: Y + humo[1] + z, z, vx: 5 + Math.random() * 5, vy: 0, vz: 20, t: 0, dura: 2.6, c: 'rgb(206 198 188 / .3)', g: 8, cae: 0, humo: true }); }
      d.push([(r.b + r.h) * T + .1 - (r.w < 3 ? .02 : 0), () => { g.globalAlpha = A; g.drawImage(l, X, Y); g.globalAlpha = 1; }]);
    }
  }

  // ---- el aire
  private vuela(m: Motor, dt: number) {
    const g = this.g; for (const q of this.motas) {
      q.t += dt; const k = q.t / q.dura; if (k >= 1) continue; if (q.icono) { const j = q.a ? m.gente.get(q.a) : undefined, e = Math.max(0, k - .35) / .65; const X = q.x + ((j ? j.x * T : q.x) - q.x) * e * e, Y = q.y + ((j ? j.y * T : q.y) - q.y) * e * e - 20 - Math.sin(Math.min(1, k * 1.6) * Math.PI) * 24, l = laminaIcono(`cosa:${q.icono}`); g.drawImage(l, Math.round(X - 16), Math.round(Y - 16), 32, 32); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= q.cae * dt; if (q.z < 0) { q.z = 0; q.vz *= -.3; q.vx *= .5; } const X = Math.round(q.x), Y = Math.round(q.y - q.z); if (q.g === 9) { g.globalAlpha = Math.min(1, (1 - k) * 2); const l = laminaIcono('signo:vida'); g.drawImage(l, X - 9 + Math.round(Math.sin(q.t * 5) * 2), Y - 9, 18, 18); g.globalAlpha = 1; continue; }
      if (q.humo) { const r = q.g * (.6 + k * 1.5); g.globalAlpha = (1 - k) * Math.min(1, k * 6); g.fillStyle = q.c; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); g.globalAlpha = 1; continue; } g.globalAlpha = k > .6 ? (1 - k) / .4 : 1; g.fillStyle = q.c; g.fillRect(X, Y, q.g, q.g);
    } g.globalAlpha = 1; this.motas = this.motas.filter(q => q.t < q.dura); if (this.motas.length > 480) this.motas.splice(0, this.motas.length - 480);
  }
  /** Sombras de nubes que pasan despacio. */
  private nubes(m: Motor, yo: Jugador, bx: number, by: number, x: Extra) { const h = m.hora, f = h < 14 ? h / 14 : h > 132 ? Math.max(0, (146 - h) / 14) : 1; if (f <= 0 || yo.techado || m.mapa.clima.que !== 'despejado' || x.quieto) return; const g = this.g, l = lamina('nubarron', nubarron), W = 900, H = 620; g.imageSmoothingEnabled = true; g.globalAlpha = .2 * f; for (let k = 0; k < 3; k++) { const P = 2600, Q = 1700, X = ((k * 1130 + this.t * 15 - bx) % P + P) % P - W, Y = ((k * 690 + this.t * 4 - by) % Q + Q) % Q - H; if (X < this.w && Y < this.h) g.drawImage(l, bx + X, by + Y, W, H); } g.globalAlpha = 1; g.imageSmoothingEnabled = false; }
  private clima(m: Motor, yo: Jugador, bx: number, by: number, dt: number, x: Extra) {
    const c = m.mapa.clima.que; if (c === 'despejado') { this.rayo = 0; return; } const g = this.g, seco = !!BIOMA[this.bioma].clima?.[c], n = c === 'tormenta' ? 150 : 84, v = c === 'tormenta' ? .5 : .22; if (yo.techado) return; g.strokeStyle = c === 'tormenta' ? 'rgb(196 214 232 / .42)' : 'rgb(200 222 234 / .38)'; g.lineWidth = 1;
    const W = this.w, H = this.h; if (!seco) { g.beginPath(); for (let k = 0; k < n; k++) { const a = fijo(k, 1, 5), b = fijo(k, 2, 5), z = this.t * (1.5 + a * .5) + b * 7, q = z % 1, ci = Math.floor(z), X = bx + fijo(k, ci, 9) * (W + 240) - 60 + q * H * -v, Y = by + q * (H + 80) - 40, L = 14 + a * 10; g.moveTo(X + 30, Y); g.lineTo(X + 30 - v * L, Y + L); if (q > .88) { const sx = Math.round(bx + fijo(k, ci, 19) * W), sy = Math.round(by + fijo(k, ci, 29) * H), r = (q - .88) * 50; g.moveTo(sx + r, sy); g.ellipse(sx, sy, r, r * .42, 0, 0, 6.3); } } g.stroke(); }
    if (c === 'tormenta' && (!seco || this.bioma === 'volcan')) { this.proxRayo -= dt; if (this.proxRayo <= 0) { this.proxRayo = 4 + Math.random() * 6; this.rayo = 1; } this.rayo = Math.max(0, this.rayo - dt * 2.6); if (this.rayo > 0 && !x.quieto) { g.fillStyle = `rgb(226 236 255 / ${(this.rayo * .42).toFixed(2)})`; g.fillRect(bx, by, W, H); } }
  }
  /** Sonó un rayo en este cuadro. */
  get trueno() { return this.rayo > .97; }
  private noche(m: Motor, yo: Jugador, t: Tierra, bx: number, by: number, x0: number, x1: number, y0: number, y1: number) {
    const h = m.hora; let a = LUZ[0], b = LUZ[1]; for (let k = 1; k < LUZ.length; k++) if (h <= LUZ[k][0]) { a = LUZ[k - 1]; b = LUZ[k]; break; } const q = (h - a[0]) / (b[0] - a[0] || 1), cl = m.mapa.clima.que, f = cl === 'tormenta' ? [.6, .66, .8] : cl === 'lluvia' ? [.82, .87, .95] : [1, 1, 1], c = [0, 1, 2].map(k => Math.round((a[1][k] + (b[1][k] - a[1][k]) * q) * f[k])); if (c[0] > 253 && c[1] > 250 && c[2] > 246) return;
    const l = this.lg, W = this.luz.width, H = this.luz.height; l.globalCompositeOperation = 'source-over'; l.fillStyle = `rgb(${c[0]} ${c[1]} ${c[2]})`; l.fillRect(0, 0, W, H); l.globalCompositeOperation = 'lighter'; const falta = 1 - (c[0] + c[1] + c[2]) / 765, tiembla = (i: number) => 1 + Math.sin(this.t * 9 + i) * .02 + Math.sin(this.t * 23 + i * 3) * .015;
    let adentro = 1; const luz = (X: number, Y: number, r: number, tono: 'fuego' | 'suave' | 'luna' | 'hongo', k = 1) => { const s = lamina(`luz${r}${tono}`, () => faro(r, tono)), w = s.width * k; l.globalAlpha = Math.min(1, falta * 1.5) * adentro; l.drawImage(s, (X * T - bx) / 4 - w / 2, (Y * T - by) / 4 - w / 2, w, w); };
    const mar = yo.isla === 'mar'; if (mar) for (const [X, Y, r] of this.mar.luces(m, bx, by, this.w, this.h)) luz(X, Y, r, 'fuego', tiembla(X * 7 + Y) * (1 - enBruma(X, Y) * .5));
    else for (let y = y0 - 5; y <= y1 + 3; y++) for (let x = x0 - 6; x <= x1 + 6; x++) { if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x, k = t.cosa[i]; adentro = 1; if (t.suelo[i] === SUELO.lava && (x + y * 2) % 3 === 0) luz(x + .5, y + .5, 3, 'fuego', 1 + Math.sin(this.t * 1.3 + i) * .08); if (!k) continue; /* La luz de adentro no atraviesa el techo: solo se ve en la casa abierta. */ const ad = t.techo[i] ? i : t.techo[i + N] ? i + N : 0; if (ad) { adentro = 1 - (this.claros.get(this.casaDe(t, ad)) ?? 1); if (adentro < .03) { adentro = 1; continue; } } if (k === C.fruto && t.bioma === 'pantano') luz(x + .5, y + .2, 2.4, 'hongo', 1 + Math.sin(this.t * 1.6 + i) * .1); else if (k === C.fogata) luz(x + .5, y + .3, 5.5, 'fuego', tiembla(i)); else if (k === C.farol) luz(x + .5, y - .4, 4, 'fuego', tiembla(i)); else if (k === C.fragua) luz(x + .3, y + .6, 2.5, 'fuego', tiembla(i)); else if (k === C.estufa) luz(x + .5, y + .5, 3, 'fuego', tiembla(i)); else if (k === C.barra && x % 2) luz(x + .5, y, 3, 'fuego', tiembla(i)); else if (k === C.mesa_p) luz(x + .5, y + .1, 2, 'fuego', tiembla(i)); else if (k === C.horno && (this.prendidos.get(i) ?? 0) > this.t || k === C.horno_viejo) luz(x + .5, y + .6, 3, 'fuego', tiembla(i)); else if ((k === C.muro || k === C.muro_p || k === C.pared && t.techo[i - N]) && Math.floor(fijo(x, y, 77) * 97) % 6 % 3 === 0 && !pared(t.cosa[i + N]) && t.cosa[i + N] !== C.muro && (k === C.muro || (this.lados(t, i, x, y, pared) & 10) === 10)) luz(x + .5, y + .9, 2, 'fuego'); } adentro = 1;
    if (!mar && (t.sitioFaro ?? -1) >= 0) { const X = (px(t.sitioFaro!) * T - bx) / 4, Y = ((Math.floor(t.sitioFaro! / N) + 1) * T - 262 - by) / 4, R_ = 210; if (X > -R_ && X < W + R_ && Y > -R_ && Y < H + R_) { l.globalAlpha = Math.min(1, falta * 1.3); for (const d of [0, Math.PI]) { const an = this.t * .55 + d, gr = l.createRadialGradient(X, Y, 2, X, Y, R_); gr.addColorStop(0, 'rgb(255 226 168 / .9)'); gr.addColorStop(.3, 'rgb(220 190 130 / .42)'); gr.addColorStop(1, 'rgb(120 100 70 / 0)'); l.fillStyle = gr; l.beginPath(); l.moveTo(X, Y); for (const e of [-.16, -.08, 0, .08, .16]) l.lineTo(X + Math.cos(an + e) * R_, Y + Math.sin(an + e) * R_ * .62); l.fill(); } luz(px(t.sitioFaro!), Math.floor(t.sitioFaro! / N) + 1 - 262 / T, 4, 'fuego'); } }
    if (!mar) for (const j of m.gente.values()) if (j.isla === yo.isla) luz(j.x, j.y - .6, 3.4, 'suave'); if (yo.isla === 'puerto' || m.marchante(yo.isla)) luz(px(t.gente), py(t.gente), 3, 'suave'); l.globalAlpha = 1;
    const g = this.g; g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'multiply'; g.drawImage(this.luz, bx, by, W * 4, H * 4); g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
    // Luciérnagas en el monte
    if (falta > .5 && cl === 'despejado' && !yo.techado && !mar && !PELONES.has(t.bioma)) for (let k = 0; k < (t.bioma === 'pantano' ? 44 : 16); k++) { const ci = Math.floor(this.t / 6 + k * .37), X = bx + fijo(k, ci, 61) * this.w + Math.sin(this.t * .9 + k * 2) * 16, Y = by + fijo(k, ci, 62) * this.h + Math.cos(this.t * 1.1 + k) * 10, i = ij(X / T, Y / T), s = t.suelo[i], A = Math.sin(((this.t / 6 + k * .37) % 1) * Math.PI) * (.5 + .5 * Math.sin(this.t * 3.4 + k * 5)); if (A < .1 || !(s === 3 || s === 4 || s === SUELO.lodo) || t.techo[i]) continue; g.fillStyle = `rgb(226 240 140 / ${(A * .25).toFixed(2)})`; g.fillRect(Math.round(X) - 2, Math.round(Y) - 2, 6, 6); g.fillStyle = `rgb(246 255 190 / ${A.toFixed(2)})`; g.fillRect(Math.round(X), Math.round(Y), 2, 2); }
  }

  // ---- las letras, en el lienzo nítido
  private sueltas: [string, number, number][] = [];
  private letra(s: string, x: number, y: number) { this.sueltas.push([s, x, y]); }
  private rotula(m: Motor, yo: Jugador, dt: number, x: Extra, t: Tierra, vec: (readonly [Donde, Anda])[]) {
    const g = this.rg, d = this.dpr, L = x.letra * d; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.r.width, this.r.height); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const pos = (X: number, Y: number): [number, number] => [Math.round((X * T - this.ox) * this.e), Math.round((Y * T - this.oy) * this.e)], txt = (s: string, X: number, Y: number, c: string, k = 1) => { g.font = `${Math.round(L * k)}px "Jersey 15", sans-serif`; g.lineWidth = Math.max(3, L * .26 * k); g.strokeStyle = '#1d0e0d'; g.strokeText(s, X, Y); g.fillStyle = c; g.fillText(s, X, Y); };
    const barra = (X: number, Y: number, v: number, c: string, an = 1.1) => { const [p, q] = pos(X, Y), w = Math.round(T * this.e * an), h = Math.max(4, Math.round(this.e * 4)), b = Math.max(1, Math.round(this.e)); g.fillStyle = '#1d0e0d'; g.fillRect(p - w / 2 - b, q - b, w + b * 2, h + b * 2); g.fillStyle = '#4b3038'; g.fillRect(p - w / 2, q, w, h); g.fillStyle = c; g.fillRect(p - w / 2, q, Math.round(w * Math.max(0, Math.min(1, v))), h); };
    if (x.nombres) for (const j of m.gente.values()) if (j.isla === yo.isla && j.id !== yo.id && j.duerme < 0) { const [p, q] = pos(j.x, j.y - ALTO_NOMBRE); txt(j.nombre, p, q, '#fff3d6', .82); if (j.vida < 100 && !j.caido) barra(j.x, j.y - ALTO_NOMBRE + .26, j.vida / 100, '#c9463f', .8); }
    if (yo.isla === 'mar') for (const [q, y] of this.mar.nombres(m)) { const [X, Y] = pos(q.x, y - .5), d = lejos(q.x, q.y, yo.x, yo.y); g.globalAlpha = Math.max(0, Math.min(1, (17 - d) / 4)); txt(q.nombre, X, Y, '#fff3d6', 1.12); g.globalAlpha = 1; }
    else for (const a of m.animales) { if (a.isla !== yo.isla) continue; if (a.tipo === 'jabali' && a.vida < a.max && a.vida > 0) barra(a.x, a.y - 1.1, a.vida / a.max, '#c9463f', 1); if (a.tipo === 'chango' && a.dueno && lejos(a.x, a.y, yo.x, yo.y) < 1.7) { const [p, q] = pos(a.x, a.y - 1.06); txt(a.nombre ?? '', p, q, '#ffe3a6', .74); } }
    const o = m.marchante(yo.isla); if (o && lejos(yo.x, yo.y, px(t.gente), py(t.gente)) < 5) { const [p, q] = pos(px(t.gente), py(t.gente) - ALTO_NOMBRE); txt(o.nombre, p, q, '#ffe3a6', .86); }
    for (const [v, a] of vec) { if (v.duerme || lejos(a.x, a.y, yo.x, yo.y) > 4.6) continue; const e = lazoDe(m, yo.id, v.v)?.e ?? 0, [p, q] = pos(a.x, a.y - ALTO_NOMBRE), n = m.persona(v.v)!.corto; txt(n, p, q, e === 1 || e === 2 || e === 3 ? '#ffb9a6' : '#ffe3a6', .86); if (e > 0 && e < 4) { const s = Math.round(L * .8), l = laminaIcono(e === 3 ? 'cosa:anillo' : 'signo:vida'); g.imageSmoothingEnabled = false; g.drawImage(l, Math.round(p - g.measureText(n).width / 2 - s * 1.15), Math.round(q - s * .56), s, s); } }
    // Lo que se está picando: cuánto le queda
    const b = yo.isla === 'mar' ? null : x.blanco; if (b && !b.id && !b.quien && NATURAL[t.cosa[b.i] as 1]) { const v = m.entero(t, b.i); if (v < 1) barra(b.x, b.y + .55, v, '#e0b04a', .9); } if (b && !b.id && !b.no && t.crece.has(b.i)) barra(b.x, b.y + .55, .5, '#93b84c', .9);
    if (yo.pesca && yo.pesca.falta < .5) { const [p, q] = yo.isla === 'mar' ? pos(yo.x + Math.cos(yo.dir + 1.35) * 1.5, yo.y + Math.sin(yo.dir + 1.35) * 1.2 - .7) : pos(px(yo.pesca.i), py(yo.pesca.i) - .7); txt('¡!', p, q, '#ffe08a', 1.5); }
    for (const q of this.letreros) { q.t += dt; const k = q.t / 1.15; if (k >= 1) continue; const [p, r] = pos(q.x, q.y - .9 * (1 - (1 - Math.min(1, k * 1.4)) ** 3)); g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; txt(q.texto, p, r, q.color, 1.06); if (q.cosa) { const s = Math.round(L * 1.25), l = laminaIcono(`cosa:${q.cosa}`); g.imageSmoothingEnabled = s < l.width; g.drawImage(l, Math.round(p + g.measureText(q.texto).width / 2 + L * .12), Math.round(r - s / 2), s, s); } g.globalAlpha = 1; } this.letreros = this.letreros.filter(q => q.t < 1.15);
    for (const [s, X, Y] of this.sueltas) { const [p, q] = pos(X, Y + Math.sin(this.t * 2) * .1); txt(s, p, q, '#fff3d6', 1.1); } this.sueltas = [];
  }
}
export type { Aspecto };
/** Lámina con el ancla en el centro. */
function centro(k: string, f: () => Lienzo) { const l = lamina(k, f); l.ax = l.width / 2; l.ay = l.height / 2; return l; }
/** Círculo de luz que se apaga suave hacia la orilla, a un cuarto de resolución. */
function faro(r: number, tono: 'fuego' | 'suave' | 'luna' | 'hongo') { const R0 = Math.round(r * 12), f = new Lienzo(R0 * 2, R0 * 2), c = tono === 'fuego' ? [255, 166, 82] : tono === 'suave' ? [84, 82, 102] : tono === 'hongo' ? [70, 190, 160] : [90, 110, 170]; for (let y = 0; y < R0 * 2; y++) for (let x = 0; x < R0 * 2; x++) { const q = 1 - Math.hypot(x + .5 - R0, (y + .5 - R0) * 1.18) / R0; if (q <= 0) continue; const v = Math.min(1, q * 1.45) ** 1.25; f.d[y * f.w + x] = (255 << 24 | Math.round(c[2] * v) << 16 | Math.round(c[1] * v) << 8 | Math.round(c[0] * v)) >>> 0; } return f; }
/** La sombra de una nube: manchas suaves. */
function nubarron() { const W = 150, H = 104, f = new Lienzo(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (const [a, b, r] of [[46, 54, 34], [78, 44, 38], [106, 58, 32], [64, 68, 30], [90, 70, 26]]) v = Math.max(v, 1 - Math.hypot(x - a, (y - b) * 1.25) / r); v += (fijo(x >> 3, y >> 3, 3) - .5) * .08; if (v > 0) f.d[y * W + x] = (Math.round(Math.min(1, v * 2.6) * 255) << 24 | 0x1e1410) >>> 0; } return f; }
