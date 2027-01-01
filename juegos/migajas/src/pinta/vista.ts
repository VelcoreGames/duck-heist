// Lo que se ve: toma el motor y lo dibuja. No cambia nada del juego, solo lee.
// Todo se pinta en un lienzo chico (un punto = un punto de arte) que se agranda parejo; las letras van en otro lienzo, nítidas.
import { ALCANCE, C, ISLENO, N, NATURAL, PIEZA, type Cosa, type Isla, type Pieza } from '../motor/datos.ts';
import { fijo } from '../motor/azar.ts';
import type { Motor } from '../motor/motor.ts';
import { ij, lejos, px, py, type Tierra } from '../motor/mundo.ts';
import type { Blanco } from '../motor/acciones.ts';
import { islenoDe } from '../motor/acciones.ts';
import type { Criatura, Jugador, Suceso } from '../motor/tipos.ts';
import * as cosas from './cosas.ts';
import * as gente from './gente.ts';
import { icono } from './iconos.ts';
import { css, hex, Lienzo, R, type Rampa } from './lienzo.ts';
import { LADO, OLAS, pintaSuelo, TROZO } from './suelo.ts';

export type Lamina = HTMLCanvasElement & { ax: number; ay: number };
const hojas = new Map<string, Lamina>();
export function aLamina(l: Lienzo): Lamina { const c = document.createElement('canvas') as Lamina; c.width = l.w; c.height = l.h; const x = c.getContext('2d')!, d = x.createImageData(l.w, l.h); new Uint32Array(d.data.buffer).set(l.d); x.putImageData(d, 0, 0); c.ax = l.ax; c.ay = l.ay; return c; }
/** Dibuja una figura la primera vez que se pide y luego la reusa. */
export function lamina(clave: string, hazla: () => Lienzo): Lamina { let c = hojas.get(clave); if (!c) { if (hojas.size > 2600) hojas.clear(); hojas.set(clave, c = aLamina(hazla())); } return c; }
const tejados = new Map<string, { l: Lamina; sube: number }>();
const laminaIcono = (q: string) => lamina(`ic:${q}`, () => icono(q));

interface Mota { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; dura: number; c: string; g: number; cae: number; icono?: Cosa; a?: string }
interface Letrero { x: number; y: number; t: number; texto: string; color: string; cosa?: Cosa }
interface Trozo { cuadros: HTMLCanvasElement[]; falta: Generator<Uint32Array> | null; uso: number }
const LUZ: [number, [number, number, number]][] = [[0, [236, 206, 190]], [12, [255, 255, 255]], [126, [255, 255, 255]], [143, [255, 198, 150]], [155, [122, 110, 140]], [166, [72, 88, 126]], [212, [72, 88, 126]], [224, [142, 130, 150]], [230, [236, 206, 190]]];
const ISLAS_COLOR = { naufragio: 0, cobre: 1, hierro: 2, puerto: 3 } as const;
const bloque = (c: number) => c === C.pena || c === C.veta_cobre || c === C.veta_hierro, tabla = (c: number) => c === C.pared || c === C.puerta;
/** Qué tan alto se ve cada cosa, para saber cuándo tapa a alguien. */
const ALTAS = new Set<number>([C.arbol, C.palmera, C.palmera_sola]);

export interface Extra { blanco: Blanco | null; fantasma: { pieza: Pieza | 'quitar'; i: number; no: string | null } | null; /** Sin sacudidas ni destellos. */ quieto: boolean; /** Letras de este tamaño. */ letra: number; nombres: boolean }

export class Vista {
  private c: HTMLCanvasElement; private g: CanvasRenderingContext2D; private r: HTMLCanvasElement; private rg: CanvasRenderingContext2D; private luz = document.createElement('canvas'); private lg = this.luz.getContext('2d')!;
  /** Puntos de pantalla por punto de arte. */ e = 3; private w = 0; private h = 0; private dpr = 1; cx = 48 * 24; cy = 48 * 24; private ox = 0; private oy = 0; private mira = false; t = 0;
  private trozos = new Map<string, Trozo>(); private isla: Isla | null = null; private motas: Mota[] = []; private letreros: Letrero[] = []; private sacude = 0; private rayo = 0; private proxRayo = 3; private tiembla = new Map<number, number>(); private prendidos = new Map<number, number>(); private techoA = 1; private tajos: { x: number; y: number; d: number; t: number; c: string }[] = []; private paso = new Map<string | number, number>(); private semilla = 0;
  constructor(c: HTMLCanvasElement, r: HTMLCanvasElement) { this.c = c; this.r = r; this.g = c.getContext('2d')!; this.rg = r.getContext('2d')!; }

  /** Acomoda los lienzos al tamaño de la pantalla. `acerca` va de -1 a 1. */
  mide(W: number, H: number, acerca = 0) {
    const d = this.dpr = Math.min(4, window.devicePixelRatio || 1), A = W * d, B = H * d, caben = 172 * (1 - acerca * .3); this.e = Math.max(1, Math.min(Math.round(Math.sqrt(A * B / (caben * 576))), Math.floor(Math.min(A, B) / (24 * 8.4)))); this.w = Math.ceil(A / this.e) + 2; this.h = Math.ceil(B / this.e) + 2;
    this.c.width = this.w; this.c.height = this.h; this.c.style.width = `${this.w * this.e / d}px`; this.c.style.height = `${this.h * this.e / d}px`; this.r.width = Math.round(A); this.r.height = Math.round(B); this.r.style.width = `${W}px`; this.r.style.height = `${H}px`; this.luz.width = Math.ceil(this.w / 2); this.luz.height = Math.ceil(this.h / 2); this.mira = false;
  }
  /** De un punto de la pantalla (en píxeles de la página) al mapa, en casillas. */
  alMapa(x: number, y: number): [number, number] { return [(this.ox + x * this.dpr / this.e) / 24, (this.oy + y * this.dpr / this.e) / 24]; }
  alaPantalla(x: number, y: number): [number, number] { return [(x * 24 - this.ox) * this.e / this.dpr, (y * 24 - this.oy) * this.e / this.dpr]; }
  get casilla() { return 24 * this.e / this.dpr; }
  centra() { this.mira = false; }

  // ---- el suelo
  private trozo(isla: Isla, t: Tierra, cx: number, cy: number): Trozo {
    const fuera = cx < 0 || cy < 0 || cx >= N / TROZO || cy >= N / TROZO, k = fuera ? `${isla}|mar` : `${isla}|${cx}|${cy}`; let z = this.trozos.get(k);
    if (!z) { z = { cuadros: [], falta: pintaSuelo(isla, t.suelo, fuera ? -5 : cx, fuera ? -5 : cy), uso: 0 }; this.trozos.set(k, z); this.avanza(z); } z.uso = this.t; return z;
  }
  private avanza(z: Trozo) { const r = z.falta?.next(); if (!r || r.done) { z.falta = null; return; } const c = document.createElement('canvas'); c.width = c.height = LADO; const x = c.getContext('2d')!, d = x.createImageData(LADO, LADO); new Uint32Array(d.data.buffer).set(r.value); x.putImageData(d, 0, 0); z.cuadros.push(c); }
  /** Deja listo lo que se va a ver, para que al entrar no haya huecos. Dice si ya acabó. */
  prepara(m: Motor, j: Jugador): boolean { const t = m.tierra(j.isla), X = j.x * 24, Y = j.y * 24, W = this.w / 2 + LADO, H = this.h / 2 + LADO; const t0 = performance.now(); for (let b = Math.floor((Y - H) / LADO); b <= (Y + H) / LADO; b++) for (let a = Math.floor((X - W) / LADO); a <= (X + W) / LADO; a++) { const z = this.trozo(j.isla, t, a, b); while (z.falta) { this.avanza(z); if (performance.now() - t0 > 24) return false; } } return true; }

