import type { Ambiente } from './gustos.ts';
import { maximoDe, minimoDe } from './textos.ts';
import type { Tipo } from './tipos';

/** A qué se puede jugar según cómo viene la cosa. Los calientes no están: esos se buscan a propósito. */
export const PARA: Record<Ambiente, Tipo[]> = {
  tranquilo: ['fondo', 'conoces', 'sintonia', 'loteria', 'memorama', 'conquian', 'rummy', 'piensen', 'telepatia', 'cuento', 'dibujado', 'ultima', 'siete', 'veintiuna', 'basta'],
  fiesta: ['impostor', 'nunca', 'probable', 'verdad', 'paranoia', 'frase', 'mimica', 'papelitos', 'bomba', 'tres', 'prohibida', 'lobo', 'piramide', 'autobus', 'rey', 'dudo', 'pirinola', 'caballos', 'presidente', 'mentirosa', 'burro', 'piedad', 'basta', 'dibujado', 'mayor', 'poker'],
  pareja: ['telepatia', 'conoces', 'fondo', 'verdad', 'memorama', 'sintonia', 'nunca', 'cuento', 'ultima', 'mayor', 'conquian', 'rummy', 'tres', 'loteria', 'dudo'],
};
export type Porque = 'favorito' | 'nuevo' | 'gente';

/** Los juegos que les quedan, del que más conviene al que menos. Los favoritos suben y lo que acaban de jugar baja. */
export function sugerencias({ gente, ambiente, favoritos = [], ultimos = [], sirve = () => true, azar = Math.random }: {
  gente: number; ambiente: Ambiente; favoritos?: Tipo[]; ultimos?: Tipo[]; sirve?: (t: Tipo) => boolean; azar?: () => number;
}): { tipo: Tipo; por: Porque }[] {
  return PARA[ambiente].filter(t => minimoDe(t) <= gente && maximoDe(t) >= gente && sirve(t)).map(tipo => {
    const hace = ultimos.indexOf(tipo), suyo = favoritos.includes(tipo);
    // Lo último que jugaron se va hasta abajo, aunque sea favorito.
    const peso = azar() + (suyo ? 0.5 : 0) + (hace < 0 ? 0.25 : hace < 4 ? -2 + hace * 0.1 : 0);
    return { tipo, por: (suyo ? 'favorito' : hace < 0 && ultimos.length ? 'nuevo' : 'gente') as Porque, peso };
  }).sort((a, b) => b.peso - a.peso).map(({ tipo, por }) => ({ tipo, por }));
}
