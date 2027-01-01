import { useEffect, useRef, useState } from 'react';
import { FIGURAS, trazo } from './dibujos';
import { curva, moverGrano, subiendo, type Forma, type Grano, type Parada } from './movimientos';

// Los efectos solo adornan: nada del juego espera a que terminen, y no salen si la persona pidió menos movimiento.
export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sinEfectos = () => document.hidden || quieto();

/** De dónde sale algo: un elemento, su recuadro o un punto. */
export type Lugar = Element | DOMRect | { x: number; y: number } | null | undefined;
function caja(l: Lugar): DOMRect | null {
  if (!l) return null;
  if (l instanceof Element) { const c = l.getBoundingClientRect(); return l.isConnected && c.width ? c : null; }
  return l instanceof DOMRect ? l : new DOMRect(l.x, l.y, 0, 0);
}
const centro = (c: DOMRect) => ({ x: c.left + c.width / 2, y: c.top + c.height / 2 });
/** Una ventana abierta tapa todo lo demás: los efectos se dibujan adentro de ella. */
const anfitrion = (): Element => [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
const alAzar = (de: number, a: number) => de + Math.random() * (a - de);
const uno = <X,>(l: readonly X[]): X => l[Math.floor(Math.random() * l.length)];

/* ---------- Pedacitos: papel, chispas, humo y aros ---------- */

let lienzo: HTMLCanvasElement | null = null, c: CanvasRenderingContext2D | null = null, granos: Grano[] = [];
let corre = 0, antes = 0, lentos = 0, cuantosVan = 1;
let siluetas: Partial<Record<Forma, Path2D>> | null = null;

function medir() {
  if (!lienzo) return;
  const e = Math.min(devicePixelRatio || 1, 2);
  if (lienzo.width === Math.round(innerWidth * e) && lienzo.height === Math.round(innerHeight * e)) return;
  lienzo.width = Math.round(innerWidth * e); lienzo.height = Math.round(innerHeight * e);
}

function pintar(p: Grano) {
  const x = c!, t = p.edad / p.dura, se = 1 - Math.max(0, (t - 0.65) / 0.35);
  x.save();
  x.translate(p.x, p.y); x.globalAlpha = se; x.fillStyle = x.strokeStyle = p.color;
  switch (p.forma) {
    case 'aro': { const abre = 1 - (1 - t) ** 3; x.globalAlpha = 1 - t; x.lineWidth = Math.max(1, 12 * (1 - abre)); x.beginPath(); x.arc(0, 0, p.tam + p.crece * abre, 0, 7); x.stroke(); break; }
    case 'humo': x.globalAlpha = 0.75 * (1 - t); x.beginPath(); x.arc(0, 0, p.tam + p.crece * t, 0, 7); x.fill(); break;
    case 'chispa': { const v = Math.hypot(p.vx, p.vy) || 1, l = Math.min(26, 4 + v * 0.045); x.lineWidth = p.tam; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo((-p.vx / v) * l, (-p.vy / v) * l); x.stroke(); break; }
    case 'papel': x.rotate(p.giro); x.scale(1, Math.cos(p.vuelta)); x.fillRect(-p.tam * 0.36, -p.tam / 2, p.tam * 0.72, p.tam); break;
    case 'naipe': { const w = p.tam * 0.72, h = p.tam * 1.08; x.rotate(p.giro); x.scale(Math.cos(p.vuelta), 1); x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); x.fillStyle = p.color; x.fillRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3); break; }
    default: { const s = p.tam / 100; x.rotate(Math.sin(p.giro) * 0.6); x.scale(s, s); x.translate(-50, -50); x.fill(siluetas![p.forma]!); }
  }
  x.restore();
}