  // ---- lo que acaba de pasar
  suceso(s: Suceso, yo: Jugador) {
    if (s.isla && s.isla !== yo.isla) return; const x = s.x ?? yo.x, y = s.y ?? yo.y, az = () => { this.semilla = (this.semilla * 16807 + 11) % 2147483647; return this.semilla / 2147483647; };
    const chispas = (n: number, R_: Rampa, v = 2.4, z = 8, g = 2, dura = .5) => { for (let k = 0; k < n; k++) { const q = az() * 6.28, w = (.3 + az()) * v; this.motas.push({ x: x * 24 + (az() - .5) * 8, y: y * 24 + (az() - .5) * 5, z: z + az() * 6, vx: Math.cos(q) * w * 12, vy: Math.sin(q) * w * 7, vz: 30 + az() * 50, t: 0, dura: dura * (.6 + az() * .8), c: css(R_[1 + Math.floor(az() * 4)]), g: 1 + Math.floor(az() * g), cae: 190 }); } };
    const humo = (n: number, c: string, sube = 14) => { for (let k = 0; k < n; k++) this.motas.push({ x: x * 24 + (az() - .5) * 18, y: y * 24 + (az() - .5) * 8, z: 2 + az() * 5, vx: (az() - .5) * 22, vy: (az() - .5) * 10, vz: sube * (.5 + az()), t: 0, dura: .4 + az() * .5, c, g: 2 + Math.floor(az() * 3), cae: 0 }); };
    const dice = (texto: string, color: string, cosa?: Cosa) => { const junto = this.letreros.filter(l => l.t < .5 && Math.abs(l.x - x) < 1.2 && Math.abs(l.y - y) < 1.5).length; this.letreros.push({ x, y: y - .9 - junto * .42, t: 0, texto, color, cosa }); };
    const de = (c: number): Rampa => c === C.arbol || c === C.tronco || c === C.palmera_sola ? R.corteza : c === C.veta_cobre ? R.cobre : c === C.veta_hierro ? R.hierro : c === C.roca || c === C.piedrita ? R.piedra : c === C.pena ? cosas.PENA[yo.isla] : c === C.trigo || c === C.trigal ? R.trigo : c === C.arbusto ? R.baya : R.hoja;
    switch (s.q) {
      case 'toque': this.tiembla.set(s.i!, this.t); chispas(s.c === 'mano' ? 3 : 5, de(s.n!), 2, s.n === C.arbol ? 14 : 8); if (s.n === C.arbol) for (let k = 0; k < 2; k++) this.hojita(x, y, az, yo.isla); break;
      case 'rompe': chispas(s.c === 'mano' ? 6 : 14, de(s.n!), 3, 10, 3, .7); if (s.n === C.arbol) for (let k = 0; k < 16; k++) this.hojita(x, y, az, yo.isla); humo(4, 'rgb(255 255 255 / .35)'); break;
      case 'da': if (s.j === yo.id) dice(`+${s.n}`, '#fff3d6', s.c as Cosa); this.motas.push({ x: x * 24, y: y * 24, z: 10, vx: 0, vy: 0, vz: 60, t: 0, dura: .55, c: '', g: 0, cae: 170, icono: s.c as Cosa, a: s.j }); break;
      case 'golpe': chispas(8, R.rojo, 3); dice(`-${s.n}`, s.j === yo.id ? '#ff8f7a' : '#ffd0a8'); if (s.j === yo.id) this.sacude = 1; break;
      case 'pega': chispas(5, R.tela, 3, 10); dice(`${Math.round(s.n!)}`, '#ffe08a'); break; case 'charola': chispas(8, R.oro, 3, 14); dice('¡Se cubre!', '#cfe0ee'); break;
      case 'muere': humo(14, 'rgb(244 236 220 / .7)', 22); chispas(8, R.trigo, 3); break; case 'se_va': case 'jabali': humo(7, 'rgb(200 180 150 / .5)'); break;
      case 'pone': case 'quita': humo(9, 'rgb(226 205 165 / .6)', 8); if (s.c === 'barco') chispas(12, R.azul, 3); break;
      case 'hornea': this.prendidos.set(s.i!, this.t + 4); chispas(14, R.fuego, 2.4, 20); humo(6, 'rgb(255 244 226 / .6)', 40); dice(`+${s.n}`, '#ffe08a', s.c as Cosa); break;
      case 'come': chispas(7, R.pan, 1.6, 22); break; case 'amigo': for (let k = 0; k < 7; k++) this.motas.push({ x: x * 24 + (az() - .5) * 22, y: y * 24, z: 16 + az() * 10, vx: (az() - .5) * 14, vy: 0, vz: 24 + az() * 16, t: 0, dura: 1 + az() * .4, c: css(R.rojo[3]), g: 9, cae: 0 }); break;
      case 'util': chispas(20, R.oro, 3.4, 22, 2, .8); break; case 'hoja': chispas(16, R.oro, 2.6, 10, 2, .9); break; case 'plano': chispas(16, R.azul, 2.6, 20, 2, .9); break;
      case 'tajo': if (s.c !== 'puno') this.tajos.push({ x, y, d: s.d!, t: 0, c: s.c! }); break; case 'chango_pega': chispas(2, R.tela, 2, 12); break;
      case 'topa': chispas(8, R.oro, 2.6, 18); if (lejos(x, y, yo.x, yo.y) < 8) this.sacude = Math.max(this.sacude, .5); break; case 'trampa': chispas(8, R.hueso, 3); break; case 'migas': chispas(6, R.hoja, 2.4, 6); break; case 'pala': humo(6, 'rgb(226 205 165 / .6)'); this.sacude = Math.max(this.sacude, .6); break;
      case 'lanza_cana': chispas(6, R.azul, 1.6, 2); break; case 'cae': humo(10, 'rgb(244 236 220 / .7)'); break; case 'despierta': chispas(16, R.oro, 2.6, 16, 2, .9); break; case 'rancio_furia': this.sacude = 1; chispas(20, R.rojo, 3.6, 24); break; case 'gana': for (let k = 0; k < 4; k++) chispas(18, [R.oro, R.rojo, R.azul, R.hoja][k], 5, 26, 3, 1.3); break;
    }
  }
  private hojita(x: number, y: number, az: () => number, isla: Isla) { const H = isla === 'cobre' ? R.seca : isla === 'naufragio' ? R.hoja : R.selva; this.motas.push({ x: x * 24 + (az() - .5) * 34, y: y * 24 - 2, z: 26 + az() * 22, vx: (az() - .5) * 20, vy: 0, vz: -4, t: 0, dura: .9 + az() * .7, c: css(H[2 + Math.floor(az() * 3)]), g: 2, cae: 26 }); }

