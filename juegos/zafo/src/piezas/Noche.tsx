import { useState } from 'react';
import { favoritos, ultimos } from '../gustos';
import { codigoDe } from '../nube';
import { siguienteDe, tablaNoche } from '../noche';
import { sugerencias } from '../sugerir';
import { R, T, esDeGrandes, mensajeError, minimoDe, modoDe } from '../textos';
import { H } from '../textosNoche';
import type { Estado, Tipo } from '../tipos';
import type { Conexion } from '../useSala';
import { IconoModo } from './Trazos';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { ListaModos } from './ListaModos';
import { Cara } from './Persona';

const MAXIMO = 12, CUANTOS = 5;

/** Cómo va la noche. `gano`: lo que sumó cada quien en el juego que acaba de terminar. */
export function TablaNoche({ estado: { noche, jugadores, yo }, conUltimo = false }: { estado: Estado; conUltimo?: boolean }) {
  if (!noche) return null;
  const tabla = tablaNoche(jugadores, noche), ultimo = conUltimo ? noche.juegos.at(-1)?.puntos ?? {} : {};
  return (
    <ol className="tabla-noche">{tabla.map(j => (
      <li key={j.id} data-yo={j.id === yo.id || undefined}>
        <span className="lugar">{T.lugar(j.lugar)}</span><Cara i={jugadores.findIndex(x => x.id === j.id)} /><span className="nombre">{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</span>
        {(ultimo[j.id] ?? 0) > 0 && <span className="gano">{H.mas(ultimo[j.id])}</span>}<b>{j.puntos}</b>
      </li>
    ))}</ol>
  );
}

/** Los juegos que siguen, en orden. */
export const Siguen = ({ lista }: { lista: Tipo[] }) => <ol className="siguen">{lista.map((t, i) => <li key={t} className={`f-${modoDe(t).color}`}><span>{i + 1}</span><IconoModo tipo={t} />{modoDe(t).t}</li>)}</ol>;

/** La noche completa: la tabla, lo que sigue y el editor de la lista. */
export function HojaNoche({ estado, conexion, alCerrar, armar = false }: { estado: Estado; conexion: Conexion; alCerrar: () => void; armar?: boolean }) {
  const { sala, noche, jugadores } = estado;
  const [armando, setArmando] = useState(armar), [lista, setLista] = useState<Tipo[]>(noche?.lista ?? []);
  const [error, setError] = useState(''), [ocupado, setOcupado] = useState(false);
  const pareja = sala.modo === 'pareja', espera = sala.estado === 'espera', son = jugadores.filter(j => j.activo).length;
  const noSePuede = (t: Tipo) => (t === sala.tipo && sala.estado !== 'terminada' ? (espera ? H.primero : H.ahorita) : pareja && minimoDe(t) > 2 ? R.deTres : '');
  const tocar = (t: Tipo) => { setError(''); setLista(l => (l.includes(t) ? l.filter(x => x !== t) : l.length < MAXIMO ? [...l, t] : (setError(H.hasta12), l))); };
  // En la espera todavía puede entrar gente: se arma para los que se necesitan de menos.
  const sola = () => { setError(''); setLista(sugerencias({ gente: pareja ? 2 : espera ? Math.max(son, 4) : son, ambiente: pareja ? 'pareja' : 'fiesta', favoritos: favoritos(), ultimos: ultimos(), sirve: t => !noSePuede(t) && !(sala.familiar && esDeGrandes(t)) }).slice(0, CUANTOS).map(s => s.tipo)); };
  const guardar = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await conexion.accion('lista', { p_sala: sala.id, p_tipos: lista }); if (armar) alCerrar(); else setArmando(false); }
    catch (e) { setError(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  if (armando) return (
    <Hoja titulo={H.lista} alCerrar={alCerrar}>
      <p className="suave">{H.listaSub}</p>
      <div className="opciones"><button type="button" className="boton oscuro" data-suena="baraja" onClick={sola}>{H.armala}</button>{lista.length > 0 && <button type="button" className="boton oscuro" data-suena="paso" onClick={() => setLista([])}>{H.vaciar}</button>}</div>
      <ListaModos soloJuntos orden={lista} escoger={tocar} noSePuede={noSePuede} familiar={sala.familiar} />
      <div className="pie pegado en-columna">{error && <Falla>{error}</Falla>}<button type="button" className="boton amarillo" disabled={ocupado} onClick={guardar}>{H.listaN(lista.length)}</button></div>
    </Hoja>
  );
  return (
    <Hoja titulo={H.noche} alCerrar={alCerrar}>
      {!!noche?.juegos.length && <><h3 className="subtitulo">{H.nocheVa(noche.juegos.length)}</h3><TablaNoche estado={estado} /></>}
      <p className="suave">{H.comoSuma}</p>
      {!!noche?.lista.length && <><h3 className="subtitulo">{H.siguen}</h3><Siguen lista={noche.lista} /></>}
      <button type="button" className="boton amarillo" onClick={() => { setLista(noche?.lista ?? []); setArmando(true); }}>{noche?.lista.length ? H.editar : H.armar}</button>
    </Hoja>
  );
}

/** Lo que dice el renglón de la noche según cómo va. */
export function comoVaNoche(estado: Estado): string {
  const { noche } = estado, sigue = siguienteDe(estado);
  return [noche?.juegos.length ? H.nocheVa(noche.juegos.length) : '', sigue ? `${H.siguen}: ${noche!.lista.map(t => modoDe(t).t).join(', ')}` : ''].filter(Boolean).join('. ') || H.nocheSub;
}
