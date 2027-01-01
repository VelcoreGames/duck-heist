import { useEffect, useState } from 'react';
import { apagarSiPrendidos } from '../avisos';
import { CASA } from '../casa';
import { copiar } from '../compartir';
import { haySesion, llamar } from '../nube';
import { Fondo } from '../piezas/Fondo';
import { Icono } from '../piezas/Icono';
import { Logo } from '../piezas/Logo';
import { Qr } from '../piezas/Qr';
import { T } from '../textos';
import type { ResumenSala } from '../tipos';
import { normalizarCodigo } from '../utiles';

interface Mudanza { pase: string; salas: number; listo?: boolean; }
const NADA: Mudanza = { pase: '', salas: 0 };
/** El pase vale 30 minutos y una sola vez: se cambia antes. */
const RENOVAR = 20 * 60_000, CADA = 5000;

/** Las salas que quedaron en esta computadora, de cuando aquí se podía jugar. Van en el QR con un pase, para que nadie pierda su partida. */
function useMudanza(): Mudanza | null {
  const [m, setM] = useState<Mudanza | null>(() => (haySesion() ? null : NADA));
  useEffect(() => {
    if (!haySesion()) return;
    let vivo = true, ocupado = false, pase = '', hecho = 0, tenia = 0;
    const acabar = (x: Mudanza) => { clearInterval(reloj); document.removeEventListener('visibilitychange', revisar); setM(x); };
    async function revisar() {
      if (document.hidden || ocupado) return;
      ocupado = true;
      try {
        const { salas: { length: salas } } = await llamar<{ salas: ResumenSala[] }>('mis_salas', {}, { crear: false });
        if (!vivo) return;
        if (!salas) return acabar(pase ? { ...NADA, listo: true } : NADA);
        if (!pase || salas !== tenia || Date.now() - hecho > RENOVAR) {
          pase = (await llamar<{ pase: string }>('pase_crear', {}, { crear: false })).pase;
          hecho = Date.now(); tenia = salas;
        }
        if (vivo) setM({ pase, salas });
      } catch { if (vivo && !pase) { if (haySesion()) setM(NADA); else acabar(NADA); } } finally { ocupado = false; }
    }
    const reloj = setInterval(revisar, CADA);
    document.addEventListener('visibilitychange', revisar);
    void revisar();
    return () => { vivo = false; clearInterval(reloj); document.removeEventListener('visibilitychange', revisar); };
  }, []);
  return m;
}

/** Zafo es solo para celular. En una computadora sale esto: un QR que abre lo mismo en el celular, con la sala a la que invitaron. */
export function Computadora() {
  const m = useMudanza();
  const [mensaje, setMensaje] = useState('');
  useEffect(() => { void apagarSiPrendidos(); }, []);

  const aqui = new URLSearchParams(location.search), sala = normalizarCodigo(aqui.get('sala') ?? '');
  const lleva = (pase = '') => {
    const q = new URLSearchParams();
    if (sala.length === 5) q.set('sala', sala); else if (aqui.has('crear')) q.set('crear', aqui.get('crear')!); else if (aqui.has('instalar')) q.set('instalar', '1');
    if (pase) q.set('pase', pase);
    return `${location.origin}${CASA}${q.size ? `?${q}` : ''}`;
  };
  // El enlace va sin el pase: quien lo reciba puede ser otra persona.
  const copia = async () => setMensaje(await copiar(lleva()) ? T.copiado : lleva());
  return (
    <main className="compu">
      <Fondo />
      <div className="compu-dice">
        <Logo />
        <h1 className="titulo">{T.soloCel}</h1>
        <p>{m?.listo ? T.mudanzaLista : m?.pase ? T.mudanza(m.salas) : sala.length === 5 ? T.soloCelSala(sala) : T.soloCelSub}</p>
        <div className="fila">
          <button type="button" className="boton amarillo con-icono" onClick={copia}><Icono de="copiar" />{T.copiarEnlace}</button>
          <a className="enlace" href="/juegos/zafo/">{T.conocer}</a>
        </div>
        <p className="mensaje" role="status">{mensaje}</p>
      </div>
      <div className="compu-qr">{m && <Qr key={m.pase} texto={lleva(m.pase)} titulo={T.qrCel} />}</div>
    </main>
  );
}
