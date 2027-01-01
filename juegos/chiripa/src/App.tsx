import { useEffect, useLayoutEffect, useState } from 'react';
import { CASA, NOMBRE } from './casa';
import type { Guardada } from './marcas';
import { useCuenta } from './cuenta';
import { Inicio } from './pantallas/Inicio';
import { Marco } from './pantallas/Marco';
import { Perfil } from './pantallas/Perfil';
import { Portada } from './pantallas/Portada';
import { juegoDe, type Id } from './textos';
import type { Op } from './tipos';

/** Qué se está viendo: el menú, el perfil o un juego. Vive en la dirección, para que "atrás" y los enlaces funcionen. */
const donde = () => { const q = new URLSearchParams(location.search); return { juego: juegoDe(q.get('juego'))?.id ?? null, perfil: q.has('perfil') }; };
let alto = 0;

export function App() {
  const [en, setEn] = useState(donde), [va, setVa] = useState<{ id: Id; op: Op; g: Guardada | null } | null>(null), { vez } = useCuenta();
  useEffect(() => { const al = () => { setVa(null); setEn(donde()); }; window.addEventListener('popstate', al); return () => window.removeEventListener('popstate', al); }, []);
  const menu = !en.juego && !en.perfil, j = juegoDe(en.juego);
  const ir = (q: string) => { if (menu) alto = scrollY; history.pushState({ pu: true }, '', CASA + q); setEn(donde()); };
  /** Regresa al menú. Si se llegó aquí con un enlace, no hay a dónde regresar: se cambia la dirección. */
  const volver = () => { if ((history.state as { pu?: boolean } | null)?.pu) history.back(); else { history.replaceState(null, '', CASA); setVa(null); setEn(donde()); } };
  const aJuego = (id: string) => ir(`?juego=${id}`);
  useLayoutEffect(() => { scrollTo(0, menu ? alto : 0); }, [en, va]);
  useEffect(() => { document.title = j ? `${j.t} · ${NOMBRE}` : `${NOMBRE} · Velcore Games`; }, [j]);
  if (j && va?.id === j.id) return <Marco key={j.id} j={j} op={va.op} inicial={va.g?.e ?? null} seg={va.g?.seg ?? 0} alSalir={() => setVa(null)} alMenu={volver} />;
  if (j) return <Portada key={`${j.id}-${vez}`} id={j.id} empieza={(op, g) => setVa({ id: j.id, op, g })} alVolver={volver} />;
  return en.perfil ? <Perfil alVolver={volver} escoge={aJuego} /> : <Inicio escoge={aJuego} alPerfil={() => ir('?perfil')} />;
}
