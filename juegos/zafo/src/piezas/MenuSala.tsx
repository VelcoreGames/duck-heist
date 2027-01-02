import { useState } from 'react';
import { miCara } from '../miCara';
import { usaPropias } from '../propias';
import { H } from '../textosNoche';
import { compartir, enlaceSala } from '../compartir';
import { Guia, HojaHistorial } from '../pantallas';
import { G } from '../textosGente';
import { HojaInvitar } from './Invitar';
import { TuColor } from './TuColor';
import { TuDorso } from './Dorsos';
import { codigoDe } from '../nube';
import type { Estado } from '../tipos';
import { EN_EQUIPOS, R, T, comoVa, esCaliente, esJuntos, mensajeError, modoDe } from '../textos';
import { F } from '../textosFamilia';
import { M } from '../textosNuevos';
import type { Conexion } from '../useSala';
import { AvisosCel } from './AvisosCel';
import { BorrarSala } from './BorrarSala';
import { HojaCaras } from './Caras';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { HojaCambiar } from './ListaModos';
import { HojaNivel, comoVanNiveles } from './Niveles';
import { HojaNombre } from './NombreSala';
import { HojaNoche, comoVaNoche } from './Noche';
import { Cara } from './Persona';
import { HojaPropias } from './Propias';
import { BotonReaccion } from './Reacciones';
import { Renglon, Renglones } from './Renglon';
import { Sonidos } from './Sonidos';
import { AvisoTragos, HojaTragos, Vaso } from './Tragos';
import { Version } from './Version';
import { Falla } from './Falla';
import { HojaAyuda, HojaEquipos, HojaFamiliar, comoVanEquipos } from './Familiar';
import { HojaLargo, comoVaLargo } from './Largo';
import { LetraGrande } from './Letra';
import { TuOpinion } from './Opinion';
import { Voz } from './Voz';
import { A, CON_AYUDA, CON_MANO } from '../textosAjustes';

type Vista = 'menu' | 'nombre' | 'cambiar' | 'reglas' | 'guia' | 'terminar' | 'salir' | 'borrar' | 'nivel' | 'tragos' | 'cara' | 'noche' | 'propias' | 'gente' | 'historial' | 'familiar' | 'equipos' | 'largo' | 'ayuda';

