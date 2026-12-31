import { useEffect, useRef, useState, type FormEvent } from 'react';
import { codigoDe } from '../nube';
import type { Sala } from '../tipos';
import { T, mensajeError } from '../textos';
import type { Conexion } from '../useSala';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { Falla } from './Falla';

/** El nombre de la sala con su lápiz. Cualquiera de adentro lo puede cambiar. */
export function NombreSala({ sala, conexion }: { sala: Sala; conexion: Conexion }) {
  const [abierta, setAbierta] = useState(false);
  return <>
    <button type="button" className="nombre-sala" data-enlace={!sala.nombre || undefined} aria-label={sala.nombre ? T.cambiarNombre(sala.nombre) : undefined} onClick={() => setAbierta(true)}>
      <span>{sala.nombre ?? T.ponleNombre}</span>
      <Icono de="lapiz" tam={20} />
    </button>
    {abierta && <HojaNombre sala={sala} conexion={conexion} alCerrar={() => setAbierta(false)} />}
  </>;
}

export function HojaNombre({ sala, conexion, alCerrar }: { sala: Sala; conexion: Conexion; alCerrar: () => void }) {
  const [nombre, setNombre] = useState(sala.nombre ?? '');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { campo.current?.focus(); campo.current?.select(); }, []);
  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await conexion.accion('nombrar', { p_sala: sala.id, p_titulo: nombre }); alCerrar(); }
    catch (x) { setError(mensajeError(codigoDe(x))); setOcupado(false); }
  };
  return (
    <Hoja titulo={T.nombreSala} alCerrar={alCerrar}>
      <form className="columna" onSubmit={guardar} noValidate>
        <input ref={campo} className="campo" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={24} placeholder={T.nombreSalaEj} aria-label={T.nombreSala} autoComplete="off" enterKeyHint="done" />
        <p className="suave">{T.nombreSalaSub}</p>
        {error && <Falla>{error}</Falla>}
        <button type="submit" className="boton amarillo" disabled={ocupado}>{ocupado ? T.guardando : T.guardar}</button>
      </form>
    </Hoja>
  );
}
