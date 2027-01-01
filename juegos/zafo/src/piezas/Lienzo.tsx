import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { LADO, TOPE_DIBUJO, aTexto, aTrazos, curva } from '../rondasNuevas';
import { N } from '../textosNuevos';
import { Icono } from './Icono';

const Trazado = ({ trazos }: { trazos: number[][] }) => trazos.map((t, i) => <path key={i} d={curva(t)} />);

/** Un dibujo ya hecho. */
export function Hecho({ valor, de }: { valor: string | null; de?: string }) {
  const trazos = aTrazos(valor);
  return trazos.length
    ? <svg className="lienzo" viewBox={`0 0 ${LADO} ${LADO}`} role="img" aria-label={de ?? N.queEs}><Trazado trazos={trazos} /></svg>
    : <div className="lienzo vacio">{N.enBlanco}</div>;
}

/** La hoja en blanco: un trazo por cada vez que se apoya el dedo o el ratón. `cambia` recibe el dibujo como texto. */
export function Lienzo({ empieza, cambia, apagado }: { empieza: string; cambia: (v: string) => void; apagado: boolean }) {
  const [trazos, setTrazos] = useState(() => aTrazos(empieza));
  const hoja = useRef<SVGSVGElement>(null), va = useRef<{ id: number; t: number[] } | null>(null), [vivo, setVivo] = useState<number[] | null>(null);
  const largo = useRef(0);
  useEffect(() => { const v = aTexto(trazos); largo.current = v.length; cambia(v); }, [trazos]);

  const punto = (e: { clientX: number; clientY: number }): [number, number] => {
    const c = hoja.current!.getBoundingClientRect(), a = (v: number, desde: number, mide: number) => Math.min(LADO, Math.max(0, Math.round(((v - desde) / mide) * LADO)));
    return [a(e.clientX, c.left, c.width), a(e.clientY, c.top, c.height)];
  };
  const baja = (e: PointerEvent<SVGSVGElement>) => {
    if (apagado || va.current || !e.isPrimary || e.button > 0 || largo.current > TOPE_DIBUJO - 40) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    va.current = { id: e.pointerId, t: punto(e) }; setVivo(va.current.t);
  };
  const mueve = (e: PointerEvent<SVGSVGElement>) => {
    const v = va.current;
    if (!v || v.id !== e.pointerId) return;
    for (const x of e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]) {
      const [px, py] = punto(x), n = v.t.length;
      // De 3 en 3 puntos se ve igual y pesa mucho menos.
      if (Math.hypot(px - v.t[n - 2], py - v.t[n - 1]) >= 3 && largo.current + n * 4 < TOPE_DIBUJO - 12) v.t.push(px, py);
    }
    setVivo([...v.t]);
  };
  const sube = (e: PointerEvent<SVGSVGElement>) => {
    const v = va.current;
    if (!v || v.id !== e.pointerId) return;
    va.current = null; setVivo(null);
    setTrazos(l => [...l, v.t.length < 4 ? [...v.t, ...v.t] : v.t]);
  };
  const vacio = !trazos.length && !vivo;
  return (
    <div className="lienzo-todo">
      <div className="lienzo-hoja">
        <svg ref={hoja} className="lienzo se-dibuja" viewBox={`0 0 ${LADO} ${LADO}`} role="application" aria-label={N.tuDibujo} onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube}>
          <Trazado trazos={trazos} />{vivo && <path d={curva(vivo)} />}
        </svg>
        {vacio && <p className="lienzo-pista" aria-hidden="true">{N.tuDibujo}</p>}
      </div>
      <div className="lienzo-botones">
        <button type="button" className="chico con-icono" data-suena="paso" disabled={apagado || !trazos.length} onClick={() => setTrazos(l => l.slice(0, -1))}><Icono de="atras" tam={17} />{N.deshacer}</button>
        <button type="button" className="chico con-icono" data-suena="cierra" disabled={apagado || !trazos.length} onClick={() => setTrazos([])}><Icono de="basura" tam={17} />{N.borrar}</button>
      </div>
    </div>
  );
}
