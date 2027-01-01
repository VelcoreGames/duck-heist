import { guardarCara } from './gustos';
import { codigoDe, llamar } from './nube';
import { mensajeError } from './textos';
import type { Estado } from './tipos';
import type { Conexion } from './useSala';

/** Al entrar a una sala se pone la cara guardada. Si alguien ya la trae, se queda la que tocó. */
export const llevarCara = (sala: string, cara: number) => llamar('cara', { p_sala: sala, p_cara: cara }).catch(() => {});

/** Mi cara en esta sala: cuál es, cuáles ya traen los demás y cómo cambiarla. */
export function miCara({ sala, yo, jugadores }: Estado, conexion: Conexion, alFallar: (m: string) => void) {
  const i = jugadores.findIndex(j => j.id === yo.id), deQuien = (k: number) => jugadores[k]?.cara ?? k;
  return {
    i, va: deQuien(i), ocupadas: jugadores.flatMap((j, k) => (j.activo && k !== i ? [deQuien(k)] : [])),
    escoger: async (n: number) => { guardarCara(n); try { await conexion.accion('cara', { p_sala: sala.id, p_cara: n }); } catch (e) { alFallar(mensajeError(codigoDe(e))); } },
  };
}
