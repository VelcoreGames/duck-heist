// Avisa si hay versión nueva al abrir y cada vez que la persona regresa. En la app de Android pide actualizar la app.
import { useCallback, useEffect, useRef, useState } from 'react';
import { appLuego, enlaceApk, novedades, recargarCon, type Novedad } from '../version.ts';
import { Boton, Hoja } from './Piezas.tsx';

export function Actualizar() {
  const [n, setN] = useState<Novedad | null>(null), luego = useRef(new Set<string>()), vivo = useRef(true);
  const revisa = useCallback(async () => { if (document.hidden) return; const q = (await novedades()).find(x => x.tipo === 'app' || !luego.current.has(x.huella)); if (vivo.current && q) setN(q); }, []);
  useEffect(() => { vivo.current = true; void revisa(); document.addEventListener('visibilitychange', revisa); return () => { vivo.current = false; document.removeEventListener('visibilitychange', revisa); }; }, [revisa]); if (!n) return null;
  const despues = () => { if (n.tipo === 'app') appLuego(n.app); else luego.current.add(n.huella); setN(null); void revisa(); };
  return <div className="sobre-todo">{n.tipo === 'web' ? <Hoja titulo="Hay versión nueva" mide="chica" icono="cosa:pan" pie={<><Boton onClick={despues}>Más tarde</Boton><Boton color="oro" grande onClick={() => recargarCon(n.huella)}>Actualizar</Boton></>}><p className="texto">Ya salió Migajas {n.version}. Tu partida se queda guardada.</p></Hoja> : <Hoja titulo="Actualiza la app" mide="chica" icono="cosa:pan" pie={<><Boton onClick={despues}>Más tarde</Boton><a className="boton b-oro grande" href={enlaceApk(n.app)} download><span>Descargar {n.app.nombre}</span></a></>}><p className="texto">Ya salió la versión {n.app.nombre}, la misma que en la computadora. Descárgala y ábrela para instalarla: tu partida se queda.</p></Hoja>}</div>;
}
