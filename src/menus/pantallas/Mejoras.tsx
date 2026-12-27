import { useState } from 'react';
import { META_UPGRADES } from '../../game/data';
import { useMenus } from '../contexto';
import { Escena, Icono, Moneda } from '../dibujos';
import { Boton, Cabeza, Nivel } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';
import { MEJORA } from '../textos';

/** El horno: cuatro charolas, una por mejora permanente. */
export default function Mejoras() {
  const { e, a, amplio } = useMenus(), [recien, setRecien] = useState({ i: -1, n: 0 });
  const nivel = (id: string) => e.metaLevels[id] ?? 0, precio = (i: number) => META_UPGRADES[i].cost * (nivel(META_UPGRADES[i].id) + 1);
  const alcanza = META_UPGRADES.findIndex((u, i) => nivel(u.id) < u.maxLevel && e.totalGoldenCrumbs >= precio(i));
  return <div className="mn-capa mn-horno" data-capa tabIndex={-1}>
    <Escena de="horno" escala={amplio ? 3 : 2} dy={amplio ? 0 : 30} />
    <div className="mn-marco"><Cabeza titulo="Mejoras" nota={amplio ? 'Lo que hornees aquí te sirve en todos los atracos.' : undefined} monedas={e.totalGoldenCrumbs} />
      <ul className="mn-charolas">{META_UPGRADES.map((u, i) => {
        const n = nivel(u.id), tope = n >= u.maxLevel, cuesta = precio(i), falta = cuesta - e.totalGoldenCrumbs, m = MEJORA[u.id];
        const hornear = () => { a.hornear(i); if ((e.metaLevels[u.id] ?? 0) > n) setRecien(r => ({ i, n: r.n + 1 })); };
        return <li key={u.id}>
          <span key={recien.i === i ? recien.n : 0} className={`mn-charola${recien.i === i ? ' es-recien' : ''}`}><Icono id={m.icono} ancho={amplio ? 112 : 72} /></span>
          <section className="mn-papel mn-tarjeta">
            <h2>{nombre(u.name)}</h2>
            <p>{m.texto}</p>
            <Nivel n={n} de={u.maxLevel} />
            {tope ? <Boton id={'mejora-' + u.id} className="es-tope" apagado>Ya está al máximo</Boton>
              : falta > 0 ? <Boton id={'mejora-' + u.id} apagado aria-label={`${nombre(u.name)}: cuesta ${numero(cuesta)}. Te faltan ${cuenta(falta, 'moneda', 'monedas')}`}>Te faltan {numero(falta)}<Moneda ancho={24} /></Boton>
                : <Boton id={'mejora-' + u.id} className="es-oro" principal={i === alcanza} aria-label={`Hornear ${nombre(u.name)} por ${cuenta(cuesta, 'moneda', 'monedas')}`} onClick={hornear}>Hornear por {numero(cuesta)}<Moneda ancho={24} /></Boton>}
          </section>
        </li>;
      })}</ul>
    </div>
  </div>;
}
