// Qué se ve: los menús o una partida.
import { useEffect, useState } from 'react';
import { Menus, type Entra } from './menus/Menus.tsx';
import { Pantalla } from './partida/Pantalla.tsx';
import { limpiaCodigo } from './red/codigo.ts';
import { cancion } from './sonido/sonido.ts';

/** Lo que venía en la dirección: el código de una invitación o la semilla de un mar. Se usa una vez y se quita. */
function traia(q: string) { const u = new URL(location.href), v = u.searchParams.get(q) ?? ''; if (u.searchParams.has(q)) { u.searchParams.delete(q); history.replaceState(history.state, '', u.pathname + u.search); } return v; }
const CODIGO = limpiaCodigo(traia('mapa')), SEMILLA = traia('semilla').trim().slice(0, 20);
export function App() {
  const [juega, setJuega] = useState<Entra | null>(null), [codigo, setCodigo] = useState(CODIGO), [mar, setMar] = useState(SEMILLA), [otro, setOtro] = useState(false); useEffect(() => { if (!juega) cancion('inicio'); }, [juega]);
  return juega ? <Pantalla panadero={juega.panadero} donde={juega.donde} alSalir={a => { setOtro(a === 'otro'); setJuega(null); }} /> : <Menus codigo={codigo} mar={mar} otro={otro} alEntrar={e => { setCodigo(''); setMar(''); setOtro(false); setJuega(e); }} />;
}
