// Lo que se ve encima del atraco cuando juegas con amigos: cómo va cada quien, dónde anda, y lo que hay que hacer juntos.
import { useEffect, useReducer, type ReactNode, type RefObject } from 'react';
import { GameState } from '../game/constants';
import { Icono, Pollito } from '../menus/dibujos';
import { acomodo, ventana } from '../menus/Menus';
import { aPantalla, seVe, type Camara } from '../partida/camara';
import { donde } from '../tren/tren';
import type { Estado, PartidaJuntos, Persona } from './partida';
import { COLORES } from './pinta';

const junta = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
const VA: Record<string, string> = { puerta: 'pasar a la otra sala', escalera: 'bajar al otro piso', pan: 'tomar el Pan Dorado', calle: 'salir a la calle' }, EN_TREN: Record<string, string> = { puerta: 'pasar al otro vagón', escalera: 'pasar al otro tramo', pan: 'tomar la Masa Madre', calle: 'soltar el vagón' };
const EN_SUCURSAL: Record<string, string> = { ...VA, pan: 'llevarse los ahorros', calle: 'llevarse los ahorros' };
/** Lo que va a hacer quien se quiere ir. */
const iraA = (s: Estado, q: NonNullable<Estado['sale']>) => q.techo ? 'subir al techo' : (donde(s.piso).tren ? EN_TREN : donde(s.piso).lugar === 'sucursal' ? EN_SUCURSAL : VA)[q.que];

/** Tus amigos, debajo de tu vida. */
export function Equipo({ s, amplio }: { s: Estado; amplio: boolean }) {
  const l = s.gente.filter(g => !g.yo); if (!l.length) return null;
  return <div className="jt-equipo" data-pieza="equipo">{l.map(g => <div key={g.lugar} data-caido={g.presente && g.aqui && g.vida <= 0 || undefined} data-fuera={!g.presente || !g.aqui || undefined} style={{ ['--color' as string]: g.color }}>
    <span className="jt-cara"><Pollito aspecto={g.aspecto} ancho={amplio ? 40 : 28} cara={g.vida <= 0 ? 'dizzy' : 'open'} /></span><b>{g.nombre}</b>
    {!g.presente ? <em>Sin señal</em> : !g.aqui ? <em>Entrando</em> : g.vida <= 0 ? <em>Cayó</em> : <span className="jt-vida" role="img" aria-label={`Vida: ${g.vida} de ${g.vidaMax}`}>{Array.from({ length: g.vidaMax }, (_, i) => <i key={i} data-llena={i < g.vida || undefined} />)}</span>}
    {g.pan && <Icono id={donde(s.piso).tren ? 'la_masa_madre' : donde(s.piso).lugar === 'sucursal' ? 'los_ahorros' : 'el_pan_dorado'} ancho={amplio ? 30 : 22} />}</div>)}</div>;
}

/** Medida en píxeles de diseño, igual que la pantalla de juego. */
export function Marco({ children, sobre }: { children: ReactNode; sobre?: boolean }) {
  const [, otra] = useReducer((n: number) => n + 1, 0); useEffect(() => { window.addEventListener('resize', otra); return () => window.removeEventListener('resize', otra); }, []);
  const { amplio, u } = acomodo(ventana()); return <div className="mn pt jt" data-sobre={sobre || undefined} data-acomodo={amplio ? 'amplio' : 'compacto'} style={{ ['--u' as string]: u }}><div className="mn-lienzo">{children}</div></div>;
}

