import { useEffect, useState, type FormEvent } from 'react';
import { copiar } from '../compartir';
import { instalar, useInstalacion, yaInstalada } from '../instalar';
import { plataforma } from '../lugar';
import { codigoDe, llamar } from '../nube';
import { T, mensajeError } from '../textos';
import { normalizarPase } from '../utiles';
import { apkPublicado, enlaceApk, type DatosApp } from '../version';
import { Hoja } from './Hoja';
import { Renglon } from './Renglon';
import { Falla } from './Falla';

/** Cómo ponerlo en la pantalla de inicio del iPhone. La app no ve lo que se abrió en Safari: con el pase, las salas se pasan. */
export function PasosIphone({ conPase }: { conPase: boolean }) {
  const [pase, setPase] = useState('');
  const [mensaje, setMensaje] = useState('');
  useEffect(() => {
    if (!conPase) return;
    let vivo = true;
    llamar<{ pase: string }>('pase_crear', {}, { crear: false }).then(r => { if (vivo) setPase(r.pase); }, e => { if (vivo) setMensaje(mensajeError(codigoDe(e))); });
    return () => { vivo = false; };
  }, [conPase]);
  return (
    <>
      <ol className="pasos">{[...T.pasosIphone, ...(conPase ? [T.pasoPase] : [])].map(p => <li key={p}>{p}</li>)}</ol>
      {conPase && <>
        <div className="pase" role="group" aria-label={T.pase}>{pase ? `${pase.slice(0, 4)} ${pase.slice(4)}` : '\u2026'}</div>
        <p className="suave sin-margen">{T.paseSub}</p>
        {pase && <button type="button" className="boton oscuro" onClick={async () => setMensaje(await copiar(pase) ? T.paseCopiado : '')}>{T.copiarPase}</button>}
        <p className="mensaje sin-margen" role="status">{mensaje}</p>
      </>}
    </>
  );
}

/** Dentro de la app del iPhone: trae las partidas que se empezaron en Safari. */
export function TengoPase({ alTraer }: { alTraer: () => void }) {
  const [abierta, setAbierta] = useState(false);
  const [pase, setPase] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  if (plataforma !== 'iphone' || !yaInstalada()) return null;
  const usar = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (pase.length < 8) return setError(mensajeError('pase_corto'));
    setOcupado(true); setError('');
    try { await llamar('pase_usar', { p_pase: pase }); setAbierta(false); alTraer(); }
    catch (x) { setError(mensajeError(codigoDe(x))); }
    finally { setOcupado(false); }
  };
  return (
    <>
      <Renglon icono="boleto" t={T.tengoPase} sub={T.tengoPaseCorto} alTocar={() => setAbierta(true)} />
      {abierta && (
        <Hoja titulo={T.escribePase} alCerrar={() => setAbierta(false)}>
          <p>{T.tengoPaseSub}</p>
          <form className="columna" onSubmit={usar} noValidate>
            <input className="campo codigo" value={pase} onChange={e => setPase(normalizarPase(e.target.value))} aria-label={T.pase} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
            {error && <Falla>{error}</Falla>}
            <button type="submit" className="boton amarillo" disabled={ocupado}>{T.usarPase}</button>
          </form>
        </Hoja>
      )}
    </>
  );
}

/** "Instalar en mi celular". No sale en computadora ni dentro de la app. Con ?instalar en la dirección se abre sola. */
export function Instalar({ tengoSalas }: { tengoSalas: boolean }) {
  const evento = useInstalacion();
  const [abierta, setAbierta] = useState(() => new URLSearchParams(location.search).has('instalar'));
  const [apk, setApk] = useState<DatosApp | null>(null);
  useEffect(() => { if (new URLSearchParams(location.search).has('instalar')) history.replaceState(null, '', location.pathname); }, []);
  useEffect(() => { if (abierta && plataforma === 'android') void apkPublicado().then(setApk); }, [abierta]);
  if (plataforma === 'otra' || yaInstalada()) return null;
  return (
    <>
      <Renglon icono="celular" t={T.instalar} sub={T.instalarCorto} alTocar={() => setAbierta(true)} />
      {abierta && (
        <Hoja titulo={T.instalar} alCerrar={() => setAbierta(false)}>
          {plataforma === 'iphone' ? <PasosIphone conPase={tengoSalas} /> : <>
            {evento
              ? <><p>{T.instalarSub}</p><button type="button" className="boton amarillo" onClick={() => { void instalar(evento); setAbierta(false); }}>{T.instalarYa}</button></>
              : <p>{T.instalarMenu}</p>}
            {apk && <><a className="boton oscuro" href={enlaceApk(apk)} download>{T.descargarApk(apk.nombre)}</a><p className="suave">{T.apkSub}</p></>}
          </>}
        </Hoja>
      )}
    </>
  );
}
