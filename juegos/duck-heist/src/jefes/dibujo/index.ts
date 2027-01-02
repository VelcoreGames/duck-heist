import type { Estilo, Ficha } from '../estilos';
import type { Plano } from '../rig';
import { acero } from './acero';
import { alcancia } from './alcancia';
import { lucha } from './lucha';
import { maldicion } from './maldicion';
import { maquinas } from './maquinas';
import { pesados } from './pesados';
export const ARMADORES: Record<Estilo, (f: Ficha) => Plano> = { pesados, acero, maquinas, maldicion, lucha, alcancia };
