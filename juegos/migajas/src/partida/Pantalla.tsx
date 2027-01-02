// La pantalla de juego: el mundo, lo que va encima y las ventanas.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { bocado } from '../motor/acciones.ts';
import { climaDe } from '../motor/biomas.ts';
import { viento } from '../motor/carta.ts';
import { DIA, EFECTOS, ENCARGO, NOCHE, NOMBRE_COSA, PIEZA, RANCIO, type Cosa, type Efecto } from '../motor/datos.ts';
import { hacia } from '../motor/meta.ts';
import { alcanza } from '../motor/motor.ts';
import type { Panadero } from '../motor/tipos.ts';
import { vibra } from '../gustos.ts';
import { enPc, lugar } from '../lugar.ts';
import { yaInstalada } from '../instalar.ts';
import { useAtras } from '../piezas/atras.ts';
import { medida, useMedida } from '../piezas/medida.ts';
import { brujula, enCarta } from '../pinta/cartamar.ts';
import { Boton, Cara, Cuesta, Figura, Icono, Tecla } from '../piezas/Piezas.tsx';
import { completa, useGustos } from './Ajustes.tsx';
import { leguas } from './Carta.tsx';
import { Cofre, Construir, HojaLeida, Horno, Mapa, Mochila, Ordenes, Platica, Reto, Trueque } from './Cuadros.tsx';
import { AjustesDentro, Amigos, CambiaAspecto, Fin, Final, Pausa, Red } from './Pausa.tsx';
import { Partida } from './partida.ts';
import { Boda, Vecino } from './Vecino.tsx';

const ICONO_VERBO: [RegExp, string][] = [[/^Talar/, 'util:hacha:1'], [/^Picar/, 'util:pico:1'], [/^Pescar/, 'util:cana:1'], [/^(Atacar|Enfrentar|Pegar)/, 'signo:golpe'], [/^Desembarcar/, 'signo:ancla'], [/^Zarpar/, 'signo:timon'], [/^(Recoger|Arrancar|Bajar|Cosechar|Juntar|Cortar)/, 'signo:mano'], [/^(Leer)/, 'signo:hoja'], [/^Hablar/, 'signo:platica'], [/^(Hacer trueque|Hornear)/, 'cosa:pan'], [/^(Dormir)/, 'pieza:cama'], [/^(Dar|Invitar|Darle)/, 'cosa:platano'], [/^(Abrir)/, 'pieza:cofre'], [/^(Usar|Forjar|Hacer)/, 'signo:construir']];
const iconoDe = (v: string) => ICONO_VERBO.find(([r]) => r.test(v))?.[1] ?? 'signo:mano';

export function Pantalla({ panadero, donde, alSalir }: { panadero: Panadero; donde: { mapa: string } | { codigo: string }; alSalir: (a?: 'otro') => void }) {
  const zona = useRef<HTMLDivElement>(null), mundo = useRef<HTMLCanvasElement>(null), letras = useRef<HTMLCanvasElement>(null), [p, setP] = useState<Partida | null>(null), sale = useRef(alSalir); sale.current = alSalir;
  useLayoutEffect(() => { let x: Partida; try { x = new Partida(zona.current!, mundo.current!, letras.current!, panadero, donde); } catch { sale.current(); return; } setP(x); (window as unknown as { partida?: Partida }).partida = x; return () => x.cierra(); }, [panadero, donde]);
  return <div className="juego"><div ref={zona} className="zona" onContextMenu={e => e.preventDefault()}><canvas ref={mundo} className="mundo" /><canvas ref={letras} className="letras" /></div>{p && <Encima p={p} alSalir={a => { p.cierra(); sale.current(a); }} />}</div>;
}

