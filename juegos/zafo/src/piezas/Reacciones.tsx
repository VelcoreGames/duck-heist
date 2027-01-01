import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { GESTOS } from '../dibujos/caras';
import { suena } from '../sonidos';
import { H } from '../textosNoche';
import type { Estado } from '../tipos';
import type { Conexion } from '../useSala';
import { Cara, Pintado } from './Persona';

/** Lo que dura flotando una reacción, y lo más vieja que puede llegar. */
const DURA = 2600, VIEJA = 6000;
interface Flota { id: number; j: string; n: number; x: number; }

// Lo mío se ve al tocarlo, sin esperar a la base. El botón vive en el menú y los dibujos flotan sobre toda la sala.
const oyen = new Set<(n: number) => void>();

/** El botón de junto al menú: abre las seis y se quedan a la mano un rato, por si alguien quiere mandar varias. */
export function BotonReaccion({ estado, conexion }: { estado: Estado; conexion: Conexion }) {
  const [abierta, setAbierta] = useState(false), caja = useRef<HTMLDivElement>(null), ultima = useRef(0);
  const [uso, setUso] = useState(0);
  useEffect(() => {
    if (!abierta) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node)) setAbierta(false); }, tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierta(false); };
    const t = setTimeout(() => setAbierta(false), 6000);
    document.addEventListener('pointerdown', fuera); document.addEventListener('keydown', tecla);
    return () => { clearTimeout(t); document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', tecla); };
  }, [abierta, uso]);
  const mandar = (n: number) => {
    setUso(u => u + 1);
    if (Date.now() - ultima.current < 750) return; // la base tampoco toma más
    ultima.current = Date.now();
    oyen.forEach(f => f(n));
    void conexion.accion('reaccion', { p_sala: estado.sala.id, p_n: n }).catch(() => {});
  };
  return (
    <div ref={caja} className="reaccion">
      <button type="button" className="redondo" aria-label={H.reaccionar} aria-expanded={abierta} onClick={() => setAbierta(a => !a)}><Pintado d={GESTOS[0].d} tam={26} /></button>
      {abierta && <div className="reacciones" role="group" aria-label={H.reacciones}>{GESTOS.map((g, i) => <button key={g.t} type="button" data-suena="" aria-label={g.t} style={{ '--i': i } as CSSProperties} onClick={() => mandar(i + 1)}><Pintado d={g.d} /></button>)}</div>}
    </div>
  );
}

/** Las reacciones que van llegando suben flotando, con la cara de quien las mandó. */
export function Flotan({ estado, ahora }: { estado: Estado; ahora: () => number }) {
  const [van, setVan] = useState<Flota[]>([]), cuenta = useRef(0), vistas = useRef(new Set<string>());
  const { yo, jugadores } = estado;
  const sale = useCallback((j: string, n: number) => {
    const id = ++cuenta.current;
    suena('escoge', { db: -5 });
    setVan(l => [...l.slice(-9), { id, j, n, x: Math.random() }]);
    setTimeout(() => setVan(l => l.filter(f => f.id !== id)), DURA);
  }, []);
  useEffect(() => { const f = (n: number) => sale(yo.id, n); oyen.add(f); return () => { oyen.delete(f); }; }, [yo.id, sale]);
  useEffect(() => {
    for (const { id, gesto } of jugadores) {
      if (!gesto || id === yo.id) continue;
      const clave = `${id} ${gesto.en}`;
      if (vistas.current.has(clave)) continue;
      vistas.current.add(clave);
      if (ahora() - new Date(gesto.en).getTime() < VIEJA) sale(id, gesto.n);
    }
  }, [jugadores, yo.id, ahora, sale]);
  return (
    <div className="flotan" aria-live="polite">{van.map(f => {
      const i = jugadores.findIndex(j => j.id === f.j), g = GESTOS[f.n - 1];
      return g && <div key={f.id} className="flota" style={{ '--x': f.x } as CSSProperties}><Pintado d={g.d} /><span className="flota-quien"><Cara i={i} /></span><span className="solo-voz">{H.reacciono(f.j === yo.id ? 'Tú' : jugadores[i]?.nombre ?? '', g.t)}</span></div>;
    })}</div>
  );
}
