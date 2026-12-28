import { SKINS } from '../../game/data';
import { useMenus } from '../contexto';
import { Arte, Escena, Moneda, Pollito } from '../dibujos';
import { Boton, Cabeza } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';

const CORTO: Record<string, string> = { undercover: 'Infiltrado', king: 'Rey del pan' };
const corto = (id: string, n: string) => CORTO[id] ?? nombre(n.replace(/^PATO /, ''));

export default function Armario() {
  const { e, a, mando, amplio } = useMenus();
  const s = SKINS[e.wardrobeIndex] ?? SKINS[0], tuyo = e.unlockedSkins.includes(s.id), puesto = e.equippedSkin === s.id, falta = s.cost - e.totalGoldenCrumbs;
  const percha = (k: typeof SKINS[number], i: number) => {
    const suyo = e.unlockedSkins.includes(k.id), traes = e.equippedSkin === k.id;
    return <button key={k.id} type="button" data-id={'aspecto-' + k.id} aria-pressed={i === e.wardrobeIndex} className="mn-percha"
      aria-label={`${nombre(k.name)}: ${traes ? 'puesto' : suyo ? 'tuyo' : cuenta(k.cost, 'moneda', 'monedas')}`}
      onFocus={() => { if (mando.teclas) a.verAspecto(i); }} onClick={() => { a.verAspecto(i); if (mando.teclas) mando.foco.ponerId('usar'); }}>
      <b>{corto(k.id, k.name)}</b>
      <Pollito aspecto={k.id} ancho={amplio ? 96 : 60} style={amplio ? undefined : { marginTop: -7, marginBottom: -7 }} />
      <small data-tuyo={suyo || undefined} data-puesto={traes || undefined}>{traes ? 'Puesto' : suyo ? 'Tuyo' : <>{numero(k.cost)}<Moneda ancho={amplio ? 20 : 18} /></>}</small>
    </button>;
  };
  return <div className="mn-capa mn-armario" data-capa tabIndex={-1}>
    <Escena de="armario" escala={amplio ? 3 : 2} />
    <div className="mn-marco">
      <div className="mn-espejo">
        <Arte de="espejo" ancho={117 * (amplio ? 3 : 2)} alto={188 * (amplio ? 3 : 2)} />
        <Pollito aspecto={s.id} ancho={amplio ? 300 : 168} vida gira />
        <section className="mn-papel">
          <h2>{nombre(s.name)}</h2>
          <p>Solo cambia cómo te ves.{s.id === 'golden' && !tuyo ? ' También te lo ganas si terminas un atraco.' : ''}</p>
          {puesto ? <Boton id="usar" principal apagado>Lo traes puesto</Boton>
            : tuyo ? <Boton id="usar" principal className="es-oro" onClick={() => a.usarAspecto()}>Ponértelo</Boton>
              : falta > 0 ? <Boton id="usar" principal apagado>Te faltan {cuenta(falta, 'moneda', 'monedas')}</Boton>
                : <Boton id="usar" principal className="es-oro" onClick={() => a.usarAspecto()}>Comprar por {numero(s.cost)}<Moneda ancho={24} /></Boton>}
        </section>
      </div>
      <div className="mn-derecha">
        <Cabeza titulo="Armario" monedas={e.totalGoldenCrumbs} />
        <div className="mn-ropero"><div>{SKINS.slice(0, 6).map(percha)}</div><div>{SKINS.slice(6).map((k, i) => percha(k, i + 6))}</div></div>
      </div>
    </div>
  </div>;
}