export type Marcas = RefObject<Map<number, HTMLDivElement>>;
export function Encima({ s, estado, tapado, marcas, sal }: { s: Estado; estado: GameState; tapado: boolean; marcas: Marcas; sal(): void }) {
  const otros = s.gente.filter(g => !g.yo), dueño = s.gente.find(g => g.lugar === 0)?.nombre ?? 'tu amigo', enSala = estado === GameState.PLAYING, caidos = otros.filter(g => g.aqui && g.vida <= 0);
  const seCorto = s.callado === 'cerrada' ? [`${dueño} cerró la sala`, 'Las monedas que ganaste se quedan contigo.'] : s.callado === 'perdido' ? ['Se perdió la conexión', `Si ${dueño} regresa, siguen donde iban.`] : s.callado === 'escondido' ? [`${dueño} salió un momento`, 'El atraco sigue en cuanto regrese.'] : s.callado === 'esperando' ? [`Esperando a ${dueño}`, 'El atraco sigue en cuanto conteste.'] : null;
  const quien = (l: number): Persona | undefined => s.gente.find(g => g.lugar === l), sale = s.sale;
  const abajo = !enSala || seCorto ? '' : s.caido ? s.meAyudan ? 'Te están levantando.' : otros.some(g => g.aqui && g.vida > 0) ? 'Te tumbaron. Un amigo te levanta si se queda junto a ti.' : '' : s.ayudo ? 'No te muevas de aquí.'
    : s.panTirado ? donde(s.piso).tren ? 'La Masa Madre está en el piso. Alguien tiene que recogerla.' : donde(s.piso).lugar === 'sucursal' ? 'Los ahorros están en el piso. Alguien tiene que recogerlos.' : 'El Pan Dorado está en el piso. Alguien tiene que recogerlo.' : caidos.length ? `${junta(caidos.map(g => g.nombre))} ${caidos.length > 1 ? 'cayeron' : 'cayó'}. Quédate al lado para levantar.` : '';
  // Con un menú abierto la partida sigue: lo urgente se dice encima, en una línea.
  const urge = !tapado ? null : seCorto ? { b: '', t: `${seCorto[0]}. ${seCorto[1]}` } : enSala && sale && sale.quien !== s.lugar ? { b: String(sale.falta), t: `${quien(sale.quien)?.nombre ?? 'Alguien'} va a ${iraA(s, sale)}.` } : s.escogen?.yo ? { b: String(s.escogen.segundos), t: 'Ya te están esperando. Lo que no escojas se cambia por migajas.' } : null;
  if (tapado) return <Marco sobre>{urge && <p className="jt-urge" role="status">{urge.b && <b key={urge.b} aria-hidden={!!s.escogen || undefined}>{urge.b}</b>}<span>{urge.t}</span></p>}</Marco>;
  return <Marco>
    {enSala && otros.filter(g => g.aqui).map(g => <div key={g.lugar} ref={el => { const m = marcas.current!; if (el) m.set(g.lugar, el); else m.delete(g.lugar); }} className="jt-marca" data-caido={g.vida <= 0 || undefined} style={{ ['--color' as string]: COLORES[g.lugar] }}><b>{g.nombre}</b><i aria-hidden="true" /></div>)}
    {seCorto ? <div className="jt-grande es-corto" role="status"><b>{seCorto[0]}</b><span>{seCorto[1]}</span>{(s.callado === 'perdido' || s.callado === 'cerrada') && <button type="button" autoFocus onClick={sal}>Salir</button>}</div>
      : enSala && s.esperan.length > 0 ? <div className="jt-grande" role="status"><b>Esperando a {junta(s.esperan)}</b><span>{s.modo === 'jefes' ? 'La pelea' : s.modo === 'sinfin' ? 'La ronda' : donde(s.piso).tren ? 'El vagón' : 'La sala'} empieza cuando estén todos.</span></div>
        : enSala && s.escogen && !s.escogen.yo ? <div className="jt-grande" role="status"><b>Esperando a {junta(s.escogen.faltan)}</b><span>{s.escogen.faltan.length > 1 ? 'Están escogiendo.' : 'Está escogiendo.'}<i aria-hidden="true"> {s.escogen.segundos > 0 ? `Le${s.escogen.faltan.length > 1 ? 's' : ''} ${s.escogen.segundos === 1 ? 'queda 1 segundo' : `quedan ${s.escogen.segundos} segundos`}.` : 'Ya mero empieza.'}</i></span></div>
        : enSala && sale ? <div className="jt-grande es-sale" role="status"><b key={sale.falta}>{sale.falta}</b><span>{sale.quien === s.lugar ? `Vas a ${iraA(s, sale)}. Alguien todavía tiene algo que tomar.` : `${quien(sale.quien)?.nombre ?? 'Alguien'} va a ${iraA(s, sale)}. Toma lo que te falte.`}</span></div> : null}
    {abajo && <p className="jt-abajo" role="status">{abajo}</p>}
  </Marco>;
}

