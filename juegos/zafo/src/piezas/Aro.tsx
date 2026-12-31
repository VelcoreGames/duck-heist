import { useState } from 'react';
import { useCuenta } from '../reloj';
import { R } from '../textos';

/** El tiempo que queda, con un aro que se va gastando. `poco`: desde cuándo se pone rojo. */
export function Aro({ hasta, dura, ahora, poco = 10 }: { hasta: number; dura: number; ahora: () => number; poco?: number }) {
  const n = useCuenta(hasta, ahora), [lleva] = useState(() => dura - (hasta - ahora()) / 1000);
  return (
    <div className="cuenta grande" role="timer" aria-label={n ? R.segundos(n) : R.seAcabo} data-poco={n <= poco || undefined}>
      <svg className="cuenta-aro" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength={1} style={{ animationDuration: `${dura}s`, animationDelay: `${-lleva}s` }} /></svg>
      <span key={n <= poco ? n : 'va'} className={n <= poco ? 'pulso' : undefined}>{n}</span>
    </div>
  );
}
