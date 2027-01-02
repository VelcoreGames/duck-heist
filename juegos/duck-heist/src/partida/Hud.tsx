// La pantalla de juego: lo mínimo mientras peleas, mapa y migajas con la sala limpia y todo con Tab.
// React la escribe solo cuando algo cambia; lo que se mueve en cada cuadro (recarga, vida del jefe,
// reloj, tarjeta pegada a su objeto) lo escribe `cuadro` directo, sin pasar por React.
import { Letrero } from '../amigos/Piezas';
import { aspectoDe } from '../banda/banda';
import { CABEN } from '../banda/habilidades';
import '../menus/menus.css';
import './hud.css';
import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ACTIVE_ITEMS, ITEMS } from '../game/data';
import { DIR_VECTORS, RoomType } from '../game/constants';
import { visibleRoomKeys } from '../game/floorMap';
import { donde } from '../tren/tren';
import { enCalma } from '../game/movimiento';
import { FOODS } from '../game/itemRules';
import { specialRoomLocked } from '../game/keyAccess';
import { drawHeart } from '../game/sprites';
import { Calor, Muneco, Ollita, Rosquita, Trozo } from '../rosca/Piezas';
import { HIERVE, quedaRebanada, REBANADAS } from '../rosca/rosca';
import { pintaTrozos } from '../atraco/pintaFuga';
import { pintaBurbujas, pintaEstacionChica, pintaTrenecito } from '../tren/pinta/salida';
import { pintaSuceso } from '../tren/pinta/viaje';
import type { GameEngine } from '../game/types';
import { acomodo } from '../menus/Menus';
import { Arte, Icono, Lienzo, Moneda, Pollito } from '../menus/dibujos';
import { pantallaDe } from '../menus/estado';
import { cuenta, frase, nombre, numero, tecla } from '../menus/nombres';
import { Llave } from '../menus/piezas';
import { COLOR_MEDALLA, MEDALLA } from '../menus/textos';
import { Dedos } from '../TouchControls';
import { aPantalla, type Camara } from './camara';
import { Nivel } from '../taller/Nivel';
import { Combina, Lazo } from '../objetos/Piezas';
import { Medallita } from '../retos/Piezas';
import { Signo } from '../menus/iconos';
import { crearRastro, cuentaAtras, jalado, jugando, leer, llenado, recargaActivo, recargaEsquive, sigue, urge, VENDEDOR, type Cerca, type Foto } from './lectura';

/** Lo que se llama una vez por cuadro dibujado, después de mover la cámara. */
export type Reloj = Set<() => void>;
export type Toca = (que: 'pause' | 'map' | 'opcion' | 'pantalla', n?: number) => void;
interface Props { e: GameEngine; cam: Camara; reloj: Reloj; movil: boolean; toca: Toca; medida?: { w: number; h: number }; /** Tus amigos, cuando juegas con ellos. */ equipo?: ReactNode }

