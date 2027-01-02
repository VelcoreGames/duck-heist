// Lo que sale antes de jugar: empezar el atraco, llegar a un piso, dejarlo limpio y conocer al jefe.
// Las tres primeras tapan la sala con el banco cortado (corte.ts). La del jefe pasa en la sala misma,
// a oscuras (render.ts), y aquí solo van sus letreros. Lo que se cuenta y cómo se salta: presenta.ts.
import { Medallita } from '../retos/Piezas';
import { dichoPaga, dichoReto } from '../retos/retos';
import { aspectoDe } from '../banda/banda';
import '../menus/menus.css';
import './hud.css';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { GameState as S } from '../game/constants';
import { BOSSES, MINIBOSSES, SUBBOSSES } from '../game/bossExpansion';
import { dichoCalle } from '../atraco/fuga';
import { dichoSalida } from '../tren/salida';
import { donde, tramo, type Lugar } from '../tren/tren';
import { enCalma, entradaQuieta } from '../game/movimiento';
import type { GameEngine } from '../game/types';
import { acomodo } from '../menus/Menus';
import { nombre, numero } from '../menus/nombres';
import { enPuros, vaAPuros } from '../puros/dichos';
import { REGLA_DIA } from '../menus/textos';
import type { Camara } from './camara';
import { consejoDe } from './consejos';
import { dibujaCorte, encuadre } from './corte';
import { cartel, nivelVa, nombreNivel } from '../sebusca/sebusca';
import type { Reloj } from './Hud';
import { enElTren, ganado, presentando, tapaTodo } from './presenta';

interface Props { e: GameEngine; cam: Camara; reloj: Reloj; movil: boolean; salta: () => void; medida?: { w: number; h: number } }

const DATO = ['Cajas, clientes y los primeros guardias.', 'Cámaras y guardias que ya saben que estás adentro.', 'Costales, estantes y cajas por todos lados.', 'Aquí hornean toda la noche para el banco.', 'Acero, rejas y cajas de seguridad.', 'El Pan Dorado está al fondo, y el gran jefe también.'];

const DATO_TREN = ['Maletas, baúles y el Cargador con los brazos llenos.', 'Asientos, equipaje y gente que quiere dormir.', 'Mesas puestas, charolas y una cocina con prisa.', 'Carbón, calor y la Masa Madre al fondo.'];

const DATO_SUCURSAL = ['Clientes formados y los guardias del turno de la noche.', 'Cámaras y guardias que ya saben que estás adentro.', 'Los ahorros de la cuadra, y El Cochinito que los cuida.'];

/** Título y frase con los que empieza. */
export function deEntrada(e: GameEngine): [string, string] {
  if (vaAPuros(e)) return ['Puros jefes', 'Un jefe tras otro, y cada vez más duros.'];
  if (e.pendingMode === 'endless') return ['Atraco sin fin', 'Una ronda tras otra, hasta que te atrapen.'];
  if (e.pendingMode === 'daily') { const hoy = e.daily.modifiers.map(r => REGLA_DIA[r].nombre.toLowerCase()); return ['Desafío diario', hoy.length ? `Hoy toca: ${hoy.join(', ').replace(/, ([^,]*)$/, ' y $1')}.` : 'Todos juegan hoy el mismo banco.']; }
  const n = nivelVa(e); if (n) return [nombreNivel(n), cartel(n)!.regla];
  if (e.lugar === 'tren') return ['El tren del pan', 'Cuatro tramos hasta la máquina. Ahí llevan la Masa Madre.'];
  if (e.lugar === 'sucursal') return ['La sucursal', 'Tres pisos cortos. Llevas un arma y dos objetos, y los ahorros están hasta abajo.'];
  return ['Banco Central del Pan', 'Seis pisos hacia abajo. El Pan Dorado está en el último.'];
}

