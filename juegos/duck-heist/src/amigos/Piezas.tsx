// Los pedazos de la lista de amigos que se usan en varias pantallas: un renglón, la tarjeta de invitación, la lista para
// invitar desde la sala y el letrero que sale a media partida.
import type { ReactNode } from 'react';
import { useMenus } from '../menus/contexto';
import { Pollito } from '../menus/dibujos';
import { Boton } from '../menus/piezas';
import { Pasaste } from '../marcas/Piezas';
import { andaEn, mismo, useAmigos, type Amigo, type Lista } from './amigos';

export const INVITE = { mandada: 'Invitación mandada', viene: 'Ya viene', no: 'Ahora no puede' } as const;

/** Un renglón: su pollito, su nombre, una línea de estado y lo que puedes hacer. Con `abre`, tocar su nombre enseña sus marcas. */
export function Renglon({ aspecto, nombre, texto, lejos, tono, abre, children }: { aspecto: string; nombre: string; texto: string; lejos?: boolean; tono?: 'invita' | 'pide'; abre?(): void; children: ReactNode }) {
  const { amplio } = useMenus();
  return <li className="mn-fila am-fila" data-lejos={lejos || undefined} data-tono={tono}>
    <Pollito aspecto={aspecto} ancho={amplio ? 88 : 58} /><span>{abre ? <Boton id={'cara-' + nombre} tipo="limpio" className="am-nombre" aria-label={`${nombre}, ${texto.toLowerCase()}. Ver sus marcas`} onClick={abre}><b>{nombre}</b><small>{texto}</small></Boton> : <><b>{nombre}</b><small>{texto}</small></>}</span><div>{children}</div></li>;
}

/** Quien te invitó, encima de la guarida. */
export function Tarjeta() {
  const { a, amplio } = useMenus(), i = useAmigos().invitan[0]; if (!i) return null;
  return <section className="am-tarjeta" role="status" key={i.u + i.codigo}><Pollito aspecto={i.aspecto} ancho={amplio ? 92 : 56} vida /><p><b>{i.u}</b> te invita a su sala</p>
    <div><Boton id="invita-entrar" tipo="oro" onClick={() => void a.contestarInvitacion(i.u, true)}>Entrar</Boton><Boton id="invita-no" onClick={() => void a.contestarInvitacion(i.u, false)}>Ahora no</Boton></div></section>;
}

/** Toda tu lista, para invitar desde la sala de espera. `aqui`: quienes ya entraron. */
export function ListaParaInvitar({ codigo, aqui, manda }: { codigo: string; aqui: string[]; manda(): void }) {
  const { a } = useMenus(), l = useAmigos(), faltan = l.amigos.filter(q => !aqui.includes(q.u.toLowerCase()));
  return <div className="mn-velo mn-encima" data-capa tabIndex={-1}><section className="mn-ventana am-ventana" role="dialog" aria-modal="true" aria-labelledby="am-invita">
    <h2 id="am-invita">Invitar amigos</h2>
    {faltan.length ? <ul className="am-lista mn-desliza" data-desliza>{faltan.map(q => <Renglon key={q.u} aspecto={q.aspecto} nombre={q.u} texto={q.invite === 'no' ? INVITE.no : andaEn(q.haciendo)} lejos={!q.haciendo}><BotonInvitar q={q} codigo={codigo} /></Renglon>)}</ul>
      : <p className="am-vacia">{l.amigos.length ? 'Todos tus amigos ya están en la sala.' : 'Todavía no tienes amigos en tu lista. Mándales el enlace de la sala y agrégalos cuando entren.'}</p>}
    <footer><Boton id="cancelar" principal={!faltan.length} onClick={() => a.volver()}>Cerrar</Boton><Boton id="mandar-otro" tipo="oro" onClick={manda}>Mandar enlace</Boton></footer>
  </section></div>;
}
function BotonInvitar({ q, codigo }: { q: Amigo; codigo: string }) {
  const { a } = useMenus();
  return q.invite && q.invite !== 'no' ? <em>{INVITE[q.invite]}</em> : <Boton id={'invitar-' + q.u} tipo={q.haciendo ? 'oro' : 'secundario'} aria-label={`Invitar a ${q.u}`} onClick={() => void a.invitar(q.u, codigo)}>{q.invite === 'no' ? 'Otra vez' : 'Invitar'}</Boton>;
}

/** Un amigo conectado, parado en un lugar libre de la sala: todo el lugar lo invita. */
export function Invita({ q, codigo }: { q: Amigo; codigo: string }) {
  const { a, amplio } = useMenus(), dibujo = <Pollito aspecto={q.aspecto} ancho={amplio ? 172 : 92} vida={q.invite === 'viene'} />;
  return q.invite && q.invite !== 'no' ? <>{dibujo}<b>{q.u}</b><small>{INVITE[q.invite]}</small></>
    : <Boton id={'invitar-' + q.u} tipo="limpio" className="am-lugar" aria-label={`Invitar a ${q.u}`} onClick={() => void a.invitar(q.u, codigo)}>{dibujo}<b>{q.u}</b><small className="am-chip">{q.invite === 'no' ? 'Otra vez' : 'Invitar'}</small></Boton>;
}

const porAgregar = (l: Lista, u: string) => !!u && l.estado === 'lista' && !mismo(u, l.yo) && !l.amigos.some(q => mismo(q.u, u));
const queHace = (l: Lista, u: string) => l.piden.some(q => mismo(q.u, u)) ? 'Aceptar' : 'Agregar';
/** El nombre de quien ya está en la sala. Si tiene cuenta y no es tu amigo, el nombre mismo lo agrega. */
export function Nombre({ u, nombre, texto }: { u: string; nombre: string; texto: string }) {
  const { a } = useMenus(), l = useAmigos(), que = queHace(l, u);
  if (!porAgregar(l, u) || l.pedi.some(q => mismo(q, u))) return <><b>{nombre}</b><small>{porAgregar(l, u) ? 'Solicitud mandada' : texto}</small></>;
  return <Boton id={'agregar-' + u} tipo="limpio" className="am-lugar" aria-label={`${que} a ${u} como amigo`} onClick={() => void a.agregar(u)}><b>{nombre}</b><small className="am-chip">{que}</small></Boton>;
}
/** Al terminar: con quién jugaste y todavía no es tu amigo. */
export function AgregarA({ gente }: { gente: string[] }) {
  const { a } = useMenus(), l = useAmigos(), quienes = gente.filter(u => porAgregar(l, u)); if (!quienes.length) return null;
  return <div className="am-final">{quienes.map(u => l.pedi.some(q => mismo(q, u)) ? <em key={u}>Solicitud mandada a {u}</em>
    : <Boton key={u} id={'agregar-' + u} aria-label={`${queHace(l, u)} a ${u} como amigo`} onClick={() => void a.agregar(u)}>{queHace(l, u)} a {u}</Boton>)}</div>;
}

/** A media partida: dice quién te invitó, o a quién acabas de pasar en Sin fin, y se quita solo. La tarjeta te espera en la guarida. */
export function Letrero() {
  const { letrero } = useAmigos(); if (!letrero) return <Pasaste />;
  return <div className="am-letrero" data-pieza="invitacion" role="status"><b>{letrero}</b><span>te invita a su sala. Te espera en la guarida.</span></div>;
}
