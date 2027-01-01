// Qué se ve: los menús o una partida.
import { useEffect, useState } from 'react';
import { Menus, type Entra } from './menus/Menus.tsx';
import { Pantalla } from './partida/Pantalla.tsx';
import { limpiaCodigo } from './red/codigo.ts';
import { cancion } from './sonido/sonido.ts';

/** El código que vino en la invitación. Se usa una vez y se quita de la dirección. */
function invitacion() { const u = new URL(location.href), c = limpiaCodigo(u.searchParams.get('mapa') ?? ''); if (u.searchParams.has('mapa')) { u.searchParams.delete('mapa'); history.replaceState(history.state, '', u.pathname + u.search); } return c; }
const CODIGO = invitacion();
export function App() {
  const [juega, setJuega] = useState<Entra | null>(null), [codigo, setCodigo] = useState(CODIGO), [otro, setOtro] = useState(false); useEffect(() => { if (!juega) cancion('inicio'); }, [juega]);
  return juega ? <Pantalla panadero={juega.panadero} donde={juega.donde} alSalir={a => { setOtro(a === 'otro'); setJuega(null); }} /> : <Menus codigo={codigo} otro={otro} alEntrar={e => { setCodigo(''); setOtro(false); setJuega(e); }} />;
}