  // ---- el cuadro completo
  pinta(m: Motor, yo: Jugador, dt: number, x: Extra) {
    this.t += dt; const g = this.g, t = m.tierra(yo.isla), e = this.e; if (this.isla !== yo.isla) { this.isla = yo.isla; this.mira = false; this.motas = []; this.letreros = []; this.tiembla.clear(); for (const k of this.trozos.keys()) if (!k.startsWith(`${yo.isla}|`)) this.trozos.delete(k); }
    // La cámara sigue un poco adelantada hacia donde se camina
    const tx = yo.x * 24 + (yo.anda ? Math.cos(yo.dir) * 14 : 0), ty = yo.y * 24 - 12 + (yo.anda ? Math.sin(yo.dir) * 10 : 0); if (!this.mira) { this.cx = tx; this.cy = ty; this.mira = true; } else { const k = 1 - Math.exp(-dt * 5.5); this.cx += (tx - this.cx) * k; this.cy += (ty - this.cy) * k; }
    let qx = 0, qy = 0; if (this.sacude > 0) { this.sacude = Math.max(0, this.sacude - dt * 3.4); if (!x.quieto) { qx = Math.sin(this.t * 71) * this.sacude * 3; qy = Math.cos(this.t * 57) * this.sacude * 3; } }
    this.ox = Math.round((this.cx + qx - (this.w - 2) / 2) * e) / e; this.oy = Math.round((this.cy + qy - (this.h - 2) / 2) * e) / e; const bx = Math.floor(this.ox), by = Math.floor(this.oy); this.c.style.transform = `translate(${-(this.ox - bx) * e / this.dpr}px, ${-(this.oy - by) * e / this.dpr}px)`;
    g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); const W = this.w, H = this.h, n = Math.floor(this.t * 5) % OLAS;
    let pend: Trozo | null = null; for (let b = Math.floor(by / LADO); b * LADO < by + H; b++) for (let a = Math.floor(bx / LADO); a * LADO < bx + W; a++) { const z = this.trozo(yo.isla, t, a, b); if (z.falta && !pend) pend = z; if (z.cuadros.length) g.drawImage(z.cuadros[n % z.cuadros.length], a * LADO - bx, b * LADO - by); }
    if (pend) this.avanza(pend); else { const a = Math.floor((this.cx + Math.cos(yo.dir) * (W / 2 + LADO * .6)) / LADO), b = Math.floor((this.cy + Math.sin(yo.dir) * (H / 2 + LADO * .6)) / LADO), z = this.trozo(yo.isla, t, a, b); if (z.falta) this.avanza(z); }
    if (this.trozos.size > 70) for (const [k, z] of this.trozos) if (this.t - z.uso > 6) this.trozos.delete(k);
    g.translate(-bx, -by); const x0 = Math.max(0, Math.floor(bx / 24) - 1), x1 = Math.min(N - 1, Math.floor((bx + W) / 24) + 1), y0 = Math.max(0, Math.floor(by / 24) - 1), y1 = Math.min(N - 1, Math.floor((by + H) / 24) + 3);
    for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) { const i = b * N + a; if (t.piso[i]) { g.drawImage(lamina(`piso${(a * 3 + b * 5) % 4}`, () => cosas.piso((a * 3 + b * 5) % 4)), a * 24, b * 24); if (b && (t.cosa[i - N] === C.pared || t.cosa[i - N] === C.puerta)) { g.fillStyle = 'rgb(36 18 42 / .28)'; g.fillRect(a * 24, b * 24, 24, 5); } } }
    this.marca(x, t, yo);
    const d: [number, () => void][] = []; for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) { const i = b * N + a, c = t.cosa[i]; if (c) this.cosa(d, t, i, a, b, c, yo); }
    const ve = (X: number, Y: number) => X * 24 > bx - 40 && X * 24 < bx + W + 40 && Y * 24 > by - 40 && Y * 24 < by + H + 70;
    for (const a of m.animales) if (a.isla === yo.isla && ve(a.x, a.y)) d.push([a.y * 24, () => this.animal(a)]); for (const j of m.gente.values()) if (j.isla === yo.isla && ve(j.x, j.y)) d.push([j.duerme >= 0 ? py(j.duerme) * 24 + 13 : j.y * 24 + .1, () => this.persona(j, t)]);
    const o = islenoDe(yo.isla); if (o) d.push([py(t.gente) * 24 + 4, () => { const k = Math.floor(this.t * 1.6) % 2 ? -1 : -2, lado = lejos(yo.x, yo.y, px(t.gente), py(t.gente)) < 5 ? gente.ladoDe(Math.atan2(yo.y - py(t.gente), yo.x - px(t.gente))) : 0; this.pon(lamina(`${o}${lado}${k}`, () => gente.persona(gente.TRAJE[o], lado, k)), px(t.gente) * 24, py(t.gente) * 24 + 4); }]);
    this.techos(d, t, yo, x0, x1, y0, y1, dt); d.sort((a, b) => a[0] - b[0]); for (const [, f] of d) f();
    for (const s of m.tiros) if (s.isla === yo.isla) { const l = lamina('bolillo', gente.bolillo); g.fillStyle = 'rgb(26 18 51 / .3)'; g.fillRect(Math.round(s.x * 24) - 4, Math.round(s.y * 24) + 5, 8, 2); g.save(); g.translate(Math.round(s.x * 24), Math.round(s.y * 24 - 7)); g.rotate(Math.floor(this.t * 14) * Math.PI / 2); g.drawImage(l, -8, -6); g.restore(); }
    for (const q of this.tajos) { q.t += dt; const k = q.t / .2; if (k > 1) continue; g.strokeStyle = `rgb(255 250 232 / ${(.9 * (1 - k)).toFixed(2)})`; g.lineWidth = q.c === 'espada' ? 4 : 2; g.beginPath(); const X = q.x * 24, Y = q.y * 24 - 11; if (q.c === 'espada') g.arc(X, Y, ALCANCE.espada * 17, q.d - 1.1 + k * .5, q.d - .2 + k * 1.3); else { g.moveTo(X + Math.cos(q.d) * 18, Y + Math.sin(q.d) * 18); g.lineTo(X + Math.cos(q.d) * (30 + k * 22), Y + Math.sin(q.d) * (30 + k * 22)); } g.stroke(); } this.tajos = this.tajos.filter(q => q.t < .2);
    this.vuela(m, dt); if (x.fantasma) this.fantasma(x.fantasma, t); this.clima(m, yo, bx, by, dt, x); this.noche(m, yo, t, bx, by, x0, x1, y0, y1); this.rotula(m, yo, dt, x, t);
  }
  private pon(l: Lamina, x: number, y: number) { this.g.drawImage(l, Math.round(x - l.ax), Math.round(y - l.ay)); }

  private cosa(d: [number, () => void][], t: Tierra, i: number, a: number, b: number, c: number, yo: Jugador) {
    const g = this.g, v = Math.floor(fijo(a, b, 77) * 97), X = a * 24 + 12, Y = b * 24 + 24, isla = t.isla, tem = this.tiembla.get(i); let dx = 0; if (tem !== undefined) { const q = this.t - tem; if (q < .22) dx = Math.round(Math.sin(q * 60) * 2 * (1 - q / .22)); else this.tiembla.delete(i); }
    const pon = (clave: string, f: () => Lienzo, y = Y, orden = Y - 2, al = 1) => { d.push([orden, () => { const l = lamina(clave, f); if (al < 1) { g.globalAlpha = al; this.pon(l, X + dx, y); g.globalAlpha = 1; } else this.pon(l, X + dx, y); }]); };
    const cerca = (q: (c: number) => boolean) => Number(b > 0 && q(t.cosa[i - N])) | Number(a < N - 1 && q(t.cosa[i + 1])) << 1 | Number(b < N - 1 && q(t.cosa[i + N])) << 2 | Number(a > 0 && q(t.cosa[i - 1])) << 3;
    // Los árboles se hacen transparentes cuando alguien queda detrás
    const tapa = ALTAS.has(c) && Math.abs(yo.x * 24 - X) < 24 && yo.y * 24 < Y - 4 && yo.y * 24 > Y - 62 ? .5 : 1, alto = (q: number) => q - 6, /* La pared de enfrente se aclara cuando estás justo detrás. */ tras = Math.abs(yo.x * 24 - X) < 34 && yo.y * 24 < Y - 20 && yo.y * 24 > Y - 54 ? .45 : 1;
    switch (c) {
      case C.arbol: return pon(`arbol${v % 6}${isla}`, () => cosas.arbol(v % 6, isla), alto(Y), Y - 6, tapa); case C.palmera: case C.palmera_sola: return pon(`palma${v % 3}${c}${isla}`, () => cosas.palmera(v % 3, c === C.palmera, isla), alto(Y), Y - 6, tapa);
      case C.arbusto: case C.arbusto_solo: return pon(`arbusto${c}${isla}`, () => cosas.arbusto(c === C.arbusto, isla), Y - 3, Y - 4); case C.roca: return pon(`roca${v % 2}${isla}`, () => cosas.roca(v % 2, isla), Y - 3, Y - 4);
      case C.hierba: return pon(`hierba${v % 4}${isla}`, () => cosas.hierba(v % 4, isla), Y - 4, Y - 6); case C.trigo: return pon(`trigo${v % 4}`, () => cosas.trigo(v % 4), Y - 2, Y - 5); case C.flor: return pon(`flor${v % 3}`, () => cosas.flor(v), Y - 6 - v % 5, Y - 9);
      case C.tronco: return pon('tronco', cosas.tronco, Y - 6, Y - 10); case C.piedrita: return pon('piedrita', cosas.piedrita, Y - 7, Y - 10); case C.tocon: return pon('tocon', cosas.tocon, Y - 5, Y - 10); case C.botella: if (Math.floor(this.t * 2) % 5 === 0) d.push([Y, () => { g.fillStyle = '#fffbe6'; g.fillRect(X + 3, Y - 20, 1, 5); g.fillRect(X + 1, Y - 18, 5, 1); }]); return pon('botella', cosas.botella, Y - 4 + Math.round(Math.sin(this.t * 2)), Y - 8);
      case C.pena: case C.veta_cobre: case C.veta_hierro: { const l = cerca(bloque), q = c === C.veta_cobre ? 1 : c === C.veta_hierro ? 2 : 0; return pon(`pena${l}|${v % 23}|${isla}${q}`, () => cosas.pena(l, v % 23, isla, q), Y, Y); }
      case C.pared: { const l = cerca(tabla); return pon(`pared${l}|${v % 6}`, () => cosas.pared(l, v % 6), Y, Y, tras); } case C.muro: { const l = cerca(q => q === C.muro); return pon(`muro${l}|${v % 6}`, () => cosas.muro(l, v % 6), Y, Y); }
      case C.puerta: { const l = cerca(tabla), ab = Math.abs(yo.x * 24 - X) < 20 && Math.abs(yo.y * 24 - Y + 12) < 24; return pon(`puerta${ab}${l & 10 ? 10 : l & 5 ? 5 : 10}`, () => cosas.puerta(ab, l & 10 ? 10 : l & 5 ? 5 : 10), Y, Y - 2, tras); }
      case C.fogata: { const n = Math.floor(this.t * 9 + v) % 4; return pon(`fogata${n}`, () => cosas.fogata(n), Y - 1, Y - 4); } case C.cama: return pon('cama', () => cosas.cama(), Y, Y - 20); case C.trampa: return pon('trampa', cosas.trampa, Y, Y - 23);
      case C.trigal: case C.platanar: { const falta = t.crece.get(i)?.[0] ?? 0, tarda = PIEZA[c === C.trigal ? 'trigal' : 'platanar'].tarda!, n = falta <= 0 ? 3 : Math.min(2, Math.floor((1 - falta / tarda) * 3)); return c === C.trigal ? pon(`trigal${n}`, () => cosas.trigal(n), Y, Y - 12) : pon(`platanar${n}`, () => cosas.platanar(n), Y + 2, Y - 6); }
      case C.horno: case C.horno_viejo: { const si = c === C.horno_viejo || (this.prendidos.get(i) ?? 0) > this.t, n = si ? Math.floor(this.t * 8) % 4 : 0; if (si && Math.random() < .05) this.motas.push({ x: X + 7, y: Y, z: 42, vx: 3, vy: 0, vz: 12, t: 0, dura: 1.4, c: 'rgb(255 244 226 / .5)', g: 3, cae: 0 }); return pon(`horno${n}${si}`, () => cosas.horno(n, si), Y, Y - 2); }
      case C.fragua: { const n = Math.floor(this.t * 7) % 4; return pon(`fragua${n}`, () => cosas.fragua(n), Y, Y - 2); } case C.barco: return pon('barco', cosas.barco, Y + 2 + Math.round(Math.sin(this.t * 1.5) * 1.4), Y - 1);
      case C.banco: return pon('banco', cosas.banco, Y, Y - 3); case C.cofre: { const ab = lejos(yo.x * 24, yo.y * 24, X, Y - 12) < 30; return pon(`cofre${ab}`, () => cosas.cofre(ab), Y - 1, Y - 3); } case C.mesa: return pon('mesa', cosas.mesa, Y, Y - 3); case C.silla: return pon('silla', cosas.silla, Y - 2, Y - 18);
      case C.barril: return pon('barril', cosas.barril, Y - 1, Y - 4); case C.farol: { const n = Math.floor(this.t * 3 + v) % 7 ? 0 : 1; return pon(`farol${n}`, () => cosas.farol(n), Y - 3, Y - 6); } case C.puesto: return pon('puesto', cosas.puesto, Y, Y - 3);
    }
  }
  private cuadro(id: string | number, anda: boolean, vel = 8.5) { if (!anda) { this.paso.delete(id); return -1; } const t0 = this.paso.get(id) ?? this.t; this.paso.set(id, t0); return Math.floor((this.t - t0) * vel) % 4; }

  private persona(j: Jugador, t: Tierra) {
    const g = this.g, tr = gente.TRAJE.panadero(j.aspecto.piel, j.aspecto.pelo, j.aspecto.ropa, j.niv.armadura), ap = `${j.aspecto.piel}${j.aspecto.pelo}${j.aspecto.ropa}${j.niv.armadura}`, X = j.x * 24, Y = j.y * 24 + 5;
    if (j.duerme >= 0) { const l = lamina(`p${ap}zzz`, () => gente.persona(tr, 0, -1, 'sin', 'cerrados')), cX = px(j.duerme) * 24, cY = Math.floor(j.duerme / N) * 24 + 24; g.drawImage(l, 0, 10, 40, 21, Math.round(cX - 20), Math.round(cY - 47), 40, 21); g.drawImage(lamina('cama', () => cosas.cama()), 0, 17, 26, 21, Math.round(cX - 13), cY - 19, 26, 21); if (Math.floor(this.t * 1.2) % 2) this.letra('z', j.x + .5, j.y - 2); return; }
    if (j.caido) { const l = lamina(`p${ap}0-1c`, () => gente.persona(tr, 0, -1, 'lados', 'cerrados')); g.save(); g.translate(Math.round(X), Math.round(Y - 6)); g.rotate(Math.PI / 2); g.drawImage(l, 0, 0, 40, 47, -24, -22, 40, 47); g.restore(); return; }
    const lado = gente.ladoDe(j.dir), k = this.cuadro(j.id, j.anda, j.efectos.veloz ? 11 : 8.5), usa = j.pose !== 'quieto', k2 = k < 0 && !usa && Math.floor(this.t * 1.5) % 4 === 3 ? -2 : k, br = usa ? 'uno' : 'lados', l = lamina(`p${ap}|${lado}|${k2}|${br}`, () => gente.persona(tr, lado, k2, br));
    if (j.herido > 0 && Math.floor(this.t * 14) % 2) g.globalAlpha = .45; const arma = () => this.arma(j, tr, X, Y, t); if (usa && lado === gente.ARRIBA) arma(); this.pon(l, X, Y); if (usa && lado !== gente.ARRIBA) arma(); g.globalAlpha = 1;
    if (j.efectos.veloz && j.anda && Math.random() < .3) this.motas.push({ x: X, y: Y, z: 2, vx: 0, vy: 0, vz: 6, t: 0, dura: .4, c: 'rgb(169 219 232 / .7)', g: 2, cae: 0 }); if (j.efectos.fuerte && Math.random() < .07) this.motas.push({ x: X + (Math.random() - .5) * 16, y: Y, z: 10, vx: 0, vy: 0, vz: 26, t: 0, dura: .6, c: css(R.fuego[2]), g: 1, cae: 0 });
  }
  private arma(j: Jugador, tr: gente.Traje, X: number, Y: number, t: Tierra) {
    const g = this.g, p = Math.min(1, j.poseT / .3), s = Math.cos(j.dir) >= -.01 ? 1 : -1, hx = X + Math.cos(j.dir) * 8 + (Math.abs(Math.cos(j.dir)) < .4 ? 5 : 0), hy = Y - 13 + Math.sin(j.dir) * 3, mano = (x: number, y: number) => this.pon(lamina(`puno${j.aspecto.piel}${j.aspecto.ropa}`, () => gente.puno(tr)), x, y);
    const q16 = (a: number) => Math.round(a / (Math.PI / 12)), util = (u: gente.Mano, n: number, a: number, x: number, y: number) => { const k = ((q16(a) % 24) + 24) % 24; this.pon(centro(`m${u}${n}|${k}|${s}`, () => gente.enMano(u, n, k * Math.PI / 12, s < 0)), x, y); };
    if (j.pose === 'hacha' || j.pose === 'pico' || j.pose === 'espada') { const a = j.dir + s * (-1.9 + 2.5 * (1 - (1 - p) ** 3)); util(j.pose, j.niv[j.pose], a, hx, hy); mano(hx, hy); }
    else if (j.pose === 'lanza') { const e = Math.sin(p * Math.PI) * 11; util('lanza', j.niv.lanza, j.dir, hx + Math.cos(j.dir) * e, hy + Math.sin(j.dir) * e); mano(hx + Math.cos(j.dir) * e, hy + Math.sin(j.dir) * e); }
    else if (j.pose === 'pesca') { const a = j.dir - s * .55; util('pesca', j.niv.cana, a, hx, hy); mano(hx, hy); if (j.pesca) { const bx = px(j.pesca.i) * 24, by = py(j.pesca.i) * 24 + Math.round(Math.sin(this.t * 3)), pica = j.pesca.falta < .5; g.strokeStyle = 'rgb(255 255 255 / .7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(hx + Math.cos(a) * 26) + .5, Math.round(hy + Math.sin(a) * 26) + .5); g.quadraticCurveTo((hx + bx) / 2, Math.max(hy, by) - 4, bx + .5, by + .5); g.stroke(); g.fillStyle = css(R.rojo[3]); g.fillRect(bx - 1, by - (pica ? 0 : 2), 3, 2); g.fillStyle = '#fff'; g.fillRect(bx - 1, by + (pica ? 2 : 0), 3, 2); } }
    else if (j.pose === 'come') { const l = laminaIcono('cosa:pan'); g.drawImage(l, 4, 4, 12, 12, Math.round(X + Math.cos(j.dir) * 6 - 6), Math.round(Y - 22 + Math.sin(p * 18) * 1.5), 12, 12); mano(X + Math.cos(j.dir) * 6, Y - 12); }
    else { const e = Math.sin(p * Math.PI) * 7; mano(hx + Math.cos(j.dir) * e, hy + Math.sin(j.dir) * e); } void t;
  }
  private animal(a: Criatura) {
    const g = this.g, X = a.x * 24, Y = a.y * 24 + 5, lado = gente.ladoDe(a.dir), blanco = a.herido > .08;
    if (a.tipo === 'chango') { const k = this.cuadro(a.id, a.anda, 9), am = !!a.dueno, pega = a.cansa > .45, sube = am && !a.anda ? 0 : a.est === 'mira' ? Math.abs(Math.round(Math.sin(this.t * 7) * 3)) : 0; this.pon(lamina(`ch${lado}|${k}${am}${pega}`, () => gente.chango(lado, k, am, pega)), X, Y - sube); return; }
    if (a.tipo === 'jabali') {
      if (a.est === 'hoyo') { const q = Math.max(0, Math.min(1, 1 - a.t / .7)); g.fillStyle = 'rgb(30 15 24 / .5)'; g.beginPath(); g.ellipse(Math.round(X), Math.round(Y - 2), 13 * q, 5 * q, 0, 0, 7); g.fill(); return; }
      const est = a.est === 'avisa' ? 'avisa' : a.est === 'carga' ? 'carga' : a.est === 'aturde' ? 'aturde' : 'anda', k = est === 'avisa' ? Math.floor(this.t * 12) % 2 : this.cuadro(a.id, a.anda, est === 'carga' ? 16 : 8), ic = ISLAS_COLOR[a.isla], f = () => gente.jabali(lado, k, est, ic); this.pon(blanco ? lamina(`ja${lado}${k}${est}${ic}w`, () => f().tinte(hex('#ffffff'), .75)) : lamina(`ja${lado}${k}${est}${ic}`, f), X + (est === 'avisa' ? Math.round(Math.sin(this.t * 50)) : 0), Y); if (est === 'aturde') this.estrellas(X, Y - 32); return;
    }
    if (a.est === 'vencido') { this.pon(lamina('vencido', gente.vencido), X, Y); return; } const tr = gente.TRAJE.rancio, k = this.cuadro(a.id, a.anda, a.est === 'carga' ? 14 : 8), usa = a.est !== 'espera' && a.est !== 'aturde', f = () => gente.persona(tr, lado, k < 0 && a.est === 'espera' && Math.floor(this.t * 1.5) % 2 ? -2 : k, usa ? 'uno' : 'lados', 'enojo'), cl = `ra${lado}${k}${usa}${a.est === 'espera' && Math.floor(this.t * 1.5) % 2}`;
    const s = Math.cos(a.dir) >= 0 ? 1 : -1, hx = X + Math.cos(a.dir) * 10 + (Math.abs(Math.cos(a.dir)) < .4 ? 6 : 0), hy = Y - 15 + Math.sin(a.dir) * 4, arma = () => { if (a.est === 'pala' || a.est === 'avisa') { const q = a.est === 'avisa' ? 1 : Math.max(0, a.t / .58), an = a.dir + s * (-2.2 * (q > .15 ? 1 : q / .15) + .5), z = ((Math.round(an / (Math.PI / 12)) % 24) + 24) % 24; this.pon(centro(`mrod${z}${s}`, () => gente.enMano('rodillo', 1, z * Math.PI / 12, s < 0)), hx, hy); } else if (a.est === 'tira') { this.pon(lamina('bolillo', gente.bolillo), hx, hy - 10); } else if (usa) { const z = ((Math.round(a.dir / (Math.PI / 12)) % 24) + 24) % 24; this.pon(centro(`mcha${z}`, () => gente.enMano('charola', 1, z * Math.PI / 12)), hx + Math.cos(a.dir) * 4, hy + Math.sin(a.dir) * 3); } };
    if (a.est === 'pala') { g.fillStyle = `rgb(255 90 60 / ${(.16 + .14 * Math.sin(this.t * 30)).toFixed(2)})`; g.beginPath(); g.moveTo(X, Y - 4); g.arc(X, Y - 4, 2.15 * 24, a.dir - 1.15, a.dir + 1.15); g.fill(); } if (a.est === 'avisa') { g.fillStyle = `rgb(255 90 60 / ${(.16 + .14 * Math.sin(this.t * 30)).toFixed(2)})`; g.save(); g.translate(X, Y - 4); g.rotate(a.dir); g.fillRect(0, -14, 108, 28); g.restore(); }
    if (lado === gente.ARRIBA) arma(); this.pon(blanco ? lamina(`${cl}w`, () => f().tinte(hex('#ffffff'), .7)) : a.furia && Math.floor(this.t * 6) % 2 ? lamina(`${cl}f`, () => f().tinte(hex('#ff5a3c'), .25)) : lamina(cl, f), X, Y); if (lado !== gente.ARRIBA) arma(); if (a.est === 'aturde') this.estrellas(X, Y - 52);
  }
  private estrellas(X: number, Y: number) { const g = this.g; g.fillStyle = css(R.oro[3]); for (let k = 0; k < 3; k++) { const q = this.t * 5 + k * 2.1; g.fillRect(Math.round(X + Math.cos(q) * 11) - 1, Math.round(Y + Math.sin(q) * 4) - 1, 3, 3); } }

  /** Esquinas que señalan lo que tocaría el botón. */
  private marca(x: Extra, t: Tierra, yo: Jugador) {
    const b = x.blanco, g = this.g; if (!b || x.fantasma) return; const e = Math.round(Math.sin(this.t * 6)) , X = Math.round(b.x * 24), Y = Math.round(b.y * 24) + (b.id ? 1 : 0), L = 13 + e; g.fillStyle = b.malo ? '#ff7a5c' : b.no ? '#b9aab2' : '#ffe08a'; for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = X + p * L - (p > 0 ? 1 : 0), c = Y + q * L - (q > 0 ? 1 : 0); g.fillRect(p < 0 ? a : a - 4, c, 5, 1); g.fillRect(a, q < 0 ? c : c - 4, 1, 5); } void t; void yo;
  }
  private fantasma(f: NonNullable<Extra['fantasma']>, t: Tierra) {
    const g = this.g, a = f.i % N, b = Math.floor(f.i / N), mal = !!f.no; g.fillStyle = mal ? 'rgb(255 84 64 / .32)' : 'rgb(140 230 110 / .3)'; g.fillRect(a * 24, b * 24, 24, 24); g.strokeStyle = mal ? '#ff6a4c' : '#d9ff9a'; g.lineWidth = 1; g.strokeRect(a * 24 + .5, b * 24 + .5, 23, 23); void t; if (f.pieza === 'quitar') { this.pon(centro('ic:quitar', () => icono('signo:quitar')), a * 24 + 12, b * 24 + 8); return; }
    const L: Record<Pieza, () => Lienzo> = { piso: () => cosas.piso(0), pared: () => cosas.pared(0, 0), puerta: () => cosas.puerta(false, 10), fogata: () => cosas.fogata(0), cama: () => cosas.cama(), trigal: () => cosas.trigal(2), horno: () => cosas.horno(0), barco: cosas.barco, trampa: cosas.trampa, platanar: () => cosas.platanar(2), banco: cosas.banco, cofre: () => cosas.cofre(), mesa: cosas.mesa, silla: cosas.silla, fragua: () => cosas.fragua(0) }, p = f.pieza; g.globalAlpha = .55 + .15 * Math.sin(this.t * 5); this.pon(lamina(`f${p}${mal}`, () => L[p]().tinte(hex(mal ? '#ff4030' : '#b8ff8a'), mal ? .45 : .2)), a * 24 + 12, b * 24 + 24); g.globalAlpha = 1;
  }
  private techoDe: Tierra | null = null; private techoV = -1; private tramos: { a: number; b: number; w: number; h: number }[] = [];
  /** El techo tapa lo que hay adentro y detrás de la casa, pero no a quien está parado enfrente: va a la altura de su pared de hasta abajo. */
  private techos(d: [number, () => void][], t: Tierra, yo: Jugador, x0: number, x1: number, y0: number, y1: number, dt: number) {
    const i0 = ij(yo.x, yo.y), dentro = t.techo[i0] || t.cosa[i0] === C.puerta; this.techoA += ((dentro ? 0 : 1) - this.techoA) * (1 - Math.exp(-dt * 9)); if (this.techoA < .02) return;
    const es = (i: number): boolean => { if (i < 0 || i >= N * N) return false; if (t.techo[i]) return true; const c = t.cosa[i]; if (c !== C.pared && c !== C.puerta) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (t.techo[i + a + b * N]) return true; return false; }, g = this.g, A = this.techoA;
    // Cada columna del techo va de una pared a otra; las columnas iguales que se tocan forman un tramo, y cada tramo es un tejado de una pieza.
    if (this.techoDe !== t || this.techoV !== t.techoV) { this.techoDe = t; this.techoV = t.techoV; this.tramos = []; const abre = new Map<string, { a: number; b: number; w: number; h: number }>(); for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { if (!es(b * N + a)) continue; let p = b; while (p < N && es(p * N + a)) p++; const k = `${b}|${p}`, r = abre.get(k); if (r && r.a + r.w === a) r.w++; else { const q = { a, b, w: 1, h: p - b }; this.tramos.push(q); abre.set(k, q); } b = p; } }
    for (const r of this.tramos) { if (r.a > x1 + 1 || r.a + r.w < x0 - 1 || r.b > y1 + 3 || r.b + r.h < y0 - 1) continue; const v = (r.a * 5 + r.b * 3) % 7, ch = r.w * r.h >= 20, c = `tejado${r.w}|${r.h}|${v}|${ch}`; let L = tejados.get(c); if (!L) { const q = cosas.tejado(r.w, r.h, v, ch), l = aLamina(q.f); L = { l, sube: q.sube }; if (tejados.size > 40) tejados.clear(); tejados.set(c, L); } const { l, sube } = L; d.push([(r.b + r.h) * 24 + .05 - (r.w < 3 ? .01 : 0), () => { g.globalAlpha = A; g.drawImage(l, r.a * 24 - 5, r.b * 24 - cosas.ALTO - sube); g.globalAlpha = 1; }]); }
  }
  private vuela(m: Motor, dt: number) {
    const g = this.g; for (const q of this.motas) {
      q.t += dt; const k = q.t / q.dura; if (k >= 1) continue; if (q.icono) { const j = q.a ? m.gente.get(q.a) : undefined, e = Math.max(0, k - .35) / .65; const X = q.x + ((j ? j.x * 24 : q.x) - q.x) * e * e, Y = q.y + ((j ? j.y * 24 : q.y) - q.y) * e * e - 10 - Math.sin(Math.min(1, k * 1.6) * Math.PI) * 12; g.drawImage(laminaIcono(`cosa:${q.icono}`), Math.round(X - 10), Math.round(Y - 10)); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= q.cae * dt; if (q.z < 0) { q.z = 0; q.vz *= -.3; q.vx *= .5; } const X = Math.round(q.x), Y = Math.round(q.y - q.z); if (q.g === 9) { g.globalAlpha = Math.min(1, (1 - k) * 2); g.drawImage(laminaIcono('signo:vida'), 2, 3, 14, 13, X - 7, Y - 6, 14, 13); g.globalAlpha = 1; continue; } g.globalAlpha = k > .6 ? (1 - k) / .4 : 1; g.fillStyle = q.c; g.fillRect(X, Y, q.g, q.g);
    } g.globalAlpha = 1; this.motas = this.motas.filter(q => q.t < q.dura); if (this.motas.length > 420) this.motas.splice(0, this.motas.length - 420);
  }
  private clima(m: Motor, yo: Jugador, bx: number, by: number, dt: number, x: Extra) {
    const c = m.mapa.clima.que; if (c === 'despejado') { this.rayo = 0; return; } const g = this.g, n = c === 'tormenta' ? 120 : 64, v = c === 'tormenta' ? .5 : .22; if (yo.techado) return; g.fillStyle = c === 'tormenta' ? 'rgb(206 226 246 / .55)' : 'rgb(206 232 246 / .5)';
    const W = this.w, H = this.h; for (let k = 0; k < n; k++) { const a = fijo(k, 1, 5), b = fijo(k, 2, 5), T = (this.t * (1.5 + a * .5) + b * 7), q = T % 1, ci = Math.floor(T), X = (fijo(k, ci, 9) * (W + 120) - 60 + q * H * -v), Y = q * (H + 40) - 20; for (let z = 0; z < 7; z++) g.fillRect(Math.round(bx + X + 30 + z * -v * 1), Math.round(by + Y + z), 1, 1); if (q > .9) { const sx = Math.round(bx + fijo(k, ci, 19) * W), sy = Math.round(by + fijo(k, ci, 29) * H); g.fillRect(sx - 2, sy - 1, 1, 1); g.fillRect(sx + 2, sy - 1, 1, 1); g.fillRect(sx - 1, sy, 3, 1); } }
    if (c === 'tormenta') { this.proxRayo -= dt; if (this.proxRayo <= 0) { this.proxRayo = 4 + Math.random() * 6; this.rayo = 1; } this.rayo = Math.max(0, this.rayo - dt * 2.6); if (this.rayo > 0 && !x.quieto) { g.fillStyle = `rgb(226 236 255 / ${(this.rayo * .42).toFixed(2)})`; g.fillRect(bx, by, W, H); } }
  }
  /** Sonó un rayo en este cuadro. */
  get trueno() { return this.rayo > .97; }
  private noche(m: Motor, yo: Jugador, t: Tierra, bx: number, by: number, x0: number, x1: number, y0: number, y1: number) {
    const h = m.hora; let a = LUZ[0], b = LUZ[1]; for (let k = 1; k < LUZ.length; k++) if (h <= LUZ[k][0]) { a = LUZ[k - 1]; b = LUZ[k]; break; } const q = (h - a[0]) / (b[0] - a[0] || 1), cl = m.mapa.clima.que, f = cl === 'tormenta' ? [.62, .68, .82] : cl === 'lluvia' ? [.86, .9, .97] : [1, 1, 1], c = [0, 1, 2].map(k => Math.round((a[1][k] + (b[1][k] - a[1][k]) * q) * f[k])); if (c[0] > 250 && c[1] > 250 && c[2] > 250) return;
    const l = this.lg, W = this.luz.width, H = this.luz.height; l.globalCompositeOperation = 'source-over'; l.fillStyle = `rgb(${c[0]} ${c[1]} ${c[2]})`; l.fillRect(0, 0, W, H); l.globalCompositeOperation = 'lighter'; const falta = 1 - (c[0] + c[1] + c[2]) / 765;
    const luz = (X: number, Y: number, r: number, tono: 'fuego' | 'suave' | 'luna') => { const s = lamina(`luz${r}${tono}`, () => faro(r, tono)); l.globalAlpha = Math.min(1, falta * 1.5); l.drawImage(s, Math.round((X * 24 - bx) / 2 - s.width / 2), Math.round((Y * 24 - by) / 2 - s.height / 2)); };
    for (let y = y0 - 5; y <= y1 + 3; y++) for (let x = x0 - 6; x <= x1 + 6; x++) { if (x < 0 || y < 0 || x >= N || y >= N) continue; const i = y * N + x, k = t.cosa[i]; if (k === C.fogata) luz(x + .5, y + .3, 5.5 + (Math.floor(this.t * 7 + i) % 3 === 0 ? .25 : 0), 'fuego'); else if (k === C.farol) luz(x + .5, y - .6, 4, 'fuego'); else if (k === C.fragua) luz(x + .3, y + .6, 2.5, 'fuego'); else if (k === C.horno && (this.prendidos.get(i) ?? 0) > this.t || k === C.horno_viejo) luz(x + .5, y + .6, 3, 'fuego'); else if (k === C.muro && Math.floor(fijo(x, y, 77) * 97) % 6 % 3 === 0 && t.cosa[i + N] !== C.muro) luz(x + .5, y + .8, 2, 'fuego'); }
    for (const j of m.gente.values()) if (j.isla === yo.isla) luz(j.x, j.y - .4, 3, 'suave'); if (yo.isla === 'puerto' || islenoDe(yo.isla)) luz(px(t.gente), py(t.gente), 3, 'suave'); l.globalAlpha = 1;
    const g = this.g; g.globalCompositeOperation = 'multiply'; g.drawImage(this.luz, bx, by, W * 2, H * 2); g.globalCompositeOperation = 'source-over';
  }

  // ---- las letras, en el lienzo nítido
  private sueltas: [string, number, number][] = [];
  private letra(s: string, x: number, y: number) { this.sueltas.push([s, x, y]); }
  private rotula(m: Motor, yo: Jugador, dt: number, x: Extra, t: Tierra) {
    const g = this.rg, d = this.dpr, L = x.letra * d; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.r.width, this.r.height); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const pos = (X: number, Y: number): [number, number] => [Math.round((X * 24 - this.ox) * this.e), Math.round((Y * 24 - this.oy) * this.e)], txt = (s: string, X: number, Y: number, c: string, k = 1) => { g.font = `${Math.round(L * k)}px "Jersey 15", sans-serif`; g.lineWidth = Math.max(3, L * .26 * k); g.strokeStyle = '#26110f'; g.strokeText(s, X, Y); g.fillStyle = c; g.fillText(s, X, Y); };
    const barra = (X: number, Y: number, v: number, c: string, an = 1.1) => { const [p, q] = pos(X, Y), w = Math.round(24 * this.e * an), h = Math.max(4, Math.round(this.e * 2.4)), b = Math.max(1, Math.round(this.e * .6)); g.fillStyle = '#2a1622'; g.fillRect(p - w / 2 - b, q - b, w + b * 2, h + b * 2); g.fillStyle = '#5b3a45'; g.fillRect(p - w / 2, q, w, h); g.fillStyle = c; g.fillRect(p - w / 2, q, Math.round(w * Math.max(0, Math.min(1, v))), h); };
    if (x.nombres) for (const j of m.gente.values()) if (j.isla === yo.isla && j.id !== yo.id && j.duerme < 0) { const [p, q] = pos(j.x, j.y - 1.95); txt(j.nombre, p, q, '#fff3d6', .82); if (j.vida < 100 && !j.caido) barra(j.x, j.y - 1.7, j.vida / 100, '#e0504a', .8); }
    for (const a of m.animales) { if (a.isla !== yo.isla) continue; if (a.tipo === 'jabali' && a.vida < a.max && a.vida > 0) barra(a.x, a.y - 1.55, a.vida / a.max, '#ea6c55', 1); if (a.tipo === 'chango' && a.dueno && lejos(a.x, a.y, yo.x, yo.y) < 1.7) { const [p, q] = pos(a.x, a.y - 1.75); txt(a.nombre ?? '', p, q, '#ffe3a6', .74); } }
    const o = islenoDe(yo.isla); if (o && lejos(yo.x, yo.y, px(t.gente), py(t.gente)) < 6) { const [p, q] = pos(px(t.gente), py(t.gente) - 1.95); txt(ISLENO[o].nombre, p, q, '#ffe3a6', .9); }
    // Lo que se está picando: cuánto le queda
    const b = x.blanco; if (b && !b.id && NATURAL[t.cosa[b.i] as 1]) { const v = m.entero(t, b.i); if (v < 1) barra(b.x, b.y + .55, v, '#ffcf4a', .9); } if (b && !b.id && !b.no && t.crece.has(b.i)) barra(b.x, b.y + .55, .5, '#a4cf50', .9);
    if (yo.pesca && yo.pesca.falta < .5) { const [p, q] = pos(px(yo.pesca.i), py(yo.pesca.i) - .7); txt('¡!', p, q, '#ffe08a', 1.5); }
    for (const q of this.letreros) { q.t += dt; const k = q.t / 1.15; if (k >= 1) continue; const [p, r] = pos(q.x, q.y - .9 * (1 - (1 - Math.min(1, k * 1.4)) ** 3)); g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; txt(q.texto, p, r, q.color, 1.06); if (q.cosa) { const s = Math.max(1, Math.round(L / 18)), l = laminaIcono(`cosa:${q.cosa}`); g.imageSmoothingEnabled = false; g.drawImage(l, Math.round(p + g.measureText(q.texto).width / 2 + 2 * s), Math.round(r - 10 * s), 20 * s, 20 * s); } g.globalAlpha = 1; } this.letreros = this.letreros.filter(q => q.t < 1.15);
    for (const [s, X, Y] of this.sueltas) { const [p, q] = pos(X, Y + Math.sin(this.t * 2) * .1); txt(s, p, q, '#fff3d6', 1.1); } this.sueltas = [];

  }
}
/** Lámina con el ancla en el centro. */
function centro(k: string, f: () => Lienzo) { const l = lamina(k, f); l.ax = l.width / 2; l.ay = l.height / 2; return l; }
/** Círculo de luz en escalones limpios, a media resolución. */
function faro(r: number, tono: 'fuego' | 'suave' | 'luna') { const R0 = Math.round(r * 12), f = new Lienzo(R0 * 2, R0 * 2), c = tono === 'fuego' ? [255, 196, 118] : tono === 'suave' ? [96, 92, 110] : [90, 110, 170], E = tono === 'suave' ? 8 : 11; for (let y = 0; y < R0 * 2; y++) for (let x = 0; x < R0 * 2; x++) { const q = 1 - Math.hypot(x + .5 - R0, (y + .5 - R0) * 1.18) / R0; if (q <= 0) continue; const v = Math.min(1, q * 1.5) ** 1.15, k = Math.ceil(v * E) / E; if (k > 0) f.d[y * f.w + x] = (255 << 24 | Math.round(c[2] * k) << 16 | Math.round(c[1] * k) << 8 | Math.round(c[0] * k)) >>> 0; } return f; }