const Corazon = memo(function Corazon({ v, ancho }: { v: number; ancho: number }) { return <Lienzo w={13} h={13} ancho={ancho} clave={'c' + v} pinta={c => { c.translate(1, 0); drawHeart(c, 0, 0, v > 0, v === .5); }} />; });
const Migaja = ({ ancho }: { ancho: number }) => <Icono id="crumb_bag" ancho={ancho} />;
const Escudo = ({ ancho }: { ancho: number }) => <Lienzo w={12} h={13} ancho={ancho} clave="escudo" pinta={c => {
  const r = (x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  r(0, 1, 12, 7, '#3a1d1a'); r(1, 8, 10, 2, '#3a1d1a'); r(2, 10, 8, 1, '#3a1d1a'); r(4, 11, 4, 1, '#3a1d1a'); r(1, 2, 10, 6, '#3f8fd0'); r(2, 8, 8, 1, '#3f8fd0'); r(4, 9, 4, 1, '#3f8fd0'); r(1, 2, 5, 5, '#8fd0f4');
}} />;
const Escalera = ({ ancho }: { ancho: number }) => <Lienzo w={12} ancho={ancho} clave="escalera" pinta={c => { c.fillStyle = '#3a1d1a'; for (let i = 0; i < 4; i++) c.fillRect(i * 3, 1 + i * 3, 12 - i * 3, 2); }} />;

/** El pan en cinco trozos: uno menos por cada golpe. */
const Trozos = memo(function Trozos({ n, ancho }: { n: number; ancho: number }) { return <Lienzo w={49} h={7} ancho={ancho} clave={'pan' + n} pinta={c => pintaTrozos(c, n)} />; });
/** Las burbujas de la Masa Madre: se revienta una por cada golpe. */
const Burbujas = memo(function Burbujas({ n, ancho }: { n: number; ancho: number }) { return <Lienzo w={49} h={7} ancho={ancho} clave={'masa' + n} pinta={c => pintaBurbujas(c, n)} />; });
/** El tiempo que queda, en vía: el trenecito va de la izquierda a la estación. */
const Viaje = ({ amplio }: { amplio: boolean }) => <span className="pt-viaje" data-vivo="tiempo" aria-hidden="true"><i><Lienzo w={23} h={11} ancho={amplio ? 46 : 35} clave="trenecito" pinta={pintaTrenecito} /></i><Lienzo w={15} h={13} ancho={amplio ? 30 : 23} clave="estacion" pinta={pintaEstacionChica} /></span>;

/** Cuatro barrotes: ahí tienen preso a alguien. */
const Rejas = ({ ancho }: { ancho: number }) => <Lienzo w={11} ancho={ancho} clave="rejas" pinta={c => { c.fillStyle = '#ffc23a'; c.fillRect(0, 0, 11, 2); c.fillRect(0, 9, 11, 2); for (let i = 0; i < 4; i++) c.fillRect(i * 3, 0, 2, 11); }} />;
const Ojo = ({ ancho }: { ancho: number }) => <Lienzo w={9} ancho={ancho} clave="jefe" pinta={c => { c.fillStyle = '#fff3d8'; c.fillRect(3, 0, 3, 5); c.fillRect(3, 6, 3, 3); }} />;

/** Mapa chico: solo las salas que ya conoces, con un dibujo en las que importan. */
function Mapita({ e, w, h }: { e: GameEngine; w: number; h: number }) {
  const ks = [...visibleRoomKeys(e)], rs = ks.map(k => ({ k, r: e.map.rooms.get(k)! })).filter(q => q.r);
  const x0 = Math.min(...rs.map(q => q.r.gx)), y0 = Math.min(...rs.map(q => q.r.gy)), cols = Math.max(...rs.map(q => q.r.gx)) - x0 + 1, filas = Math.max(...rs.map(q => q.r.gy)) - y0 + 1;
  const ch = Math.floor(Math.min(28, (h - 16) / filas, (w - 16) / cols / 1.4)), cw = Math.floor(ch * 1.4), g = ch < 20 ? 1 : 2;
  return <div className="pt-mini" style={{ width: cols * cw + 16, height: filas * ch + 16 }}>
    {rs.flatMap(({ k, r }) => r.doors.map(d => { const v = DIR_VECTORS[d]; return ks.includes(`${r.gx + v.x},${r.gy + v.y}`) ? <s key={k + d} style={{ left: 8 + (r.gx - x0 + .5 + Math.min(0, v.x) * .5) * cw - 2, top: 8 + (r.gy - y0 + .5 + Math.min(0, v.y) * .5) * ch - 2, width: Math.abs(v.x) * cw / 2 + 4, height: Math.abs(v.y) * ch / 2 + 4 }} /> : null; }))}
    {rs.map(({ k, r }) => <i key={k} data-aqui={k === e.currentKey || undefined} data-ya={r.visited || undefined} data-jefe={r.type === RoomType.BOSS || undefined} style={{ left: 8 + (r.gx - x0) * cw + g, top: 8 + (r.gy - y0) * ch + g, width: cw - g * 2, height: ch - g * 2 }}>
      {k === e.currentKey ? <Pollito aspecto={aspectoDe(e)} ancho={ch} /> : e.contents.get(k)?.stairs?.unlocked ? <Escalera ancho={ch * .5} /> : r.type === RoomType.BOSS ? <Ojo ancho={ch * .72} /> : r.preso && !e.contents.get(k)?.jaula?.abierta ? <Rejas ancho={ch * .6} /> : specialRoomLocked(r) ? <Llave ancho={ch * .6} /> : r.type === RoomType.SHOP ? <Migaja ancho={ch * .8} /> : quedaRebanada(e, k) ? <Trozo ancho={ch * .62} /> : null}</i>)}
  </div>;
}

const CORRE = [0, -.1, .1, -.2, .2, -.3, .3, -.4, .4, -.55, .55, -.7, .7, -.85, .85, -1, 1];
type Lado = 'arriba' | 'abajo' | 'izq' | 'der';
type Caja = { x: number; y: number; w: number; h: number };
const pisa = (a: Caja, b: Caja, m = 0) => Math.max(0, Math.min(a.x + a.w, b.x + b.w + m) - Math.max(a.x, b.x - m)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h + m) - Math.max(a.y, b.y - m));

