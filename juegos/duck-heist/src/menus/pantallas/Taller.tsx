import { useEffect, useState, type ReactNode } from 'react';
import { CAMBIOS, cambioDe, NIVELES, nivelDe, PEGA, precioTaller } from '../../taller/taller';
import type { WeaponDef } from '../../game/data';
import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { cuenta, nombre, numero } from '../nombres';
import { Boton, Cabeza } from '../piezas';

/** Los cuatro niveles; el que acaba de subir brinca. */
export const Niveles = ({ n, nuevo }: { n: number; nuevo?: boolean }) => <span className="mn-niveles" role="img" aria-label={`Nivel ${n} de ${NIVELES}`}>{Array.from({ length: NIVELES }, (_, i) => <i key={i} data-lleno={i < n || undefined} data-nuevo={nuevo && i === n - 1 || undefined} />)}</span>;
const mas = (n: number) => Math.round((PEGA[n + 1] / PEGA[n] - 1) * 100);

/** La mesa: una tarjeta por arma y, para el último nivel, los dos cambios para escoger. */
export default function Taller() {
  const { e, a, amplio } = useMenus(), t = e.taller, p = e.player, traes = Math.floor(p.crumbs), [, otra] = useState(0), ico = amplio ? 128 : 64;
  // Con amigos la partida sigue detrás: las migajas que entran se ven aquí también.
  useEffect(() => { if (!e.juntos) return; const id = window.setInterval(() => otra(n => n + 1), 400); return () => window.clearInterval(id); }, [e]);
  if (!t) return null;
  const faltan = (w: WeaponDef) => Math.max(0, precioTaller(e, w) - traes), w = t.elige === undefined ? null : p.weapons[t.elige];
  const marco = (titulo: string, nota: string, hijos: ReactNode) => <div className="mn-capa mn-taller mn-cartas-capa" data-capa tabIndex={-1} style={{ ['--acento' as string]: '#ffc23a' }}><div className="mn-velo" /><Cabeza titulo={titulo} nota={nota} volver={w ? 'Regresar' : 'Salir'} conTexto /><div className="mn-cartas">{hijos}</div></div>;
  if (w) return marco('Escoge un cambio', `${nombre(w.name)}. Es para siempre: no se puede quitar. Traes ${cuenta(traes, 'migaja', 'migajas')}.`, CAMBIOS[w.id].map((c, k) => <section key={k} className="mn-carta mn-taller-cambio">
    <small>{k ? 'O este' : 'Este'}</small>
    <div className="mn-carta-dibujo"><Icono id={w.id} ancho={ico} /></div><h2>{c.nombre}</h2><p className="mn-carta-dice">{c.dice}</p>
    <Boton id={'cambio-' + k} tipo="oro" principal={k === 0} apagado={faltan(w) > 0} porque={`Te faltan ${cuenta(faltan(w), 'migaja', 'migajas')}.`} aria-label={`${c.nombre}, ${cuenta(precioTaller(e, w), 'migaja', 'migajas')}`} onClick={() => a.ponerCambio(k)}>{`Ponérselo por ${numero(precioTaller(e, w))}`}</Boton>
  </section>));
  const primera = Math.max(0, p.weapons.findIndex(z => z && nivelDe(z) < NIVELES && !faltan(z)));
  return marco('Taller', `Traes ${cuenta(traes, 'migaja', 'migajas')}.`, p.weapons.map((q, i) => {
    if (!q) return null;
    const n = nivelDe(q), c = cambioDe(q), falta = faltan(q), ultimo = n + 1 === NIVELES, sube = t.subio === i;
    return <section key={`${i}:${sube ? t.van : ''}`} className="mn-carta" data-subio={sube || undefined}>
      <small>{!p.weapons[1] ? 'Tu arma' : i === p.activeWeapon ? 'En la mano' : 'Guardada'}</small>
      <div className="mn-carta-dibujo"><Icono id={q.id} ancho={ico} /></div><h2>{nombre(q.name)}</h2>
      <p className="mn-taller-nivel"><Niveles n={n} nuevo={sube} /> Nivel {n}</p>
      <p className="mn-carta-dice">{c ? <><b>{c.nombre}.</b> {c.dice}</> : ultimo ? <>Pega {mas(n)} % más y le escoges un cambio: <b>{CAMBIOS[q.id][0].nombre}</b> o <b>{CAMBIOS[q.id][1].nombre}</b>.</>
        : <>Pega {mas(n)} % más. En el nivel {NIVELES} le escoges uno de dos cambios.{i === 0 && q.id === 'quack_blaster' && n === 1 && !p.weapons[1] && amplio && ' Es la más débil: si puedes, guarda migajas para otra.'}</>}</p>
      {n < NIVELES ? <Boton id={'mejora-' + i} tipo="oro" principal={i === primera} apagado={falta > 0} porque={`Te faltan ${cuenta(falta, 'migaja', 'migajas')}.`}
        aria-label={`${ultimo ? 'Escoger cambio' : 'Mejorar'} ${nombre(q.name)}, ${cuenta(precioTaller(e, q), 'migaja', 'migajas')}`} onClick={() => a.mejorarArma(i)}>{falta ? `Cuesta ${numero(precioTaller(e, q))}: te ${falta === 1 ? 'falta' : 'faltan'} ${numero(falta)}` : `${ultimo ? 'Escoger' : 'Mejorar'} por ${numero(precioTaller(e, q))}`}</Boton>
        : <Boton id={'mejora-' + i} apagado porque="Ya está en el nivel más alto.">Al máximo</Boton>}
    </section>;
  }));
}