function Encima({ p, alSalir }: { p: Partida; alSalir: (a?: 'otro') => void }) {
  useSyncExternalStore(p.oye, p.cuenta); const g = useGustos(), c = p.cuadro, j = p.yo, m = p.motor; useAtras(() => p.tecla('pausa'), !c);
  // En el navegador del celular, la barra del navegador se come media pantalla: se pide completa con el primer toque.
  useEffect(() => { if (lugar !== 'cel' || yaInstalada()) return; const f = () => { if (!document.fullscreenElement) completa(); }; addEventListener('pointerup', f, { once: true }); return () => removeEventListener('pointerup', f); }, []);
  const ve = !!j && !!m && p.listo; return <div className={`encima ${g.zurdo && !enPc ? 'zurdo' : ''}`} style={{ '--bt': enPc ? 1 : g.botones } as CSSProperties}>
    {ve && <><div className={`borde ${j.vida < 30 && !j.caido ? 'mal' : ''}`} style={{ '--q': Math.max(0, 1 - j.vida / 30) } as CSSProperties} />
      <Estado p={p} /><Reloj p={p} /><Jefe p={p} />
      {!c && (p.pone ? <Poniendo p={p} /> : !j.caido && <Mano p={p} />)}{!enPc && !c && <Palanca p={p} />}
      {!c && p.consejo && <Consejo p={p} />}{j.caido && !c && <p className="centro-dice">{m.cofreDe(j) ? 'Te caíste. Vas a despertar junto a tu cofre…' : p.solo ? 'Te caíste…' : 'Te caíste. Espera a que despiertes…'}</p>}{j.duerme >= 0 && !c && <p className="centro-dice"><Icono q="signo:luna" t={2} />{p.solo ? 'Durmiendo…' : 'Esperando a que todos duerman'}<small>{enPc ? 'Camina para levantarte' : 'Mueve la palanca para levantarte'}</small></p>}
      {p.letrero && !c && <div key={p.letrero.id} className="letrero">{p.letrero.icono && <Icono q={p.letrero.icono} t={2.6} />}<b>{p.letrero.titulo}</b>{p.letrero.sub && <small>{p.letrero.sub}</small>}</div>}</>}
    <div className={`tapa ${!p.listo ? 'si carga' : p.tapa > .3 ? 'si' : ''}`}>{!p.listo && c?.q !== 'red' && <span>{p.yo?.isla === 'mar' ? 'Saliendo al mar…' : 'Cargando la isla…'}</span>}</div>
    {c && <Ventana p={p} alSalir={alSalir} />}
    <div className={`avisos ${c ? 'arriba' : ''}`} role="status">{p.avisos.map(a => <p key={a.id} className={a.malo ? 'malo' : ''}>{a.icono && <Icono q={a.icono} t={1.5} />}{a.texto}</p>)}</div>
  </div>;
}
function Ventana({ p, alSalir }: { p: Partida; alSalir: (a?: 'otro') => void }) {
  const c = p.cuadro!; switch (c.q) {
    case 'mochila': return <Mochila p={p} />; case 'construir': return <Construir p={p} />; case 'ordenes': return <Ordenes p={p} />; case 'horno': return <Horno p={p} i={c.i!} />; case 'cofre': return <Cofre p={p} i={c.i!} />; case 'trueque': return <Trueque p={p} />; case 'hoja': return <HojaLeida p={p} n={c.n!} de={c.texto} />;
    case 'vecino': return <Vecino key={c.v} p={p} v={c.v!} nueva={c.n === 1} />; case 'boda': return <Boda p={p} v={c.v!} />; case 'aspecto': return <CambiaAspecto p={p} />; case 'reto': return <Reto p={p} />; case 'platica': return <Platica p={p} />; case 'mapa': return <Mapa p={p} />; case 'pausa': return <Pausa p={p} alSalir={alSalir} />; case 'ajustes': return <AjustesDentro p={p} />; case 'amigos': return <Amigos p={p} />; case 'red': return <Red p={p} alSalir={alSalir} />; case 'fin': return <Fin p={p} alSalir={alSalir} />; case 'final': return <Final p={p} alSalir={alSalir} />;
  }
}

