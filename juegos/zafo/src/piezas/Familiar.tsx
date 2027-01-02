import { useState } from 'react';
import { ponerFamiliar } from '../gustos';
import { codigoDe } from '../nube';
import { mensajeError } from '../textos';
import { A } from '../textosAjustes';
import { F } from '../textosFamilia';
import type { Estado } from '../tipos';
import type { Conexion } from '../useSala';
import { PanelEquipos } from './Equipos';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { Renglones } from './Renglon';
import { LetraGrande } from './Letra';
import { Voz } from './Voz';

/** El modo familiar de este celular: con él se escogen los juegos y se crean las salas. */
export const LlaveFamiliar = ({ va, cambiar }: { va: boolean; cambiar: (si: boolean) => void }) => (
  <label className="panel interruptor de-familia"><span className="con-icono al-lado"><Icono de="familia" tam={26} /><span><strong>{F.familiar}</strong><small>{va ? F.familiarSi : F.familiarSub}</small></span></span><input type="checkbox" role="switch" checked={va} onChange={e => { ponerFamiliar(e.target.checked); cambiar(e.target.checked); }} /></label>
);

export function useAjuste({ sala }: Estado, conexion: Conexion) {
  const [error, setError] = useState(''), [ocupado, setOcupado] = useState(false);
  const hacer = async (que: 'familiar' | 'equipos' | 'largo' | 'ayuda', args: Record<string, unknown>) => {
    if (ocupado) return false;
    setOcupado(true); setError('');
    try { await conexion.accion(que, { p_sala: sala.id, ...args }); return true; }
    catch (e) { setError(mensajeError(codigoDe(e))); return false; }
    finally { setOcupado(false); }
  };
  return { error, ocupado, hacer };
}
const llave = (t: string, sub: string, va: boolean, ocupado: boolean, poner: (si: boolean) => void) => <label className="renglon interruptor"><span className="renglon-texto"><b>{t}</b><small>{sub}</small></span><input type="checkbox" role="switch" checked={va} disabled={ocupado} onChange={e => poner(e.target.checked)} /></label>;

/** El modo familiar de la sala: vale para todos los que están. */
export function HojaFamiliar({ estado, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const { error, ocupado, hacer } = useAjuste(estado, conexion);
  return (
    <Hoja titulo={F.familiar} alCerrar={alCerrar}>
      {error && <Falla>{error}</Falla>}
      <Renglones>{llave(F.familiar, F.familiarSi, estado.sala.familiar, ocupado, si => { void hacer('familiar', { p_si: si }).then(ok => { if (ok) ponerFamiliar(si); }); })}</Renglones>
      <p className="suave">{F.familiarPropias}</p>
      <Renglones nombre={A.ajustes}><LetraGrande /><Voz /></Renglones>
    </Hoja>
  );
}

/** Con ayuda: el juego marca lo que se puede jugar. Es de toda la sala y empieza apagada. */
export function HojaAyuda({ estado, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const { error, ocupado, hacer } = useAjuste(estado, conexion);
  return (
    <Hoja titulo={A.ayuda} alCerrar={alCerrar}>
      {error && <Falla>{error}</Falla>}
      <Renglones>{llave(A.ayuda, A.ayudaSi, estado.sala.ayuda, ocupado, si => void hacer('ayuda', { p_si: si }))}</Renglones>
      <p className="suave">{A.ayudaDetalle}</p>
    </Hoja>
  );
}

/** Sol contra Luna: prenderlo, revolver y cambiarse de equipo. */
export function HojaEquipos({ estado, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const { error, ocupado, hacer } = useAjuste(estado, conexion), { sala, yo, jugadores } = estado, estan = jugadores.filter(j => j.activo);
  const de = [0, 1].map(i => estan.filter(j => j.bando === i).map(j => j.id)), mio = estan.find(j => j.id === yo.id)?.bando ?? 0, que = (p_que: string) => void hacer('equipos', { p_que });
  return (
    <Hoja titulo={F.equipos} alCerrar={alCerrar}>
      {error && <Falla>{error}</Falla>}
      <Renglones>{llave(F.equipos, F.equiposSub, sala.equipos, ocupado, si => que(si ? 'si' : 'no'))}</Renglones>
      {sala.equipos && <>
        <PanelEquipos de={de} yo={yo.id} nombre={id => estan.find(j => j.id === id)?.nombre ?? ''} />
        <div className="opciones"><button type="button" className="boton oscuro" data-suena="baraja" disabled={ocupado} onClick={() => que('revolver')}>{F.revolver}</button><button type="button" className="boton oscuro" disabled={ocupado} onClick={() => que('cambiarme')}>{F.pasarme(F.corto(mio === 0 ? 1 : 0))}</button></div>
        {estan.length < 4 ? <p className="suave">{F.equiposPocos}</p> : sala.estado === 'jugando' && <p className="suave">{F.enLaQueSigue}</p>}
      </>}
    </Hoja>
  );
}
export const comoVanEquipos = ({ sala, jugadores, yo }: Estado) => { const mio = jugadores.find(j => j.id === yo.id)?.bando; return sala.equipos && mio != null ? F.vasCon(F.corto(mio)) : sala.tipo === 'papelitos' ? F.seSortean : F.equiposEn; };
