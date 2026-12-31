import { useState, type FormEvent } from 'react';
import { CORAZON } from '../cartas';
import { codigoDe, llamar } from '../nube';
import { IconoModo } from '../piezas/Carta';
import { ListaModos } from '../piezas/ListaModos';
import { Atras } from '../piezas/Renglon';
import type { Duracion, Modo, Tipo } from '../tipos';
import { DURACIONES, MODOS, T, comoVa, mensajeError, minimoDe, modoDe } from '../textos';
import { guardarNombre, nombreGuardado } from './Entrada';
import { Falla } from '../piezas/Falla';

/** Dos pasos: primero a qué se juega (`tipo` null) y luego con quién y cómo te dicen. */
export function Crear({ tipo, escoger, alCrear, alVolver }: { tipo: Tipo | null; escoger: (t: Tipo) => void; alCrear: (id: string, codigo: string) => void; alVolver: () => void }) {
  const [conQuien, setConQuien] = useState<Modo>('pareja');
  const [dura, setDura] = useState<Duracion | null>(null);
  const [nombre, setNombre] = useState(nombreGuardado);
  const [titulo, setTitulo] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const soloAmigos = !!tipo && minimoDe(tipo) > 2;
  const modo = tipo === 'caliente' ? 'pareja' : soloAmigos ? 'amigos' : conQuien;
  const duracion = dura ?? (tipo === 'caliente' ? 'noche' : 'semana');
  const conDuracion = tipo === 'clasico' || tipo === 'caliente';

  if (!tipo) return (
    <main className="pantalla entra">
      <div className="columna crece">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{T.aQueJuegan}</h1></header>
        {([[true, T.todosJuntos], [false, T.deberse]] as const).map(([juntos, t]) => (
          <section key={t} className="columna" aria-label={t}>
            <h2 className="subtitulo">{t}</h2>
            <ListaModos modos={MODOS.filter(m => !!m.juntos === juntos)} escoger={m => { setError(''); escoger(m); }} />
          </section>
        ))}
      </div>
    </main>
  );

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (Array.from(nombre.trim()).length < 2) return setError(mensajeError('nombre_invalido'));
    setOcupado(true); setError('');
    try {
      const r = await llamar<{ sala: string; codigo: string }>('crear_sala', { p_nombre: nombre, p_modo: modo, p_duracion: duracion, p_tipo: tipo });
      guardarNombre(nombre);
      // Si el nombre de la sala no se guarda, igual se entra: ahí mismo se puede poner.
      if (titulo.trim()) await llamar('nombrar', { p_sala: r.sala, p_titulo: titulo }).catch(() => {});
      alCrear(r.sala, r.codigo);
    } catch (x) { setError(mensajeError(codigoDe(x))); setOcupado(false); }
  };
  const { t, color } = modoDe(tipo);

  return (
    <main key={tipo} className="pantalla entra">
      <form className="columna crece" onSubmit={crear} noValidate>
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><div className={`modo-escogido f-${color}`}><h1>{t}</h1><IconoModo tipo={tipo} /></div></header>
        <p className="suave">{tipo === 'caliente' ? T.paraDos : tipo === 'clasico' ? T.clasicoSub : comoVa({ tipo, duracion, meta: 20 })}</p>
        {tipo !== 'caliente' && !soloAmigos && <fieldset>
          <legend>{T.conQuien}</legend>
          <div className="opciones">
            <button type="button" className="modo pareja" aria-pressed={modo === 'pareja'} onClick={() => setConQuien('pareja')}>
              <span><b>{T.pareja}</b>{T.parejaSub}</span>
              <svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#fff" d={CORAZON} /><path fill="#6b0a20" d="M32 34 a5 5 0 1 0 .1 0 Z M68 34 a5 5 0 1 0 .1 0 Z M34 52 h32 a16 14 0 0 1 -32 0 Z" /></svg>
            </button>
            <button type="button" className="modo amigos" aria-pressed={modo === 'amigos'} onClick={() => setConQuien('amigos')}>
              <span><b>{T.amigos}</b>{T.amigosSub}</span>
              <svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#c94a00" d="M22 34 a16 16 0 1 0 .1 0 Z M78 34 a16 16 0 1 0 .1 0 Z M0 92 a22 24 0 0 1 44 0 Z M56 92 a22 24 0 0 1 44 0 Z" /><path fill="#fff0e4" d="M50 16 a19 19 0 1 0 .1 0 Z M22 94 a28 34 0 0 1 56 0 Z" /></svg>
            </button>
          </div>
        </fieldset>}
        {conDuracion && <fieldset>
          <legend>{T.cuantoDura}</legend>
          <div className="opciones">
            {DURACIONES.map(d => <button key={d.id} type="button" className="opcion" aria-pressed={duracion === d.id} onClick={() => setDura(d.id)}>{d.t}</button>)}
          </div>
        </fieldset>}
        <label className="etiqueta">{T.comoTeDicen}
          <input className="campo" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={16} autoComplete="nickname" enterKeyHint="go" />
        </label>
        <label className="etiqueta">{T.nombreSalaOpcional}
          <input className="campo" value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={24} placeholder={T.nombreSalaEj} autoComplete="off" enterKeyHint="go" />
        </label>
        <div className="pie en-columna">{error && <Falla>{error}</Falla>}<button type="submit" className="boton amarillo" disabled={ocupado}>{ocupado ? T.creando : T.crear}</button></div>
      </form>
    </main>
  );
}