/** Busca el lado del objeto donde la tarjeta no tapa al pollito ni a nada de la pantalla. */
function acomoda(w: number, h: number, q: { x: number; y: number }, pollo: { x: number; y: number }, r: number, ocupado: Caja[], ventana: Caja, antes: Lado | null) {
  const dx = pollo.x - q.x, dy = pollo.y - q.y, lados: Lado[] = Math.abs(dx) > Math.abs(dy) * 1.2 ? [dx > 0 ? 'izq' : 'der', 'arriba', 'abajo', dx > 0 ? 'der' : 'izq'] : [dy > 0 ? 'arriba' : 'abajo', dx > 0 ? 'izq' : 'der', dx > 0 ? 'der' : 'izq', dy > 0 ? 'abajo' : 'arriba'];
  const dePollo = { x: pollo.x - r, y: pollo.y - r, w: r * 2, h: r * 2 }, deCosa = { x: q.x - r * .8, y: q.y - r * .8, w: r * 1.6, h: r * 1.6 };
  let mejor = { x: 0, y: 0, lado: lados[0], costo: Infinity };
  // En cada lado se prueba centrada y luego recorrida, siempre con la punta frente a la cosa.
  lados.forEach((lado, i) => CORRE.forEach(corre => {
    const aLoLargo = lado === 'arriba' || lado === 'abajo'; const bx = lado === 'izq' ? q.x - r - 18 - w : lado === 'der' ? q.x + r + 18 : q.x - w / 2, by = lado === 'arriba' ? q.y - r - 18 - h : lado === 'abajo' ? q.y + r + 18 : q.y - h / 2;
    const x = Math.max(ventana.x, Math.min(ventana.x + ventana.w - w, bx + (aLoLargo ? corre * w : 0))), y = Math.max(ventana.y, Math.min(ventana.y + ventana.h - h, by + (aLoLargo ? 0 : corre * h))), yo = { x, y, w, h };
    const costo = ocupado.reduce((s, o) => s + pisa(yo, o, 6) * 3, 0) + pisa(yo, dePollo) * 8 + pisa(yo, deCosa) + i * 160 + Math.abs(corre) * 200 - (lado === antes ? 900 : 0);
    if (costo < mejor.costo) mejor = { x, y, lado, costo };
  }));
  return mejor;
}

