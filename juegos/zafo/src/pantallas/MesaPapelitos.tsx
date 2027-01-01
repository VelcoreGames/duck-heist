import { useEffect, useRef, useState, type FormEvent } from 'react';
import { POR_LA_DERECHA, POR_LA_IZQUIERDA, brinca, despide, estalla, sacude } from '../efectos';
import { lugar } from '../lugar';
import type { DeMesa } from '../mesas';
import { Aro } from '../piezas/Aro';
import { Titulo } from '../piezas/Baraja';
import { Equipo } from '../piezas/Equipo';
import { tiembla, useCuenta } from '../reloj';
import { suena } from '../sonidos';
import { R } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';
import { J } from '../textosMesas';

const leer = <V,>(clave: string, si: V): V => { try { return JSON.parse(sessionStorage.getItem(clave) ?? '') as V ?? si; } catch { return si; } };
const guardar = (clave: string, v: unknown) => { try { sessionStorage.setItem(clave, JSON.stringify(v)); } catch { /* sin permiso */ } };

/** Papelitos: los mismos papeles en tres vueltas, explicando, con mímica y con una palabra. */
export function Papelitos({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, ahora, estado: { yo, sala } } = d, { que = 'escribir', equipos = [[], []], toca = 0, seg = 45, quedan = 0 } = m.dato;
  const mia = m.turno === yo.id, mi = equipos.findIndex(e => e.includes(yo.id)), v = J.vueltas[m.mano - 1], hasta = new Date(m.desde).getTime() + seg * 1000, x = m.ultimo;
  if (que === 'escribir') return <>
    <Titulo t={mio?.listo ? J.echaste : J.escribe(m.dato.cada ?? 3)} sub={!mio?.juega ? B.entras : mio.listo ? undefined : J.escribeSub} />
    {mio?.juega && !mio.listo && <Escribir key={sala.id} clave={`mdu_papeles_${sala.id}`} cada={m.dato.cada ?? 3} ocupado={ocupado} echar={papeles => hacer('escribir', { papeles })} />}
    <Equipos d={d} />
  </>;
  if (que === 'corre' && mia && m.papeles) return <Sacar key={m.paso} d={d} papeles={m.papeles} hasta={hasta} clave={`mdu_saca_${sala.id}_${m.paso}`} />;
  const vuelta = <p className="vuelta"><b>{v.t}</b><span>{v.d}</span></p>;
  if (que === 'corre') return <>
    <Titulo t={mi === toca ? J.tuAdivinas : J.leTocaA(nombre(m.turno))} sub={!mio?.juega ? B.entras : mi === toca ? undefined : J.ellosAdivinan} />
    {vuelta}<div className="crece" /><Aro key={m.desde} hasta={hasta} dura={seg} ahora={ahora} /><div className="crece" /><Equipos d={d} />
  </>;
  return <>
    {x?.que === 'leyo' && <div className="pano leidos" key={m.paso}><b>{cronicaMesa(m.juego, x, yo.id, nombre)}</b>{!!x.papeles?.length && <ul aria-label={J.leyeron}>{x.papeles.map((t, i) => <li key={i} style={{ animationDelay: `${0.1 * i}s` }}>{t}</li>)}</ul>}</div>}
    <Titulo t={mia ? J.teTocaA : J.leTocaA(nombre(m.turno))} sub={!mio?.juega ? B.entras : mia ? J.tienen(seg) : mi === toca ? J.tuAdivinas : J.suTurno} />
    {vuelta}
    <p className="suave centrado">{J.enSombrero}: {J.quedanP(quedan).replace(/^Quedan? /, '')}</p>
    <div className="crece" /><Equipos d={d} />
    {mia && <button type="button" className="boton amarillo" data-suena="empieza" disabled={ocupado} onClick={() => hacer('empezar')}>{J.empezar}</button>}
  </>;
}

function Equipos({ d: { m, nombre, estado: { yo } } }: { d: DeMesa }) {
  const { equipos = [], puntos = [0, 0], toca, que } = m.dato;
  return <div className="equipos">{equipos.map((e, i) => <section key={i} data-de={i} data-va={(que !== 'escribir' && i === toca) || undefined}><h2><Equipo de={i} /><span className="solo-voz">{J.equipo(i)}</span><span aria-hidden="true">{J.equipoCorto(i)}</span><b>{puntos[i]}</b></h2><p>{e.map((id, n) => (id === yo.id ? (n ? 'tú' : 'Tú') : nombre(id))).join(', ')}</p></section>)}</div>;
}

