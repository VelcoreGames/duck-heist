import { useEffect, useRef } from 'react';
import { chorro, familia, quieto } from './efectos';
import { tiembla } from './reloj';
import { suena } from './sonidos';
import type { Sonido } from './sonidosDe';
import { noCayo, soltarConDedo, yaCayo } from './sueltas';

// Llevar las cartas con el dedo: se levantan, siguen la mano, se prenden los lugares donde se pueden soltar y ahí caen.
// Es lo mismo que tocarlas: si no se vale, lo dice el juego y la carta regresa.

export interface Arrastre {
  /** Qué se levanta y dónde se suelta, con selectores. */ de: string; a: string;
  /** Si ahorita se puede. */ si: boolean;
  /** Las que se van con ella, ella incluida. Sin esto va sola. */ lleva?: (k: number) => number[];
  /** Qué pasa al soltarla. Si contesta que no, regresa a su lugar. */ suelta: (k: number, zona: HTMLElement, l: number[]) => boolean | Promise<boolean>;
  /** Sale del mazo: va tapada y el mazo se queda. */ nueva?: boolean;
  suena?: Sonido;
}
interface Hoja { n: HTMLElement; k: number; e: HTMLElement; r: DOMRect; x: number; y: number; s: number }

const ORO = ['#ffc42e', '#fff3c4', '#ffffff'];
const quedo = (h: Hoja) => `translate(${h.x}px, ${h.y}px)`;

