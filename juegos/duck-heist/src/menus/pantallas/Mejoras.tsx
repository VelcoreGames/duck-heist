import { useState } from 'react';
import { compa, escogido } from '../../banda/banda';
import { META_UPGRADES } from '../../game/data';
import { useMenus } from '../contexto';
import { Icono, Moneda } from '../dibujos';
import { Escenario, Telon } from '../escenario';
import { pintaHorno, pintaTelon } from '../escenas/telon';
import { Boton, Nivel, Pantalla } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';
import { MEJORA } from '../textos';

/** Cuánto vale cada mejora según su nivel, para enseñar "ahora" y "después". */
const VALE: Record<string, [string, (n: number, corazones: number) => string]> = {
  hp: ['Corazones al empezar', (n, c) => numero(c + n)], damage: ['Daño extra', n => `${n * 10}%`],
  crumbs: ['Migajas al empezar', n => numero(n * 15)], dash: ['Espera para esquivar', n => `${100 - n * 20}%`],
};
const FUEGO = .58;

/** El horno: a un lado las cuatro mejoras, al otro lo que vas a hornear y lo que cambia. */
export default function Mejoras() {
  const { e, a, mando, amplio } = useMenus(), [recien, setRecien] = useState(0), i = e.upgradeIndex, u = META_UPGRADES[i] ?? META_UPGRADES[0];
  const nivel = (id: string) => e.metaLevels[id] ?? 0, precio = (k: typeof u) => k.cost * (nivel(k.id) + 1);
  const n = nivel(u.id), tope = n >= u.maxLevel, cuesta = precio(u), falta = cuesta - e.totalGoldenCrumbs, [que, vale] = VALE[u.id], corazones = compa(escogido(e)).corazones, k = amplio ? 3 : 2;
  const hornear = () => { a.hornear(i); if (nivel(u.id) > n) setRecien(r => r + 1); };
  return <Pantalla clase="mejoras" acento="#ff8a45" riel="mejoras" titulo="Mejoras" nota={amplio ? 'Sirven en todos tus atracos' : undefined} monedas={e.totalGoldenCrumbs}
    escenario={<Escenario fondo={<div className="mn-foro" style={{ ['--pie' as string]: `calc(${(1 - FUEGO) * 100}% + ${3 * k}px)` }}>
      <Telon clave={`${u.id}|${n}`} pinta={(c, w, h, t) => { const y = Math.round(h * FUEGO); pintaTelon(c, w, h, t, 'mejoras', w / 2 + 4, y + 12); pintaHorno(c, w, t, Math.round(w / 2 + 4), y, n / u.maxLevel); }} />
      <div className="mn-foro-quien"><Icono key={`${u.id}${recien}`} id={MEJORA[u.id].icono} ancho={amplio ? 144 : 84} className={recien ? 'es-recien' : ''} /></div></div>}>
      <div className="mn-letrero mn-cambia"><small>{que}</small>
        {tope ? <b>{vale(n, corazones)}</b> : <b><span>{vale(n, corazones)}</span><i aria-label="después" /><em>{vale(n + 1, corazones)}</em></b>}</div>
      {tope ? <Boton id="hornear" className="es-grande" apagado porque="Esta mejora ya está al máximo.">Ya está al máximo</Boton>
        : falta > 0 ? <Boton id="hornear" className="es-grande" apagado porque={`Te faltan ${cuenta(falta, 'moneda', 'monedas')}. Las ganas en cada atraco.`}>Te faltan {numero(falta)}<Moneda ancho={amplio ? 30 : 24} /></Boton>
          : <Boton id="hornear" tipo="primario" onClick={hornear}>Hornear por {numero(cuesta)}<Moneda ancho={amplio ? 34 : 26} /></Boton>}
    </Escenario>}>
    <div className="mn-lista" role="group" aria-label="Mejoras">{META_UPGRADES.map((m, j) => {
      const suyo = nivel(m.id), lleno = suyo >= m.maxLevel, caro = precio(m) > e.totalGoldenCrumbs;
      return <button key={m.id} type="button" data-id={'mejora-' + m.id} data-principal={j === i ? '' : undefined} aria-pressed={j === i} className="mn-fila mn-mejora"
        aria-label={`${nombre(m.name)}, nivel ${suyo} de ${m.maxLevel}. ${lleno ? 'Al máximo' : `Cuesta ${cuenta(precio(m), 'moneda', 'monedas')}`}`}
        onFocus={() => { if (mando.teclas) a.verMejora(j); }} onClick={() => { a.verMejora(j); if (mando.teclas) mando.foco.ponerId('hornear'); }}>
        <i className="mn-hueco-icono"><Icono id={MEJORA[m.id].icono} ancho={amplio ? 60 : 38} /></i>
        <span><b>{nombre(m.name)}</b><small>{MEJORA[m.id].texto}</small></span>
        <span className="mn-mejora-vale"><strong data-caro={(!lleno && caro) || undefined}>{lleno ? 'Al máximo' : <>{numero(precio(m))}<Moneda ancho={amplio ? 28 : 20} /></>}</strong><Nivel n={suyo} de={m.maxLevel} /></span>
      </button>;
    })}</div>
  </Pantalla>;
}
