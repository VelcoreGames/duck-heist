import { useEffect, useRef, useState } from 'react';

/** Le pide una jugada a la IA. Si el celular no deja usar un proceso aparte, piensa aquí mismo. */
let obrero: Worker | null | undefined, van = 0;
const esperan = new Map<number, { si: (r: unknown) => void; aqui: () => void }>();
const aqui = async (id: string, e: unknown, nivel: string) => (await import('./ia.ts')).juega(id, e, nivel);
function contratar() {
  if (obrero !== undefined) return;
  try {
    obrero = new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module' });
    obrero.onmessage = ({ data: { n, r, mal } }: MessageEvent<{ n: number; r: unknown; mal?: string }>) => { const q = esperan.get(n); esperan.delete(n); if (mal) q?.aqui(); else q?.si(r); };
    obrero.onerror = () => { obrero?.terminate(); obrero = null; const l = [...esperan.values()]; esperan.clear(); l.forEach(q => q.aqui()); };
  } catch { obrero = null; }
}
export function pideJugada<R>(id: string, e: unknown, nivel: string): Promise<R> {
  contratar();
  return new Promise((si, no) => {
    const solo = () => { void aqui(id, e, nivel).then(r => si(r as R), no); };
    if (!obrero) return solo();
    const n = ++van;
    esperan.set(n, { si: r => si(r as R), aqui: solo });
    obrero.postMessage({ n, id, e, nivel });
  });
}
const espera = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
/** Cuánto tarda la IA a propósito: que se alcance a ver qué hiciste tú. */
export const PAUSA = 620;
/** Las pruebas van con prisa. */
const PRISA = (() => { try { return !!localStorage.getItem('ch_prisa'); } catch { return false; } })();
/** Piensa con calma y no siempre lo mismo, como una persona. */
const calma = (ms: number) => (PRISA ? ms : ms * 1.5 + 650 + Math.random() * 950);

/** Cuando `toca`, la IA piensa `e` y juega. Si mientras tanto cambia la partida o se cierra, lo que pensó se tira. */
export function useIa<R>(toca: boolean, id: string, e: unknown, nivel: string, juega: (r: R) => void, pausa = PAUSA) {
  const al = useRef(juega); al.current = juega;
  useEffect(() => {
    if (!toca) return;
    let viva = true;
    void Promise.all([pideJugada<R>(id, e, nivel), espera(calma(pausa))]).then(([r]) => { if (viva) al.current(r); });
    return () => { viva = false; };
  }, [toca, e, id, nivel]);
}
/** Algo que pasa solo después de un rato, mientras `toca`. */
export function useLuego(toca: boolean, ms: number, haz: () => void, cuando: unknown) {
  const al = useRef(haz); al.current = haz;
  useEffect(() => { if (!toca) return; const t = setTimeout(() => al.current(), ms < 400 || PRISA ? ms : ms * 1.5); return () => clearTimeout(t); }, [toca, ms, cuando]);
}

/** Para los que se resuelven de principio a fin: la IA busca todos los pasos una vez y de ahí salen las pistas, aunque se deshaga. */
export function useRuta<E, P>(id: string, clave: (e: E) => string, da: (e: E, p: P) => E | null) {
  const sabe = useRef(new Map<string, P>()), [busca, setBusca] = useState(false), vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const pide = async (e: E): Promise<P | null> => {
    const ya = sabe.current.get(clave(e)); if (ya !== undefined) return ya;
    setBusca(true);
    const l = await pideJugada<P[] | null>(id, e, 'dificil').catch(() => null);
    if (vivo.current) setBusca(false);
    let x: E | null = e; for (const p of l ?? []) { if (!x) break; sabe.current.set(clave(x), p); x = da(x, p); }
    return l?.[0] ?? null;
  };
  return { pide, busca };
}
