// Las marcas de Jugar solo también se guardan en la cuenta de quien entró con Google, para no perderlas al cambiar de celular.
import { llamar, miCorreo, quienSoy } from '../nube';
import { aparato, guardaOtros, marcasDe, misMarcas, type Marcas } from './marcas';

/** Manda las de aquí y trae las de los otros celulares. Dice si cambió algo de lo que se ve. Sin internet no pasa nada: se hace a la próxima. */
export async function traeMarcas(): Promise<boolean> {
  if (!miCorreo() || !quienSoy()) return false;
  const cambio = marcasDe(quienSoy());
  try { return guardaOtros((await llamar<{ otros: Marcas[] }>('solo', { p_aparato: aparato(), p_marcas: misMarcas() }, { crear: false })).otros) || cambio; } catch { return cambio; }
}
let reloj = 0;
/** Después de cada partida, con calma: varias seguidas se mandan juntas. */
export const subeMarcas = () => { clearTimeout(reloj); reloj = window.setTimeout(() => void traeMarcas(), 2500); };