function cuadro(t: number) {
  const real = (t - antes) / 1000, dt = Math.min(0.05, real);
  antes = t;
  // Un celular que no alcanza a dibujar todo saca menos pedacitos a partir de ahí.
  if (real > 0.034 && real < 0.5 && ++lentos > 14) { cuantosVan = Math.max(0.35, cuantosVan * 0.6); lentos = 0; }
  const l = lienzo!, dentro = l.parentElement;
  if (!l.isConnected || (dentro instanceof HTMLDialogElement && !dentro.open)) anfitrion().append(l);
  medir();
  const e = l.width / innerWidth;
  c!.setTransform(e, 0, 0, e, 0, 0); c!.clearRect(0, 0, innerWidth, innerHeight);
  granos = granos.filter(p => moverGrano(p, dt) && p.y < innerHeight + 60);
  for (const p of granos) if (p.edad > 0) pintar(p);
  if (granos.length) corre = requestAnimationFrame(cuadro); else { corre = 0; l.remove(); }
}

type Rango = readonly [number, number];
export interface Chorro {
  cuantos: number; colores: readonly string[]; formas?: readonly Forma[];
  /** Con qué fuerza salen (pixeles por segundo), hacia dónde (-90 es arriba) y qué tanto se abren. */
  fuerza: Rango; hacia?: number; abre?: number;
  g?: number; roce?: number; tam?: Rango; dura?: Rango; crece?: number;
  /** Segundos antes de salir, y en cuánto tiempo salen todos. */
  espera?: number; tarda?: number;
  /** Salen de todo lo que mide el lugar y no solo de su centro. */
  ancho?: boolean;
  /** Salen de su orilla hacia afuera, para no tapar lo que dice. */
  orilla?: boolean;
}

export function chorro(en: Lugar, { cuantos, colores, formas = ['papel'], fuerza, hacia = -90, abre = 360, g = 900, roce = 1.6, tam = [9, 15], dura = [0.7, 1.2], crece = 0, espera = 0, tarda = 0, ancho = false, orilla = false }: Chorro) {
  const r = caja(en);
  if (!r || sinEfectos()) return;
  if (!lienzo) {
    lienzo = document.createElement('canvas'); lienzo.className = 'pedacitos'; lienzo.setAttribute('aria-hidden', 'true'); c = lienzo.getContext('2d');
    siluetas = Object.fromEntries((['corazon', 'luna', 'hoja', 'sol'] as const).map((n, i) => [n, new Path2D(trazo(FIGURAS[i][0] as string).d)]));
    siluetas.abre = new Path2D('M50 4a14 14 0 1 1-.1 0zM40 38h20l7 58H33z'); siluetas.cierra = new Path2D('M33 4h34l-7 58H40zM50 68a14 14 0 1 1-.1 0z');
  }
  if (!c) return;
  const m = centro(r), n = cuantos < 4 ? cuantos : Math.ceil(cuantos * cuantosVan);
  for (let i = 0; i < n && granos.length < 260; i++) {
    const a = ((hacia + alAzar(-abre / 2, abre / 2)) * Math.PI) / 180, v = alAzar(...fuerza), al = orilla ? Math.min(r.width / 2 / Math.max(0.01, Math.abs(Math.cos(a))), r.height / 2 / Math.max(0.01, Math.abs(Math.sin(a)))) : 0;
    granos.push({
      x: ancho ? alAzar(r.left, r.right) : m.x + Math.cos(a) * al, y: ancho ? alAzar(r.top, r.bottom) : m.y + Math.sin(a) * al, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g, roce,
      giro: alAzar(0, 6), vgiro: alAzar(-7, 7), vuelta: alAzar(0, 6), vvuelta: alAzar(5, 14), tam: alAzar(...tam), crece,
      color: uno(colores), forma: uno(formas), edad: -espera - Math.random() * tarda, dura: alAzar(...dura),
    });
  }
  if (!corre) { anfitrion().append(lienzo); medir(); antes = performance.now(); corre = requestAnimationFrame(cuadro); }
}

export const PAPEL = ['#f2b632', '#1f9c86', '#d9492f', '#f4b9c4', '#3553b8', '#fff'] as const;
const FIESTA: readonly Forma[] = ['papel', 'papel', 'papel', 'naipe', 'abre', 'cierra', 'abre', 'cierra', 'sol'];