export default function Hud({ e, cam, reloj, movil, medida, toca, equipo }: Props) {
  const raiz = useRef<HTMLDivElement>(null), rastro = useRef(crearRastro(e));
  const [foto, setFoto] = useState<Foto | null>(() => jugando(e) ? leer(e, rastro.current) : null);
  const partes = useRef<{ fijas: { el: HTMLElement; c: Caja }[]; anclas: { el: HTMLElement; x: number; y: number; w: number; h: number; arriba: boolean }[]; tarjeta: { el: HTMLElement; w: number; h: number } | null; lado: Lado | null; clave: string; de: Map<string, HTMLElement[]>; escrito: WeakMap<HTMLElement, string>; u: number }>({ fijas: [], anclas: [], tarjeta: null, lado: null, clave: '', de: new Map(), escrito: new WeakMap(), u: 1 });
  const { amplio, u } = acomodo({ w: cam.ancho || 1280, h: cam.alto || 720 }), entrada = movil ? 'dedos' : e.lastInput === 'gamepad' ? 'control' : 'teclado';
  const quieto = enCalma(e.settings);
  const seVe = jugando(e) && !pantallaDe(e);

  /** Escribe lo que cambia en cada cuadro. No toca React ni mide nada que no esté ya medido. */
  const pega = () => {
    const q = partes.current; if (!jugando(e) || !raiz.current) return; const pon = (que: string, f: (el: HTMLElement) => void, v: string) => { for (const el of q.de.get(que) ?? []) if (q.escrito.get(el) !== v) { q.escrito.set(el, v); f(el); } };
    const parte = (que: string, n: number) => { const v = n.toFixed(3); pon(que, el => el.style.setProperty('--p', v), v); };
    parte('arma', llenado(e)); parte('activo', recargaActivo(e)); parte('esquive', recargaEsquive(e)); parte('reinicia', e.restartHold / 48); parte('presion', Math.min(1, e.endless.pressure / 100));
    parte('jala', jalado(e));
    if (q.de.has('segundos')) { const t = cuentaAtras(e); parte('tiempo', t.parte); pon('segundos', el => { el.textContent = String(t.s); }, String(t.s)); }
    for (const b of e.contents.get(e.currentKey)?.enemies ?? []) if (b.isBoss) parte('jefe' + b.id, Math.max(0, b.hp / b.maxHp));
    const mide = (x: number, y: number) => { const p = aPantalla(cam, x, y); return { x: p.x / q.u, y: p.y / q.u }; }, pollo = mide(e.player.x + 7, e.player.y + 8), r = 17 * cam.z / q.u;
    const mueve = (el: HTMLElement, x: number, y: number) => { const v = `translate(${Math.round(x)}px,${Math.round(y)}px)`; if (el.style.transform !== v) el.style.transform = v; };
    let carta: Caja | null = null; const W = cam.ancho / q.u, H = cam.alto / q.u;
    const sueltas = q.anclas.map(a => { const p = mide(a.x, a.y); return { a, c: { x: Math.max(6, Math.min(W - 6 - a.w, p.x - a.w / 2)), y: a.arriba ? p.y - a.h : p.y, w: a.w, h: a.h } }; });
    if (q.tarjeta && foto?.cerca) {
      const t = q.tarjeta, m = acomoda(t.w, t.h, mide(foto.cerca.x, foto.cerca.y), pollo, r, [...q.fijas.map(f => f.c), ...sueltas.map(s => s.c)], { x: 12, y: 12, w: W - 24, h: H - 24 }, q.lado), o = mide(foto.cerca.x, foto.cerca.y);
      carta = { x: m.x, y: m.y, w: t.w, h: t.h }; mueve(t.el, m.x, m.y);
      const punta = m.lado === 'izq' || m.lado === 'der' ? Math.max(18, Math.min(t.h - 18, o.y - m.y)) : Math.max(18, Math.min(t.w - 18, o.x - m.x)), v = `${m.lado}${Math.round(punta)}`;
      q.lado = m.lado; if (q.escrito.get(t.el) !== v) { q.escrito.set(t.el, v); t.el.dataset.lado = m.lado; t.el.style.setProperty('--punta', `${Math.round(punta)}px`); }
    }
    // Un precio o un letrero nunca se encima con otra cosa: si no cabe, no sale.
    for (const { a, c } of sueltas) { mueve(a.el, c.x, c.y); const v = c.y < 4 || c.y + c.h > H - 4 || carta && pisa(c, carta) || q.fijas.some(f => pisa(c, f.c)) ? 'hidden' : ''; if (a.el.style.visibility !== v) a.el.style.visibility = v; }
    // Si el pollito pasa por debajo de una pieza, la pieza se aclara.
    for (const f of q.fijas) { if (f.el.dataset.pieza === 'objetos') continue; const d = pollo.x > f.c.x - r && pollo.x < f.c.x + f.c.w + r && pollo.y > f.c.y - r && pollo.y < f.c.y + f.c.h + r; if (f.el.hasAttribute('data-debajo') !== d) f.el.toggleAttribute('data-debajo', d); }
  };
  const mideTodo = () => {
    const el = raiz.current, q = partes.current; if (!el) return;
    const base = el.getBoundingClientRect(), caja = (x: HTMLElement): Caja => { const b = x.getBoundingClientRect(); return { x: (b.left - base.left) / u, y: (b.top - base.top) / u, w: b.width / u, h: b.height / u }; };
    q.u = u; q.de = new Map(); for (const x of el.querySelectorAll<HTMLElement>('[data-vivo]')) { const l = q.de.get(x.dataset.vivo!) ?? []; l.push(x); q.de.set(x.dataset.vivo!, l); }
    q.fijas = [...el.querySelectorAll<HTMLElement>('[data-pieza]:not([data-wx]):not([data-pieza=tarjeta])')].map(x => ({ el: x, c: caja(x) })).filter(f => f.c.w > 0);
    q.anclas = [...el.querySelectorAll<HTMLElement>('[data-wx]')].map(x => ({ el: x, x: Number(x.dataset.wx), y: Number(x.dataset.wy), w: x.offsetWidth, h: x.offsetHeight, arriba: x.dataset.arriba !== undefined }));
    const t = el.querySelector<HTMLElement>('[data-pieza=tarjeta]'), clave = foto?.cerca ? `${foto.cerca.clase}${foto.cerca.id}${Math.round(foto.cerca.x)}` : ''; if (clave !== q.clave) { q.clave = clave; q.lado = null; }
    q.tarjeta = t && { el: t, w: t.offsetWidth, h: t.offsetHeight };
    pega();
  };
  const vivo = useRef({ pega, foto }); vivo.current = { pega, foto };
  useLayoutEffect(mideTodo);
  useEffect(() => {
    let n = 0, prisa = '', clave = JSON.stringify(vivo.current.foto);
    const cuadro = () => {
      sigue(rastro.current, e);
      const p = `${urge(e)}|${pantallaDe(e)}|${e.lastInput}|${cam.ancho}x${cam.alto}`, ya = p !== prisa;
      if (jugando(e) && (ya || ++n % 6 === 0)) { prisa = p; const f = leer(e, rastro.current), k = p + JSON.stringify(f); if (k !== clave) { clave = k; setFoto(f); } }
      vivo.current.pega();
    };
    reloj.add(cuadro); document.fonts?.ready.then(() => setFoto(f => f && { ...f }));
    return () => { reloj.delete(cuadro); };
  }, [e, cam, reloj]);

  if (!seVe || !foto) return null;
  const p = e.player, f = foto, C = amplio ? 34 : 24, b = e.bindings, control = entrada === 'control';
  const Tecla = ({ t, c }: { t: string; c: string }) => entrada === 'dedos' ? null : <kbd data-control={control || undefined}>{control ? c : t}</kbd>;
  const mano = f.armas.find(a => a.enMano), otra = f.armas.find(a => !a.enMano);
  const pistas = { map: <><Tecla t={tecla(b.map)} c="View" /> {movil ? 'Toca el mapa para verlo completo.' : 'Mira el mapa completo.'}</>, wheel: movil ? 'Toca el botón de tu arma para cambiarla.' : <><Tecla t="Rueda" c="RB" /> Cambia de arma.</>, taller: movil ? 'Ya te alcanza para mejorar tu arma: acércate a la mesa del taller.' : <>Ya te alcanza para mejorar tu arma. Ve a la mesa del taller y usa <Tecla t={tecla(b.interact)} c="A" /></>, dash: movil ? 'Toca la flecha para esquivar.' : <><Tecla t={tecla(b.dash)} c="B" /> Esquiva. Mientras esquivas no te pegan.</> };
  return <div ref={raiz} className="mn pt" data-acomodo={amplio ? 'amplio' : 'compacto'} data-quieto={quieto || undefined} data-contraste={e.settings.highContrast || undefined} data-medida={medida ? '' : undefined}
    style={{ ['--u' as string]: u, ...(medida ? { width: medida.w, height: medida.h } : null) }}><div className="mn-lienzo">
    {movil && <Dedos e={e} u={u} toca={toca} arma={mano?.id ?? null} nivel={f.sirenas !== null && mano ? mano.nivel : 0} otra={!!otra} carga={f.carga} ahogada={f.ahogada} activo={f.activo} accion={f.cerca?.accion ?? null} recicla={!!f.cerca?.recicla} />}

    <div className="pt-izq">
      <div className="pt-vida" data-pieza="vida" role="img" aria-label={`Vida: ${f.vida} de ${f.maxima}${f.escudo ? `. Escudo: ${f.escudo}` : ''}`} data-poca={f.poca || undefined}>
        {Array.from({ length: f.maxima }, (_, i) => <Corazon key={i} ancho={C} v={f.vida >= i + 1 ? 1 : f.vida > i ? .5 : 0} />)}
        {f.escudo > 0 && <span className="pt-escudo"><Escudo ancho={C * .88} />{f.escudo > 1 && <b>{f.escudo}</b>}</span>}
        {f.tupper && <span className="pt-tupper" role="img" aria-label={`Para llevar: ${f.tupper.length ? f.tupper.map(id => nombre(FOODS[id].name)).join(', ') : 'nada'}. Caben ${CABEN}`}>
          {Array.from({ length: CABEN }, (_, i) => <i key={i} data-llena={f.tupper![i] ? '' : undefined}>{f.tupper![i] && <Icono id={f.tupper![i]} ancho={amplio ? 28 : 20} />}</i>)}</span>}
        {f.fuga && <span className="pt-pan" role="img" aria-label={f.fuga.masa ? `Masa Madre: ${f.fuga.trozos} de 5 burbujas` : `Pan Dorado: ${f.fuga.trozos} de 5 trozos`}>{f.fuga.masa ? <Burbujas n={f.fuga.trozos} ancho={amplio ? 147 : 98} /> : <Trozos n={f.fuga.trozos} ancho={amplio ? 147 : 98} />}</span>}
        {f.sirenas !== null && <span className="pt-sirenas" role="img" aria-label={`Alerta: ${cuenta(f.sirenas, 'sirena', 'sirenas')} de 5`} data-cambia={f.cambioAlerta ? '' : undefined}>
          {[0, 1, 2, 3, 4].map(i => <Arte key={i} de={i < f.sirenas! ? 'sirena' : 'sirena-apagada'} ancho={amplio ? 25 : 20} alto={amplio ? 20 : 16} />)}</span>}</div>
      {f.modo && ('ronda' in f.modo
        ? <div className="pt-modo" data-pieza="modo" data-jefes={f.modo.furia !== undefined || undefined}><b>{f.modo.furia === undefined ? 'Ronda' : 'Pelea'} {f.modo.ronda}</b><span className="pt-llena" data-vivo="presion" role="img" aria-label={f.modo.furia === undefined ? 'Presión' : 'Lo que falta para que se enfurezca'}><i /></span>{f.modo.furia ? <em key={f.modo.furia}>Furia {f.modo.furia}</em> : null}</div>
        : <div className="pt-modo" data-pieza="modo"><b>{numero(f.modo.puntos)} puntos</b>{f.modo.medalla !== 'NONE' && <em style={{ background: COLOR_MEDALLA[f.modo.medalla] }}>{MEDALLA[f.modo.medalla]}</em>}{f.modo.sigo && <small className="mq-sigo">{f.modo.sigo.puntos === undefined ? 'Vas en primero' : <><i>{f.modo.sigo.u}</i><span>lleva {numero(f.modo.sigo.puntos)}</span></>}</small>}</div>)}
      {f.logro && !f.objetos && <Logro l={f.logro} amplio={amplio} />}
      {f.reto && !(f.logro && !amplio) && !f.objetos && <Reto r={f.reto} amplio={amplio} />}
      {!f.objetos && equipo}
      {!f.objetos && <Letrero />}
      {f.objetos && <Llevas ids={f.objetos} piso={e.map.floorIndex} activo={p.activeItem} ancho={cam.ancho / u} alto={cam.alto / u - (Math.ceil((f.maxima + (f.escudo ? 2 : 0) + (f.tupper ? 3 : 0) + (f.sirenas === null ? 0 : 4)) / (amplio ? 10 : 8)) * (C + 3) + (f.modo ? 42 : 0))} amplio={amplio} />}
    </div>

    <div className="pt-centro">
      {f.jefes.map(j => <div key={j.id} className="pt-barra" data-pieza={'jefe ' + j.id}><span data-vivo={'jefe' + j.id}><u /><i />{Array.from({ length: j.fases - 1 }, (_, i) => <s key={i} style={{ left: `${(i + 1) / j.fases * 100}%` }} />)}<b>{j.nombre}</b></span>
        {j.piezas.length > 0 && <small role="img" aria-label={`Le quedan ${j.piezas.filter(Boolean).length} piezas`}>{j.piezas.map((v, i) => <i key={i} data-entera={v || undefined} />)}</small>}</div>)}
      {f.reloj && <div className="pt-reloj" data-pieza="reloj" data-prisa={f.reloj.prisa || undefined}><b>{f.reloj.texto}</b>{f.reloj.corre && <>{f.reloj.tren ? <Viaje amplio={amplio} /> : <span className="pt-llena" data-vivo="tiempo"><i /></span>}<em data-vivo="segundos" /></>}</div>}
      {f.fuga && !(movil && f.cerca) && <div className="pt-letrero es-fuga" data-pieza="faltan" data-vivo={f.fuga.masa ? 'jala' : undefined}>{f.fuga.faltan}{f.fuga.masa && <i />}</div>}
      {f.suceso && <Suceso key={f.suceso.que} s={f.suceso} amplio={amplio} movil={movil} />}
      {f.letrero && <div className="pt-letrero" data-pieza="letrero">{f.letrero}</div>}
      {f.muneco && <Salio m={f.muneco} amplio={amplio} movil={movil} />}
      {f.cambioAlerta && <div key={f.cambioAlerta.nivel + (f.cambioAlerta.sube ? 's' : 'b')} className="pt-cambio" data-pieza="alerta" data-baja={f.cambioAlerta.sube ? undefined : ''} role="status">
        <Arte de={f.cambioAlerta.nivel ? 'sirena' : 'sirena-apagada'} ancho={amplio ? 40 : 30} alto={amplio ? 32 : 24} /><div><b>{f.cambioAlerta.nombre}</b><span>{f.cambioAlerta.cambia}</span>{f.cambioAlerta.explica && <span>{f.cambioAlerta.explica}</span>}</div></div>}
    </div>

    <div className="pt-calma">
      {movil && <button type="button" className="pt-pausa" data-pieza="pausa" data-tapa aria-label="Pausa" onPointerDown={ev => { ev.stopPropagation(); toca('pause'); }}><i /><i /></button>}
      {/* En la fuga el mapa es una tira de cinco salas: solo se mira, no se toca. */}
      {f.mapa && (movil && !f.fuga ? <button type="button" className="pt-mapa" data-pieza="mapa" data-tapa aria-label="Ver el mapa" onPointerDown={ev => { ev.stopPropagation(); toca('map'); }}><Mapita e={e} w={amplio ? 230 : 170} h={amplio ? 170 : 118} /></button>
        : <div className="pt-mapa" data-pieza="mapa"><Mapita e={e} w={amplio ? 230 : f.fuga ? 126 : 170} h={amplio ? 170 : 118} /></div>)}
      {/* En el celular, con la rosca la cuenta es ancha: mientras sale arriba un anuncio o el nombre de una sala especial, se guarda. */}
      {(f.migajas !== null || f.monedas !== null || f.llaves || f.rosca) && !(movil && f.rosca && (f.muneco || f.cambioAlerta || f.letrero)) ? <div className="pt-cuentas" data-pieza="cuentas">
        {f.migajas !== null && <span aria-label={cuenta(f.migajas, 'migaja', 'migajas')}><Migaja ancho={amplio ? 30 : 23} />{numero(f.migajas)}</span>}
        {!!f.llaves && <span aria-label={cuenta(f.llaves, 'llave', 'llaves')}><Llave ancho={amplio ? 26 : 20} />{f.llaves}</span>}
        {f.monedas !== null && <span aria-label={cuenta(f.monedas, 'moneda', 'monedas')}><Moneda ancho={amplio ? 28 : 21} />{numero(f.monedas)}</span>}
        {f.rosca && <span aria-label={`Rosca: ${f.rosca.van} de ${REBANADAS} rebanadas`}><Rosquita ancho={amplio ? 34 : 26} />{f.rosca.van} de {REBANADAS}</span>}
        {f.rosca && f.rosca.olla !== null && <span className="pt-olla" data-ya={f.rosca.olla < 0 || undefined} aria-label={f.rosca.olla < 0 ? 'Ya abriste la olla de aquí' : `Olla de tamales: ${f.rosca.olla} de ${HIERVE} peleas`}><Ollita ancho={amplio ? 32 : 25} />{f.rosca.olla >= 0 && <Calor n={f.rosca.olla} />}</span>}</div> : null}
    </div>

    {!movil && <div className="pt-armas" data-pieza="armas">
      {mano && <span className="pt-arma" data-vivo="arma" data-carga={f.carga} data-ahogada={f.ahogada || undefined}><Icono id={mano.id} ancho={amplio ? 76 : 56} /><i />{f.sirenas !== null && <Nivel n={mano.nivel} />}</span>}
      {otra && <span className="pt-arma es-otra"><Icono id={otra.id} ancho={amplio ? 46 : 36} />{f.sirenas !== null && <Nivel n={otra.nivel} />}</span>}</div>}
    {!movil && f.activo && <div className="pt-objeto" data-pieza="objeto" data-vivo="activo" data-listo={f.activo.listo || undefined}><i /><Tecla t={tecla(b.active)} c="Y" /><Icono id={f.activo.id} ancho={amplio ? 64 : 48} /></div>}

    {f.etiquetas.map((t, i) => <span key={`${i}${t.texto}`} className="pt-precio" data-pieza="precio" data-wx={t.x} data-wy={t.y} data-caro={t.caro || undefined}>{t.combina && <Lazo ancho={amplio ? 25 : 20} />}{t.texto}{t.migajas && <Migaja ancho={amplio ? 20 : 17} />}</span>)}
    {f.vendedor && <span className="pt-dice" data-pieza="vendedor" data-wx={VENDEDOR.x} data-wy={VENDEDOR.y} data-arriba>{f.vendedor}</span>}
    {f.cerca && !f.objetos && <Tarjeta c={f.cerca} movil={movil} amplio={amplio} toca={toca} usar={<Tecla t={tecla(b.interact)} c="A" />} recicla={<Tecla t={tecla(b.recycle)} c="X" />} numeros={[<Tecla key={0} t={tecla(b.weapon1)} c="LB" />, <Tecla key={1} t={tecla(b.weapon2)} c="RB" />]} />}

    <div className="pt-abajo">
      {f.reinicia && <div className="pt-aviso es-reinicia" data-pieza="reinicia"><Tecla t={tecla('r')} c="R" /> Mantén para empezar otra vez <span className="pt-llena" data-vivo="reinicia"><i /></span></div>}
      {f.aviso && <div className="pt-aviso" data-pieza="aviso" role="status">{f.aviso}</div>}
      {f.pista && !f.reinicia && <div className="pt-pista" data-pieza="pista">{pistas[f.pista as keyof typeof pistas]}</div>}
      {f.ayuda && !f.objetos && !f.pista && !f.reinicia && !f.aviso && <div className="pt-pista es-ayuda" data-pieza="ayuda">{control
        ? <><span><kbd data-control>RT</kbd> Disparar</span><span><kbd data-control>B</kbd> Esquivar</span><span><kbd data-control>A</kbd> Usar</span><span><kbd data-control>View</kbd> Mapa</span></>
        : <><span><kbd>{[b.moveUp, b.moveLeft, b.moveDown, b.moveRight].map(tecla).join(' ')}</kbd> Moverte</span><span><kbd>Clic</kbd> Disparar</span><span><kbd>{tecla(b.dash)}</kbd> Esquivar</span><span><kbd>{tecla(b.interact)}</kbd> Usar</span><span><kbd>F</kbd> Pantalla completa</span></>}</div>}
    </div>
  </div></div>;
}

