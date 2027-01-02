// Arma a cada jefe por piezas, lo guarda y lo pinta con su pose.
import type { Enemy } from '../game/types';
import { halo, pareja, Pieza, type Color, type Fin, type Hoja } from './taller';
import { formaDe, MEDIDA, type Ficha, type Nivel } from './estilos';
import { pose, type Mov, type Paso, type Pose } from './gesto';
import { ARMADORES } from './dibujo';

export type Miembro = 'raiz' | 'torso' | 'cabeza' | 'brazoA' | 'brazoB' | 'canon' | 'pieA' | 'pieB' | 'atras' | 'arma';
/** Una pieza tal como la pide el armador, en medidas del dibujo: 170 de alto, con el cero entre los pies. */
export interface Trazo {
  /** Con quién se mueve. */ de: Miembro; /** Su eje. */ ej: [number, number]; haz: (p: Pieza) => void; fin?: Fin;
  /** Desde qué fase se ve y hasta cuál (sin contarla). */ desde?: number; hasta?: number; /** Se ve mientras siga viva esa pieza del jefe. */ pieza?: string; si?: (q: { gesto?: string }) => boolean;
  /** Giro propio: vueltas por segundo, o lo que diga la función. */ gira?: (t: number, k: number, lejos: number) => number; /** Corre de lado con lo que avanza y vuelve a empezar cada tanto: las cadenas de una oruga. Negativo, al revés. */ cinta?: number; /** Lo que se le cae cuando deja de verse. */ cae?: boolean; /** Qué tanto ocupa: [ancho a cada lado, desde, hasta]. */ caja?: [number, number, number];
}
export interface Luz { de: Miembro; x: number; y: number; r: number; color: Color; a: number; late?: number; desde?: number; hasta?: number; pecho?: boolean; pieza?: string; si?: (q: { gesto?: string }) => boolean }
export interface Plano { trazos: Trazo[]; luces: Luz[]; /** Eje de la mano, para el arma. */ mano: [number, number]; ejes: Partial<Record<Miembro, [number, number]>>; sombra: number }
interface Capa extends Trazo { h?: Hoja | null; x: number; y: number }
export interface Figura { f: Ficha; z: number; capas: Capa[]; luces: Luz[]; ejes: Record<Miembro, [number, number]>; sombra: number; faltan: number; uso: number }

export const DIBUJO = 170; const figuras = new Map<string, Figura>(), TOPE = 26; let uso = 0;
const EJES: Record<Miembro, [number, number]> = { raiz: [0, 0], torso: [0, -36], cabeza: [0, -104], brazoA: [-42, -92], brazoB: [42, -92], canon: [-62, -70], pieA: [-17, -34], pieB: [17, -34], atras: [0, -104], arma: [-62, -46] };
/** La figura de ese jefe. Nace vacía: sus piezas se dibujan conforme se ocupan o poco a poco con `adelanta`. */
export function figuraDe(id: string, fase = 0, nivel?: Nivel): Figura {
  const o = formaDe(id, fase, nivel), k = `${id}:${o.cual}${nivel ?? ''}`; let g = figuras.get(k); if (!g) {
    const f = o.f, z = MEDIDA[f.nivel].alto / DIBUJO, plano = ARMADORES[f.estilo](f); g = { f, z, luces: plano.luces, ejes: { ...EJES, ...plano.ejes, arma: plano.mano }, sombra: plano.sombra * z, capas: plano.trazos.map(t => ({ ...t, x: 0, y: 0 })), faltan: plano.trazos.length, uso: 0 }; figuras.set(k, g);
    if (figuras.size > TOPE) { let v = ''; for (const [n, o] of figuras) if (o !== g && (!v || o.uso < figuras.get(v)!.uso)) v = n; figuras.delete(v); }
  } g.uso = ++uso; return g;
}
function dibuja(g: Figura, c: Capa) { const [a, t, b] = c.caja ?? [104, -200, 8], p = new Pieza(a, t, b, g.z); c.haz(p); c.h = p.fin(c.fin); g.faltan--; }
/** Va dibujando a los que faltan sin pasarse de `ms`. Dice si ya acabó. */
export function adelanta(ids: string[], ms = 4, fase = 0) { const f = performance.now() + ms; for (const id of ids) { const g = figuraDe(id, fase); if (g.faltan) for (const c of g.capas) if (c.h === undefined) { dibuja(g, c); if (performance.now() > f) return false; } } return true; }

