import { ACTIVE_ITEMS, WEAPONS, type WeaponDef } from '../../game/data';
import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { frase, nombre } from '../nombres';
import { Barra, Boton, Cabeza } from '../piezas';

const BARRAS = [['dmg', 'Daño'], ['rate', 'Cadencia'], ['range', 'Alcance'], ['speed', 'Velocidad']] as const;

function Arma({ w, contra, titulo }: { w: WeaponDef; contra?: WeaponDef; titulo: string }) {
  const { amplio } = useMenus();
  return <>
    <small>{titulo}</small>
    <div className="mn-cambio-quien"><Icono id={w.id} ancho={amplio ? 84 : 54} /><h2>{nombre(w.name)}</h2></div>
    <dl>{BARRAS.map(([k, texto]) => {
      const dif = contra ? w.bars[k] - contra.bars[k] : 0;
      return <div key={k}><dt>{texto}</dt><dd><Barra n={w.bars[k]} de={5} texto={`${w.bars[k]} de 5`} />
        {contra && <b data-dif={dif < 0 ? 'menos' : dif > 0 ? 'mas' : undefined}>{dif > 0 ? `+${dif}` : dif < 0 ? `−${-dif}` : 'igual'}</b>}</dd></div>;
    })}</dl>
  </>;
}

/** Encontraste un arma y ya cargas dos. */
export default function Cambio() {
  const { e, a } = useMenus(), nueva = WEAPONS[e.swap?.itemId ?? ''];
  if (!nueva) return null;
  return <div className="mn-capa mn-cambio" data-capa tabIndex={-1}><div className="mn-velo" /><div className="mn-marco">
    <Cabeza titulo="¿Cuál dejas aquí?" nota="Solo puedes cargar dos armas." volver="No cambiar" />
    <div className="mn-cambio-cartas">
      <section className="mn-papel es-nueva"><Arma w={nueva} titulo="La que encontraste" /><p>{frase(nueva.special)}</p></section>
      {e.player.weapons.map((w, i) => w && <section key={i} className="mn-papel">
        <Arma w={w} contra={nueva} titulo={i === e.player.activeWeapon ? 'Llevas en la mano' : 'Llevas guardada'} />
        <Boton id={'dejar-' + i} className="es-oro" principal={i === 0} aria-label={`Dejar ${nombre(w.name)}`} onClick={() => a.dejarArma(i)}>Dejar esta</Boton>
      </section>)}
    </div>
  </div></div>;
}

/** Lo mismo con el objeto que se usa con un botón: solo cabe uno. */
export function CambioActivo() {
  const { e, a, amplio } = useMenus(), nuevo = ACTIVE_ITEMS[e.activeSwap?.itemId ?? ''], mio = ACTIVE_ITEMS[e.player.activeItem ?? ''];
  if (!nuevo || !mio) return null;
  return <div className="mn-capa mn-cambio es-activo" data-capa tabIndex={-1}><div className="mn-velo" /><div className="mn-marco">
    <Cabeza titulo="¿Con cuál te quedas?" nota="Solo cabe uno. El otro se queda en el suelo." volver={null} />
    <div className="mn-cambio-cartas">
      {([[nuevo, 'El que encontraste', 'es-nueva'], [mio, 'El que llevas', '']] as const).map(([x, titulo, clase], i) => <section key={titulo} className={`mn-papel ${clase}`}>
        <small>{titulo}</small>
        <Icono id={x.id} ancho={amplio ? 120 : 76} />
        <h2>{nombre(x.name)}</h2><p>{frase(x.description)}</p>
        {i === 0 ? <Boton id="cambiar" className="es-oro" principal onClick={() => a.cambiarActivo()}>Cambiar</Boton> : <Boton id="mio" onClick={() => a.noCambiar()}>Quedarme con el mío</Boton>}
      </section>)}
    </div>
  </div></div>;
}
