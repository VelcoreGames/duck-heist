// Todos los menús, para PC y celular. Elige la pantalla según el estado del motor, mide la
// ventana y reparte lo que las pantallas necesitan (motor, acciones, tamaño y con qué se juega).
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { GameState } from '../game/constants';
import { initAudio, setMusic } from '../game/audio';
import type { GameEngine } from '../game/types';
import type { Acciones } from './acciones';
import { Ctx, type CtxMenus } from './contexto';
import { esOpaca, pantallaDe, type Pantalla } from './estado';
import type { Mando } from './mando';
import Guarida from './pantallas/Guarida';
import Plan from './pantallas/Plan';
import Guardado from './pantallas/Guardado';
import Diario from './pantallas/Diario';
import Confirmar from './pantallas/Confirmar';
import Mejoras from './pantallas/Mejoras';
import Armario from './pantallas/Armario';
import Banda from './pantallas/Banda';
import Coleccion from './pantallas/Coleccion';
import Carrera from './pantallas/Carrera';
import Ajustes from './pantallas/Ajustes';
import Como from './pantallas/Como';
import Pausa from './pantallas/Pausa';
import Llevo from './pantallas/Llevo';
import Mapa from './pantallas/Mapa';
import Cambio, { CambioActivo } from './pantallas/Cambio';
import Recompensa from './pantallas/Recompensa';
import Taller from './pantallas/Taller';
import Ticket from './pantallas/Ticket';
import { Ventana } from './piezas';
import { Signo } from './iconos';
import './menus.css';
import SeBusca from './pantallas/SeBusca';
import './pantallas.css';
import Amigos from './pantallas/Amigos';
import QuitarAmigo from './pantallas/QuitarAmigo';
import '../amigos/amigos.css';
import CaraACara from '../marcas/CaraACara';
import '../marcas/marcas.css';

const PANTALLAS: Record<Pantalla, ComponentType> = { guarida: Guarida, plan: Plan, guardado: Guardado, diario: Diario,
  mejoras: Mejoras, armario: Armario, banda: Banda, sebusca: SeBusca, amigos: Amigos, coleccion: Coleccion, carrera: Carrera, ajustes: Ajustes, como: Como,
  pausa: Pausa, llevo: Llevo, mapa: Mapa, arma: Cambio, activo: CambioActivo, taller: Taller, recompensa: Recompensa, ticket: Ticket };

export interface Medida { w: number; h: number }
export interface PropsMenus { e: GameEngine; a: Acciones; mando: Mando; movil?: boolean; medida?: Medida; /** Una pantalla que no sale del estado del motor: la sala de espera y la cuenta final de jugar con amigos. */ propia?: { id: string; va: ReactNode; /** La ventana que se abre sobre ella con `vista.encima`. */ encima?: ReactNode } | null }

