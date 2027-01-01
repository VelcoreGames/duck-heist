import { useEffect, useRef, useState, type FormEvent } from 'react';
import { brinca } from '../efectos';
import { codigoDe } from '../nube';
import { componer, guardarPropias, mazosDe } from '../propias';
import { suena } from '../sonidos';
import { ERRORES, mensajeError } from '../textos';
import { H } from '../textosNoche';
import type { Estado, MazoPropio, Propia } from '../tipos';
import type { Conexion } from '../useSala';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { Icono } from './Icono';

/** Las preguntas que escribe cada quien. Salen revueltas con las del juego, sin decir de quién son. */
export function HojaPropias({ estado: { sala }, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const mazos = mazosDe(sala.tipo, sala.modo);
  const [mazo, setMazo] = useState<MazoPropio>(mazos[0]), [texto, setTexto] = useState('');
  const [mias, setMias] = useState<Propia[] | null>(null), [grupo, setGrupo] = useState(0);
  const [error, setError] = useState(''), [listo, setListo] = useState(''), [ocupado, setOcupado] = useState(false);
  const caja = useRef<HTMLTextAreaElement>(null), lista = useRef<HTMLUListElement>(null);
  const traer = async () => { const r = await conexion.accion<{ mias: Propia[]; grupo: number }>('propias', { p_sala: sala.id }); setMias(r.mias); setGrupo(r.grupo); guardarPropias(r.mias); };
  useEffect(() => { traer().catch(e => { setMias([]); setError(mensajeError(codigoDe(e))); }); }, []);
  const hacer = async (funcion: string, args: Record<string, unknown>) => {
    if (ocupado) return false;
    setOcupado(true); setError(''); setListo('');
    try { await conexion.accion(funcion, { p_sala: sala.id, ...args }); await traer(); return true; }
    catch (e) { setError(mensajeError(codigoDe(e))); return false; }
    finally { setOcupado(false); }
  };
  const agregar = async (e: FormEvent) => {
    e.preventDefault();
    const entera = componer(mazo, texto);
    if (!entera) return setError(ERRORES.pregunta_corta);
    if (await hacer('propia', { p_mazo: mazo, p_texto: entera })) { setTexto(''); setListo(H.agregada); suena('carta'); brinca(lista.current?.firstElementChild); caja.current?.focus(); }
  };
  const suyas = mias?.filter(p => p.mazo === mazo) ?? [], M = H.mazos[mazo];
  return (
    <Hoja titulo={H.propias} alCerrar={alCerrar}>
      <p className="suave">{H.propiasComo}</p>
      <div className="conocidos" role="group" aria-label={H.paraCual}>{mazos.map(m => { const n = mias?.filter(p => p.mazo === m).length ?? 0; return <button key={m} type="button" className="chico" data-suena="pestana" aria-pressed={m === mazo} onClick={() => { setMazo(m); setError(''); setListo(''); }}>{H.mazos[m].t}{n > 0 && ` (${n})`}</button>; })}</div>
      <form className="columna-corta" onSubmit={agregar} noValidate>
        <label className="etiqueta">{M.antes}<textarea ref={caja} className="campo propia" rows={2} maxLength={110} placeholder={M.ej} value={texto} enterKeyHint="done" onChange={e => setTexto(e.target.value.replace(/\n/g, ' '))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} /></label>
        {error && <Falla>{error}</Falla>}
        <button type="submit" className="boton amarillo" data-suena="" disabled={ocupado || !texto.trim()}>{H.agregar}</button>
        <p className="mensaje" role="status">{listo}</p>
      </form>
      <div className="entre"><h3 className="subtitulo">{H.tuyas}</h3>{grupo > 0 && <small className="suave">{H.enSala(grupo)}</small>}</div>
      {mias === null ? <p className="suave" role="status">{H.cargando}</p> : suyas.length === 0 ? <p className="suave">{H.sinPropias}</p> : <ul ref={lista} className="propias">{suyas.map(p => <li key={p.id}><span>{p.texto}</span><button type="button" className="redondo peligro" data-suena="paso" disabled={ocupado} aria-label={H.quitar(p.texto)} onClick={() => hacer('propia_borrar', { p_id: p.id })}><Icono de="basura" tam={20} /></button></li>)}</ul>}
      <p className="suave">{H.guardadas}</p>
    </Hoja>
  );
}