type Caja = { x: number; y: number; d: number; b: number };
const pisa = (p: Caja, q: Caja) => p.x < q.d && q.x < p.d && p.y < q.b && q.y < p.b;
let piezas: Caja[] = [], vistas = 0;
/** Dónde están tu vida, tus amigos, el mapa y los botones. Casi no se mueven: se miden cuatro veces por segundo. */
function lasPiezas(aire: number) {
  const t = performance.now(); if (t - vistas < 250) return piezas; vistas = t;
  return piezas = [...document.querySelectorAll<HTMLElement>('[data-pieza]:not([data-wx]):not([data-pieza=tarjeta])')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0).map(r => ({ x: r.left - aire, y: r.top - aire, d: r.right + aire, b: r.bottom + aire }));
}
const anchos = new WeakMap<HTMLElement, { w: number; cuando: number }>();
/** Lo ancho del nombre. Se mide al mismo tiempo que las piezas, no en cada cuadro. */
function ancho(el: HTMLElement) {
  let c = anchos.get(el); if (c?.cuando !== vistas) anchos.set(el, c = { w: el.firstElementChild?.getBoundingClientRect().width ?? 0, cuando: vistas }); return c!.w;
}
/** El lugar libre más cercano a donde quería ir. El letrero mide `a` a cada lado, `arriba` hacia arriba y `abajo` hacia abajo (la flecha). */
function hueco(x: number, y: number, a: number, arriba: number, abajo: number, w: number, h: number, llenas: Caja[]) {
  const caja = (x: number, y: number): Caja => ({ x: x - a, y: y - arriba, d: x + a, b: y + abajo }), libre = (x: number, y: number) => x >= a && x <= w - a && y >= arriba && y <= h - abajo && !llenas.some(q => pisa(caja(x, y), q));
  x = Math.max(a, Math.min(w - a, x)); y = Math.max(arriba, Math.min(h - abajo, y)); if (libre(x, y)) return { x, y };
  const xs = [x, ...llenas.flatMap(q => [q.x - a, q.d + a])], ys = [y, ...llenas.flatMap(q => [q.y - abajo, q.b + arriba])]; let va = { x, y }, menos = Infinity;
  for (const i of xs) for (const j of ys) { const c = (i - x) ** 2 + (j - y) ** 2; if (c < menos && libre(i, j)) { menos = c; va = { x: i, y: j }; } }
  return va;
}

/** Cada letrero sigue a su pollito. Si no se ve, se queda en la orilla, en un lugar libre, y la flecha dice para dónde está. */
export function ubica(m: Map<number, HTMLDivElement>, cam: Camara, p: PartidaJuntos) {
  if (!m.size) return; const { u } = acomodo({ w: cam.ancho || 1280, h: cam.alto || 720 }), yo = aPantalla(cam, p.yo.x + 7, p.yo.y + 8), alto = 27 * u, puestos: { x: number; y: number; a: number }[] = [], lejos: { el: HTMLDivElement; x: number; y: number; a: number }[] = [];
  const fijas = lasPiezas(4 * u), pon = (el: HTMLDivElement, x: number, y: number) => { el.style.transform = `translate(${Math.round(x / u)}px,${Math.round(y / u)}px)`; };
  for (const q of p.letreros) {
    const el = m.get(q.lugar); if (!el) continue; const s = aPantalla(cam, q.x, q.y - 26), a = Math.max(16 * u, ancho(el) / 2 + 2 * u), x = Math.max(a, Math.min(cam.ancho - a, s.x)); let y = Math.max(alto, Math.min(cam.alto - 8 * u, s.y));
    // Detrás de tu vida o de un botón es como si no se viera: el letrero se hace a un lado y lo señala.
    // Si dos van muy juntos, el letrero del segundo se sube para que se lean los dos.
    for (let n = 0; n < 3; n++) { const c = puestos.find(o => Math.abs(o.x - x) < o.a + a && Math.abs(o.y - y) < alto); if (!c) break; y = c.y - alto; }
    const dentro = seVe(cam, q.x, q.y, -6) && y >= alto && !fijas.some(f => pisa({ x: x - a, y: y - alto, d: x + a, b: y }, f)); el.toggleAttribute('data-lejos', !dentro);
    if (!dentro) { el.removeAttribute('data-tapa'); lejos.push({ el, x: s.x, y: s.y, a }); continue; }
    puestos.push({ x, y, a }); pon(el, x, y); el.toggleAttribute('data-tapa', Math.abs(x - yo.x) < 44 * u && y > yo.y - 26 * u && y < yo.y + 34 * u);
  }
  if (!lejos.length) return;
  const llenas = [...fijas, ...puestos.map(o => ({ x: o.x - o.a, y: o.y - alto, d: o.x + o.a, b: o.y }))];
  for (const { el, x, y, a } of lejos) {
    const v = hueco(x, y, a, alto, 34 * u, cam.ancho, cam.alto, llenas); llenas.push({ x: v.x - a, y: v.y - alto, d: v.x + a, b: v.y + 34 * u });
    pon(el, v.x, v.y); el.style.setProperty('--gira', `${Math.atan2(y + 26 * cam.z - v.y - 17 * u, x - v.x)}rad`);
  }
}
