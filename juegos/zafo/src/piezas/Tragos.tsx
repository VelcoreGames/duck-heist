import { useContext, useState } from 'react';
import { esMayor } from '../mayor';
import { codigoDe } from '../nube';
import { Explicando } from '../pantallas';
import type { Estado } from '../tipos';
import { lista, mensajeError } from '../textos';
import { M } from '../textosNuevos';
import { tragosDe } from '../tragos';
import type { Conexion } from '../useSala';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { Mayor } from './Mayor';
import { Renglones } from './Renglon';

export const Vaso = ({ tam = 22 }: { tam?: number }) => <svg className="vaso" width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 4h14l-2.2 16H7.2Z M6.2 11h11.6" /></svg>;

/** El modo tragos: prenderlo para toda la sala, y decir si uno no toma. */
export function HojaTragos({ estado: { sala, yo }, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const [mayor, setMayor] = useState(esMayor), [error, setError] = useState(''), [ocupado, setOcupado] = useState(false);
  const poner = async (que: 'tragos' | 'sin_alcohol', p_si: boolean) => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await conexion.accion(que, { p_sala: sala.id, p_si }); }
    catch (e) { setError(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  const llave = (t: string, sub: string, va: boolean, que: 'tragos' | 'sin_alcohol') => <label className="renglon interruptor"><span className="renglon-texto"><b>{t}</b><small>{sub}</small></span><input type="checkbox" role="switch" checked={va} disabled={ocupado} onChange={e => poner(que, e.target.checked)} /></label>;
  return (
    <Hoja titulo={M.tragos} alCerrar={alCerrar}>
      {!mayor ? <Mayor que={M.edadTragos} si={() => setMayor(true)} no={alCerrar} /> : <>
        {error && <Falla>{error}</Falla>}
        <Renglones>{llave(M.paraTodos, M.tragosSub, sala.tragos, 'tragos')}{llave(M.sinAlcohol, M.sinAlcoholSub, yo.sinAlcohol, 'sin_alcohol')}</Renglones>
        <p className="suave">{M.nota}</p>
      </>}
    </Hoja>
  );
}

/** Alguien prendió el modo tragos: a cada quien se le pregunta su edad una vez. Si alguien no es mayor, se apaga para todos. */
export function AvisoTragos({ estado: { sala }, conexion }: { estado: Estado; conexion: Conexion }) {
  const [mayor, setMayor] = useState(esMayor), [ocupado, setOcupado] = useState(false), explicando = useContext(Explicando);
  if (!sala.tragos || mayor || explicando || esMayor()) return null;
  const apagar = async () => { if (ocupado) return; setOcupado(true); try { await conexion.accion('tragos', { p_sala: sala.id, p_si: false }); } catch { /* se vuelve a preguntar */ } finally { setOcupado(false); } };
  return <Hoja titulo={M.tragos} alCerrar={apagar} sinCerrar><Mayor que={`${M.edadTragos} ${M.siNo}`} ocupado={ocupado} si={() => setMayor(true)} no={apagar} /></Hoja>;
}

/** A quién le toca, al cerrar cada ronda o cada mano. */
export function Reparte({ estado }: { estado: Estado }) {
  const t = tragosDe(estado), tu = (id: string) => (id === estado.yo.id ? 'tú' : estado.jugadores.find(j => j.id === id)?.nombre ?? '');
  if (!t) return null;
  const yoPrimero = (ids: string[]) => [...ids].sort((a, b) => Number(b === estado.yo.id) - Number(a === estado.yo.id)).map(tu);
  const nombres = (ids: string[]) => { const l = yoPrimero(ids); return l.length > 1 && l[0] === 'tú' ? lista(['Tú', ...l.slice(1)]) : lista(l); };
  return <>
    {(t.toman.length > 0 || t.retos.length > 0 || !t.agua) && <section className="tragos"><h2><Vaso />{t.toman.length || t.retos.length ? M.aQuienToca : M.nadieToma}</h2>
      {(t.toman.length > 0 || t.retos.length > 0) && <ul>{t.toman.map(x => <li key={x.n}>{M.toma(nombres(x.ids), x.n)}<small>{M.oReto(x.reto)}</small></li>)}{t.retos.map(x => <li key={x.id}>{M.retoDe(tu(x.id), x.reto)}</li>)}</ul>}</section>}
    {t.agua && <section className="tragos" data-agua><h2><Vaso />{M.agua}</h2><p>{M.aguaSub}</p></section>}
  </>;
}
