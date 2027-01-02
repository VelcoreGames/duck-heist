import { useEffect, useRef, type RefObject } from 'react';
import { chorro, quieto } from '../efectos';
import { tiembla } from '../reloj';
import { suena } from '../sonidos';

/** Sigue el dedo (o el ratón) desde que baja. Mientras no camine un poco sigue siendo un toque normal; ya arrastrando, al soltar no cuenta como toque. */
export function sigue(ev: PointerEvent, { empieza, mueve, suelta }: { empieza: () => boolean | void; mueve: (x: number, y: number) => void; suelta: (x: number, y: number, cancela: boolean) => void }): () => void {
  const { pointerId: id, clientX: x0, clientY: y0 } = ev; let va = false, fin = false;
  const quita = () => { fin = true; removeEventListener('pointermove', m); removeEventListener('pointerup', u); removeEventListener('pointercancel', c); };
  const m = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (!va) { if (Math.hypot(e.clientX - x0, e.clientY - y0) < 7) return; if (empieza() === false) return quita(); va = true; }
    mueve(e.clientX, e.clientY);
  };
  const acaba = (x: number, y: number, cancela: boolean) => {
    if (fin) return;
    quita(); if (!va) return;
    const calla = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
    addEventListener('click', calla, true); setTimeout(() => removeEventListener('click', calla, true), 60);
    suelta(x, y, cancela);
  };
  const u = (e: PointerEvent) => { if (e.pointerId === id) acaba(e.clientX, e.clientY, false); }, c = (e: PointerEvent) => { if (e.pointerId === id) acaba(e.clientX, e.clientY, true); };
  addEventListener('pointermove', m); addEventListener('pointerup', u); addEventListener('pointercancel', c);
  return () => acaba(x0, y0, true);
}

/** La estela que va dejando lo que se lleva con el dedo. */
export function estela() {
  let x = NaN, y = NaN;
  return (a: number, b: number) => { if (Math.hypot(a - x, b - y) < 24) return; if (!Number.isNaN(x)) chorro({ x: a, y: b }, { cuantos: 2, colores: ['#ffc42e', '#fff3c4', '#ffffff'], formas: ['chispa'], fuerza: [20, 90], g: 120, roce: 3, tam: [2, 3.4], dura: [0.3, 0.6] }); x = a; y = b; };
}

/* ---------- Dónde quedaron las que se acaban de soltar: de ahí salen a su lugar ---------- */
let soltadas: Map<string, DOMRect> | null = null, deNueva: DOMRect | null = null, usada = false;
/** `useViajes` pregunta aquí si la carta viene del dedo. Una nueva (la del montón) sale de donde soltaste la tapada. */
export function soltada(v: string, nueva: boolean): DOMRect | null {
  const r = soltadas?.get(v) ?? (nueva ? deNueva : null); if (!r) return null;
  usada = true; if (r === deNueva) deNueva = null; return r;
}
/** Hubo una jugada: la mano ya no tiene que regresar nada. */
export const hayJugada = () => { if (soltadas) usada = true; };

export interface Arrastre {
  /** Qué se puede levantar y dónde se puede soltar, con selectores. Cuentan dentro de la mesa. */ de: string; a: string; si: boolean;
  /** Las que se van con ella (con `data-k`), ella incluida. */ lleva?: (k: number) => number[];
  alza?: (k: number) => void;
  /** Qué pasa al soltarla. Con `true` ya se usó; si no, y nada cambió, regresa a su lugar. */ suelta: (k: number, zona: HTMLElement, l: number[], r: DOMRect) => boolean | void;
  /** Se toma del montón: sale tapada y el montón se queda. */ nueva?: boolean; clase?: string;
}
interface Hoja { n: HTMLElement | null; e: HTMLElement; r: DOMRect; v: string; x: number; y: number; s: number }

