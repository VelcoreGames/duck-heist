import { CASA } from './casa';
import { lugar } from './lugar';
import { suena } from './sonidos';

export const enlaceSala = (codigo: string) => `${location.origin}${CASA}?sala=${codigo}`;

/** Abre el menú de compartir del cel. En la PC, o si no hay, copia el texto. */
export async function compartir(texto: string, url: string): Promise<'enviado' | 'copiado' | 'cancelado' | 'fallo'> {
  if (lugar !== 'pc' && navigator.share) {
    try { await navigator.share({ text: texto, url }); return 'enviado'; }
    catch (e) { if (e instanceof DOMException && e.name === 'AbortError') return 'cancelado'; }
  }
  return (await copiar(`${texto} ${url}`)) ? 'copiado' : 'fallo';
}
export async function copiar(texto: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); suena('copiado'); return true; } catch { return false; }
}
