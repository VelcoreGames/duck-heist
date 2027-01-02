import { useLayoutEffect, useRef, type RefObject } from 'react';
import { polvo, quieto, vuela } from '../efectos';
import { hayJugada, soltada } from './arrastra';

type Lugar = [number, number, number];
/**
 * Hace viajar las cartas. Cada una lleva `data-v` con su nombre: si con el cambio quedó en otro lado, camina desde donde estaba.
 * Una nueva sale de lo que diga su `data-de`, y las que ya no están se van volando a donde diga `fuera`.
 */
export function useViajes(raiz: RefObject<HTMLElement | null>, clave: unknown, { dura = 300, cada = 70, fuera }: { dura?: number; cada?: number; fuera?: (v: string) => string | null } = {}) {
  const antes = useRef<Map<string, { l: Lugar; n: HTMLElement }> | null>(null), van = useRef<Animation[]>([]);
  useLayoutEffect(() => {
    const r = raiz.current;
    if (!r) return;
    van.current.forEach(a => a.cancel()); van.current = [];
    const base = r.getBoundingClientRect(), mide = (n: Element): Lugar => { const q = n.getBoundingClientRect(); return [q.left - base.left, q.top - base.top, q.width]; };
    const ahora = new Map([...r.querySelectorAll<HTMLElement>('[data-v]')].map(n => [n.dataset.v!, { l: mide(n), n }])), prev = antes.current;
    antes.current = ahora;
    if (quieto()) { if (prev) hayJugada(); return; }
    // La primera vez se reparte: cada carta sale del montón.
    const paso = prev ? cada : Math.min(cada, 520 / Math.max(1, ahora.size)), ya = prev ? 0 : 260; let k = 0;
    for (const [v, { l: a, n }] of ahora) {
      let d = prev?.get(v)?.l;
      // La que se llevó con el dedo cae desde donde la soltaste.
      const q = prev && soltada(v, !d), nueva = !d && !q;
      if (q) d = [q.left - base.left, q.top - base.top, q.width];
      if (!d && n.dataset.de) { const q = r.querySelector(n.dataset.de); if (q) { d = mide(q); if (d[2] > a[2] * 1.4) d = [d[0] + d[2] / 2 - a[2] / 4, d[1], a[2] / 2]; } }
      if (!d || !a[2] || !n.animate) continue;
      const x = d[0] - a[0], y = d[1] - a[1];
      if (Math.hypot(x, y) < 2) continue;
      n.style.zIndex = '30'; n.style.position = n.style.position || 'relative';
      const an = n.animate([{ transform: `translate(${x}px, ${y}px) scale(${d[2] / a[2] || 1})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: q ? 190 : dura, delay: nueva ? ya + k++ * paso : 0, easing: 'cubic-bezier(.25,.75,.35,1)', fill: 'backwards' });
      an.onfinish = an.oncancel = () => { n.style.zIndex = ''; }; if (q) an.addEventListener('finish', () => polvo(n));
      van.current.push(an);
    }
    if (fuera && prev) for (const [v, { l, n }] of prev) {
      const q = ahora.has(v) ? null : fuera(v), a = q && r.querySelector(q)?.getBoundingClientRect(), w = l[2] * 0.45;
      // Llega chica: el lugar suele ser una barra ancha y la carta no debe crecer hasta su tamaño.
      if (a) vuela(n, new DOMRect(l[0] + base.left, l[1] + base.top, l[2], l[2] * 1.5), new DOMRect(a.left + a.width / 2 - w / 2, a.top + a.height / 2 - w * 0.75, w, w * 1.5), { dura: 380, alto: 20 });
    }
  }, [clave]);
}