/** Un aro que se abre, como cuando algo cae con peso. */
export function aro(en: Lugar, color = '#fff', crece = 90, espera = 0) {
  const r = caja(en), tam = r ? Math.max(16, Math.min(r.width, r.height) * 0.45) : 16;
  chorro(en, { cuantos: 1, colores: [color], formas: ['aro'], fuerza: [0, 0], g: 0, tam: [tam, tam], crece, dura: [0.5, 0.5], espera });
}
/** Algo salió bien: brincan figuras y papelitos alrededor. */
export function estalla(en: Lugar, colores: readonly string[] = PAPEL, cuantos = 20, espera = 0) {
  aro(en, colores[0], 80, espera);
  chorro(en, { cuantos, colores, formas: FIESTA, fuerza: [170, 430], g: 780, roce: 2.4, tam: [9, 17], espera, orilla: true });
}
/** Confeti desde las dos orillas de la pantalla. */
export function confeti(cuantos = 90, espera = 0) {
  for (const [x, hacia] of [[-12, -58], [innerWidth + 12, -122]]) chorro({ x, y: innerHeight * 0.74 }, { cuantos: cuantos / 2, colores: PAPEL, formas: FIESTA, fuerza: [650, 1550], hacia, abre: 36, g: 760, roce: 1.35, tam: [10, 18], dura: [2, 3.2], espera, tarda: 0.35 });
}
export const chispas = (en: Lugar, cuantos = 4) => chorro(en, { cuantos, colores: ['#ffc42e', '#fff3ea', '#ff8432'], formas: ['chispa'], fuerza: [60, 230], hacia: -80, abre: 200, g: 520, roce: 2.2, tam: [2, 3.6], dura: [0.25, 0.55] });
/** Lo que deja una bomba: humo, chispas y pedazos de papel quemado. */
export function bum(en: Lugar) {
  destello('#fff3ea');
  aro(en, '#ffc42e', 300); aro(en, '#ff8432', 210, 0.08);
  chorro(en, { cuantos: 14, colores: ['#5c6b67', '#33433f', '#8a9a95'], formas: ['humo'], fuerza: [60, 300], g: -90, roce: 3, tam: [16, 34], crece: 42, dura: [0.7, 1.3] });
  chorro(en, { cuantos: 34, colores: ['#ffc42e', '#ff8432', '#fff3ea'], formas: ['chispa'], fuerza: [420, 1150], g: 700, roce: 2.6, tam: [3, 5], dura: [0.4, 0.9] });
  chorro(en, { cuantos: 26, colores: ['#101c19', '#a8431a', '#ff8432', '#ffc42e'], formas: ['papel', 'naipe'], fuerza: [260, 900], g: 1050, roce: 1.6, tam: [9, 18], dura: [1, 1.8] });
}

/* ---------- Cosas que vuelan de un lugar a otro ---------- */

