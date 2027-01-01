import './cloud/acceso.css';
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { touchState } from './game/touchInput';
import type { PadAction } from './game/gamepad';
import type { GameEngine } from './game/types';
import { Icono } from './menus/dibujos';
import { botones } from './partida/encima';
import type { Toca } from './partida/Hud';
import { yaInstalada } from './movil/instalar';
import { Nivel } from './taller/Nivel';

// Controles en pantalla de Duck Heist Móvil:
//  · izquierda: palanca para moverse; descansa abajo a la izquierda y aparece donde pongas el pulgar.
//  · derecha: botón grande de disparo. Mantener = dispara al enemigo más cercano;
//    arrastrar desde el botón = apuntas tú.
//  · alrededor: esquivar, cambiar de arma y tu objeto activo, que se llenan mientras se recuperan.
//  · un quinto botón, con la acción escrita, que solo aparece cuando hay algo que tomar, abrir o comprar.
//  · la pausa y el mapa se tocan arriba a la derecha (los pone Hud.tsx).
const ALCANCE = 52, ALCANCE_TIRO = 46, SOSTENER = 420, LADO = 112;
const vibra = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* opcional */ } };

function Palanca({ u }: { u: number }) {
  const [dedo, setDedo] = useState<{ id: number; ox: number; oy: number; kx: number; ky: number } | null>(null), ref = useRef(dedo);
  const mueve = (x: number, y: number) => {
    const m = Math.hypot(x, y), muerto = .12, k = m < muerto ? 0 : Math.min(1, (m - muerto) / (1 - muerto)) / (m || 1);
    touchState.move.x = x * k; touchState.move.y = y * k;
  };
  const suelta = (ev: RPointerEvent) => { if (ref.current?.id !== ev.pointerId) return; ref.current = null; setDedo(null); mueve(0, 0); };
  useEffect(() => () => { touchState.move.x = touchState.move.y = 0; }, []);
  // El dedo se mide en pixeles de la ventana y la palanca se dibuja en medidas de diseño, dentro de su zona.
  const zona = useRef<HTMLDivElement>(null), base = zona.current?.getBoundingClientRect(), mide = LADO / 2;
  return <div ref={zona} className="pt-zona"
    onPointerDown={ev => {
      if (ref.current) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const d = { id: ev.pointerId, ox: ev.clientX, oy: ev.clientY, kx: 0, ky: 0 }; ref.current = d; setDedo(d); mueve(0, 0);
    }}
    onPointerMove={ev => {
      const d = ref.current; if (!d || d.id !== ev.pointerId) return;
      let dx = ev.clientX - d.ox, dy = ev.clientY - d.oy, ox = d.ox, oy = d.oy; const m = Math.hypot(dx, dy);
      // Si el pulgar se pasa del borde, la palanca lo sigue: no hay que regresar al centro.
      if (m > ALCANCE) { const pasa = m - ALCANCE; ox += dx / m * pasa; oy += dy / m * pasa; dx = ev.clientX - ox; dy = ev.clientY - oy; }
      const n = { id: d.id, ox, oy, kx: dx, ky: dy }; ref.current = n; setDedo(n); mueve(dx / ALCANCE, dy / ALCANCE);
    }}
    onPointerUp={suelta} onPointerCancel={suelta}>
    <span className="pt-palanca" data-pieza="palanca" aria-hidden="true" style={dedo && base
      ? { left: (dedo.ox - base.left) / u - mide, top: (dedo.oy - base.top) / u - mide, width: LADO, height: LADO }
      : { left: 'calc(42px + var(--il))', bottom: 'calc(30px + var(--ib))', width: LADO, height: LADO }}>
      <i style={dedo ? { transform: `translate(${dedo.kx / u}px,${dedo.ky / u}px)` } : undefined} /></span>
  </div>;
}

function Tiro({ carga, ahogada }: { carga: string; ahogada: boolean }) {
  const [dedo, setDedo] = useState<{ id: number; cx: number; cy: number; kx: number; ky: number } | null>(null), ref = useRef(dedo);
  const deja = () => { touchState.fire.down = false; touchState.fire.x = touchState.fire.y = 0; };
  const suelta = (ev: RPointerEvent) => { if (ref.current?.id !== ev.pointerId) return; ref.current = null; setDedo(null); deja(); };
  useEffect(() => deja, []);
  return <button type="button" className="pt-tiro" data-pieza="disparar" data-tapa aria-label="Disparar" data-abajo={dedo ? '' : undefined} data-ahogada={ahogada || undefined}
    onPointerDown={ev => {
      ev.preventDefault(); ev.stopPropagation(); if (ref.current) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const r = ev.currentTarget.getBoundingClientRect(), d = { id: ev.pointerId, cx: r.left + r.width / 2, cy: r.top + r.height / 2, kx: 0, ky: 0 };
      ref.current = d; setDedo(d); touchState.fire.down = true; touchState.fire.x = touchState.fire.y = 0; vibra(8);
    }}
    onPointerMove={ev => {
      const d = ref.current; if (!d || d.id !== ev.pointerId) return;
      const dx = ev.clientX - d.cx, dy = ev.clientY - d.cy, k = Math.min(1, ALCANCE_TIRO / Math.max(1, Math.hypot(dx, dy))), n = { ...d, kx: dx * k, ky: dy * k };
      ref.current = n; setDedo(n); touchState.fire.x = n.kx / ALCANCE_TIRO; touchState.fire.y = n.ky / ALCANCE_TIRO;
    }}
    onPointerUp={suelta} onPointerCancel={suelta} onContextMenu={ev => ev.preventDefault()}>
    {dedo && Math.hypot(dedo.kx, dedo.ky) > 14 && <u style={{ transform: `rotate(${Math.atan2(dedo.ky, dedo.kx)}rad)` }} />}
    <span className="pt-cara" style={dedo ? { translate: `${dedo.kx * .4}px ${dedo.ky * .4}px` } : undefined}>
      {/* Solo las armas que se calientan o se cargan llenan el botón: las demás parpadearían en cada disparo. */}
      {carga !== 'recarga' && <i data-vivo="arma" />}
      <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="8.5" /><path d="M16 2v7M16 23v7M2 16h7M23 16h7" /></svg></span>
  </button>;
}