/** Un logro recién cumplido, con la ropa que ganaste o las monedas que te esperan al terminar. */
function Logro({ l, amplio }: { l: NonNullable<Foto['logro']>; amplio: boolean }) {
  return <div className="pt-reto es-logro" data-pieza="logro" role="status">{l.ropa ? <Pollito aspecto={l.ropa} ancho={amplio ? 62 : 44} /> : <Signo de="carrera" ancho={amplio ? 38 : 26} color="#2b1d2e" />}
    <p><span>¡Logro!{l.mas > 0 && ` Y ${l.mas} más`}</span><b>{l.nombre}</b><span>{l.premio}</span></p></div>;
}

/** El reto del piso: con la sala limpia se lee completo; al cumplirlo dice lo que pagó. */
function Reto({ r, amplio }: { r: NonNullable<Foto['reto']>; amplio: boolean }) {
  return <div className="pt-reto" data-pieza="reto" data-va={r.estado} role="status"><Medallita ancho={amplio ? 30 : 22} estado={r.estado} />
    <p>{r.estado === 'va' ? <><span>{r.dice}</span>{r.cuenta && <b>{r.cuenta}</b>}</> : r.estado === 'ya' ? <><span>Reto cumplido</span><b>+{r.paga}</b></> : <span>Reto perdido</span>}</p></div>;
}

