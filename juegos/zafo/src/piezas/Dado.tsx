import type { CSSProperties } from 'react';

const PUNTOS = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
const NOMBRES = ['?', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis'];
/** Un dado. Con `n` en 0 no se sabe qué cayó. */
export const Dado = ({ n, cuenta = false, i = 0 }: { n: number; cuenta?: boolean; i?: number }) => (
  <svg className="dado" viewBox="0 0 60 60" role="img" aria-label={NOMBRES[n]} data-cuenta={cuenta || undefined} style={{ '--i': i } as CSSProperties}>
    <rect x="2" y="2" width="56" height="56" rx="14" />
    {PUNTOS[n].map(p => <circle key={p} cx={15 + ((p - 1) % 3) * 15} cy={15 + Math.floor((p - 1) / 3) * 15} r="5.6" />)}
  </svg>
);
export const Dados = ({ l, cara }: { l: number[]; cara?: number | null }) => <span className="dados">{l.map((n, i) => <Dado key={i} n={n} i={i} cuenta={!!cara && (n === 1 || n === cara)} />)}</span>;