/** Todo lo que se le puede hacer a la sala, en un solo botón que está igual en la espera, la partida y el final. */
export function MenuSala({ estado, conexion, alSalir }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const [vista, setVista] = useState<Vista | null>(null);
  const [mensaje, setMensaje] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const cerrar = () => { setVista(null); setMensaje(''); };
  const ver = (v: Vista) => { setMensaje(''); setVista(v); };
  const jugando = sala.estado === 'jugando', juntos = esJuntos(sala.tipo);
  const activos = jugadores.filter(j => j.activo), otros = activos.filter(j => j.id !== yo.id).map(j => j.nombre);

  const masGente = jugando && sala.modo === 'amigos' && activos.length < 10, entran = (sala.tipo === 'verdad' ? T.invitaMasTurno : juntos ? R.invitaMas : T.invitaMasSub)(sala.codigo, sala.tipo);
  const cara = miCara(estado, conexion, m => { setVista('menu'); setMensaje(m); });

  const hacer = async (funcion: 'salir' | 'acabar') => {
    if (ocupado) return;
    setOcupado(true); setMensaje('');
    try { await conexion.accion(funcion, { p_sala: sala.id }); if (funcion === 'salir') alSalir(); else cerrar(); }
    catch (e) { setMensaje(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  const invitar = async () => {
    const r = await compartir(T.invitacion(yo.nombre, sala.nombre), enlaceSala(sala.codigo));
    return r === 'copiado' ? T.copiado : r === 'fallo' ? T.noCopio(sala.codigo) : '';
  };
  const seguro = (titulo: string, sub: string, no: string, si: string, f: 'salir' | 'acabar') => (
    <Hoja titulo={titulo} alCerrar={cerrar}>
      <p>{sub}</p>
      {mensaje && <Falla>{mensaje}</Falla>}
      <div className="opciones"><button type="button" className="boton amarillo" onClick={cerrar}>{no}</button><button type="button" className="boton rojo" disabled={ocupado} onClick={() => hacer(f)}>{si}</button></div>
    </Hoja>
  );

  return <>
    <div className="menu-sala">
      {activos.length > 1 && sala.estado !== 'espera' && <BotonReaccion estado={estado} conexion={conexion} />}
      <button type="button" className="redondo" aria-label={T.menuSala} aria-haspopup="dialog" onClick={() => ver('menu')}><Icono de="menu" tam={24} /></button>
    </div>
    {vista === 'menu' && (
      <Hoja titulo={sala.nombre ?? T.menuSala} alCerrar={cerrar}>
        <p className="mensaje" role="status">{mensaje}</p>
        <Renglones>
          {masGente && <Renglon icono="compartir" color="verde" t={T.invitarMas} sub={entran} alTocar={() => ver('gente')} />}
          {juntos && <Renglon icono="cambiar" color="mando" t={R.cambiar} sub={R.ahorita(modoDe(sala.tipo).t)} alTocar={() => ver('cambiar')} />}
          {sala.cuantas && <Renglon icono="reloj" color="caballos" t={A.cuanto} sub={comoVaLargo(estado)} alTocar={() => ver('largo')} />}
          {juntos && !esCaliente(sala.tipo) && <Renglon icono="luna" color="ultima" t={H.noche} sub={comoVaNoche(estado)} alTocar={() => ver('noche')} />}
          {usaPropias(sala.tipo) && !sala.familiar && sala.estado !== 'terminada' && <Renglon icono="pregunta" color="verde" t={H.propias} sub={H.propiasSub} alTocar={() => ver('propias')} />}
          <Renglon icono={<Cara i={cara.i} />} t={H.tuCaraYColor} sub={H.tuCaraSub} alTocar={() => ver('cara')} />
          <Renglon icono="lapiz" color="favor" t={sala.nombre ? T.cambiarElNombre : T.ponleNombre} sub={sala.nombre ?? T.nombreSalaCorto} alTocar={() => ver('nombre')} />
          <Renglon icono="libro" color="juntos" t={T.comoSeJuega} sub={modoDe(sala.tipo).t} alTocar={() => ver('reglas')} />
          <Renglon icono="copa" color="siete" t={G.historial} sub={G.historialSala} alTocar={() => ver('historial')} />
        </Renglones>
        {sala.estado !== 'terminada' && <Renglones>
          {CON_AYUDA.includes(sala.tipo) && <Renglon icono="ayuda" color="pregunta" t={A.ayuda} sub={sala.ayuda ? M.prendido : A.ayudaNo} alTocar={() => ver('ayuda')} />}
          {sala.modo === 'pareja' && <Renglon icono={<Chile />} color="carino" t={M.extras} sub={comoVanNiveles(estado)} alTocar={() => ver('nivel')} />}
          {sala.modo === 'amigos' && <Renglon icono="familia" color="verde" t={F.familiar} sub={sala.familiar ? M.prendido : F.familiarSub} alTocar={() => ver('familiar')} />}
          {!sala.familiar && !esCaliente(sala.tipo) && !(jugando && sala.picantes) && <Renglon icono={<Vaso />} color="favor" t={M.tragos} sub={sala.tragos ? M.prendido : M.soloAdultos} alTocar={() => ver('tragos')} />}
        </Renglones>}
        {juntos && sala.modo === 'amigos' && <Renglones><Renglon icono="equipos" color="siete" t={F.equipos} sub={comoVanEquipos(estado)} alTocar={() => ver('equipos')} /></Renglones>}
        <Renglones nombre={A.ajustes}><TuColor estado={estado} /><Voz /><LetraGrande /><TuDorso /><Sonidos /></Renglones>
        {sala.estado !== 'terminada' && <AvisosCel />}
        <Renglones>
          <Renglon icono="casa" t={T.irInicio} sub={jugando ? T.irInicioSub : undefined} alTocar={() => alSalir()} />
          {jugando && <Renglon icono="bandera" t={T.terminar} alTocar={() => ver('terminar')} />}
          {sala.estado !== 'terminada' && <Renglon icono="salir" t={jugando ? T.salirPartida : T.salirSala} apagado={ocupado} alTocar={() => (jugando ? ver('salir') : void hacer('salir'))} />}
          <Renglon icono="basura" t={T.borrarSala} peligro alTocar={() => ver('borrar')} />
        </Renglones>
        <Renglones><TuOpinion tipo={sala.tipo} /></Renglones>
        <Version />
      </Hoja>
    )}
    <AvisoTragos estado={estado} conexion={conexion} />
    {vista === 'nivel' && <HojaNivel estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'tragos' && <HojaTragos estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'familiar' && <HojaFamiliar estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'equipos' && <HojaEquipos estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'ayuda' && <HojaAyuda estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'largo' && <HojaLargo estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'nombre' && <HojaNombre sala={sala} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'cambiar' && <HojaCambiar estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'cara' && <HojaCaras mia={estado} va={cara.va} i={cara.i} ocupadas={cara.ocupadas} escoger={n => void cara.escoger(n)} alCerrar={cerrar} />}
    {vista === 'noche' && <HojaNoche estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'propias' && <HojaPropias estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'reglas' && <Reglas estado={estado} alCerrar={cerrar} verGuia={() => ver('guia')} />}
    {vista === 'guia' && <Guia repaso tipo={sala.tipo} alTerminar={() => ver('reglas')} />}
    {vista === 'gente' && <HojaInvitar estado={estado} conexion={conexion} compartir={invitar} sub={entran} alCerrar={cerrar} />}
    {vista === 'historial' && <HojaHistorial sala={sala.id} alCerrar={cerrar} />}
    {vista === 'terminar' && seguro(T.terminarSeguro, T.terminarSub, T.seguimos, T.siTerminar, 'acabar')}
    {vista === 'salir' && seguro(T.salirSeguro, T.salirSub, T.meQuedo, T.siSalir, 'salir')}
    {vista === 'borrar' && <BorrarSala id={sala.id} nombre={sala.nombre} con={otros} alBorrar={() => alSalir()} alCerrar={cerrar} />}
  </>;
}

function Reglas({ estado: { sala }, alCerrar, verGuia }: { estado: Estado; alCerrar: () => void; verGuia?: () => void }) {
  const { tipo } = sala;
  const reglas = tipo === 'verdad' ? T.reglasTurno
    : tipo in R.reglas ? [...R.reglas[tipo as keyof typeof R.reglas], ...R.reglasFin]
    : sala.picantes ? [...T.reglas, T.reglaPicantes('calientes')] : T.reglas;
  return (
    <Hoja titulo={T.comoSeJuega} alCerrar={alCerrar}>
      <p><strong>{modoDe(tipo).t}.</strong> {comoVa(sala)}</p>
      <ul className="reglas">{[...reglas, ...(sala.equipos && EN_EQUIPOS.includes(tipo) && tipo !== 'papelitos' ? [tipo === 'basta' ? F.reglaBasta : F.reglaTurnos] : []), ...(sala.cuantas ? [A.reglaLargo(A.son(tipo, sala.cuantas[sala.largo + 1]))] : []), ...(CON_MANO.includes(tipo) ? [A.reglaMano] : []), ...(CON_AYUDA.includes(tipo) ? [A.reglaAyuda(sala.ayuda)] : []), ...(sala.tragos ? [M.tragosSub, M.nota] : [])].map(r => <li key={r}>{r}</li>)}</ul>
      {verGuia && <button type="button" className="boton oscuro" onClick={verGuia}>{T.verGuia}</button>}
    </Hoja>
  );
}

/** Dice que son cartas subidas de tono sin enseñar nada. */
const Chile = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21c-4 0-6.5-2.7-6.5-6.200C5.500 10 10 8.5 10 3c4.5 2 8.5 6.5 8.5 11.5 0 3.7-2.5 6.5-6.5 6.5Z" /></svg>;
