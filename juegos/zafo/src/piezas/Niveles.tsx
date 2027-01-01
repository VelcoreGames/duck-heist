import { useState } from 'react';
import { esMayor } from '../mayor';
import { codigoDe } from '../nube';
import type { Estado, Nivel } from '../tipos';
import { esCaliente, mensajeError } from '../textos';
import { M } from '../textosNuevos';
import type { Conexion } from '../useSala';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { Mayor } from './Mayor';

const nivelDe = ({ yo }: Estado): Nivel => (yo.aceptaPicantes ? yo.nivel : 0);
/** Cómo va lo de las cartas calientes, en una línea. Nunca dice qué escogió la otra persona, solo si ya escogió. */
export function comoVanNiveles(estado: Estado): string {
  const { sala, yo, jugadores } = estado, otro = jugadores.find(j => j.id !== yo.id), mio = nivelDe(estado);
  if (sala.estado !== 'espera' && sala.nivel) return M.juegan(M.niveles[sala.nivel].t);
  if (!otro) return mio ? M.tuNivel(M.niveles[mio].t) : M.extrasSub;
  if (mio) return otro.aceptaPicantes ? M.listos : `${M.tuNivel(M.niveles[mio].t)}. ${M.faltaOtro(otro.nombre)}`;
  return otro.aceptaPicantes ? M.yaEscogio(otro.nombre) : M.extrasSub;
}

/** Cada quien escoge en secreto hasta dónde llegar. Se juega con lo más bajo de los dos. */
export function HojaNivel({ estado, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const [mayor, setMayor] = useState(esMayor), [error, setError] = useState(''), [ocupado, setOcupado] = useState(false), mio = nivelDe(estado);
  const escoger = async (n: Nivel) => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await conexion.accion('nivel', { p_sala: estado.sala.id, p_nivel: n }); alCerrar(); }
    catch (e) { setError(mensajeError(codigoDe(e))); setOcupado(false); }
  };
  return (
    <Hoja titulo={mayor ? M.hastaDonde : M.extras} alCerrar={alCerrar}>
      {!mayor ? <Mayor que={M.edadCalientes} si={() => setMayor(true)} no={alCerrar} /> : <>
        <p className="suave">{M.hastaDondeSub}</p>
        {error && <Falla>{error}</Falla>}
        <div className="niveles">{M.niveles.map(({ n, t, d }) => (
          <button key={n} type="button" className="nivel" data-suena="voto" aria-pressed={n > 0 && mio === n} disabled={ocupado} onClick={() => escoger(n)}>
            <span className="chiles" aria-hidden="true">{[1, 2, 3].map(i => <i key={i} data-si={i <= n || undefined} />)}</span><span><b>{t}</b><small>{d}</small></span>
          </button>
        ))}</div>
        <p className="suave">{M.cambiarSub}</p>
      </>}
    </Hoja>
  );
}

/** El cuadro de la espera: cómo va, y el botón para escoger. */
export function PanelNivel({ estado, conexion }: { estado: Estado; conexion: Conexion }) {
  const [ver, setVer] = useState(false), mio = nivelDe(estado), obliga = esCaliente(estado.sala.tipo);
  return (
    <section className="panel caliente">
      <div className="entre"><span><strong>{obliga ? M.hastaDonde : M.extras}</strong><small className={mio || estado.jugadores.some(j => j.aceptaPicantes) ? 'nota-picante' : undefined} role="status">{comoVanNiveles(estado)}</small></span>{(mio > 0 || !obliga) && <button type="button" className="chico" onClick={() => setVer(true)}>{mio ? M.cambiarNivel : M.escogerCorto}</button>}</div>
      {!mio && obliga && <button type="button" className="boton amarillo" onClick={() => setVer(true)}>{M.escoger}</button>}
      {ver && <HojaNivel estado={estado} conexion={conexion} alCerrar={() => setVer(false)} />}
    </section>
  );
}
