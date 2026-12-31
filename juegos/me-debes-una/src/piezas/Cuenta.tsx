import { useEffect, useState } from 'react';
import { hayGoogle, irAGoogle, navegadorDeOtraApp, salirDeGoogle } from '../google';
import { codigoDe, miCorreo } from '../nube';
import { T, mensajeError } from '../textos';
import { Hoja } from './Hoja';

const LogoGoogle = () => (
  <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/** "Entrar con Google", o la cuenta con la que ya se entró. Mientras Google no esté prendido en Supabase, no sale nada. */
export function Cuenta({ sala, alSalir }: { sala: string; alSalir: () => void }) {
  const correo = miCorreo();
  const [hay, setHay] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [salir, setSalir] = useState(false);
  useEffect(() => {
    let vivo = true;
    if (!correo) void hayGoogle().then(x => { if (vivo) setHay(x); });
    const regreso = (e: PageTransitionEvent) => { if (e.persisted) setOcupado(false); }; // tocó "atrás" en la página de Google
    window.addEventListener('pageshow', regreso);
    return () => { vivo = false; window.removeEventListener('pageshow', regreso); };
  }, [correo]);
  const hacer = (f: () => Promise<void>) => async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await f(); } catch (e) { setError(mensajeError(codigoDe(e))); setOcupado(false); }
  };

  if (correo) return (
    <section className="cuenta" aria-label={T.tuCuenta}>
      <span className="suave">{T.entrasteCon}<b>{correo}</b></span>
      <button type="button" className="enlace" onClick={() => setSalir(true)}>{T.salirCuenta}</button>
      {salir && (
        <Hoja titulo={T.salirCuentaSeguro} alCerrar={() => setSalir(false)}>
          <p>{T.salirCuentaSub}</p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="opciones"><button type="button" className="boton amarillo" onClick={() => setSalir(false)}>{T.meQuedo}</button><button type="button" className="boton rojo" disabled={ocupado} onClick={hacer(async () => { await salirDeGoogle(); setSalir(false); setOcupado(false); alSalir(); })}>{T.siSalir}</button></div>
        </Hoja>
      )}
    </section>
  );
  if (!hay) return null;
  return (
    <section className="cuenta" aria-label={T.tuCuenta}>
      {navegadorDeOtraApp ? <p className="suave">{T.googleOtroNavegador}</p> : <>
        <button type="button" className="boton blanco google" disabled={ocupado} onClick={hacer(() => irAGoogle(sala))}><LogoGoogle />{ocupado ? T.abriendoGoogle : T.entrarGoogle}</button>
        <p className="suave">{T.googleSub}</p>
        {error && <p className="error" role="alert">{error}</p>}
      </>}
    </section>
  );
}