const SUCESO = { tunel: ['Túnel', 'Casi no se va a ver'], curva: ['Curva', 'Te carga hacia'], frenon: ['Frenón', 'Los muebles se resbalan'], puente: ['Puente bajo', 'Esquiva o busca una chimenea'] } as const;
/** Lo que está por pasar en el vagón: un dibujo, la palabra y qué te hace. En el celular también vibra, cortito. */
function Suceso({ s, amplio, movil }: { s: NonNullable<Foto['suceso']>; amplio: boolean; movil: boolean }) {
  useEffect(() => { if (movil) try { navigator.vibrate?.(35); } catch { /* opcional */ } }, [movil]);
  const [palabra, dice] = SUCESO[s.que];
  return <div className="pt-suceso" data-pieza="suceso" data-ya={s.ya || undefined} role="status"><Lienzo w={20} h={16} ancho={amplio ? 60 : 45} clave={s.que + s.lado} pinta={c => pintaSuceso(c, s.que, s.lado)} />
    <div><b>{palabra}</b><span>{dice}{s.que === 'curva' ? s.lado > 0 ? ' abajo' : ' arriba' : ''}</span></div></div>;
}

/** Salió el muñequito: a quién y qué le toca. En el celular vibra, cortito. */
function Salio({ m, amplio, movil }: { m: NonNullable<Foto['muneco']>; amplio: boolean; movil: boolean }) {
  useEffect(() => { if (movil) try { navigator.vibrate?.([30, 50, 30]); } catch { /* opcional */ } }, [movil]);
  return <div className="pt-cambio" data-pieza="muneco" role="status"><Muneco ancho={amplio ? 44 : 32} />
    <div><b>{m.tuyo ? '¡Te salió el muñequito!' : `A ${m.de} le salió el muñequito`}</b><span>{m.tuyo ? `Te tocan los tamales: hay una olla por ${m.tren ? 'tramo' : 'piso'}. Con la corona, los guardias tiran más seguido.` : 'Le tocan los tamales para todos. Los guardias tiran más seguido.'}</span></div></div>;
}

