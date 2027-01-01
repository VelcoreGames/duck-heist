import { useEffect, useRef, useState, type RefObject } from 'react';
import { GUIAS } from '../guia';
import { Icono } from '../piezas/Icono';
import { G } from '../textosApp';

/** El letrero de la partida guiada: dice lo que toca y marca dónde. `e` es cómo va la partida. */
export function Guia({ id, e, mesa, alCerrar }: { id: string; e: unknown; mesa: RefObject<HTMLElement | null>; alCerrar: () => void }) {
  const pasos = GUIAS[id], [vistos, setVistos] = useState<string[]>([]), dicho = useRef<string | null>(null), x = e as never;
  const paso = e ? pasos.find(p => !vistos.includes(p.k) && p.si(x)) ?? null : null, visto = (k: string) => setVistos(l => (l.includes(k) ? l : [...l, k]));
  // Lo que ya se dijo y dejó de venir al caso, ya se aprendió.
  useEffect(() => { const d = pasos.find(p => p.k === dicho.current); if (d && e && !d.si(x)) visto(d.k); }, [e]);
  useEffect(() => { dicho.current = paso?.k ?? null; }, [paso]);
  useEffect(() => {
    const quita = () => mesa.current?.querySelectorAll('[data-guia-aqui]').forEach(n => n.removeAttribute('data-guia-aqui')), s = paso?.en?.(x);
    quita(); if (!s) return;
    const t = setTimeout(() => mesa.current?.querySelectorAll(s).forEach(n => n.setAttribute('data-guia-aqui', '')), 260);
    return () => { clearTimeout(t); quita(); };
  }, [paso, e]);
  const todos = vistos.length >= pasos.length;
  return (
    <section className="guia" aria-label={G.titulo} data-calla={!paso || undefined}>
      <p key={paso?.k ?? 'nada'} role="status">{paso ? (typeof paso.t === 'string' ? paso.t : paso.t(x)) : todos ? G.acabo : G.espera}</p>
      <div><span aria-label={`${vistos.length} de ${pasos.length}`}>{pasos.map(p => <i key={p.k} data-ya={vistos.includes(p.k) || undefined} />)}</span>
        {paso?.lee && <button type="button" className="guia-si" onClick={() => visto(paso.k)}>{G.si}</button>}
        <button type="button" className="guia-no" aria-label={G.quita} onClick={alCerrar}><Icono de="cerrar" tam={18} /></button></div>
    </section>
  );
}