const Barra = ({ v, que, icono: q }: { v: number; que: string; icono: string }) => <span className={`barra ${que} ${v < 25 ? 'poco' : ''}`} role="meter" aria-label={que === 'vida' ? 'Vida' : 'Hambre'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.ceil(v)}><Icono q={q} t={1.35} /><i><u style={{ transform: `scaleX(${Math.max(0, Math.min(1, v / 100))})` }} /></i><b>{Math.ceil(v)}</b></span>;
function Estado({ p }: { p: Partida }) {
  const j = p.yo, g = useGustos(), { bajo } = useMedida(), otros = [...p.motor.gente.values()].filter(q => q !== j), meta = g.metas && !p.cuadro && !p.pone && !(bajo && j.isla === 'mar') ? p.meta : null, ef = (Object.entries(j.efectos) as [Efecto, number][]).filter(([, s]) => s > 0), siente = p.motor.siente(j);
  return <div className="estado"><div className="yo placa"><Cara aspecto={j.aspecto} alto={bajo ? 2.5 : 3} /><span className="barras"><Barra v={j.vida} que="vida" icono="signo:vida" /><Barra v={j.hambre} que="hambre" icono="signo:hambre" /></span></div>
    {(ef.length > 0 || siente) && <div className="efectos">{siente && <span className={`placa efecto e-${siente}`}><Icono q={`signo:${siente}`} t={1.3} /><b>{siente === 'calor' ? 'Calor' : 'Frío'}</b><em>{siente === 'calor' ? 'Más hambre' : 'Pierdes vida'}</em></span>}{ef.map(([e, s]) => <span key={e} className={`placa efecto e-${e}`}><Icono q={`signo:${e}`} t={1.3} /><b>{EFECTOS[e].nombre}</b><em>{Math.floor(s / 60)}:{String(Math.floor(s % 60)).padStart(2, '0')}</em></span>)}</div>}
    {otros.map(q => <div key={q.id} className={`placa otro ${q.caido ? 'caido' : ''}`}><b>{q.nombre}</b><i><u style={{ transform: `scaleX(${Math.max(0, q.vida / 100)})` }} /></i>{q.isla !== j.isla && <small>{q.isla === 'mar' ? 'En el mar' : p.motor.sitio(q.isla).nombre}</small>}</div>)}
    {meta && <div key={meta.id} className="placa meta"><Icono q={meta.icono} t={1.9} /><span><b>{meta.titulo}</b>{meta.pide && !alcanza(j.bolsa, meta.pide) ? <Cuesta pide={meta.pide} hay={j.bolsa} chico /> : <small>{meta.dice}</small>}</span></div>}</div>;
}
function Reloj({ p }: { p: Partida }) {
  const m = p.motor, noche = m.deNoche, v = noche ? (m.hora - DIA) / NOCHE : m.hora / DIA, s = m.sitio(p.yo.isla), c = climaDe(s.bioma, m.mapa.clima.que), enMar = s.isla === 'mar';
  return <div className="reloj"><div className="placa hora"><Icono q={noche ? 'signo:luna' : 'signo:sol'} t={1.8} nombre={noche ? 'Noche' : 'Día'} /><span><b>Día {m.dia}</b><i className={noche ? 'noche' : ''}><u style={{ transform: `scaleX(${v})` }} /></i></span>{c && <Icono q={c[0]} t={1.8} nombre={c[1]} />}</div>
    {!p.cuadro && <><button type="button" className="redondo" aria-label={enMar ? 'Carta de navegación' : 'Mapa'} onClick={() => p.abre({ q: 'mapa' })}><Icono q="signo:mapa" t={1.7} />{enPc && <Tecla>M</Tecla>}</button><button type="button" className="redondo" aria-label="Pausa" onClick={() => p.abre({ q: 'pausa' })}><Icono q="signo:pausa" t={1.7} />{enPc && <Tecla>Esc</Tecla>}</button></>}{enMar && !p.cuadro && <Brujula p={p} />}</div>;
}
/** A bordo: a dónde apunta la aguja, qué tan lejos queda y cómo viene el viento. */
function Brujula({ p }: { p: Partida }) {
  const m = p.motor, j = p.yo, a = p.rumbo ?? p.meta?.a ?? null, s = a && m.sitio(a), w = viento(m.mapa.semilla, m.mapa.t, m.mapa.clima.que === 'tormenta'), parte = (g: number) => ((Math.round(g / (Math.PI * 2) * 32) % 32) + 32) % 32, d = s ? parte(Math.atan2(s.y - j.y, s.x - j.x)) : -1, v = parte(w.a), ve = Math.hypot(j.vx ?? 0, j.vy ?? 0), f = Math.cos(w.a - j.dir);
  return <button type="button" className="placa brujula" aria-label="Abrir la carta" onClick={() => p.abre({ q: 'mapa', n: 1 })}><Figura clave={`brujula:${d}:${v}`} f={() => brujula(d, v)} alto={3.3} /><span><b>{s ? enCarta(m, s) ? s.nombre : p.meta?.a === a ? p.meta!.titulo : 'Rumbo marcado' : 'Sin rumbo'}</b>{s && <small>{may(hacia(m, j, a!))}, {leguas(m, j, a!)} leguas</small>}<small className="viento">{p.piloto ? 'El barco va solo' : ve < .8 ? 'Viento suave' : f > .5 ? 'Viento a favor' : f < -.5 ? 'Viento en contra' : 'Viento de lado'}</small></span></button>;
}
const may = (t: string) => t[0].toUpperCase() + t.slice(1);
function Jefe({ p }: { p: Partida }) { const a = p.yo.isla === 'puerto' ? p.motor.animales.find(q => q.tipo === 'rancio' && q.est !== 'espera' && q.est !== 'vencido') : null; return a ? <div className="jefe placa"><b>Don Rancio{a.furia ? ', furioso' : ''}</b><i><u style={{ transform: `scaleX(${Math.max(0, a.vida / (a.max || RANCIO.vida))})` }} /></i></div> : null; }

