import { useEffect, useLayoutEffect, useState } from 'react';
import { CASA, NOMBRE } from './casa';
import type { Guardada } from './marcas';
import { useCuenta } from './cuenta';
import { Inicio } from './pantallas/Inicio';
import { Marco } from './pantallas/Marco';
import { PantallaLogros, Personaliza } from './pantallas/Logros';
import { Perfil } from './pantallas/Perfil';
import { Portada } from './pantallas/Portada';
import { PantallaReto } from './pantallas/Reto';
import { partidaReto, type Reto } from './reto';
import { juegoDe, type Id } from './textos';
import type { Op } from './tipos';

const VISTAS = ['perfil', 'reto', 'logros', 'personaliza'] as const;
/** Qué se está viendo: el menú, un juego o una de las otras pantallas. Vive en la dirección, para que "atrás" y los enlaces funcionen. */
const donde = () => { const q = new URLSearchParams(location.search); return { juego: juegoDe(q.get('juego'))?.id ?? null, vista: VISTAS.find(v => q.has(v)) ?? null }; };
let alto = 0;

export function App() {
  const [en, setEn] = useState(donde), [va, setVa] = useState<{ id: Id; op: Op; g: Guardada | null; guia?: boolean; reto?: { dia: string; r: Reto } } | null>(null), { vez } = useCuenta();
  useEffect(() => { const al = () => { setVa(null); setEn(donde()); }; window.addEventListener('popstate', al); return () => window.removeEventListener('popstate', al); }, []);
  const menu = !en.juego && !en.vista, j = juegoDe(en.juego);
  const ir = (q: string) => { if (menu) alto = scrollY; history.pushState({ pu: true }, '', CASA + q); setEn(donde()); };
  /** Regresa al menú. Si se llegó aquí con un enlace, no hay a dónde regresar: se cambia la dirección. */
  const volver = () => { if ((history.state as { pu?: boolean } | null)?.pu) history.back(); else { history.replaceState(null, '', CASA); setVa(null); setEn(donde()); } };
  const aJuego = (id: string) => ir(`?juego=${id}`);
  const aReto = (dia: string, r: Reto) => setVa({ id: r.id as Id, op: r.op, g: partidaReto(dia, r.n), reto: { dia, r } });
  useLayoutEffect(() => { scrollTo(0, menu ? alto : 0); }, [en, va]);
  useEffect(() => { document.title = j ? `${j.t} · ${NOMBRE}` : `${NOMBRE} · Velcore Games`; }, [j]);
  if (en.vista === 'reto' && va?.reto) return <Marco key={`reto${va.reto.r.n}`} j={juegoDe(va.id)!} op={va.op} inicial={va.g?.e ?? null} seg={va.g?.seg ?? 0} reto={va.reto} alSalir={() => setVa(null)} alMenu={() => setVa(null)} alReto={aReto} />;
  if (j && va?.id === j.id) return <Marco key={j.id} j={j} op={va.op} inicial={va.g?.e ?? null} seg={va.g?.seg ?? 0} guia={va.guia} alSalir={() => setVa(null)} alMenu={volver} />;
  if (j) return <Portada key={`${j.id}-${vez}`} id={j.id} empieza={(op, g, guia) => setVa({ id: j.id, op, g, guia })} alVolver={volver} />;
  if (en.vista === 'perfil') return <Perfil alVolver={volver} escoge={aJuego} />;
  if (en.vista === 'reto') return <PantallaReto key={vez} alVolver={volver} juega={aReto} />;
  if (en.vista === 'logros') return <PantallaLogros key={vez} alVolver={volver} alPersonalizar={() => ir('?personaliza')} />;
  if (en.vista === 'personaliza') return <Personaliza key={vez} alVolver={volver} alLogros={() => ir('?logros')} />;
  return <Inicio key={vez} escoge={aJuego} ve={v => ir(`?${v}`)} />;
}
