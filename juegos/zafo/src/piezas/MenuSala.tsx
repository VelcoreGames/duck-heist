import { useState } from 'react';
import { compartir, enlaceSala } from '../compartir';
import { Guia } from '../pantallas/Guia';
import { codigoDe } from '../nube';
import type { Estado } from '../tipos';
import { R, T, comoVa, esJuntos, mensajeError, modoDe } from '../textos';
import type { Conexion } from '../useSala';
import { AvisosCel } from './AvisosCel';
import { BorrarSala } from './BorrarSala';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { HojaCambiar } from './ListaModos';
import { HojaNombre } from './NombreSala';
import { Renglon, Renglones } from './Renglon';
import { Sonidos } from './Sonidos';
import { Version } from './Version';
import { Falla } from './Falla';

type Vista = 'menu' | 'nombre' | 'cambiar' | 'reglas' | 'guia' | 'terminar' | 'salir' | 'borrar';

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

  const hacer = async (funcion: 'salir' | 'acabar') => {
    if (ocupado) return;
    setOcupado(true); setMensaje('');
    try { await conexion.accion(funcion, { p_sala: sala.id }); if (funcion === 'salir') alSalir(); else cerrar(); }
    catch (e) { setMensaje(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  const invitar = async () => {
    const r = await compartir(T.invitacion(yo.nombre, sala.nombre), enlaceSala(sala.codigo));
    setMensaje(r === 'copiado' ? T.copiado : r === 'fallo' ? T.noCopio(sala.codigo) : '');
  };
  const seguro = (titulo: string, sub: string, no: string, si: string, f: 'salir' | 'acabar') => (
    <Hoja titulo={titulo} alCerrar={cerrar}>
      <p>{sub}</p>
      {mensaje && <Falla>{mensaje}</Falla>}
      <div className="opciones"><button type="button" className="boton amarillo" onClick={cerrar}>{no}</button><button type="button" className="boton rojo" disabled={ocupado} onClick={() => hacer(f)}>{si}</button></div>
    </Hoja>
  );

  return <>
    <button type="button" className="redondo" aria-label={T.menuSala} aria-haspopup="dialog" onClick={() => ver('menu')}><Icono de="menu" tam={24} /></button>
    {vista === 'menu' && (
      <Hoja titulo={sala.nombre ?? T.menuSala} alCerrar={cerrar}>
        <p className="mensaje" role="status">{mensaje}</p>
        <Renglones>
          {jugando && sala.modo === 'amigos' && activos.length < 10 && <Renglon icono="compartir" color="verde" t={T.invitarMas} sub={(sala.tipo === 'verdad' ? T.invitaMasTurno : juntos ? R.invitaMas : T.invitaMasSub)(sala.codigo, sala.tipo)} alTocar={invitar} />}
          {juntos && <Renglon icono="cambiar" color="mando" t={R.cambiar} sub={R.ahorita(modoDe(sala.tipo).t)} alTocar={() => ver('cambiar')} />}
          <Renglon icono="lapiz" color="favor" t={sala.nombre ? T.cambiarElNombre : T.ponleNombre} sub={sala.nombre ?? T.nombreSalaCorto} alTocar={() => ver('nombre')} />
          <Renglon icono="libro" color="juntos" t={T.comoSeJuega} sub={modoDe(sala.tipo).t} alTocar={() => ver('reglas')} />
        </Renglones>
        <Renglones><Sonidos /></Renglones>
        {sala.estado !== 'terminada' && <AvisosCel />}
        <Renglones>
          <Renglon icono="casa" t={T.irInicio} sub={jugando ? T.irInicioSub : undefined} alTocar={() => alSalir()} />
          {jugando && <Renglon icono="bandera" t={T.terminar} alTocar={() => ver('terminar')} />}
          {sala.estado !== 'terminada' && <Renglon icono="salir" t={jugando ? T.salirPartida : T.salirSala} apagado={ocupado} alTocar={() => (jugando ? ver('salir') : void hacer('salir'))} />}
          <Renglon icono="basura" t={T.borrarSala} peligro alTocar={() => ver('borrar')} />
        </Renglones>
        <Version />
      </Hoja>
    )}
    {vista === 'nombre' && <HojaNombre sala={sala} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'cambiar' && <HojaCambiar estado={estado} conexion={conexion} alCerrar={cerrar} />}
    {vista === 'reglas' && <Reglas estado={estado} alCerrar={cerrar} verGuia={juntos ? undefined : () => ver('guia')} />}
    {vista === 'guia' && <Guia repaso sala={sala} rival={otros[0] ?? ''} alTerminar={() => ver('reglas')} />}
    {vista === 'terminar' && seguro(T.terminarSeguro, T.terminarSub, T.seguimos, T.siTerminar, 'acabar')}
    {vista === 'salir' && seguro(T.salirSeguro, T.salirSub, T.meQuedo, T.siSalir, 'salir')}
    {vista === 'borrar' && <BorrarSala id={sala.id} nombre={sala.nombre} con={otros} alBorrar={() => alSalir()} alCerrar={cerrar} />}
  </>;
}

function Reglas({ estado: { sala }, alCerrar, verGuia }: { estado: Estado; alCerrar: () => void; verGuia?: () => void }) {
  const { tipo } = sala;
  const reglas = tipo === 'verdad' ? T.reglasTurno
    : tipo in R.reglas ? [...R.reglas[tipo as keyof typeof R.reglas], ...R.reglasFin]
    : sala.picantes ? [...T.reglas, T.reglaPicantes(tipo === 'caliente' ? 'calientes' : 'picantes')] : T.reglas;
  return (
    <Hoja titulo={T.comoSeJuega} alCerrar={alCerrar}>
      <p><strong>{modoDe(tipo).t}.</strong> {comoVa(sala)}</p>
      <ul className="reglas">{reglas.map(r => <li key={r}>{r}</li>)}</ul>
      {verGuia && <button type="button" className="boton oscuro" onClick={verGuia}>{T.verGuia}</button>}
    </Hoja>
  );
}