/** Lo que se puede hacer ahora mismo, y los botones de siempre. */
function Mano({ p }: { p: Partida }) {
  const j = p.yo, b = p.blanco, enMar = j.isla === 'mar', come = bocado(j), n = come ? j.bolsa[come as Cosa] ?? 0 : 0, hambre = j.hambre < 45 || j.vida < 50, verbo = b?.verbo ?? (!enMar && (j.niv.espada || j.niv.lanza) ? 'Atacar' : '');
  const ch = p.changos(), enc = p.encargo(ch), mono = <span className="mono"><Icono q="signo:chango" t={enPc ? 1.9 : 2.2} />{enc && <Icono q={ENCARGO[enc].icono} t={1.15} clase="m-encargo" />}</span>, nuevo = p.motor.mapa.hitos.manda ? '' : 'pide';
  const comida = come && <><Icono q={`cosa:${come}`} t={enPc ? 1.9 : 2} /><em>{n}</em></>;
  if (enPc) return <div className="abajo">{b && <p className={`accion placa ${b.no ? 'no' : ''} ${b.malo ? 'malo' : ''}`}><Tecla>E</Tecla><b>{b.verbo}</b><span>{b.que}</span>{b.no && <small>{b.no}</small>}</p>}
    <nav className="lista"><button type="button" className="ficha" onClick={() => p.abre({ q: 'mochila' })}><Icono q="signo:mochila" t={1.9} /><span>Mochila</span><Tecla>I</Tecla></button>{enMar ? <button type="button" className="ficha" onClick={() => p.abre({ q: 'mapa', n: 1 })}><Icono q="signo:brujula" t={1.9} /><span>Carta</span><Tecla>M</Tecla></button> : <button type="button" className="ficha" onClick={() => p.abre({ q: 'construir' })}><Icono q="signo:construir" t={1.9} /><span>Construir</span><Tecla>B</Tecla></button>}<button type="button" className={`ficha ${hambre && come ? 'pide' : ''}`} disabled={!come} title={come ? NOMBRE_COSA[come as Cosa][0] : undefined} onClick={() => p.comer()}>{comida ?? <Icono q="signo:hambre" t={1.9} clase="sombra" />}<span>Comer</span><Tecla>F</Tecla></button>{ch.length > 0 && <button type="button" className={`ficha f-ordenes ${nuevo}`} title={enc ? ENCARGO[enc].nombre : undefined} onClick={() => p.abre({ q: 'ordenes' })}>{mono}<span>Órdenes</span><Tecla>R</Tecla></button>}</nav></div>;
  const pica = { onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); p.mandos.abajo = p.mandos.recien = true; vibra(8); }, onPointerUp: () => { p.mandos.abajo = false; }, onPointerCancel: () => { p.mandos.abajo = false; }, onLostPointerCapture: () => { p.mandos.abajo = false; } };
  return <div className="dedo"><button type="button" className={`bt accionar ${b ? b.no ? 'no' : b.malo ? 'malo' : 'si' : ''}`} aria-label={verbo || 'Acción'} {...pica}><Icono q={verbo ? iconoDe(verbo) : 'signo:mano'} t={2.6} />{verbo && <b className={verbo.split(' ').some(q => q.length > 9) ? 'largo' : ''}>{verbo}</b>}</button>
    <button type="button" className={`bt comer ${hambre && come ? 'pide' : ''}`} aria-label="Comer" onPointerDown={() => { vibra(8); p.comer(); }}>{comida ?? <Icono q="signo:hambre" t={2} clase="sombra" />}</button>
    <button type="button" className="bt b-mochila" aria-label="Mochila" onClick={() => p.abre({ q: 'mochila' })}><Icono q="signo:mochila" t={2.1} /></button>{enMar ? <button type="button" className="bt b-construir" aria-label="Carta de navegación" onClick={() => p.abre({ q: 'mapa', n: 1 })}><Icono q="signo:brujula" t={2.1} /></button> : <button type="button" className="bt b-construir" aria-label="Construir" onClick={() => p.abre({ q: 'construir' })}><Icono q="signo:construir" t={2.1} /></button>}
    {ch.length > 0 && <button type="button" className={`bt b-ordenes ${nuevo}`} aria-label="Órdenes a tus changos" onClick={() => p.abre({ q: 'ordenes' })}>{mono}</button>}
    {b && <p className={`que ${b.no ? 'no' : ''}`}>{b.no ?? b.que}</p>}</div>;
}
/** La barra de cuando se está construyendo. */
function Poniendo({ p }: { p: Partida }) {
  const q = p.pone!, quita = q === 'quitar', d = quita ? null : PIEZA[q], alto = () => { p.mandos.abajo = false; };
  return <><div className="poniendo placa"><Icono q={quita ? 'signo:quitar' : `pieza:${q}`} t={2.4} /><span><b>{quita ? 'Quitar' : d!.nombre}</b>{d ? <Cuesta pide={d.pide} hay={p.yo.bolsa} chico /> : <small>Te regresa parte del material</small>}{enPc && <small>Clic o <Tecla>E</Tecla> {quita ? 'para quitar' : 'para poner'} · <Tecla>Esc</Tecla> para terminar</small>}</span><Boton onClick={() => p.dejaDePoner()}>Listo</Boton></div>
    {!enPc && <div className="dedo"><button type="button" className="bt accionar si" aria-label={quita ? 'Quitar' : 'Poner'} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); p.mandos.abajo = p.mandos.recien = true; vibra(8); }} onPointerUp={alto} onPointerCancel={alto}><Icono q={quita ? 'signo:quitar' : 'signo:construir'} t={2.6} /><b>{quita ? 'Quitar' : 'Poner'}</b></button><p className="que">{quita ? 'O toca lo que quieras quitar' : 'O toca dónde la quieres'}</p></div>}</>;
}
function Palanca({ p }: { p: Partida }) {
  const r = useRef<HTMLDivElement>(null); useEffect(() => { const d = r.current!, M = p.mandos; M.radio = medida().rem * 3.2; M.alPalanca = q => { d.classList.toggle('va', !!q); if (q) { d.style.left = `${q.x}px`; d.style.top = `${q.y}px`; d.style.setProperty('--x', `${q.dx}px`); d.style.setProperty('--y', `${q.dy}px`); } else d.removeAttribute('style'); }; return () => { M.alPalanca = null; }; }, [p]); return <div ref={r} className="palanca" aria-hidden="true"><i /></div>;
}
function Consejo({ p }: { p: Partida }) {
  const camina = p.consejo === 'camina'; if (p.consejo === 'navega') return <p className="consejo placa">{enPc ? <><span className="cruz"><Tecla>W</Tecla><Tecla>A</Tecla><Tecla>S</Tecla><Tecla>D</Tecla></span>para llevar el timón. Con <Tecla>M</Tecla> ves la carta</> : <>Arrastra el dedo para llevar el timón</>}</p>; return <p className="consejo placa">{camina ? enPc ? <><span className="cruz"><Tecla>W</Tecla><Tecla>A</Tecla><Tecla>S</Tecla><Tecla>D</Tecla></span>para caminar</> : <>Arrastra el dedo para caminar</> : enPc ? <>Acércate a un tronco y pica <Tecla>E</Tecla> o haz clic</> : <>Acércate a un tronco y tócalo, o usa el botón grande</>}</p>;
}
