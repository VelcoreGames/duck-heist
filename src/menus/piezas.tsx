// Las piezas con las que están hechas todas las pantallas del menú.
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { playDeny } from '../game/audio';
import { numero } from './nombres';
import { useMenus } from './contexto';
import { Lienzo, Moneda } from './dibujos';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'id' | 'type' | 'disabled'> & {
  /** Para recordar en qué botón estabas al volver a la pantalla. */
  id: string;
  tipo?: 'primario' | 'secundario' | 'peligro' | 'limpio';
  /** Donde empieza la selección al abrir la pantalla. */
  principal?: boolean;
  /** Se ve apagado y suena a "no", pero la selección puede pasar por él. */
  apagado?: boolean;
};
export function Boton({ id, tipo = 'secundario', principal, apagado, className = '', onClick, children, ...resto }: Props) {
  return <button type="button" {...resto} data-id={id} data-principal={principal ? '' : undefined} aria-disabled={apagado || undefined}
    className={`${tipo === 'limpio' ? '' : `mn-boton es-${tipo}`} ${className}`}
    onClick={ev => { if (apagado) playDeny(); else onClick?.(ev); }}>{children}</button>;
}

/** Dibujo de la tecla o el botón del control. Con dedos no sale nada. */
export function Tecla({ t, control }: { t?: string; control?: string }) {
  const { entrada } = useMenus();
  const que = entrada === 'teclado' ? t : entrada === 'control' ? control : undefined;
  return que ? <kbd className={`mn-tecla${entrada === 'control' ? ' es-control' : ''}`} aria-hidden="true">{que}</kbd> : null;
}

export function Monedas({ n, className = '' }: { n: number; className?: string }) {
  const { amplio } = useMenus();
  return <span className={`mn-monedas ${className}`} role="img" aria-label={`Tienes ${numero(n)} ${n === 1 ? 'moneda' : 'monedas'}`}><Moneda ancho={amplio ? 28 : 24} /><b>{numero(n)}</b></span>;
}

/** La llave del banco, la misma que cae en la partida. */
export const Llave = ({ ancho }: { ancho: number }) => <Lienzo w={16} ancho={ancho} clave="llave" className="mn-llave" pinta={c => {
  const r = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  r(0, 3, 9, 9, '#3a1d1a'); r(8, 5, 8, 5, '#3a1d1a'); r(10, 9, 6, 4, '#3a1d1a');
  r(1, 4, 7, 7, '#ffc23a'); r(3, 6, 3, 3, '#3a1d1a'); r(8, 6, 7, 3, '#ffc23a'); r(11, 9, 1, 3, '#ffc23a'); r(13, 9, 2, 3, '#ffc23a'); r(1, 4, 7, 1, '#ffe08a');
}} />;

export function Volver({ texto = 'Volver', id = 'volver' }: { texto?: string; id?: string }) {
  const { mando } = useMenus();
  return <Boton id={id} className="mn-volver" onClick={() => mando.volver()}>{texto}<Tecla t="Esc" control="B" /></Boton>;
}

/** Título a la izquierda; monedas y Volver siempre arriba a la derecha. */
export function Cabeza({ titulo, nota, monedas, volver, medio, lado, id }: { titulo: ReactNode; nota?: ReactNode; monedas?: number; volver?: string | null; medio?: ReactNode; lado?: ReactNode; id?: string }) {
  return <header className="mn-cabeza">
    <h1 id={id}>{titulo}</h1>
    {nota && <p>{nota}</p>}
    {medio}
    <span className="mn-hueco" />
    {lado}
    {monedas !== undefined && <Monedas n={monedas} />}
    {volver !== null && <Volver texto={volver} />}
  </header>;
}

export function Pestanas<T extends string>({ lista, activa, alCambiar, nombre }: { lista: { id: T; nombre: string }[]; activa: T; alCambiar(id: T): void; nombre: string }) {
  return <div className="mn-pestanas" role="tablist" aria-label={nombre}>
    {lista.map(p => <button key={p.id} type="button" role="tab" data-id={'pestana-' + p.id} aria-selected={p.id === activa} className="mn-boton mn-pestana" onClick={() => alCambiar(p.id)}>{p.nombre}</button>)}
  </div>;
}

/** Cuadritos de nivel: 2 de 3. */
export const Nivel = ({ n, de }: { n: number; de: number }) => <span className="mn-nivel" role="img" aria-label={`Nivel ${n} de ${de}`}>{Array.from({ length: de }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>;
/** Barra de cuadros para armas y volúmenes. */
export const Barra = ({ n, de, texto }: { n: number; de: number; texto: string }) => <span className="mn-barra" role="img" aria-label={texto}>{Array.from({ length: de }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>;
export const Avance = ({ parte }: { parte: number }) => <span className="mn-avance" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(1, parte)) * 100}%` }} /></span>;

export function Interruptor({ id, nombre, on, alCambiar, principal }: { id: string; nombre: string; on: boolean; alCambiar(): void; principal?: boolean }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={nombre} data-id={id} data-principal={principal ? '' : undefined} className="mn-interruptor" onClick={alCambiar}>
    <span>{on ? 'Encendido' : 'Apagado'}</span><i />
  </button>;
}

export function Pasos({ id, nombre, n, de, texto, alCambiar, principal }: { id: string; nombre: string; n: number; de: number; texto: string; alCambiar(dir: 1 | -1): void; principal?: boolean }) {
  return <span className="mn-pasos">
    <button type="button" className="mn-paso" data-id={id + '-menos'} aria-label={`Bajar ${nombre.toLowerCase()}`} aria-disabled={n <= 0 || undefined} onClick={() => n > 0 ? alCambiar(-1) : playDeny()}><i /></button>
    <Barra n={n} de={de} texto={texto} />
    <button type="button" className="mn-paso es-mas" data-id={id + '-mas'} data-principal={principal ? '' : undefined} aria-label={`Subir ${nombre.toLowerCase()}`} aria-disabled={n >= de || undefined} onClick={() => n < de ? alCambiar(1) : playDeny()}><i /></button>
  </span>;
}

export const Dato = ({ nombre, children, className = '' }: { nombre: ReactNode; children: ReactNode; className?: string }) => <div className={`mn-dato ${className}`}><dt>{nombre}</dt><dd>{children}</dd></div>;

/** Ventana chica encima de la pantalla en la que estabas. La selección empieza en cancelar. */
export function Ventana({ titulo, children, cancelar, aceptar, borra = true, alCancelar, alAceptar }: { titulo: string; children: ReactNode; borra?: boolean; cancelar: string; aceptar: string; alCancelar(): void; alAceptar(): void }) {
  return <div className="mn-velo mn-encima" data-capa tabIndex={-1}>
    <section className="mn-ventana" role="alertdialog" aria-modal="true" aria-labelledby="mn-ventana-titulo">
      <h2 id="mn-ventana-titulo">{titulo}</h2>
      <div className="mn-ventana-texto">{children}</div>
      <footer>
        <Boton id="cancelar" principal onClick={alCancelar}>{cancelar}<Tecla t="Esc" control="B" /></Boton>
        <Boton id="aceptar" tipo={borra ? 'peligro' : 'secundario'} onClick={alAceptar}>{aceptar}</Boton>
      </footer>
    </section>
  </div>;
}
