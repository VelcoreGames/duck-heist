import { NIVELES } from './taller';

/** Los cuatro niveles de un arma, sobre la partida: los que ya tiene van llenos. */
export const Nivel = ({ n, dicho }: { n: number; dicho?: boolean }) => <span className="pt-nivel" role="img" aria-label={`Nivel ${n} de ${NIVELES}`}>{Array.from({ length: NIVELES }, (_, i) => <i key={i} data-lleno={i < n || undefined} />)}{dicho && <small>Nivel {n}</small>}</span>;