/** El marco que señala lo elegido. Es uno solo y se desliza de un botón a otro. */
function Mira({ mando, quieto }: { mando: Mando; quieto: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0, x = 0, y = 0, w = 0, h = 0, antes: HTMLElement | null = null;
    const va = () => {
      id = requestAnimationFrame(va); const m = ref.current, padre = m?.parentElement, b = mando.teclas ? mando.foco.actual() : null; if (!m || !padre) return;
      if (!b) { m.style.opacity = '0'; antes = null; return; }
      const p = padre.getBoundingClientRect(), k = p.width / padre.offsetWidth || 1, r = b.getBoundingClientRect(), q = !antes || quieto ? 1 : .34, L = (r.left - p.left) / k, T = (r.top - p.top) / k, W = r.width / k, H = r.height / k;
      x += (L - x) * q; y += (T - y) * q; w += (W - w) * q; h += (H - h) * q; antes = b;
      m.style.cssText = `opacity:1;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    };
    va(); return () => cancelAnimationFrame(id);
  }, [mando, quieto]);
  return <div ref={ref} className="mn-mira" aria-hidden="true"><i /><i /><i /><i /></div>;
}

/** Amplio o compacto lo decide la ventana, no la dirección. `u` = cuántos píxeles mide un píxel de diseño. */
export function acomodo({ w, h }: Medida) {
  const amplio = h >= 600 && w >= 1000;
  const u = amplio ? Math.min(2, Math.max(.8, Math.min(w / 1280, h / 720))) : Math.min(2, Math.max(.5, Math.min(w / 844, h / 390)));
  return { amplio, u };
}
export const ventana = (): Medida => ({ w: document.documentElement.clientWidth || window.innerWidth, h: window.innerHeight });

export default function Menus({ e, a, mando, movil = false, medida, propia }: PropsMenus) {
  const raiz = useRef<HTMLDivElement>(null);
  const [vent, setVent] = useState<Medida>(ventana);
  const [, repintar] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (medida) return;
    const medir = () => setVent(v => { const n = ventana(); return n.w === v.w && n.h === v.h ? v : n; });
    medir(); window.addEventListener('resize', medir); window.visualViewport?.addEventListener('resize', medir);
    return () => { window.removeEventListener('resize', medir); window.visualViewport?.removeEventListener('resize', medir); };
  }, [medida]);

  const p = pantallaDe(e), confirmando = e.state === GameState.CONFIRM, reset = p === 'ajustes' && e.controlResetConfirm;
  const sobre = !a.vista.encima ? null : propia ? propia.encima : a.vista.encima.startsWith('quitar:') ? <QuitarAmigo u={a.vista.encima.slice(7)} /> : a.vista.encima.startsWith('cara:') ? <CaraACara u={a.vista.encima.slice(5)} /> : null;
  const clave = propia ? propia.id + (sobre ? ':encima' : '') : sobre ? `${p}:encima` : p && (confirmando ? 'confirmar' : reset ? 'reset' : p === 'recompensa' && e.endless.marketOpen ? 'mercado' : p === 'taller' && e.taller?.elige !== undefined ? 'taller:cambio' : p);
  mando.raiz = () => raiz.current;
  useLayoutEffect(() => { mando.abrir(clave); }, [clave, mando]);

  const tam = medida ?? vent, { amplio, u } = acomodo(tam);
  const entrada = movil ? 'dedos' : e.lastInput === 'gamepad' ? 'control' : 'teclado';
  const quieto = e.settings.reduceMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ctx = useMemo<CtxMenus>(() => ({ e, a, mando, movil, amplio, entrada, teclas: mando.teclas, quieto, ancho: tam.w / u, alto: tam.h / u, u }),
    [e, a, mando, movil, amplio, entrada, mando.teclas, quieto, tam.w, tam.h, u]);
  if (!p && !propia) return null;
  const Actual = p && !propia ? PANTALLAS[p] : null;

  // El botón se hunde en cuanto lo tocas y se queda hundido un instante: con el dedo, un toque rápido también se ve.
  const hunde = (t: EventTarget | null) => {
    const b = (t as Element | null)?.closest?.<HTMLElement>('button'); if (!b) return;
    const desde = performance.now(), suelta = () => { window.removeEventListener('pointerup', suelta); window.removeEventListener('pointercancel', suelta); window.setTimeout(() => b.classList.remove('es-pulsado'), Math.max(0, 130 - (performance.now() - desde))); };
    b.classList.add('es-pulsado'); window.addEventListener('pointerup', suelta); window.addEventListener('pointercancel', suelta);
  };
  const boton = (t: EventTarget | null) => (t as Element | null)?.closest?.<HTMLElement>('button,input') ?? null;
  return <Ctx.Provider value={ctx}>
    <div ref={raiz} className="mn" data-acomodo={amplio ? 'amplio' : 'compacto'} data-opaca={!propia && esOpaca(e) || undefined}
      data-teclas={mando.teclas || undefined} data-quieto={quieto || undefined} data-contraste={e.settings.highContrast || undefined} data-medida={medida ? '' : undefined}
      style={{ ['--u' as string]: u, ...(medida ? { width: tam.w, height: tam.h } : null) }}
      onContextMenu={ev => ev.preventDefault()}
      onPointerDown={ev => { hunde(ev.target); mando.modo(false); if (ev.pointerType === 'mouse') e.lastInput = 'keyboard'; initAudio(); if (e.state === GameState.MENU) setMusic('menu'); }}
      onPointerMove={ev => {
        // El ratón quieto no roba la selección cuando se abre una pantalla debajo de él.
        if (ev.pointerType !== 'mouse' || Math.abs(ev.movementX) + Math.abs(ev.movementY) < 1) return;
        mando.modo(false); if (e.lastInput !== 'keyboard') { e.lastInput = 'keyboard'; repintar(); }
        const b = boton(ev.target);
        if (b && b !== document.activeElement && !mando.escribiendo()) { b.focus({ preventScroll: true }); mando.suena(); }
      }}
      onClickCapture={ev => { if (mando.enGuardia()) { ev.stopPropagation(); ev.preventDefault(); } }}
      onFocus={() => mando.foco.guardar(mando.pantalla ?? '')}>
      <div className="mn-lienzo">
        <div key={propia?.id ?? p} inert={!!sobre || !propia && (confirmando || reset)}>{Actual ? <Actual /> : propia?.va}</div>
        {sobre}
        {confirmando && !propia && <Confirmar />}
        {reset && <Ventana titulo="¿Volver a los controles de siempre?" cancelar="Dejar los míos" aceptar="Volver a los de siempre" alCancelar={() => a.cancelarControlesDeSiempre()} alAceptar={() => a.controlesDeSiempre()}>
          <p>Se borran las teclas que cambiaste.</p></Ventana>}
        {mando.teclas && <Mira mando={mando} quieto={quieto} />}
        {a.aviso.texto && <p key={a.aviso.clave} className="mn-aviso" data-tono={a.aviso.tono} role="status"><Signo de={a.aviso.tono === 'no' ? 'no' : 'bien'} ancho={amplio ? 22 : 18} color="#1d1026" /><span>{a.aviso.texto}</span></p>}
      </div>
    </div>
  </Ctx.Provider>;
}
