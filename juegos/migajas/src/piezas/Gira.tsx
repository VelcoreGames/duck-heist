// Migajas se juega en horizontal. En un celular de pie, esto tapa todo y dice cómo ponerlo de lado; en la computadora no existe.
import { enPc, lugar, plataforma } from '../lugar.ts';
import { useMedida } from './medida.ts';
import { Boton, Icono } from './Piezas.tsx';

type Gira = ScreenOrientation & { lock?: (como: string) => Promise<void> };
/** Pide la pantalla completa y la deja de lado. Solo Android deja hacerlo, y solo después de un toque. */
export async function deLado() { try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); await (screen.orientation as Gira).lock?.('landscape'); } catch { /* este navegador no deja: se gira a mano */ } }
const puedeSolo = lugar === 'cel' && plataforma === 'android' && !!document.fullscreenEnabled && !!(screen.orientation as Gira | undefined)?.lock;

export function Gira() {
  const { acostado } = useMedida(); if (enPc || acostado) return null;
  return <div className="gira" role="dialog" aria-modal="true" aria-labelledby="t-gira"><span className="g-cel" aria-hidden="true"><Icono q="cosa:pan" t={3.4} /></span>
    <h2 id="t-gira">Gira tu celular</h2><p>Migajas se juega en horizontal.{plataforma === 'iphone' ? ' Si no gira, quita el bloqueo de orientación en el Centro de control.' : puedeSolo ? '' : ' Si no gira, prende la rotación automática.'}</p>
    {puedeSolo && <Boton color="oro" grande onClick={() => void deLado()}>Ponerlo de lado</Boton>}</div>;
}
