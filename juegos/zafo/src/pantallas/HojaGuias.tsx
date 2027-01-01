import { useState } from 'react';
import { Hoja } from '../piezas/Hoja';
import { ListaModos } from '../piezas/ListaModos';
import { G } from '../textosGente';
import type { Tipo } from '../tipos';
import { Guia } from './Guias';

/** Todos los juegos, para leer cómo se juega cualquiera sin abrir una sala. */
export function HojaGuias({ alCerrar }: { alCerrar: () => void }) {
  const [tipo, setTipo] = useState<Tipo | null>(null);
  return <>
    <Hoja titulo={G.cualQuieres} alCerrar={alCerrar}><p className="suave">{G.cualQuieresSub}</p><ListaModos solo escoger={setTipo} /></Hoja>
    {tipo && <Guia repaso tipo={tipo} alTerminar={() => setTipo(null)} />}
  </>;
}
