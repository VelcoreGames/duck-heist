import { useEffect, useRef, useState } from 'react';
import { brinca, estalla, monedas, sacude, useSube } from '../efectos';
import type { Estado } from '../tipos';
import { T, modoDe } from '../textos';
import type { Conexion } from '../useSala';
import { Icono, type NombreIcono } from './Icono';
import { MenuSala } from './MenuSala';

/** Lo de arriba mientras se juega: qué sala es, cómo va, tus puntos y el menú. */
export function Arriba({ estado, conexion, alSalir, sub, escudo = '' }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void; sub: string; escudo?: string }) {
  return (
    <header className="mesa-arriba">
      <span className="mesa-sala"><b>{estado.sala.nombre ?? modoDe(estado.sala.tipo).t}</b><span>{sub}</span></span>
      {escudo && <span className="pastilla escudo" role="img" aria-label={T.escudoMio(escudo)}><Icono de="escudo" tam={17} />{escudo}</span>}
      <Puntos key={estado.sala.id} n={estado.yo.puntos} />
      <MenuSala estado={estado} conexion={conexion} alSalir={alSalir} />
    </header>
  );
}

/** Mis puntos. Los que gano llegan volando de donde los gané y luego se cuentan. */
function Puntos({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null), antes = useRef(n);
  const [meta, setMeta] = useState(n);
  const va = useSube(meta, { dura: 450 });
  useEffect(() => {
    const gane = n - antes.current;
    antes.current = n;
    if (gane <= 0) { if (gane < 0) sacude(ref.current, 6); setMeta(n); return; }
    const anuncio = document.querySelector('.sumaste');
    // Si hay un letrero de cuántos gané, primero se lee y de ahí salen.
    const t = setTimeout(() => monedas(anuncio ?? document.querySelector('.tapete, .carta-grande, .pendiente, .pantalla'), ref.current, gane, () => {
      setMeta(n); brinca(ref.current); estalla(ref.current, ['#ffc42e', '#fff', '#ff8432'], 10);
    }), anuncio ? 950 : 150);
    // Pase lo que pase con la animación, la cuenta queda bien.
    const seguro = setTimeout(() => setMeta(n), 2600);
    return () => { clearTimeout(t); clearTimeout(seguro); };
  }, [n]);
  return <span ref={ref} className="pastilla">{T.puntos(va)}</span>;
}

export function Pestanas<P extends string>({ de, va, ir }: { de: readonly { id: P; t: string; icono: NombreIcono; n?: number }[]; va: P; ir: (p: P) => void }) {
  return (
    <nav className="pestanas">
      {de.map(({ id, t, icono, n = 0 }) => (
        <button key={id} type="button" data-suena="pestana" aria-current={va === id ? 'page' : undefined} onClick={() => { ir(id); window.scrollTo(0, 0); }}>
          <Icono de={icono} /><span>{t}</span>{n > 0 && <span key={n} className="globo">{n}</span>}
        </button>
      ))}
    </nav>
  );
}
