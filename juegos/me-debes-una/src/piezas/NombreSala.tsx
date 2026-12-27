import { useEffect, useRef, useState, type FormEvent } from 'react';
import { codigoDe } from '../nube';
import type { Sala } from '../tipos';
import { T, mensajeError } from '../textos';
import type { Conexion } from '../useSala';
import { Hoja } from './Hoja';

/** El nombre de la sala con su lápiz. Cualquiera de adentro lo puede cambiar. `corto`: donde el nombre ya se ve arriba, solo ofrece cambiarlo. */
export function NombreSala({ sala, conexion, corto = false }: { sala: Sala; conexion: Conexion; corto?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  return <>
    <button type="button" className="nombre-sala" data-enlace={corto || !sala.nombre || undefined} aria-label={sala.nombre ? T.cambiarNombre(sala.nombre) : undefined} onClick={() => setAbierta(true)}>
      <span>{!sala.nombre ? T.ponleNombre : corto ? T.cambiarElNombre : sala.nombre}</span>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8.5 19 4 20ZM14 6.5l3.5 3.5" /></svg>
    </button>
    {abierta && <Cambiar sala={sala} conexion={conexion} alCerrar={() => setAbierta(false)} />}
  </>;
}

function Cambiar({ sala, conexion, alCerrar }: { sala: Sala; conexion: Conexion; alCerrar: () => void }) {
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
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="boton amarillo" disabled={ocupado}>{ocupado ? T.guardando : T.guardar}</button>
      </form>
    </Hoja>
  );
}