function Escribir({ clave, cada, ocupado, echar }: { clave: string; cada: number; ocupado: boolean; echar: (l: string[]) => Promise<boolean> }) {
  const [l, setL] = useState<string[]>(() => leer(clave, Array<string>(cada).fill(''))), form = useRef<HTMLFormElement>(null), van = Array.from({ length: cada }, (_, i) => l[i] ?? ''), listo = van.every(t => t.trim().length > 1);
  const mandar = async (e: FormEvent) => {
    e.preventDefault();
    if (!listo) { [...form.current!.querySelectorAll('input')].find(i => i.value.trim().length < 2)?.focus(); return; }
    if (!ocupado && await echar(van.map(t => t.trim()))) guardar(clave, null);
  };
  return <form ref={form} className="papeles" onSubmit={mandar}>
    {van.map((t, i) => <label key={i}><span className="solo-voz">{J.papel(i + 1)}</span><input className="papelito" value={t} maxLength={40} placeholder={J.papelEj[i]} autoComplete="off" autoFocus={i === 0 && lugar === 'pc'} enterKeyHint={i < cada - 1 ? 'next' : 'done'} onChange={e => { const n = van.map((y, k) => (k === i ? e.target.value : y)); setL(n); guardar(clave, n); }} /></label>)}
    <button type="submit" className="boton amarillo" data-suena="lanza" disabled={ocupado || !listo}>{J.echar}</button>
  </form>;
}

interface Saco { si: number[]; pasados: number[]; }
/** El turno de quien saca: un papelito a la vez. Lo que va se guarda, por si se recarga la página a la mitad. */
function Sacar({ d, papeles, hasta, clave }: { d: DeMesa; papeles: { i: number; t: string }[]; hasta: number; clave: string }) {
  const { m, hacer, ahora } = d, [otra, setOtra] = useState(0), [saco, setSaco] = useState<Saco>(() => leer(clave, { si: [], pasados: [] })), [cerro, setCerro] = useState(false);
  const n = useCuenta(hasta, ahora), acabo = n === 0, v = J.vueltas[m.mano - 1], papel = useRef<HTMLDivElement>(null), van = useRef<HTMLElement>(null), antes = useRef(n);
  // Los que se pasan regresan al final, en el orden en que se pasaron.
  const faltan = papeles.filter(p => !saco.si.includes(p.i)), orden = [...faltan.filter(p => !saco.pasados.includes(p.i)), ...saco.pasados.map(i => faltan.find(p => p.i === i)).filter(p => !!p)], va = orden[0];
  const terminar = async (si: number[]) => { setCerro(true); if (!(await hacer('acabe', { si }))) setTimeout(() => { setCerro(false); setOtra(n => n + 1); }, 900); };
  const poner = (s: Saco) => { guardar(clave, s); setSaco(s); };
  const atino = () => {
    if (!va || cerro) return;
    estalla(papel.current, ['#36cc80', '#fff', '#ffc42e'], 16); despide(papel.current, POR_LA_DERECHA, 260); brinca(van.current);
    const si = [...saco.si, va.i];
    poner({ si, pasados: saco.pasados.filter(i => i !== va.i) });
    if (acabo || si.length >= papeles.length) void terminar(si);
  };
  const pasar = () => {
    if (!va || cerro) return;
    if (acabo) return void terminar(saco.si);
    despide(papel.current, POR_LA_IZQUIERDA, 260); poner({ ...saco, pasados: [...saco.pasados.filter(i => i !== va.i), va.i] });
  };
  useEffect(() => {
    if (antes.current === n) return;
    antes.current = n;
    if (n === 0) { suena('vencida'); tiembla([200, 80, 200]); sacude(papel.current, 10); } else if (n <= 5) suena('tic', { db: n <= 3 ? 2 : -2 });
  }, [n]);
  // Si se recargó cuando ya no quedaban, o nadie contestó por el último, se manda lo que va.
  const seguro = useCuenta(hasta + 5500, ahora) === 0;
  useEffect(() => { if ((!va || seguro) && !cerro) void terminar(saco.si); }, [!va, seguro, otra]);
  return <>
    <div className="sacar-arriba"><Aro hasta={hasta} dura={m.dato.seg ?? 45} ahora={ahora} /><p className="vuelta"><b>{v.t}</b><span>{v.d}</span></p></div>
    <div ref={papel} key={va?.i ?? 'fin'} className="papelito grande" data-acabo={acabo || undefined}>{va ? va.t : J.yaNoHay}</div>
    <p className="centrado" role="status"><b ref={van} className="saco-van">{acabo && va ? J.deUltima : J.van(saco.si.length)}</b></p>
    <div className="crece" />
    {va && <><button type="button" className="boton verde" data-suena="puntos" disabled={cerro} onClick={atino}>{acabo ? J.siUltima : J.leAtinaron}</button><button type="button" className="enlace" data-suena="paso" disabled={cerro || (!acabo && orden.length < 2)} onClick={pasar}>{acabo ? J.noUltima : J.pasar}</button></>}
    <span className="solo-voz" role="timer">{acabo ? R.seAcabo : ''}</span>
  </>;
}
