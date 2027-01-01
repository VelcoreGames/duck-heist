import { useEffect, useState } from 'react';
import { codigoDe, llamar } from '../nube';
import { Falla } from '../piezas/Falla';
import { Hoja } from '../piezas/Hoja';
import { Icono, type NombreIcono } from '../piezas/Icono';
import { CARTAS } from '../cartas';
import { TARJETAS } from '../tarjetas';
import { A } from '../textosAjustes';
import { mensajeError, modoDe } from '../textos';
import type { Tipo } from '../tipos';

interface Juego { tipo: Tipo; empezadas: number; acabadas: number; dejadas: number; celular: number; gente: number | null; avance: number | null; }
interface Opinion { id: number; dia: string; cara: number; texto: string; tipo: Tipo | null; version: string | null; }
interface Cuentas { juegos: Juego[]; largos: number[]; caras: number[]; opiniones: Opinion[]; malas: { de: string; num: number; veces: number }[]; }
const DIAS = [7, 30, 90], CARAS: NombreIcono[] = ['caraMal', 'caraRegular', 'cara'];
const parte = (n: number, de: number) => (de ? Math.round((100 * n) / de) : 0), fecha = (d: string) => new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

/** Una barra de cero a cien. La parte vacía es un tono más oscuro del mismo color. */
const Barra = ({ n }: { n: number }) => <span className="medida" aria-hidden="true"><i style={{ width: `${n}%` }} /></span>;

/** Cuánto se juega cada cosa, hasta dónde llegan y qué opinan. Solo lo ve quien hizo el juego: la base no se lo contesta a nadie más. */
export function ComoVa({ alCerrar }: { alCerrar: () => void }) {
  const [dias, setDias] = useState(30), [c, setC] = useState<Cuentas | null>(null), [error, setError] = useState('');
  useEffect(() => {
    let vivo = true;
    setError('');
    llamar<Cuentas>('como_va', { p_dias: dias }, { crear: false }).then(r => { if (vivo) setC(r); }, e => { if (vivo) setError(mensajeError(codigoDe(e))); });
    return () => { vivo = false; };
  }, [dias]);
  const suma = (k: 'empezadas' | 'acabadas' | 'dejadas' | 'celular') => c!.juegos.reduce((s, j) => s + j[k], 0), cerradas = (j: Juego) => j.acabadas + j.dejadas;
  return (
    <Hoja titulo={A.comoVa} completa alCerrar={alCerrar}>
      <p className="suave">{A.soloTu}</p>
      <div className="opciones" role="group" aria-label={A.periodo}>{DIAS.map(d => <button key={d} type="button" className="opcion" data-suena="voto" aria-pressed={d === dias} onClick={() => setDias(d)}>{A.dias(d)}</button>)}</div>
      {error ? <Falla>{error}</Falla> : !c ? <p role="status">{A.cargando}</p> : <>
        {!c.juegos.length ? <p>{A.nadaAun}</p> : <>
          <dl className="cifras">
            <div><dt>{A.partidas}</dt><dd>{suma('empezadas').toLocaleString('es-MX')}</dd></div>
            <div><dt>{A.completas}</dt><dd>{suma('acabadas') + suma('dejadas') ? `${parte(suma('acabadas'), suma('acabadas') + suma('dejadas'))}%` : '–'}</dd></div>
            <div><dt>{A.enUno}</dt><dd>{suma('celular').toLocaleString('es-MX')}</dd></div>
          </dl>
          <section className="columna cuentas" aria-label={A.porJuego}>
            <h3 className="subtitulo">{A.porJuego}</h3><p className="suave">{A.porJuegoSub}</p>
            <ul>{c.juegos.map(j => (
              <li key={j.tipo}>
                <div className="cuentas-juego"><b>{modoDe(j.tipo).t}</b><span>{cerradas(j) ? `${parte(j.acabadas, cerradas(j))}%` : '–'}</span></div>
                <Barra n={parte(j.acabadas, cerradas(j))} />
                <small>{[cerradas(j) ? A.detalle(j.empezadas, j.acabadas, j.dejadas) : `${j.empezadas}, ${A.sigue}`, j.gente && A.gente(j.gente), j.avance !== null && A.seDejan(j.avance)].filter(Boolean).join('. ')}.</small>
              </li>
            ))}</ul>
          </section>
          <section className="columna cuentas" aria-label={A.cuantoEscogen}>
            <h3 className="subtitulo">{A.cuantoEscogen}</h3>
            <ul>{c.largos.map((n, i) => { const de = c.largos.reduce((s, x) => s + x, 0); return <li key={i}><div className="cuentas-juego"><b>{[A.largos['-1'], A.largos['0'], A.largos['1']][i]}</b><span>{parte(n, de)}%</span></div><Barra n={parte(n, de)} /></li>; })}</ul>
          </section>
        </>}
        <section className="columna cuentas" aria-label={A.opiniones}>
          <h3 className="subtitulo">{A.opiniones}</h3>
          {c.caras.some(Boolean) ? <dl className="cifras">{c.caras.map((n, i) => <div key={i}><dt><Icono de={CARAS[i]} tam={28} />{A.caras[i]}</dt><dd>{n}</dd></div>)}</dl> : <p className="suave">{A.sinOpiniones}</p>}
          <ul className="opiniones-van">{c.opiniones.map(o => <li key={o.id}><Icono de={CARAS[o.cara - 1]} tam={28} /><div><p>{o.texto || A.sinTexto}</p><small>{[o.tipo ? modoDe(o.tipo).t : A.deZafo, fecha(o.dia), o.version && A.version(o.version)].filter(Boolean).join(' · ')}</small></div></li>)}</ul>
        </section>
        {!!c.malas.length && <section className="columna cuentas" aria-label={A.malas}>
          <h3 className="subtitulo">{A.malas}</h3><p className="suave">{A.malasSub}</p>
          <ul>{c.malas.map(m => <li key={m.de + m.num}><div className="cuentas-juego"><b>{(m.de === 'carta' ? CARTAS[m.num]?.texto : TARJETAS[m.num]?.nombre) ?? `#${m.num}`}</b><span>{A.veces(m.veces)}</span></div></li>)}</ul>
        </section>}
      </>}
      <button type="button" className="boton amarillo" onClick={alCerrar}>{A.listo}</button>
    </Hoja>
  );
}