/** Lo que se dice ya en la calle. En la sucursal no hubo persecución que contar. */
const deSalida = (e: GameEngine, l: Lugar): [string, string] => l === 'tren' ? ['Te llevaste a la Masa Madre', dichoSalida(e.fuga!)] : l === 'sucursal' ? ['Te llevaste los ahorros', 'Saliste por la puerta de enfrente, con la bolsa al hombro.'] : ['Te llevaste el Pan Dorado', dichoCalle(e.fuga!)];

function Limpio({ e }: { e: GameEngine }) {
  const g = ganado(e), va = donde(e.map.floorIndex), filas = ([[g.migajas, 'migaja', 'migajas'], [g.enemigos, 'guardia menos', 'guardias menos'], [g.cosas, 'objeto nuevo', 'objetos nuevos']] as const).filter(f => f[0] > 0);
  return <div className="pt-corte-ficha" data-letrero="ficha" data-limpio="" data-tren={va.tren || undefined}><small>{va.dice} limpio</small><h2>{nombre(va.nombre)}</h2>
    {filas.length ? <><p>{g.entero ? 'Te llevas de aquí:' : 'En todo el atraco llevas:'}</p>{filas.map(([v, uno, varios]) => <p key={uno} className="pt-corte-fila"><b>{numero(v)}</b> {v === 1 ? uno : varios}</p>)}</> : <p>{va.tren ? 'Sigue hacia la máquina.' : 'Sigue bajando.'}</p>}<RetoDePiso e={e} limpio /></div>;
}

/** Debajo del nombre del piso: el reto que toca y, al terminar, si lo cumpliste. */
function RetoDePiso({ e, limpio }: { e: GameEngine; limpio?: boolean }) {
  const r = e.run.reto; if (!r || r.piso !== e.map.floorIndex || limpio && r.estado !== 'ya') return null;
  return <div className="pt-corte-reto"><Medallita ancho={28} estado={r.estado} /><p>{limpio ? <><b>Reto cumplido</b> +{dichoPaga(r)}</> : <><b>Reto</b> {dichoReto(r)}. Paga {dichoPaga(r)}.</>}</p></div>;
}

function Jefe({ e }: { e: GameEngine }) {
  const r = e.map.rooms.get(e.currentKey), jefes = (e.contents.get(e.currentKey)?.enemies ?? []).filter(b => b.isBoss), j = jefes[0]; if (!j) return null;
  const llama = (b: typeof j) => nombre((BOSSES[b.bossType] ?? SUBBOSSES[b.bossType] ?? MINIBOSSES[b.bossType])?.name ?? '', true);
  const consejo = consejoDe(j.bossType), quien = e.gameMode === 'endless' ? `${enPuros(e) ? 'Pelea' : 'Ronda'} ${numero(e.endless.round)}` : BOSSES[j.bossType] ? `Jefe del ${donde(e.map.floorIndex).dice.toLowerCase()}` : 'Te cierra el paso';
  return <div className="pt-jefe" data-letrero="jefe" data-dos={jefes.length > 1 || undefined} data-sala={r?.type}><small>{quien}{jefes.length > 1 ? ': vienen dos' : j.mutation ? `: ${j.mutation.toLowerCase()}` : ''}</small><h2>{jefes.map(llama).join(' y ')}</h2><p>{jefes[1] ? <><b>{llama(j)}:</b> {consejo[0].toLowerCase() + consejo.slice(1)}</> : consejo}</p></div>;
}