let capa: HTMLElement | null = null;
/** Donde vive lo que solo está de paso. Nadie lo puede tocar ni lo lee el lector de pantalla. */
function cielo(en = anfitrion()): HTMLElement {
  if (!capa) { capa = document.createElement('div'); capa.className = 'vuelos'; capa.setAttribute('aria-hidden', 'true'); capa.inert = true; }
  if (capa.parentElement !== en) en.append(capa);
  return capa;
}
function mover(e: Element | null | undefined, cuadros: Keyframe[], o: KeyframeAnimationOptions): Animation | null {
  return !e || !e.animate || sinEfectos() ? null : e.animate(cuadros, { easing: 'ease-out', ...o });
}
/** La copia sale de su lugar, pero sigue siendo de su familia: de ahí toma sus colores. */
const familia = (e: Element | null | undefined) => { const c = e?.closest('[class^="f-"], [class*=" f-"]'); return c ? [...c.classList].find(x => x.startsWith('f-'))! : ''; };
function poner(nodo: HTMLElement, r: DOMRect, en?: Element, clase = ''): HTMLElement {
  const e = document.createElement('div');
  e.className = clase;
  Object.assign(e.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  e.append(nodo); cielo(en).append(e);
  return e;
}
const quitar = (a: Animation | null, e: Element, listo?: () => void) => { if (!a) { e.remove(); listo?.(); return; } a.onfinish = () => { e.remove(); listo?.(); }; a.oncancel = () => e.remove(); };

function destello(color: string) {
  const e = poner(document.createElement('i'), new DOMRect(0, 0, innerWidth, innerHeight));
  e.style.background = color;
  quitar(mover(e, [{ opacity: 0.85 }, { opacity: 0 }], { duration: 380 }), e);
}

export interface Vuelo { dura?: number; espera?: number; alto?: number; giro?: number; alLlegar?: () => void; }
const camino = (r: DOMRect, desde: DOMRect, hasta: DOMRect, alto: number, giro: number): Keyframe[] => {
  const m = centro(r), de = (q: DOMRect): Parada => ({ ...centro(q), e: q.width / r.width || 1 });
  return curva(de(desde), de(hasta), alto, 14).map((p, i) => ({ transform: `translate(${p.x - m.x}px, ${p.y - m.y}px) rotate(${giro * (1 - i / 14)}deg) scale(${p.e})`, easing: 'linear' }));
};

/** Una copia de `nodo` viaja de un lugar a otro y se quita al llegar. */
export function vuela(nodo: Element | null | undefined, desde: Lugar, hasta: Lugar, { dura = 460, espera = 0, alto = 50, giro = 0, alLlegar }: Vuelo = {}) {
  const de = caja(desde), a = caja(hasta), copia = nodo?.cloneNode(true) as HTMLElement | undefined;
  if (!de || !a || !copia || sinEfectos()) return alLlegar?.();
  // Se dibuja al tamaño más grande que va a tener, para que no se vea borrosa.
  const base = de.width >= a.width ? de : a, e = poner(copia, base, undefined, familia(nodo));
  quitar(mover(e, camino(base, de, a, alto, giro), { duration: dura, delay: espera, fill: 'both' }), e, alLlegar);
}

/** El elemento de verdad llega a su lugar volando desde otro. */
export function llega(e: Element | null | undefined, desde: Lugar, { dura = 420, espera = 0, alto = 60, giro = -14, alLlegar }: Vuelo = {}) {
  const r = caja(e), de = caja(desde), a = r && de && mover(e, camino(r, de, r, alto, giro), { duration: dura, delay: espera, fill: 'backwards' });
  if (a) a.onfinish = () => alLlegar?.(); else alLlegar?.();
}

/** Algo que se quita de la pantalla se despide: su copia hace el último movimiento. Hay que llamarla antes de que se quite. */
export function despide(e: Element | null | undefined, cuadros: Keyframe[], dura = 320, { copia, en }: { copia?: HTMLElement; en?: Element } = {}) {
  const r = caja(e);
  if (!r || sinEfectos()) return;
  const n = poner(copia ?? (e!.cloneNode(true) as HTMLElement), r, en, familia(e));
  n.classList.add('adios');
  quitar(mover(n, cuadros, { duration: dura, easing: 'cubic-bezier(.5, 0, .9, .6)', fill: 'forwards' }), n);
}
/** Un letrero corto que brinca sobre alguien y se va. El texto va en un atributo: es adorno, lo mismo ya se dice en otro lado. */
export function grita(en: Lugar, texto: string, clase = '') {
  const r = caja(en);
  if (!r || sinEfectos()) return;
  const n = document.createElement('b');
  n.className = `grito ${clase}`; n.dataset.t = texto;
  // Que no se salga por los lados cuando la persona está en la orilla.
  const m = centro(r), e = poner(n, new DOMRect(m.x, r.top, 0, 0)), orilla = n.offsetWidth / 2 + 10;
  e.style.left = `${Math.min(innerWidth - orilla, Math.max(orilla, m.x))}px`;
  quitar(mover(e, [{ transform: 'scale(.2) rotate(-14deg)', opacity: 0 }, { transform: 'translateY(-10px) scale(1.25) rotate(5deg)', opacity: 1, offset: 0.14 }, { transform: 'translateY(-10px) scale(1) rotate(-4deg)', opacity: 1, offset: 0.24 }, { transform: 'translateY(-14px) scale(1) rotate(-4deg)', opacity: 1, offset: 0.8 }, { transform: 'translateY(-46px) scale(.9) rotate(-4deg)', opacity: 0 }], { duration: 1300, easing: 'linear' }), e);
}

/* ---------- Gestos cortos sobre algo que ya está en pantalla ---------- */

/** Tiembla de lado a lado, como cuando algo cae con fuerza o no se puede. */
export function sacude(e: Element | null | undefined, fuerza = 9, dura = 420) {
  mover(e, Array.from({ length: 9 }, (_, i) => { const q = fuerza * (1 - i / 8); return { transform: i === 8 ? 'none' : `translate(${(i % 2 ? 1 : -1) * q}px, ${(i % 3 ? 0.4 : -0.5) * q}px) rotate(${(i % 2 ? 1 : -1) * q * 0.07}deg)` }; }), { duration: dura, easing: 'linear' });
}
/** Brinca una vez para que lo voltees a ver. */
export const brinca = (e: Element | null | undefined, cuanto = 1.28, espera = 0) => mover(e, [{ transform: 'none' }, { transform: `scale(${cuanto}) rotate(-4deg)`, offset: 0.35 }, { transform: 'scale(.95) rotate(1deg)', offset: 0.7 }, { transform: 'none' }], { duration: 420, delay: espera });
/** Un número que se cuenta solo hasta su valor nuevo. */
export function useSube(n: number, { desde = n, espera = 0, dura = 700 } = {}): number {
  const [v, setV] = useState(() => (quieto() ? n : desde)), va = useRef(v);
  useEffect(() => {
    if (va.current === n) return;
    if (sinEfectos()) { va.current = n; setV(n); return; }
    const de = va.current, empieza = performance.now() + espera;
    let id = requestAnimationFrame(function paso(t) {
      const k = Math.max(0, (t - empieza) / dura);
      va.current = subiendo(de, n, k); setV(va.current);
      if (k < 1) id = requestAnimationFrame(paso);
    });
    return () => cancelAnimationFrame(id);
  }, [n]);
  return v;
}

/** La hoja de abajo se va por donde subió. Se llama antes de que se quite. */
export function bajaHoja(d: HTMLDialogElement) {
  if (sinEfectos() || !d.firstElementChild) return;
  const velo = poner(document.createElement('i'), new DOMRect(0, 0, innerWidth, innerHeight), document.body), copia = document.createElement('div');
  velo.style.background = '#06120fc7';
  quitar(mover(velo, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }), velo);
  copia.className = 'hoja-copia'; copia.append(d.firstElementChild.cloneNode(true));
  const baja = d.scrollTop;
  despide(d, [{}, { transform: 'translateY(102%)' }], 230, { copia, en: document.body });
  copia.scrollTop = baja;
}

