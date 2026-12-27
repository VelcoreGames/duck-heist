import { useState, type FormEvent } from 'react';
import { CORAZON } from '../cartas';
import { codigoDe, llamar } from '../nube';
import type { Duracion, Modo } from '../tipos';
import { DURACIONES, T, mensajeError } from '../textos';
import { guardarNombre, nombreGuardado } from './Entrada';

export function Crear({ alCrear, alVolver }: { alCrear: (id: string, codigo: string) => void; alVolver: () => void }) {
  const [modo, setModo] = useState<Modo>('pareja');
  const [duracion, setDuracion] = useState<Duracion>('semana');
  const [nombre, setNombre] = useState(nombreGuardado);
  const [titulo, setTitulo] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (Array.from(nombre.trim()).length < 2) return setError(mensajeError('nombre_invalido'));
    setOcupado(true); setError('');
    try {
      const r = await llamar<{ sala: string; codigo: string }>('crear_sala', { p_nombre: nombre, p_modo: modo, p_duracion: duracion });
      guardarNombre(nombre);
      // Si el nombre de la sala no se guarda, igual se entra: ahí mismo se puede poner.
      if (titulo.trim()) await llamar('nombrar', { p_sala: r.sala, p_titulo: titulo }).catch(() => {});
      alCrear(r.sala, r.codigo);
    } catch (x) { setError(mensajeError(codigoDe(x))); setOcupado(false); }
  };

  return (
    <main className="pantalla entra">
      <form className="columna crece" onSubmit={crear} noValidate>
        <button type="button" className="volver" onClick={alVolver}>{T.volver}</button>
        <h1 className="titulo">{T.conQuien}</h1>
        <button type="button" className="modo pareja" aria-pressed={modo === 'pareja'} onClick={() => setModo('pareja')}>
          <span><b>{T.pareja}</b>{T.parejaSub}</span>
          <svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#fff" d={CORAZON} /><path fill="#6b0a20" d="M32 34 a5 5 0 1 0 .1 0 Z M68 34 a5 5 0 1 0 .1 0 Z M34 52 h32 a16 14 0 0 1 -32 0 Z" /></svg>
        </button>
        <button type="button" className="modo amigos" aria-pressed={modo === 'amigos'} onClick={() => setModo('amigos')}>
          <span><b>{T.amigos}</b>{T.amigosSub}</span>
          <svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#c94a00" d="M22 34 a16 16 0 1 0 .1 0 Z M78 34 a16 16 0 1 0 .1 0 Z M0 92 a22 24 0 0 1 44 0 Z M56 92 a22 24 0 0 1 44 0 Z" /><path fill="#fff0e4" d="M50 16 a19 19 0 1 0 .1 0 Z M22 94 a28 34 0 0 1 56 0 Z" /></svg>
        </button>
        <fieldset>
          <legend>{T.cuantoDura}</legend>
          <div className="opciones">
            {DURACIONES.map(d => <button key={d.id} type="button" className="opcion" aria-pressed={duracion === d.id} onClick={() => setDuracion(d.id)}>{d.t}</button>)}
          </div>
        </fieldset>
        <label className="etiqueta">{T.comoTeDicen}
          <input className="campo" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={16} autoComplete="nickname" enterKeyHint="go" />
        </label>
        <label className="etiqueta">{T.nombreSalaOpcional}
          <input className="campo" value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={24} placeholder={T.nombreSalaEj} autoComplete="off" enterKeyHint="go" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="boton amarillo" disabled={ocupado}>{ocupado ? T.creando : T.crear}</button>
      </form>
    </main>
  );
}
