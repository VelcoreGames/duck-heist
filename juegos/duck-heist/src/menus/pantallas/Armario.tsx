import { SKINS } from '../../game/data';
import { COMPLETA, leeCharola } from '../../rosca/charola';
import { hayRosca } from '../../rosca/fecha';
import { logros } from '../../logros/logros';
import { useMenus } from '../contexto';
import { Moneda, Pollito } from '../dibujos';
import { Escenario, Foro } from '../escenario';
import { Signo } from '../iconos';
import { Boton, Pantalla } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';

const CORTO: Record<string, string> = { undercover: 'Infiltrado', king: 'Rey del pan', masa_madre: 'Masa Madre' };
const corto = (id: string, n: string) => CORTO[id] ?? nombre(n.replace(/^PATO /, ''));

/** El armario: los aspectos a un lado, y el que tocas dando la vuelta en la tarima. El de la rosca solo sale en sus días, o si ya es tuyo. */
export default function Armario() {
  const { e, a, mando, amplio } = useMenus();
  const s = SKINS[e.wardrobeIndex] ?? SKINS[0], tuyo = e.unlockedSkins.includes(s.id), puesto = e.equippedSkin === s.id, falta = s.cost - e.totalGoldenCrumbs;
  const logro = tuyo ? undefined : logros(e).find(l => l.ropa === s.id);
  const salen = SKINS.map((k, i) => ({ k, i })).filter(({ k }) => !k.temporada || hayRosca() || e.unlockedSkins.includes(k.id));
  return <Pantalla clase="armario" acento="#c79bff" riel="armario" titulo="Armario" nota={amplio ? `Tienes ${e.unlockedSkins.length} de ${salen.length}` : undefined} monedas={e.totalGoldenCrumbs}
    escenario={<Escenario fondo={<Foro tono="armario" color="#c79bff" alto={.52}><Pollito key={s.id} aspecto={s.id} ancho={amplio ? 288 : 152} vida gira style={{ marginBottom: amplio ? -24 : -13 }} /></Foro>}>
      <div className="mn-letrero"><b>{nombre(s.name)}</b><p>{s.gana && !tuyo ? s.gana : 'Solo cambia cómo te ves.'}{s.id === 'golden' && !tuyo ? ' También te lo ganas si terminas un atraco.' : ''}{s.temporada && !tuyo ? ` Llevas ${leeCharola().van} de ${COMPLETA}.` : ''}{logro && logro.de > 1 ? ` Llevas ${numero(logro.lleva)} de ${numero(logro.de)}.` : ''}</p></div>
      {puesto ? <Boton id="usar" className="es-grande" icono="bien" apagado porque="Ya lo traes puesto.">Lo traes puesto</Boton>
        : tuyo ? <Boton id="usar" tipo="primario" onClick={() => a.usarAspecto()}>Ponértelo</Boton>
          : s.gana ? <Boton id="usar" className="es-grande" apagado porque={s.gana}>No se compra</Boton>
          : falta > 0 ? <Boton id="usar" className="es-grande" apagado porque={`Te faltan ${cuenta(falta, 'moneda', 'monedas')}. Las ganas en cada atraco.`}>Te faltan {cuenta(falta, 'moneda', 'monedas')}</Boton>
            : <Boton id="usar" tipo="primario" onClick={() => a.usarAspecto()}>Comprar por {numero(s.cost)}<Moneda ancho={amplio ? 34 : 26} /></Boton>}
    </Escenario>}>
    <div className="mn-perchas mn-desliza" data-desliza>{salen.map(({ k, i }) => {
      const suyo = e.unlockedSkins.includes(k.id), traes = e.equippedSkin === k.id;
      return <button key={k.id} type="button" data-id={'aspecto-' + k.id} data-principal={i === e.wardrobeIndex ? '' : undefined} aria-pressed={i === e.wardrobeIndex} className="mn-percha" data-ajeno={!suyo || undefined}
        aria-label={`${nombre(k.name)}: ${traes ? 'puesto' : suyo ? 'tuyo' : k.gana ? 'se gana' : cuenta(k.cost, 'moneda', 'monedas')}`}
        onFocus={() => { if (mando.teclas) a.verAspecto(i); }} onClick={() => { a.verAspecto(i); if (mando.teclas) mando.foco.ponerId('usar'); }}>
        <Pollito aspecto={k.id} ancho={amplio ? 88 : 52} />
        <b>{corto(k.id, k.name)}</b>
        <small data-puesto={traes || undefined}>{traes ? <><Signo de="bien" ancho={16} color="#1d1026" />Puesto</> : suyo ? 'Tuyo' : k.gana ? 'Se gana' : <>{numero(k.cost)}<Moneda ancho={amplio ? 22 : 18} /></>}</small>
      </button>;
    })}</div>
  </Pantalla>;
}
