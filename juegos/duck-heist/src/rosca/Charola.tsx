// La charola de la guarida: cuántas rebanadas llevas de doce y cuántos días quedan. Vacía dice qué es. Al tocarla explica la Rosca en tres líneas.
import { useEffect, useRef, useState } from 'react';
import { useMenus } from '../menus/contexto';
import { Lienzo } from '../menus/dibujos';
import { cuenta } from '../menus/nombres';
import { Boton } from '../menus/piezas';
import { COMPLETA, leeCharola } from './charola';
import { hayRosca, quedanDias } from './fecha';
import { pintaCharola } from './pinta';
import { REBANADAS } from './rosca';

const W = 64, H = 54;
export function Charola() {
  const { amplio } = useMenus(), [abierta, setAbierta] = useState(false), caja = useRef<HTMLDivElement>(null);
  // Se cierra al tocar en otra parte, al seguir de largo con las flechas o con Esc.
  useEffect(() => {
    if (!abierta) return; const fuera = (ev: Event) => { if (!caja.current?.contains(ev.target as Node)) setAbierta(false); }, esc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') setAbierta(false); };
    document.addEventListener('pointerdown', fuera); document.addEventListener('focusin', fuera); document.addEventListener('keydown', esc); return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('focusin', fuera); document.removeEventListener('keydown', esc); };
  }, [abierta]);
  if (!hayRosca()) return null; const { van, ganada } = leeCharola(), dias = quedanDias(), toda = van >= COMPLETA;
  const falta = !dias ? 'solo hoy' : `${amplio ? dias === 1 ? 'queda ' : 'quedan ' : ''}${cuenta(dias, 'día', 'días')}`;
  return <div className="mn-charola" ref={caja}>
    <Boton id="rosca" tipo="limpio" className="mn-charola-boton" data-delante="equipo" aria-expanded={abierta} aria-label={`Rosca de Reyes: ${toda ? 'completa' : `${van} de ${COMPLETA} rebanadas, ${falta}`}`} onClick={() => setAbierta(v => !v)}>
      <Lienzo w={W} h={H} ancho={W * (amplio ? 4 : 2)} clave={`charola${van}`} pinta={c => pintaCharola(c, W / 2, 21, van, COMPLETA)} />
      <span className="mn-charola-letrero">{toda ? 'Completa' : <>{van ? `${van} de ${COMPLETA}` : 'Rosca'}<small>{falta}</small></>}</span>
    </Boton>
    {abierta && <section className="mn-charola-dice" role="status"><h2>Rosca de Reyes</h2>
      <p>En cada atraco hay {['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'][REBANADAS]} rebanadas, en los muebles donde sube azúcar.</p>
      <p>Las que salgan se quedan aquí, aunque pierdas. Con amigos cuentan para todos.</p>
      <p>{ganada ? 'Con doce se completa. El Pato rosca ya es tuyo: está en el armario.' : 'Con doce te ganas el Pato rosca y es tuyo para siempre.'}</p></section>}
  </div>;
}