export function useArrastre(l: Arrastre[]) {
  const al = useRef(l), cual = useRef(-1), corta = useRef<(() => void) | null>(null);
  al.current = l;
  // Se acabó el turno con la carta en el dedo.
  useEffect(() => { if (cual.current >= 0 && !l[cual.current]?.si) corta.current?.(); });
  useEffect(() => {
    const baja = (ev: PointerEvent) => {
      if (ev.button || !ev.isPrimary || cual.current >= 0) return;
      const t = ev.target as Element, mesa = t.closest('.baraja, .ultima'), i = mesa ? al.current.findIndex(q => q.si && t.closest(q.de)) : -1, n = i < 0 ? null : t.closest<HTMLElement>(al.current[i].de);
      if (!mesa || !n || (n as HTMLButtonElement).disabled || !n.querySelector('.naipe')) return;
      const { a: lugares, nueva } = al.current[i], k = Number(n.dataset.k ?? -1), id = ev.pointerId, x0 = ev.clientX, y0 = ev.clientY, calma = quieto(), alza = ev.pointerType === 'mouse' ? 8 : 0;
      let va = false, x = x0, y = y0, antes = x0, inclina = 0, cuadro = 0, capa: HTMLElement | null = null, hojas: Hoja[] = [], zona: HTMLElement | null = null, lleva = [k], ex = x0, ey = y0;
      const zonas = () => [...mesa.querySelectorAll<HTMLElement>(lugares)].filter(z => !z.contains(n));

      /** El lugar más chico que esté debajo de la carta; si no, debajo del dedo; si no, el que quede cerca. */
      const donde = () => {
        const h = hojas[0], cx = h.r.left + h.r.width / 2 + h.x, cy = h.r.top + h.r.height / 2 + h.y, zs = zonas().map(z => ({ z, c: z.getBoundingClientRect() })).sort((a, b) => a.c.width * a.c.height - b.c.width * b.c.height);
        const en = (px: number, py: number, m = 0) => zs.find(({ c }) => px > c.left - m && px < c.right + m && py > c.top - m && py < c.bottom + m)?.z ?? null;
        return en(cx, cy) ?? en(x, y) ?? en(cx, cy, zs.length > 1 ? 22 : 64);
      };
      const levanta = () => {
        const q = al.current[i];
        if (!q?.si || !n.isConnected) return false;
        cual.current = i; lleva = q.lleva?.(k) ?? [k];
        const juntas = [n, ...lleva.filter(c => c !== k).flatMap(c => n.parentElement!.querySelector<HTMLElement>(`[data-k="${c}"]`) ?? [])];
        hojas = juntas.map(b => {
          const naipe = b.querySelector<HTMLElement>('.naipe')!, r = naipe.getBoundingClientRect(), e = document.createElement('div');
          e.className = familia(naipe); Object.assign(e.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
          e.append(naipe.cloneNode(true)); if (!nueva) b.classList.add('se-fue');
          return { n: b, k: nueva ? -1 : Number(b.dataset.k ?? -1), e, r, x: 0, y: 0, s: 1 };
        });
        capa = document.createElement('div'); capa.className = 'vuelos en-mano'; capa.setAttribute('aria-hidden', 'true');
        // La que trae el dedo va hasta arriba.
        capa.append(...hojas.map(h => h.e).reverse()); document.body.append(capa); document.documentElement.dataset.arrastra = '';
        suena('escoge'); tiembla(10); pinta();
        return true;
      };
      const pinta = () => {
        inclina += ((x - antes) * 1.5 - inclina) * 0.25; antes = x;
        hojas.forEach((h, j) => {
          const b = hojas[j - 1], tx = b ? b.x + b.r.left - h.r.left + h.r.width * 0.3 : x - x0, ty = b ? b.y + b.r.top - h.r.top + 4 : y - y0 - (alza || h.r.height * 0.42), sigo = calma ? 1 : b ? 0.42 : 0.62;
          h.x += (tx - h.x) * sigo; h.y += (ty - h.y) * sigo; h.s += (1.14 - h.s) * 0.3;
          h.e.style.transform = `${quedo(h)} rotate(${calma ? 0 : Math.max(-17, Math.min(17, inclina)) + j * 4}deg) scale(${h.s})`;
        });
        // Si la mesa no cabe entera, se recorre al acercarse a la orilla.
        if (y < 70 && y < y0 - 40) scrollBy(0, -9); else if (y > innerHeight - 30 && y > y0 + 40) scrollBy(0, 9);
        const z = donde();
        for (const a of zonas()) if (a.dataset.suelta === undefined) a.dataset.suelta = '';
        if (z !== zona) { zona?.removeAttribute('data-encima'); z?.setAttribute('data-encima', ''); if (z) tiembla(7); zona = z; }
        capa!.toggleAttribute('data-lista', !!z);
        cuadro = requestAnimationFrame(pinta);
      };
      const fuera = () => { for (const h of hojas) h.n.classList.remove('se-fue'); capa?.remove(); };
      const regresa = () => {
        for (const h of hojas) {
          const listo = () => { h.n.classList.remove('se-fue'); h.e.remove(); if (!capa?.childElementCount) capa?.remove(); }, a = h.n.isConnected && !calma ? h.n.querySelector('.naipe')?.getBoundingClientRect() : null;
          if (!a) { listo(); continue; }
          const an = h.e.animate([{ transform: getComputedStyle(h.e).transform }, { transform: `translate(${a.left - h.r.left}px, ${a.top - h.r.top}px)` }], { duration: 250, easing: 'cubic-bezier(.3, 1.25, .5, 1)', fill: 'forwards' });
          an.onfinish = an.oncancel = listo;
        }
      };
      const suelta = (cancela: boolean) => {
        const z = cancela ? null : donde(), q = al.current[i];
        cancelAnimationFrame(cuadro); cual.current = -1; delete document.documentElement.dataset.arrastra;
        for (const a of document.querySelectorAll('[data-suelta]')) { a.removeAttribute('data-suelta'); a.removeAttribute('data-encima'); }
        if (!z || !q?.si) { if (!cancela) suena('paso'); return regresa(); }
        // Se endereza donde cayó y ahí espera a que la base conteste.
        for (const h of hojas) h.e.animate([{ transform: h.e.style.transform }, { transform: quedo(h) }], { duration: calma ? 0 : 130, easing: 'ease-out', fill: 'forwards' });
        let ya = false;
        soltarConDedo(hojas.map(h => ({ n: h.k, r: new DOMRect(h.r.left + h.x, h.r.top + h.y, h.r.width, h.r.height), dedo: true })), () => { ya = true; fuera(); });
        const r = q.suelta(k, z, lleva);
        if (r) { suena(q.suena ?? 'lanza'); chorro(hojas[0].e, { cuantos: 9, colores: ORO, formas: ['chispa'], fuerza: [90, 260], g: 300, roce: 3, tam: [2, 4], dura: [0.3, 0.6], orilla: true }); }
        void Promise.resolve(r).then(bien => {
          if (ya) return;
          // La mesa la recibe en cuanto se dibuja; si nada la recogió, de todos modos se quita.
          if (bien) return void setTimeout(() => { if (!ya) yaCayo(); }, 300);
          noCayo(); regresa();
        });
      };

      const quita = () => { removeEventListener('pointermove', mueve); removeEventListener('pointerup', sube); removeEventListener('pointercancel', sube); corta.current = null; };
      const mueve = (e: PointerEvent) => {
        if (e.pointerId !== id) return;
        x = e.clientX; y = e.clientY;
        if (!va) { if (Math.hypot(x - x0, y - y0) < 7) return; if (!levanta()) return quita(); va = true; }
        if (Math.hypot(x - ex, y - ey) > 24) { ex = x; ey = y; chorro({ x, y: y - (alza ? 0 : 30) }, { cuantos: 2, colores: ORO, formas: ['chispa'], fuerza: [20, 90], g: 120, roce: 3, tam: [2, 3.4], dura: [0.3, 0.6] }); }
      };
      const sube = (e: PointerEvent) => { if (e.pointerId === id) acaba(e.type === 'pointercancel'); };
      const acaba = (cancela: boolean) => {
        quita();
        if (!va) return;
        va = false;
        // Al soltar una carta que se llevó no cuenta como toque.
        const calla = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
        addEventListener('click', calla, true); setTimeout(() => removeEventListener('click', calla, true), 60);
        suelta(cancela);
      };
      corta.current = () => acaba(true);
      addEventListener('pointermove', mueve); addEventListener('pointerup', sube); addEventListener('pointercancel', sube);
    };
    document.addEventListener('pointerdown', baja);
    return () => { document.removeEventListener('pointerdown', baja); corta.current?.(); yaCayo(); for (const c of document.querySelectorAll('.en-mano')) c.remove(); };
  }, []);
}
