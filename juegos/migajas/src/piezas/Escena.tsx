// Una escena de la historia, moviéndose a 8 cuadros por segundo.
import { useEffect, useRef } from 'react';
import { gustos } from '../gustos.ts';
import { ALTO, ANCHO, ESCENAS, type NombreEscena } from '../pinta/escenas.ts';

export function Escena({ n, clase = '' }: { n: NombreEscena; clase?: string }) {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const g = r.current!.getContext('2d')!, d = g.createImageData(ANCHO, ALTO), e = new Uint32Array(d.data.buffer); let t = 0; const pinta = () => { e.set(ESCENAS[n](t++).d); g.putImageData(d, 0, 0); }; pinta(); const h = setInterval(() => { if (!document.hidden) pinta(); }, gustos().quieto ? 500 : 125); return () => clearInterval(h); }, [n]);
  return <canvas ref={r} className={`px escena ${clase}`} width={ANCHO} height={ALTO} aria-hidden="true" />;
}