export default function Presentaciones({ e, cam, reloj, movil, salta, medida }: Props) {
  const raiz = useRef<HTMLDivElement>(null), corte = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null), ya = useRef('');
  const w = cam.ancho || 1280, h = cam.alto || 720, { amplio, u } = acomodo({ w, h }), sale = presentando(e), tapa = tapaTodo(e), s = e.state;
  // La del jefe pasa en la sala, con la cámara acercándose: esa sí hace caso al aparato.
  const quieto = tapa ? entradaQuieta(e.settings) : enCalma(e.settings);

  const pinta = () => {
    const l = lienzo.current; if (!l || !tapaTodo(e)) { ya.current = ''; return; }
    const W = cam.ancho || w, H = cam.alto || h, a = acomodo({ w: W, h: H }), notch = parseFloat(getComputedStyle(l).getPropertyValue('--il')) || 0, q = encuadre(W, H, a.u, a.amplio, movil, notch * a.u), clave = `${W}x${H}|${e.state}|${e.map.floorIndex}|${aspectoDe(e)}|${e.lugar}`;
    if (quieto && clave === ya.current) return; ya.current = clave;
    if (l.width !== q.w || l.height !== q.h) { l.width = q.w; l.height = q.h; l.style.width = `${q.w * q.esc}px`; l.style.height = `${q.h * q.esc}px`; }
    const c = l.getContext('2d')!; c.imageSmoothingEnabled = false; const b = dibujaCorte(c, e, q, quieto).map(v => v * q.esc).join(','), d = corte.current!;
    if (d.dataset.edificio !== b) d.dataset.edificio = b; const x = `${q.ficha}px`; if (d.parentElement!.style.getPropertyValue('--ficha') !== x) d.parentElement!.style.setProperty('--ficha', x);
  };
  const vivo = useRef(pinta); vivo.current = pinta;
  useLayoutEffect(() => { ya.current = ''; pinta(); });
  useEffect(() => { const cuadro = () => vivo.current(); reloj.add(cuadro); return () => { reloj.delete(cuadro); }; }, [reloj]);
  // En celular el dedo que salta no debe "dar clic" en el botón que aparezca debajo al terminar.
  const saltaYa = useRef(salta); saltaYa.current = salta;
  useEffect(() => {
    const el = raiz.current; if (!movil || !sale || !el) return;
    const toca = (ev: Event) => { ev.preventDefault(); saltaYa.current(); };
    el.addEventListener('touchstart', toca, { passive: false }); el.addEventListener('mousedown', toca); return () => { el.removeEventListener('touchstart', toca); el.removeEventListener('mousedown', toca); };
  }, [movil, sale]);

  if (!sale) return null;
  const tecla = movil ? null : e.lastInput === 'gamepad' ? <kbd data-control="">A</kbd> : <kbd>Espacio</kbd>, n = e.map.floorIndex, va = donde(n), sales = s === S.FLOOR_CLEAR && !!e.fuga?.fuera, calle = s === S.HEIST_INTRO || sales, [titulo, linea] = sales ? deSalida(e, va.lugar) : calle ? deEntrada(e) : ['', ''];
  return <div ref={raiz} className="mn pt pt-presenta" data-movil={movil || undefined} data-acomodo={amplio ? 'amplio' : 'compacto'} data-quieto={quieto || undefined} data-contraste={e.settings.highContrast || undefined}
    style={{ ['--u' as string]: u, ...(medida ? { width: medida.w, height: medida.h } : null) }}>
    {tapa && <div ref={corte} className="pt-corte"><canvas ref={lienzo} aria-hidden="true" /></div>}
    <div className="mn-lienzo" role="status">
      {calle ? <div className="pt-corte-calle" data-letrero="titulo"><h2>{titulo}</h2><p>{linea}</p></div>
        : s === S.FLOOR_INTRO ? <div key={n} className="pt-corte-ficha" data-letrero="ficha" data-primero={va.n === 1 || undefined} data-tren={va.tren || undefined}><small>{va.dice} de {va.de}</small><h2>{nombre(va.nombre)}</h2><p>{va.tren ? DATO_TREN[tramo(n)] : (va.lugar === 'sucursal' ? DATO_SUCURSAL : DATO)[va.n - 1]}</p><RetoDePiso e={e} /></div>
          : s === S.FLOOR_CLEAR ? <Limpio e={e} /> : <Jefe e={e} />}
      <span className="pt-saltar" data-letrero="seguir" data-izq={tapa && !calle && !enElTren(e) || undefined}>{tecla}<b>{sales ? movil ? 'Toca para ver el ticket' : 'Ver el ticket' : s === S.BOSS_INTRO ? movil ? 'Toca para pelear' : 'Pelear' : movil ? 'Toca para seguir' : 'Seguir'}</b></span>
    </div></div>;
}