/** Los colores de la familia que rodea a un elemento, para que sus pedacitos le hagan juego. */
export function coloresDe(e: Element | null | undefined): string[] {
  if (!e) return [...PAPEL];
  const s = getComputedStyle(e), v = (n: string) => s.getPropertyValue(n).trim();
  return [v('--fondo'), v('--hondo'), v('--claro')].filter(Boolean);
}

/** El mosaico que tocaron en el menú crece hasta ser el cartel de la portada, con su dibujo. */
let icono: { r: DOMRect; f: DOMRect | null; t: number } | null = null;
export const recordarIcono = (e: Element | null) => { const r = caja(e); icono = r && { r, f: caja(e!.closest('button')), t: performance.now() }; };
export function llegaCartel(fondo: Element | null | undefined, dibujo: Element | null | undefined) {
  const i = icono, a = caja(fondo); icono = null;
  if (!i || !a || performance.now() - i.t > 900) return;
  if (i.f) mover(fondo, [{ transform: `translate(${i.f.left - a.left}px, ${i.f.top - a.top}px) scale(${i.f.width / a.width}, ${i.f.height / a.height})` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2, .8, .25, 1)' });
  llega(dibujo, i.r, { dura: 420, alto: 24, giro: -24 });
}

/* ---------- La mesa: cómo se entra, cómo se sirve y cómo se festeja ---------- */

/** Mosaicos que se voltean hasta tapar la pantalla, se cambia lo de abajo y se vuelven a voltear. Empiezan donde tocaron. */
export function telon(grupo: string, cambia: () => void, desde?: Lugar) {
  if (sinEfectos()) return cambia();
  const col = innerWidth < 760 ? 4 : 9, lado = innerWidth / col, fil = Math.ceil(innerHeight / lado), t = document.createElement('div'), r = caja(desde), m = r ? centro(r) : { x: innerWidth / 2, y: innerHeight / 2 };
  t.className = `telon g-${grupo}`; t.setAttribute('aria-hidden', 'true'); t.style.gridTemplateColumns = `repeat(${col}, 1fr)`;
  const l = Array.from({ length: col * fil }, (_, k) => { const i = document.createElement('i'), x = k % col, y = Math.floor(k / col); i.style.background = (x + y) % 2 ? 'var(--p-fondo)' : 'var(--fondo)'; t.append(i); return { i, d: Math.hypot((x + 0.5) * lado - m.x, (y + 0.5) * lado - m.y) }; });
  const lejos = Math.max(...l.map(q => q.d)); document.body.append(t);
  for (const { i, d } of l) i.animate([{ transform: 'perspective(600px) rotateX(90deg)' }, { transform: 'perspective(600px) scale(1.02)' }], { duration: 170, delay: (d / lejos) * 150, easing: 'ease-out', fill: 'both' });
  setTimeout(() => {
    cambia();
    setTimeout(() => { for (const { i, d } of l) i.animate([{ transform: 'perspective(600px) scale(1.02)' }, { transform: 'perspective(600px) rotateY(90deg)' }], { duration: 230, delay: (d / lejos) * 240, easing: 'ease-in', fill: 'both' }); setTimeout(() => t.remove(), 500); }, 60);
  }, 330);
}
/** Lo que hay sobre la mesa de cualquier juego. */
const PIEZAS = '.ficha-t > *, .sudoku > button, .minado > button, .memoria > button, .mahjong > button, .so-letras span, .tubos > button, .repite > button, .bloques .bl-cubo, .bl-mano .bl-figura, .dm-ficha b, .quince span, .sk-ficha i, .ha-disco, .se-fila > span, .mc-hoyo svg, .mc-casa svg, .no-campo, .barco > i, .mi-domino svg';
const enOla = (n: Element, cada: (e: Element, t: number) => void) => { const l = [...n.querySelectorAll(PIEZAS)].map(e => ({ e, r: e.getBoundingClientRect() })).filter(q => q.r.width); if (!l.length) return; const x = Math.min(...l.map(q => q.r.left)), y = Math.min(...l.map(q => q.r.top)), v = l.map(q => q.r.left - x + (q.r.top - y)), m = Math.max(...v, 1); l.forEach((q, k) => cada(q.e, v[k] / m)); };
/** Las piezas llegan a su lugar en ola, de una esquina a la otra. */
export function sirve(n: Element | null | undefined) {
  if (!n || sinEfectos()) return;
  const ya = document.querySelector('.telon') ? 170 : 0;
  enOla(n, (e, t) => mover(e, [{ transform: 'translateY(-26px) scale(.3)', opacity: 0 }, { transform: 'translateY(0) scale(1.1)', opacity: 1, offset: 0.65 }, { transform: 'none' }], { duration: 300, delay: ya + t * 420, fill: 'backwards' }));
}
/** Ganaste: las mismas piezas brincan una tras otra. */
export const festeja = (n: Element | null | undefined) => { if (n && !sinEfectos()) enOla(n, (e, t) => mover(e, [{ transform: 'none' }, { transform: 'translateY(-34%) scale(1.1)', easing: 'ease-in' }, { transform: 'translateY(5%) scale(.97)', offset: 0.8 }, { transform: 'none' }], { duration: 460, delay: 120 + t * 520 })); };
/** Un golpecito de polvo donde cae una pieza. */
export const polvo = (en: Lugar) => chorro(en, { cuantos: 5, colores: ['#ffffffb0', '#fff6dcb0'], formas: ['humo'], fuerza: [30, 90], g: 0, roce: 4, tam: [2, 4], crece: 7, dura: [0.25, 0.4], orilla: true });
