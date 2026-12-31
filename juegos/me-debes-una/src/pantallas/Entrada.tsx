import { useState, type FormEvent } from 'react';
import { BorrarSala } from '../piezas/BorrarSala';
import { Carta } from '../piezas/Carta';
import { Cuenta } from '../piezas/Cuenta';
import { Instalar, TengoPase } from '../piezas/Instalar';
import { codigoDe, llamar } from '../nube';
import type { ResumenSala } from '../tipos';
import { T, loQueQueda, mensajeError, modoDe } from '../textos';
import { normalizarCodigo } from '../utiles';

const NOMBRE = 'mdu_nombre';
export const nombreGuardado = () => { try { return localStorage.getItem(NOMBRE) ?? ''; } catch { return ''; } };
export const guardarNombre = (n: string) => { try { localStorage.setItem(NOMBRE, n.trim()); } catch { /* opcional */ } };

export function Entrada({ codigoInicial, salas, aviso, entrarA, crear, otroCodigo, alBorrar }: {
  codigoInicial: string; salas: ResumenSala[]; aviso: string;
  entrarA: (id: string, codigo: string) => void; crear: () => void; otroCodigo: () => void; alBorrar: () => void;
}) {
  const invitado = codigoInicial.length === 5;
  const [codigo, setCodigo] = useState(codigoInicial);
  const [nombre, setNombre] = useState(nombreGuardado);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [borrar, setBorrar] = useState<ResumenSala | null>(null);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (codigo.length < 5) return setError(mensajeError('codigo_corto'));
    if (Array.from(nombre.trim()).length < 2) return setError(mensajeError('nombre_invalido'));
    setOcupado(true); setError('');
    try {
      const r = await llamar<{ sala: string; codigo: string }>('unirse', { p_codigo: codigo, p_nombre: nombre });
      guardarNombre(nombre);
      entrarA(r.sala, r.codigo);
    } catch (x) { setError(mensajeError(codigoDe(x))); setOcupado(false); }
  };

  return (
    <main className="pantalla entrada">
      <div className="abanico-portada" aria-hidden="true">
        <div className="p1"><div><Carta num={81} mini /></div></div>
        <div className="p3"><div><Carta num={139} mini /></div></div>
        <div className="p2"><div><Carta num={1} mini /></div></div>
      </div>
      <div className="entrada-datos">
        <h1>{T.nombre}</h1>
        <p className="lema">{T.lema}</p>
        {aviso && <p className="error centrado" role="alert">{aviso}</p>}

        {salas.length > 0 && !invitado && (
          <section className="mis-salas" aria-label={T.tusSalas}>
            <h2>{T.tusSalas}</h2>
            {salas.map(s => (
              <div key={s.id} className="fila-sala-y-borrar">
                <button type="button" className="fila-sala" onClick={() => entrarA(s.id, s.codigo)}>
                  <span className="fila-sala-con">{s.nombre && <b>{s.nombre}</b>}<span>{!s.con.length ? T.salaSola : s.tipo === 'clasico' ? s.con.join(', ') : T.modoCon(modoDe(s.tipo).t, s.con.join(', '))}</span></span>
                  {s.porResponder > 0 && s.estado === 'jugando'
                    ? <span className="pastilla">{T.porResponder(s.porResponder)}</span>
                    : <span className="suave">{s.estado === 'espera' ? T.esperando : s.estado === 'terminada' ? T.terminada : loQueQueda(s, Date.now())}</span>}
                </button>
                <button type="button" className="equis" aria-label={T.borrarEsta(s.con, s.nombre)} onClick={() => setBorrar(s)}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
                </button>
              </div>
            ))}
          </section>
        )}

        {!invitado && <button type="button" className="boton blanco" onClick={crear}>{T.crearSala}</button>}
        <form className="panel" onSubmit={entrar} noValidate>
          <strong>{invitado ? T.teInvitaron(codigoInicial) : T.tienesCodigo}</strong>
          <div className="dos">
            {!invitado && <label>{T.codigo}
              <input className="campo codigo" value={codigo} onChange={e => setCodigo(normalizarCodigo(e.target.value))} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="next" />
            </label>}
            <label>{T.tuNombre}
              <input className="campo" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={16} autoComplete="nickname" enterKeyHint="go" />
            </label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="boton amarillo" disabled={ocupado}>{ocupado ? T.entrando : T.entrar}</button>
          {invitado && <button type="button" className="enlace" onClick={otroCodigo}>{T.otroCodigo}</button>}
        </form>
        <Cuenta sala={codigoInicial} alSalir={alBorrar} />
        <Instalar tengoSalas={salas.length > 0} />
        <TengoPase alTraer={alBorrar} />
      </div>
      {borrar && <BorrarSala id={borrar.id} nombre={borrar.nombre} con={borrar.con} alBorrar={() => { setBorrar(null); alBorrar(); }} alCerrar={() => setBorrar(null)} />}
    </main>
  );
}