/** Lo que tienes a la mano: qué es, qué hace, cuánto cuesta y con qué se toma. */
function Tarjeta({ c, movil, amplio, toca, usar, recicla, numeros }: { c: Cerca; movil: boolean; amplio: boolean; toca: Toca; usar: ReactNode; recicla: ReactNode; numeros: ReactNode[] }) {
  const Cuesta = c.precio && <em data-caro={c.precio.falta > 0 || undefined}>{numero(c.precio.n)}{c.precio.de === 'migajas' ? <Migaja ancho={amplio ? 24 : 19} /> : <Llave ancho={amplio ? 22 : 17} />}</em>;
  return <div className="pt-carta" data-pieza="tarjeta">
    <h3>{c.nombre}{c.nuevo && <small>Nuevo</small>}</h3>
    {c.nivel !== undefined && <Nivel n={c.nivel} dicho />}
    {c.texto && <p>{c.texto}</p>}
    {c.combina && <Combina l={c.combina} ya={c.armada} ancho={amplio ? 30 : 25} corto={!amplio && !!c.deja} clase="pt-combina" />}
    {c.deja && <p className="pt-deja"><b>Dejas {c.deja.nombre}.</b>{(amplio || !c.combina) && ` ${c.deja.dice}`}</p>}
    {c.sostener && <span className="pt-llena pt-jala" data-vivo="jala"><i /></span>}
    {c.nota && <p className="pt-nota" data-falta={c.precio?.falta ? '' : undefined}>{c.nota}</p>}
    {c.opciones && <div className="pt-opciones">{c.opciones.map((o, i) => <button key={i} type="button" data-elegida={c.elegida === i || undefined} aria-pressed={c.elegida === i} tabIndex={-1} onPointerDown={ev => { ev.stopPropagation(); toca('opcion', i); }}>{numeros[i]}<span>{o}</span>{c.elegida === i && c.accion && usar}</button>)}</div>}
    {!c.opciones && (c.accion && !movil || c.precio) ? <footer>{c.accion && !movil && <>{usar}<b>{c.sostener ? `Mantén para ${c.accion.toLowerCase()}` : c.accion}</b></>}{Cuesta}</footer> : null}
    {c.recicla !== undefined && <p className="pt-recicla">{movil ? `Mantén el botón para cambiarla por ${cuenta(c.recicla, 'migaja', 'migajas')}.` : <>{recicla}<span>Cambiar por {cuenta(c.recicla, 'migaja', 'migajas')}</span></>}</p>}
  </div>;
}

