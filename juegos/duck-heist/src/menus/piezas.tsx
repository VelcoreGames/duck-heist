// Las piezas con las que están hechas todas las pantallas del menú.
import { useRef, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from 'react';
import { playDeny } from '../game/audio';
import { numero } from './nombres';
import { useMenus } from './contexto';
import { Lienzo, Moneda } from './dibujos';
import { Riel, type Seccion } from './Riel';
import { Signo, type NombreIcono } from './iconos';

/** Lo que contesta un botón que no se puede usar: se sacude, suena a "no" y dice por qué. */
export function sacude(el: Element) {
  playDeny(); el.classList.remove('es-no'); void (el as HTMLElement).offsetWidth; el.classList.add('es-no'); window.setTimeout(() => el.classList.remove('es-no'), 360);
}

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'id' | 'type' | 'disabled'> & {
  /** Para recordar en qué botón estabas al volver a la pantalla. */
  id: string;
  tipo?: 'primario' | 'oro' | 'secundario' | 'peligro' | 'limpio';
  /** Donde empieza la selección al abrir la pantalla. */
  principal?: boolean;
  /** Se ve apagado, pero la selección puede pasar por él. Si lo tocan, se sacude y dice `porque`. */
  apagado?: boolean;
  porque?: string;
  icono?: NombreIcono;
};
export function Boton({ id, tipo = 'secundario', principal, apagado, porque, icono, className = '', onClick, children, ...resto }: Props) {
  const { a, amplio } = useMenus();
  return <button type="button" {...resto} data-id={id} data-principal={principal ? '' : undefined} aria-disabled={apagado || undefined}
    className={`${tipo === 'limpio' ? '' : `mn-boton es-${tipo}`} ${className}`}
    onClick={ev => { if (!apagado) { onClick?.(ev); return; } sacude(ev.currentTarget); if (porque) a.avisar(porque, 2600, 'no'); }}>
    {icono && <Signo de={icono} ancho={amplio ? 24 : 18} color={tipo === 'primario' || tipo === 'oro' ? '#1d1026' : '#fff3d8'} />}{children}</button>;
}

/** Dibujo de la tecla o el botón del control. Con dedos no sale nada. */
export function Tecla({ t, control }: { t?: string; control?: string }) {
  const { entrada } = useMenus();
  const que = entrada === 'teclado' ? t : entrada === 'control' ? control : undefined;
  return que ? <kbd className={`mn-tecla${entrada === 'control' ? ' es-control' : ''}`} aria-hidden="true">{que}</kbd> : null;
}

/** Al cambiar la cantidad, el contador salta para que se note. */
export function Monedas({ n, className = '' }: { n: number; className?: string }) {
  const { amplio } = useMenus();
  return <span className={`mn-monedas ${className}`} role="img" aria-label={`Tienes ${numero(n)} ${n === 1 ? 'moneda' : 'monedas'}`}><Moneda ancho={amplio ? 30 : 24} /><b key={n}>{numero(n)}</b></span>;
}

/** La llave del banco, la misma que cae en la partida. */
export const Llave = ({ ancho }: { ancho: number }) => <Lienzo w={16} ancho={ancho} clave="llave" className="mn-llave" pinta={c => {
  const r = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  r(0, 3, 9, 9, '#3a1d1a'); r(8, 5, 8, 5, '#3a1d1a'); r(10, 9, 6, 4, '#3a1d1a');
  r(1, 4, 7, 7, '#ffc23a'); r(3, 6, 3, 3, '#3a1d1a'); r(8, 6, 7, 3, '#ffc23a'); r(11, 9, 1, 3, '#ffc23a'); r(13, 9, 2, 3, '#ffc23a'); r(1, 4, 7, 1, '#ffe08a');
}} />;

export function Volver({ texto = 'Volver', id = 'volver', conTexto = false }: { texto?: string; id?: string; conTexto?: boolean }) {
  const { mando, amplio } = useMenus();
  return <button type="button" data-id={id} className={`mn-volver${conTexto ? ' es-ancho' : ''}`} aria-label={texto} onClick={() => mando.volver()}><Signo de="atras" ancho={amplio ? 24 : 20} color="#fff3d8" />{conTexto && <span>{texto}</span>}<Tecla t="Esc" control="B" /></button>;
}

interface PropsCabeza { titulo: ReactNode; nota?: ReactNode; monedas?: number; volver?: string | null; lado?: ReactNode; conTexto?: boolean }
/** El bloque de color con Volver, el título y las monedas. */
export function Cabeza({ titulo, nota, monedas, volver, lado, conTexto }: PropsCabeza) {
  return <header className="mn-cabeza">
    {volver !== null && <Volver texto={volver} conTexto={conTexto} />}
    <div className="mn-titulo"><h1>{titulo}</h1>{nota && <p>{nota}</p>}</div>
    {lado}
    {monedas !== undefined && <Monedas n={monedas} />}
  </header>;
}

/** Una pantalla completa: la barra de secciones, el panel donde eliges y el escenario donde se ve. */
export function Pantalla({ clase, acento, riel, escenario, children, ...cabeza }: PropsCabeza & { clase: string; acento: string; riel?: Seccion; escenario: ReactNode; children: ReactNode }) {
  return <div className={`mn-capa mn-pantalla mn-${clase}`} data-capa data-riel={riel || undefined} tabIndex={-1} style={{ ['--acento' as string]: acento }}>
    {riel && <Riel activa={riel} />}
    <div className="mn-panel"><Cabeza {...cabeza} /><div className="mn-cuerpo">{children}</div></div>
    {escenario}
  </div>;
}

export function Pestanas<T extends string>({ lista, activa, alCambiar, nombre }: { lista: { id: T; nombre: string; cuenta?: string; icono?: NombreIcono }[]; activa: T; alCambiar(id: T): void; nombre: string }) {
  const { entrada, amplio } = useMenus();
  return <div className="mn-pestanas" role="tablist" aria-label={nombre}>
    {entrada !== 'dedos' && <Tecla t="Q" control="LB" />}
    {lista.map(p => <button key={p.id} type="button" role="tab" data-id={'pestana-' + p.id} aria-selected={p.id === activa} className="mn-pestana" onClick={() => alCambiar(p.id)}>
      {p.icono && amplio && <Signo de={p.icono} ancho={20} color={p.id === activa ? '#1d1026' : '#cbb8cf'} />}{p.nombre}{p.cuenta && <small>{p.cuenta}</small>}</button>)}
    {entrada !== 'dedos' && <Tecla t="E" control="RB" />}
  </div>;
}

/** Cuadritos de nivel: 2 de 3. */
export const Nivel = ({ n, de }: { n: number; de: number }) => <span className="mn-nivel" role="img" aria-label={`Nivel ${n} de ${de}`}>{Array.from({ length: de }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>;
/** Barra de cuadros para las armas. */
export const Barra = ({ n, de, texto }: { n: number; de: number; texto: string }) => <span className="mn-barra" role="img" aria-label={texto}>{Array.from({ length: de }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>;
export const Avance = ({ parte }: { parte: number }) => <span className="mn-avance" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(1, parte)) * 100}%` }} /></span>;

export function Interruptor({ id, nombre, on, alCambiar, principal, si = 'Sí', no = 'No' }: { id: string; nombre: string; on: boolean; alCambiar(): void; principal?: boolean; si?: string; no?: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={nombre} data-id={id} data-principal={principal ? '' : undefined} className="mn-interruptor" onClick={alCambiar}>
    <i /><span>{on ? si : no}</span>
  </button>;
}

/** Un nivel que se sube y se baja: con los botones, o arrastrando la barra. */
export function Pasos({ id, nombre, n, de, texto, alCambiar, alFijar }: { id: string; nombre: string; n: number; de: number; texto: string; alCambiar(dir: 1 | -1): void; alFijar(n: number): void }) {
  const barra = useRef<HTMLSpanElement>(null), ultimo = useRef(n);
  const lleva = (ev: PointerEvent) => { const c = barra.current!.getBoundingClientRect(), v = Math.max(0, Math.min(de, Math.round((ev.clientX - c.left) / c.width * de))); if (v !== ultimo.current) { ultimo.current = v; alFijar(v); } };
  return <span className="mn-pasos">
    <button type="button" className="mn-paso" data-id={id + '-menos'} aria-label={`Bajar ${nombre.toLowerCase()}`} aria-disabled={n <= 0 || undefined} onClick={ev => n > 0 ? alCambiar(-1) : sacude(ev.currentTarget)}><i /></button>
    <span ref={barra} className="mn-riel-nivel" data-nivel={id} role="img" aria-label={texto} onPointerDown={ev => { ev.currentTarget.setPointerCapture(ev.pointerId); ultimo.current = n; lleva(ev); }} onPointerMove={ev => { if (ev.currentTarget.hasPointerCapture(ev.pointerId)) lleva(ev); }}>
      <i style={{ width: `${n / de * 100}%` }} /><b style={{ left: `${n / de * 100}%` }} /></span>
    <output>{texto}</output>
    <button type="button" className="mn-paso es-mas" data-id={id + '-mas'} aria-label={`Subir ${nombre.toLowerCase()}`} aria-disabled={n >= de || undefined} onClick={ev => n < de ? alCambiar(1) : sacude(ev.currentTarget)}><i /></button>
  </span>;
}

export const Dato = ({ nombre, children, className = '' }: { nombre: ReactNode; children: ReactNode; className?: string }) => <div className={`mn-dato ${className}`}><dt>{nombre}</dt><dd>{children}</dd></div>;

/** Ventana chica encima de la pantalla en la que estabas. La selección empieza en cancelar, salvo que aceptar no quite nada y sea lo que conviene. */
export function Ventana({ titulo, children, cancelar, aceptar, borra = true, primeroAceptar = false, alCancelar, alAceptar }: { titulo: string; children: ReactNode; borra?: boolean; primeroAceptar?: boolean; cancelar: string; aceptar: string; alCancelar(): void; alAceptar(): void }) {
  return <div className="mn-velo mn-encima" data-capa tabIndex={-1}>
    <section className="mn-ventana" data-borra={borra || undefined} role="alertdialog" aria-modal="true" aria-labelledby="mn-ventana-titulo">
      <h2 id="mn-ventana-titulo">{titulo}</h2>
      <div className="mn-ventana-texto">{children}</div>
      <footer>
        <Boton id="cancelar" principal={!primeroAceptar} onClick={alCancelar}>{cancelar}<Tecla t="Esc" control="B" /></Boton>
        <Boton id="aceptar" tipo={borra ? 'peligro' : 'oro'} principal={primeroAceptar} onClick={alAceptar}>{aceptar}</Boton>
      </footer>
    </section>
  </div>;
}