export interface Opciones { /** Cuánto se ve, del 0 al 1. */ alfa?: number; /** Destello del golpe, del 0 al 1. */ golpe?: number; color?: Color; voltea?: boolean; anda?: number; /** Sus pasos, si se sabe cuánto ha avanzado. */ paso?: Paso; /** Lo que lleva recorrido, en puntos de la sala. */ lejos?: number; nivel?: Nivel; sinSombra?: boolean; sinLuz?: boolean; /** Todo de un color: para la presentación en negro. */ silueta?: Color }
type Quien = Pick<Enemy, 'bossType' | 'bossPhase' | 'gesto' | 'gestoK' | 'alto' | 'mira' | 'bossParts'> & { id?: number };
const viva = (q: Quien, id?: string) => !id || !q.bossParts?.length || (q.bossParts.find(b => b.id === id)?.hp ?? 1) > 0;
export const seVe = (c: { desde?: number; hasta?: number; pieza?: string; si?: (q: { gesto?: string }) => boolean }, q: Quien, fase = formaDe(q.bossType, q.bossPhase).fase) => (!c.si || c.si(q)) && (c.desde ?? 0) <= fase && fase < (c.hasta ?? 9) && viva(q, c.pieza);
const mueve = (c: CanvasRenderingContext2D, e: [number, number], z: number, m: Mov) => { c.translate(Math.round(e[0] * z + m[0]), Math.round(e[1] * z + m[1])); if (m[2]) c.rotate(m[2]); if (m[3] !== 1 || m[4] !== 1) c.scale(m[3], m[4]); c.translate(-Math.round(e[0] * z), -Math.round(e[1] * z)); };
/** Deja el lienzo parado en ese miembro. */
function entra(c: CanvasRenderingContext2D, g: Figura, p: Pose, de: Miembro) {
  const z = g.z; if (de === 'raiz') return; if (de === 'pieA' || de === 'pieB') return mueve(c, g.ejes[de], z, p[de]); mueve(c, g.ejes.torso, z, p.torso); if (de === 'torso') return;
  if (de === 'canon') { if (!g.f.cuerpo.startsWith('vuela')) mueve(c, g.ejes.brazoA, z, p.brazoA); return mueve(c, g.ejes.canon, z, p.canon); }
  if (de === 'arma') { mueve(c, g.ejes.brazoA, z, p.brazoA); return mueve(c, g.ejes.arma, z, [0, 0, p.arma - p.brazoA[2], 1, 1]); } mueve(c, g.ejes[de], z, p[de]);
}
function piezas(c: CanvasRenderingContext2D, g: Figura, q: Quien, p: Pose, t: number, lejos = 0, tinte?: Color) {
  const fase = formaDe(q.bossType, q.bossPhase).fase; for (const l of g.capas) { if (!seVe(l, q, fase)) continue; if (l.h === undefined) dibuja(g, l); if (!l.h) continue; c.save(); entra(c, g, p, l.de); const ex = Math.round(l.ej[0] * g.z), ey = Math.round(l.ej[1] * g.z); if (l.gira) { c.translate(ex, ey); c.rotate(l.gira(t, q.gestoK ?? 0, lejos / g.z)); c.translate(-ex, -ey); } if (l.cinta) { const n = Math.abs(l.cinta) * g.z, a = ((l.cinta < 0 ? -lejos : lejos) % n + n) % n; c.translate(Math.round(a - n / 2), 0); } c.drawImage(tinte ? pareja(l.h.im, tinte) : l.h.im, l.h.x, l.h.y); c.restore(); }
}
let aparte: HTMLCanvasElement | null = null; const AW = 340, AH = 300, AX = 170, AY = 262;
/** Pinta el cuerpo con los pies en (x, y). `t` va en segundos. */
export function pintaCuerpo(c: CanvasRenderingContext2D, q: Quien, x: number, y: number, t: number, o: Opciones = {}) {
  const g = figuraDe(q.bossType, q.bossPhase, o.nivel), p = pose(g.f, q.gesto, q.gestoK ?? 0, t, o.anda ?? 0, q.mira === undefined ? 0 : Math.atan2(-Math.sin(q.mira), o.voltea ? Math.cos(q.mira) : -Math.cos(q.mira)), o.paso), lejos = o.lejos ?? (o.anda ? t * 34 : 0), alto = q.alto ?? 0, v = o.voltea ? -1 : 1, alfa = (o.alfa ?? 1) * p.hay; x = Math.round(x); y = Math.round(y); if (alfa <= .01) return;
  const arma = (k: CanvasRenderingContext2D) => { k.imageSmoothingEnabled = false; k.scale(v, 1); k.translate(Math.round(p.raiz[0]), Math.round(p.raiz[1] * (g.f.nivel === 'mini' ? .7 : 1))); if (p.raiz[2]) { const h = -MEDIDA[g.f.nivel].alto * .3; k.translate(0, h); k.rotate(p.raiz[2]); k.translate(0, -h); } if (p.raiz[3] !== 1 || p.raiz[4] !== 1) k.scale(p.raiz[3], p.raiz[4]); };
  const golpe = o.golpe ?? 0; c.save();
  if (golpe > 0 || alfa < .99 || o.silueta) {
    if (!aparte) { aparte = document.createElement('canvas'); aparte.width = AW; aparte.height = AH; } const k = aparte.getContext('2d')!; k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.clearRect(0, 0, AW, AH); k.save(); k.translate(AX, AY); arma(k); piezas(k, g, q, p, t, lejos); k.restore();
    if (golpe > 0 || o.silueta) { k.globalCompositeOperation = 'source-atop'; k.globalAlpha = o.silueta ? 1 : golpe; k.fillStyle = o.silueta ?? o.color ?? '#ffffff'; k.fillRect(0, 0, AW, AH); }
    c.imageSmoothingEnabled = false; c.globalAlpha *= alfa; c.drawImage(aparte, x - AX, y - alto - AY); c.translate(x, y - alto); arma(c);
  } else { c.translate(x, y - alto); arma(c); piezas(c, g, q, p, t, lejos); }
  if (!o.sinLuz && !o.silueta) for (const l of g.luces) { if (!seVe(l, q) || l.pecho && p.pecho < .05) continue; c.save(); entra(c, g, p, l.de); const a = l.pecho ? l.a * p.pecho : l.a * (1 - (l.late ?? 0) * (.5 + .5 * Math.sin(t * 5))); halo(c, l.x * g.z, l.y * g.z, l.r * g.z * (l.pecho ? .7 + p.pecho * .5 : 1), l.color, a); c.restore(); }
  c.restore();
  if (p.mareo) for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.571, X = x + Math.cos(a) * MEDIDA[g.f.nivel].ancho * .34, Y = y - alto - MEDIDA[g.f.nivel].alto * (q.gesto === 'tirado' ? .34 : .96) + Math.sin(a) * 5; c.fillStyle = i % 2 ? '#fff4cf' : '#ffc648'; c.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 3, 3); c.fillRect(Math.round(X), Math.round(Y) - 2, 1, 5); c.fillRect(Math.round(X) - 2, Math.round(Y), 5, 1); }
}
/** Lo que se le cae al cambiar de fase o al romperse: su dibujo y desde dónde sale. */
export function seLeCae(q: Quien, antes: number, rota?: string) { const g = figuraDe(q.bossType, antes), a = { ...q, gesto: undefined, bossPhase: antes, bossParts: rota ? undefined : q.bossParts }, truena = formaDe(q.bossType, antes).cual !== formaDe(q.bossType, q.bossPhase).cual; return g.capas.filter(l => l.h && (rota ? l.cae && l.pieza === rota : seVe(l, a) && (truena || l.cae && !seVe(l, q)))).map(l => ({ im: l.h!.im, x: l.h!.x + l.h!.w / 2, y: l.h!.y + l.h!.h / 2 })); }