/** Con Tab: todo lo que llevas y qué hace. Si no cabe, salen los últimos que tomaste. */
function Llevas({ ids, piso, activo, ancho, alto, amplio }: { ids: string[]; piso: number; activo: string | null; ancho: number; alto: number; amplio: boolean }) {
  const col = amplio ? 296 : 232, fila = amplio ? 74 : 62, libre = ancho - (amplio ? 300 : 250), cols = Math.max(1, Math.floor((libre - 24) / col)), filas = Math.max(1, Math.floor((alto - (amplio ? 290 : 230)) / fila)), cuantos = cols * filas, l = ids.filter(id => ITEMS[id]), ver = l.slice(-cuantos).reverse(), sobran = l.length - ver.length, a = activo ? ACTIVE_ITEMS[activo] : null;
  return <div className="pt-todo" data-pieza="objetos">
    <h3>{donde(piso).dice}: {nombre(donde(piso).nombre).toLowerCase().replace('pan dorado', 'Pan Dorado')}</h3>
    {a && <p><b>{nombre(a.name)}.</b> {frase(a.description)}</p>}
    {ver.length ? <ul style={{ gridTemplateColumns: `repeat(${Math.min(cols, ver.length)},${col - 16}px)` }}>{ver.map((id, i) => <li key={i} style={{ height: fila - 6 }}><Icono id={id} ancho={amplio ? 46 : 34} /><span><b>{nombre(ITEMS[id].name)}</b>{frase(ITEMS[id].description)}</span></li>)}</ul> : <p>Todavía no llevas objetos.</p>}
    {sobran > 0 && <p>Y {cuenta(sobran, 'más', 'más')}. Están todos en la pausa.</p>}
  </div>;
}
