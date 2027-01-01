import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { T } from './textos';

const RECARGA = 'mdu_recarga';
/** Casi siempre que falta un archivo es porque se publicó otra versión: con volver a cargar se arregla. Una vez por minuto cuando mucho, para no quedarse dando vueltas. */
function recarga(): boolean {
  try {
    if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(RECARGA)) < 60000) return false;
    sessionStorage.setItem(RECARGA, String(Date.now()));
  } catch { return false; }
  location.reload();
  return true;
}
const conCalma = <C,>(baja: () => Promise<C>) => baja().catch(() => new Promise(r => setTimeout(r, 1200)).then(baja));

export const Cargando = ({ t = T.cargando }) => <main className="pantalla centro cargando"><p role="status">{t}</p></main>;
const NoAbrio = () => <main className="pantalla centro"><div className="columna centrado"><p role="alert">{T.noAbrio}</p><button type="button" className="boton amarillo" onClick={() => location.reload()}>{T.reintentar}</button></div></main>;

/**
 * Una pantalla que se baja hasta que hace falta: así el juego abre rápido. `trae()` la va bajando antes de enseñarla.
 * `mientras`: lo que se ve en lo que llega. `siNoLlega`: qué hacer si no se pudo, para lo que no es la pantalla completa.
 */
export function perezosa<P extends object>(baja: () => Promise<ComponentType<P>>, mientras: ReactNode = <Cargando />, siNoLlega?: (p: P) => void) {
  let lista: ComponentType<P> | null = null, pedida: Promise<ComponentType<P>> | null = null;
  const trae = () => (pedida ??= conCalma(baja).then(c => (lista = c), e => { pedida = null; throw e; }));
  function Perezosa(props: P) {
    const [C, setC] = useState(() => lista), [mal, setMal] = useState(false);
    useEffect(() => {
      if (C) return;
      let vivo = true;
      trae().then(c => { if (vivo) setC(() => c); }, () => { if (!vivo) return; if (siNoLlega) siNoLlega(props); else if (!recarga()) setMal(true); });
      return () => { vivo = false; };
    }, []);
    return C ? <C {...props} /> : mal ? <NoAbrio /> : mientras;
  }
  Perezosa.trae = () => void trae().catch(() => { /* se vuelve a pedir cuando haga falta */ });
  return Perezosa;
}
