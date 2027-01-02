import { useCallback, useEffect, useRef, useState } from 'react';
import { brinca } from '../efectos';
import { codigoDe, llamar } from '../nube';
import { suena } from '../sonidos';
import { T, lista, maximoDe, mensajeError } from '../textos';
import { G } from '../textosGente';
import type { Conocido, Estado } from '../tipos';
import type { Conexion } from '../useSala';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { Cara } from './Persona';

/** ¿Cabe alguien más? */
export const hayLugar = ({ sala, jugadores }: Estado) => sala.estado !== 'terminada' && jugadores.filter(j => j.activo).length < (sala.modo === 'pareja' ? 2 : sala.estado === 'jugando' ? maximoDe(sala.tipo) : 10);

/** La gente con la que ya jugué y cómo va cada quien en esta sala. Se vuelve a pedir cuando entra o sale alguien, o cuando alguien contesta. */
function useGente({ sala, jugadores, invitados = [] }: Estado, conexion: Conexion) {
  const [gente, setGente] = useState<Conocido[] | null>(null), [dice, setDice] = useState(''), [error, setError] = useState(''), ocupado = useRef(false);
  const cambio = `${jugadores.filter(j => j.activo).length} ${invitados.length} ${invitados.filter(i => i.no).length}`;
  const traer = useCallback(() => llamar<{ gente: Conocido[] }>('gente', { p_sala: sala.id }, { crear: false }).then(r => setGente(r.gente), () => setGente(g => g ?? [])), [sala.id]);
  useEffect(() => { void traer(); }, [cambio, traer]);
  const invitar = async (a: Conocido[]) => {
    if (ocupado.current || !a.length) return;
    ocupado.current = true; setError(''); setDice('');
    const ids = a.map(q => q.id), pone = (como: Conocido['como']) => setGente(g => g?.map(q => (ids.includes(q.id) ? { ...q, como } : q)) ?? g);
    pone('invitada'); suena('lanza');
    try {
      await conexion.accion('invitar', { p_sala: sala.id, p_gente: ids });
      const sin = a.filter(q => !q.avisa).map(q => q.nombre);
      setDice(sin.length ? G.sinAviso(lista(sin)) : a.length > 1 ? G.enviadas : G.leLlego(a[0].nombre));
    } catch (e) { pone(null); setError(mensajeError(codigoDe(e))); }
    finally { ocupado.current = false; }
  };
  const quitar = async (q: Conocido) => { setGente(g => g?.filter(x => x.id !== q.id) ?? g); await llamar('gente_quitar', { p_id: q.id }, { crear: false }).catch(() => void traer()); };
  return { gente, dice, error, invitar, quitar, faltan: gente?.filter(q => q.como !== 'aqui') ?? [] };
}

/** En la espera: las caras de con quienes ya jugó. Se toca una y le llega la invitación. */
export function TiraGente({ estado, conexion }: { estado: Estado; conexion: Conexion }) {
  const { faltan, dice, error, invitar, quitar, gente } = useGente(estado, conexion), [todos, setTodos] = useState(false);
  if (!faltan.length || !hayLugar(estado)) return null;
  const antes = faltan.filter(q => q.deAntes && !q.como), pareja = estado.sala.modo === 'pareja';
  return (
    <section className="ya-jugaron" aria-label={G.yaJugaron}>
      <div className="entre"><h2 className="subtitulo">{G.yaJugaron}</h2>{faltan.length > 4 && <button type="button" className="chico" onClick={() => setTodos(true)}>{G.verTodos}</button>}</div>
      <div className="tira-gente">{faltan.slice(0, 12).map(q => (
        <button key={q.id} type="button" data-suena="" data-como={q.como ?? undefined} disabled={!!q.como} aria-label={q.como ? `${q.nombre}: ${q.como === 'no' ? G.ahoritaNo : G.enviada}` : G.invitarA(q.nombre)} onClick={e => { brinca(e.currentTarget.firstElementChild); void invitar([q]); }}>
          <span className="tira-cara"><Cara i={q.id % 10} cual={q.cara ?? q.id % 20} color={q.color ?? q.id % 10} grande />{q.como !== 'no' && <i><Icono de={q.como ? 'listo' : 'mas'} tam={14} /></i>}</span>
          <b>{q.nombre}</b><small>{q.como === 'no' ? G.ahoritaNo : q.como ? G.enviadaCorta : G.invitar}</small>
        </button>
      ))}</div>
      {antes.length > 1 && !pareja && <button type="button" className="enlace con-icono al-lado" data-suena="" onClick={() => void invitar(antes.slice(0, 9))}><Icono de="gente" />{G.losDeAntes}</button>}
      <p className="mensaje" role="status">{dice}</p>
      {error && <Falla>{error}</Falla>}
      {todos && <Hoja titulo={G.yaJugaron} alCerrar={() => setTodos(false)}><p className="mensaje" role="status">{dice}</p>{error && <Falla>{error}</Falla>}<Lista gente={gente!} invitar={invitar} quitar={quitar} /></Hoja>}
    </section>
  );
}

const Lista = ({ gente, invitar, quitar }: { gente: Conocido[]; invitar: (a: Conocido[]) => void; quitar: (q: Conocido) => void }) => (
  <ul className="lista-gente">{gente.map(q => (
    <li key={q.id}>
      <Cara i={q.id % 10} cual={q.cara ?? q.id % 20} color={q.color ?? q.id % 10} /><span className="nombre"><b>{q.nombre}</b><small>{q.como === 'aqui' ? G.yaEsta : q.como === 'no' ? G.ahoritaNo : q.como ? G.enviada : G.jugaron(q.veces)}</small></span>
      {!q.como && <button type="button" className="chico" data-suena="" aria-label={G.invitarA(q.nombre)} onClick={() => invitar([q])}>{G.invitar}</button>}
      <button type="button" className="equis" aria-label={G.quitar(q.nombre)} onClick={() => quitar(q)}><Icono de="cerrar" tam={18} /></button>
    </li>
  ))}</ul>
);

/** Invitar a más gente cuando ya están jugando: el enlace, y con un toque a quienes ya conoce. */
export function HojaInvitar({ estado, conexion, alCerrar, compartir, sub }: { estado: Estado; conexion: Conexion; alCerrar: () => void; compartir: () => Promise<string>; sub: string }) {
  const { gente, dice, error, invitar, quitar } = useGente(estado, conexion), [copiado, setCopiado] = useState('');
  return (
    <Hoja titulo={T.invitarMas} alCerrar={alCerrar}>
      <p>{sub}</p>
      <button type="button" className="boton amarillo con-icono" onClick={async () => setCopiado(await compartir())}><Icono de="compartir" />{T.compartir}</button>
      <p className="mensaje" role="status">{dice || copiado}</p>
      {error && <Falla>{error}</Falla>}
      {!!gente?.length && <><h3 className="subtitulo">{G.yaJugaron}</h3><Lista gente={gente} invitar={invitar} quitar={quitar} /></>}
    </Hoja>
  );
}
