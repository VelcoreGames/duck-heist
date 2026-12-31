// Moverse por los menús con flechas o control: va al botón más cercano en esa dirección, así
// funciona igual en una lista que en la guarida, donde los objetos están regados.
export type Dir = 'arriba' | 'abajo' | 'izquierda' | 'derecha';
export interface Caja { x: number; y: number; w: number; h: number }

/** Índice de la caja más cercana en esa dirección, o −1 si no hay nada hacia allá. */
export function masCercano(desde: Caja, cajas: Caja[], dir: Dir): number {
  const horizontal = dir === 'izquierda' || dir === 'derecha', signo = dir === 'derecha' || dir === 'abajo' ? 1 : -1;
  const eje = (c: Caja) => horizontal ? [c.x, c.x + c.w] : [c.y, c.y + c.h];
  const cruz = (c: Caja) => horizontal ? [c.y, c.y + c.h] : [c.x, c.x + c.w];
  const medio = ([a, b]: number[]) => (a + b) / 2;
  const [d0, d1] = eje(desde), dc = medio([d0, d1]), [q0, q1] = cruz(desde), qc = medio([q0, q1]);
  let mejor = -1, puntos = Infinity;
  cajas.forEach((c, i) => {
    const [a, b] = eje(c), centro = (medio([a, b]) - dc) * signo;
    const hueco = signo > 0 ? a - d1 : d0 - b;
    // Tiene que estar de verdad hacia allá: su orilla cercana pasa el centro del actual.
    if (centro <= 1 || hueco < -Math.min(d1 - d0, b - a) * .6) return;
    const [m, n] = cruz(c), lado = Math.max(0, m - q1, q0 - n);
    const p = Math.max(0, hueco) + lado * 2.2 + Math.abs(medio([m, n]) - qc) * .25 + centro * .15;
    if (p < puntos) { puntos = p; mejor = i; }
  });
  return mejor;
}

const SELECTOR = 'button:not([tabindex="-1"]),input,a[href]';
const cajaDe = (el: Element): Caja => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const deslizador = (el: Element) => el.closest('[data-desliza]');
/** La barra, el panel o el escenario. */
const region = (el: Element) => el.closest('.mn-riel,.mn-panel,.mn-escenario');
/** De lado solo cuenta lo que está a la misma altura. */
const alLado = (a: Caja, b: Caja) => Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0;

/** Lleva la selección de la pantalla activa y recuerda dónde estabas en cada una. */
export class Foco {
  private memoria = new Map<string, string>();
  constructor(private raiz: () => HTMLElement | null) {}

  /** La capa de encima: una ventana de confirmación tapa a la pantalla de abajo. */
  capa(): HTMLElement | null {
    const capas = this.raiz()?.querySelectorAll<HTMLElement>('[data-capa]');
    return capas?.length ? capas[capas.length - 1] : null;
  }
  lista(): HTMLElement[] {
    const c = this.capa();
    return c ? [...c.querySelectorAll<HTMLElement>(SELECTOR)].filter(el => el.getClientRects().length > 0) : [];
  }
  actual(): HTMLElement | null {
    const a = document.activeElement as HTMLElement | null, c = this.capa();
    return a && c && a !== c && c.contains(a) ? a : null;
  }
  poner(el: HTMLElement | null | undefined) {
    if (!el) return;
    el.focus({ preventScroll: true });
    if (deslizador(el)) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  mover(dir: Dir): boolean {
    const de = this.actual();
    if (!de) { this.inicial(); return true; }
    const suyo = deslizador(de), todos = this.lista().filter(el => el !== de), desde = cajaDe(de);
    const visible = (el: HTMLElement) => {
      const d = deslizador(el); if (!d) return true;
      const c = d.getBoundingClientRect(), r = el.getBoundingClientRect(), m = r.top + r.height / 2;
      return m > c.top && m < c.bottom;
    };
    // Primero lo de su propia lista, luego lo de su parte de la pantalla y al final lo demás:
    // así "abajo" desde una lista corta llega a lo que está debajo y no a la barra de al lado.
    const parte = region(de), vertical = dir === 'arriba' || dir === 'abajo';
    const grupos = [suyo ? todos.filter(el => deslizador(el) === suyo) : [], parte ? todos.filter(el => region(el) === parte && visible(el) && (vertical || alLado(desde, cajaDe(el)))) : [], todos.filter(visible)];
    for (const g of grupos) {
      const i = masCercano(desde, g.map(cajaDe), dir);
      if (i >= 0) { this.poner(g[i]); return true; }
    }
    return false;
  }
  /** Tab: el siguiente en el orden de lectura, sin salirse del menú. */
  siguiente(paso: 1 | -1) {
    const l = this.lista(); if (!l.length) return;
    const a = this.actual(), i = a ? l.indexOf(a) : -1;
    this.poner(l[(i + paso + l.length) % l.length]);
  }
  aceptar() {
    const a = this.actual(); if (!a) { this.inicial(); return; }
    // Con teclado o control también se ve que el botón se hundió.
    a.classList.add('es-pulsado'); window.setTimeout(() => a.classList.remove('es-pulsado'), 130); a.click();
  }
  pestana(paso: 1 | -1): boolean {
    const tabs = [...(this.capa()?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])]; if (!tabs.length) return false;
    const i = tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const t = tabs[(i + paso + tabs.length) % tabs.length];
    this.poner(t); t.click(); return true;
  }
  guardar(pantalla: string) { const id = this.actual()?.dataset.id; if (id) this.memoria.set(pantalla, id); }
  olvidar(pantalla: string) { this.memoria.delete(pantalla); }
  olvidarTodo() { this.memoria.clear(); }
  /** Al abrir: donde estabas; si es la primera vez, la acción principal. */
  abrir(pantalla: string) {
    const id = this.memoria.get(pantalla), l = this.lista();
    const el = (id && l.find(b => b.dataset.id === id)) || l.find(b => b.hasAttribute('data-principal')) || l[0];
    if (el) this.poner(el); else this.capa()?.focus({ preventScroll: true });
  }
  ponerId(id: string) { this.poner(this.lista().find(b => b.dataset.id === id)); }
  inicial() { const l = this.lista(); this.poner(l.find(b => b.hasAttribute('data-principal')) ?? l[0]); }
}