/** Tocar = la acción. Con `sostener`, la acción sale al soltar y mantener apretado hace la otra. */
function BotonDedo({ accion, sostener, clase, pieza, texto, children, ...datos }: { accion: PadAction; sostener?: PadAction; clase: string; pieza: string; texto: string; children: ReactNode; [k: `data-${string}`]: unknown }) {
  const [abajo, setAbajo] = useState(false), reloj = useRef<number | null>(null), hecha = useRef(false), tocado = useRef(false);
  const para = () => { if (reloj.current !== null) { window.clearTimeout(reloj.current); reloj.current = null; } };
  useEffect(() => () => { para(); touchState.pressed.delete(accion); }, [accion]);
  const suelta = (vale: boolean) => { para(); if (vale && sostener && tocado.current && !hecha.current) touchState.queue.push(accion); tocado.current = false; touchState.pressed.delete(accion); setAbajo(false); };
  return <button type="button" className={clase} data-pieza={pieza} data-tapa aria-label={texto} data-abajo={abajo ? '' : undefined} {...datos}
    onPointerDown={ev => {
      ev.stopPropagation(); ev.preventDefault(); ev.currentTarget.setPointerCapture?.(ev.pointerId); setAbajo(true); hecha.current = false; tocado.current = true;
      if (sostener) reloj.current = window.setTimeout(() => { hecha.current = true; touchState.queue.push(sostener); vibra(24); }, SOSTENER);
      else { touchState.pressed.add(accion); touchState.queue.push(accion); }
      vibra(accion === 'dash' ? 14 : 8);
    }}
    onPointerUp={() => suelta(true)} onPointerCancel={() => suelta(false)} onContextMenu={ev => ev.preventDefault()}>{children}</button>;
}

export function Dedos({ e, u, toca, arma, nivel, otra, carga, ahogada, activo, accion, recicla }: {
  e: GameEngine; u: number; toca: Toca; arma: string | null; /** Su nivel de taller; 0 no lo enseña. */ nivel: number; otra: boolean; carga: string; ahogada: boolean; activo: { id: string; listo: boolean } | null; accion: string | null; recicla: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null), pedida = useRef(false), lista = e.player.dashCooldown <= 0;
  // Las flechas que avisan de enemigos fuera de la vista no se dibujan debajo de los botones.
  useLayoutEffect(() => { botones.zonas = [...(caja.current?.parentElement ?? document.body).querySelectorAll<HTMLElement>('[data-tapa]')].map(b => { const r = b.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }); });
  useEffect(() => () => { botones.zonas = []; }, []);
  // Pantalla completa con el primer toque de la partida, donde el navegador lo permite.
  const primero = () => { if (pedida.current) return; pedida.current = true; if (!document.fullscreenElement && document.fullscreenEnabled && !yaInstalada) toca('pantalla'); };
  return <div ref={caja} className="pt-dedos" onPointerDownCapture={primero}>
    <Palanca u={u} />
    <Tiro carga={carga} ahogada={ahogada} />
    <BotonDedo accion="dash" clase="pt-esquivar" pieza="esquivar" texto="Esquivar" data-espera={lista ? undefined : ''}><span className="pt-cara"><i data-vivo="esquive" /><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 10h11M2 16h14M4 22h11M18 7l9 9-9 9" /></svg></span></BotonDedo>
    {arma && <BotonDedo accion="nextWeapon" clase="pt-cambia" pieza="arma" texto="Cambiar de arma" data-sola={otra ? undefined : ''}><span className="pt-cara"><Icono id={arma} ancho={44} /></span>{nivel > 0 && <Nivel n={nivel} />}</BotonDedo>}
    {activo && <BotonDedo accion="active" clase="pt-cuac" pieza="objeto" texto="Usar tu objeto" data-espera={activo.listo ? undefined : ''}><span className="pt-cara">{!activo.listo && <i data-vivo="activo" />}<Icono id={activo.id} ancho={40} /></span></BotonDedo>}
    {accion && <BotonDedo accion="interact" sostener={recicla ? 'recycle' : undefined} clase="pt-usar" pieza="usar" texto={accion} data-larga={accion.length > 16 ? '' : undefined} data-recicla={recicla ? '' : undefined}><i /><b>{accion}</b></BotonDedo>}
  </div>;
}

/** Aviso para girar el celular. Tapa todo mientras esté de pie. */
export default function Girar({ onFullscreen }: { onFullscreen: () => void }) {
  const [parado, setParado] = useState(() => window.innerHeight > window.innerWidth);
  useEffect(() => {
    const mide = () => setParado(window.innerHeight > window.innerWidth * 1.05);
    window.addEventListener('resize', mide); window.addEventListener('orientationchange', mide);
    return () => { window.removeEventListener('resize', mide); window.removeEventListener('orientationchange', mide); };
  }, []);
  return parado ? <div className="vg-tc-rotate" role="dialog" aria-label="Gira tu celular">
    <div className="vg-tc-rotate-phone" aria-hidden="true" />
    <b>Gira tu celular</b>
    <span>Duck Heist se juega en horizontal.</span>
    {document.fullscreenEnabled && !yaInstalada && <button type="button" onClick={onFullscreen}>Pantalla completa</button>}
  </div> : null;
}