/** Llevar cartas con el dedo: se levantan, siguen la mano, prenden los lugares donde se pueden soltar y caen ahí. Tocarlas sigue funcionando igual. */
export function useArrastre(raiz: RefObject<HTMLElement | null> | null, l: Arrastre[]) {
  const al = useRef(l), corta = useRef<(() => void) | null>(null), cual = useRef(-1); al.current = l;
  useEffect(() => { if (cual.current >= 0 && !l[cual.current]?.si) corta.current?.(); });
  useEffect(() => {
    const r = raiz?.current ?? document.body;
    const baja = (ev: PointerEvent) => {
      if (ev.button || !ev.isPrimary || cual.current >= 0) return;
      const t = ev.target as Element, i = al.current.findIndex(q => q.si && t.closest(q.de)), q = al.current[i], n = q && t.closest<HTMLElement>(q.de);
      if (!n || (n as HTMLButtonElement).disabled) return;
      const k = Number(n.dataset.k), dedo = ev.pointerType !== 'mouse', deja = estela(), calma = quieto();
      let capa: HTMLElement | null = null, hojas: Hoja[] = [], zona: HTMLElement | null = null, x = ev.clientX, y = ev.clientY, vx = 0, antes = x, id = 0, kk: number[] = [k];
      const x0 = x, y0 = y, zonas = () => [...r.querySelectorAll<HTMLElement>(q.a)].filter(z => z !== n);
      const limpia = () => { cancelAnimationFrame(id); r.querySelectorAll('[data-suelta]').forEach(z => { z.removeAttribute('data-suelta'); z.removeAttribute('data-encima'); }); document.documentElement.removeAttribute('data-arrastra'); cual.current = -1; corta.current = null; };
      const fuera = () => { hojas.forEach(h => h.n?.classList.remove('se-fue')); capa?.remove(); };
      const regresa = () => {
        let faltan = hojas.length;
        for (const h of hojas) {
          const listo = () => { h.n?.classList.remove('se-fue'); h.e.remove(); if (!--faltan) capa?.remove(); }, a = h.n?.isConnected ? (h.n.querySelector('[data-v], .naipe') ?? h.n).getBoundingClientRect() : null;
          if (!a || calma) { listo(); continue; }
          const an = h.e.animate([{ transform: h.e.style.transform }, { transform: `translate(${a.left - h.r.left}px, ${a.top - h.r.top}px)` }], { duration: 240, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'forwards' }); an.onfinish = an.oncancel = listo;
        }
      };
      /** La más chica de las que están debajo de la carta; si no, del dedo; si no, la que esté pegadita. */
      const donde = () => {
        const h = hojas[0], cx = h.r.left + h.r.width / 2 + h.x, cy = h.r.top + h.r.height / 2 + h.y, zs = zonas().map(z => ({ z, c: z.getBoundingClientRect() })).sort((a, b) => a.c.width * a.c.height - b.c.width * b.c.height);
        const en = (px: number, py: number, m = 0) => zs.find(({ c }) => px > c.left - m && px < c.right + m && py > c.top - m && py < c.bottom + m)?.z ?? null;
        return en(cx, cy) ?? en(x, y) ?? en(cx, cy, 22);
      };
      const cuadro = () => {
        vx += ((x - antes) * 1.5 - vx) * 0.25; antes = x;
        hojas.forEach((h, j) => {
          const w = h.r.width, tx = j ? hojas[j - 1].x + hojas[j - 1].r.left - h.r.left + w * 0.3 : x - x0, ty = j ? hojas[j - 1].y + hojas[j - 1].r.top - h.r.top + 4 : y - y0 - (dedo ? h.r.height * 0.42 : 8), sigo = calma ? 1 : j ? 0.42 : 0.62;
          h.x += (tx - h.x) * sigo; h.y += (ty - h.y) * sigo; h.s += (1.14 - h.s) * 0.3;
          h.e.style.transform = `translate(${h.x}px, ${h.y}px) rotate(${calma ? 0 : Math.max(-17, Math.min(17, vx)) + j * 4}deg) scale(${h.s})`;
        });
        const z = donde();
        zonas().forEach(a => { if (!a.hasAttribute('data-suelta')) a.setAttribute('data-suelta', ''); });
        if (z !== zona) { zona?.removeAttribute('data-encima'); z?.setAttribute('data-encima', ''); if (z) tiembla(7); zona = z; }
        capa!.toggleAttribute('data-lista', !!z);
        id = requestAnimationFrame(cuadro);
      };
      corta.current = sigue(ev, {
        empieza: () => {
          const s = al.current[i]; if (!s?.si || !n.isConnected) return false;
          cual.current = i; kk = s.lleva?.(k) ?? [k]; s.alza?.(k);
          capa = document.createElement('div'); capa.className = 'vuelos en-mano'; capa.setAttribute('aria-hidden', 'true');
          const todas = [n, ...kk.filter(c => c !== k).map(c => r.querySelector<HTMLElement>(`[data-k="${c}"]`)).filter(a => a !== null)];
          hojas = todas.map(a => {
            const ve = a.querySelector<HTMLElement>('[data-v], .naipe') ?? a, b = ve.getBoundingClientRect(), e = document.createElement('div'), copia = (ve === a ? a.firstElementChild! : ve).cloneNode(true) as HTMLElement;
            copia.removeAttribute('data-v'); copia.removeAttribute('style'); e.className = s.clase ?? ''; Object.assign(e.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
            e.append(copia); if (!s.nueva) a.classList.add('se-fue');
            return { n: s.nueva ? null : a, e, r: b, v: ve.dataset.v ?? '', x: 0, y: 0, s: 1 };
          });
          // La que traes en el dedo va hasta arriba.
          capa.append(...hojas.map(h => h.e).reverse()); document.body.append(capa); document.documentElement.setAttribute('data-arrastra', '');
          suena('escoge'); tiembla(10); cuadro();
        },
        mueve: (a, b) => { x = a; y = b; deja(x, y - (dedo ? 30 : 0)); },
        suelta: (a, b, cancela) => {
          x = a; y = b; const z = cancela ? null : donde(), s = al.current[i]; limpia();
          if (!z?.isConnected || !s?.si) { if (!cancela) suena('paso'); return regresa(); }
          const caja = (h: Hoja) => new DOMRect(h.r.left + h.x + (h.r.width * (1 - h.s)) / 2, h.r.top + h.y + (h.r.height * (1 - h.s)) / 2, h.r.width * h.s, h.r.height * h.s);
          soltadas = new Map(hojas.filter(h => h.v).map(h => [h.v, caja(h)])); deNueva = s.nueva ? caja(hojas[0]) : null; usada = false;
          const ya = s.suelta(k, z, kk, caja(hojas[0]));
          // Para el siguiente cuadro ya se pintó la jugada, si la hubo.
          requestAnimationFrame(() => { if (ya || usada) fuera(); else regresa(); soltadas = deNueva = null; });
        },
      });
    };
    r.addEventListener('pointerdown', baja); return () => { r.removeEventListener('pointerdown', baja); corta.current?.(); document.querySelectorAll('.en-mano').forEach(c => c.remove()); };
  }, []);
}
