import { ACTIVE_ITEMS } from '../../game/data';
import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { frase, nombre } from '../nombres';
import { Boton, Cabeza } from '../piezas';
import { diceDe } from '../../objetos/objetos';

/** Encontraste un objeto de botón y ya cargas uno: solo cabe uno. Las armas no preguntan: se cambia la que traes en la mano. */
export function CambioActivo() {
  const { e, a, amplio } = useMenus(), nuevo = ACTIVE_ITEMS[e.activeSwap?.itemId ?? ''], mio = ACTIVE_ITEMS[e.player.activeItem ?? ''];
  if (!nuevo || !mio) return null;
  return <div className="mn-capa mn-cambio mn-cartas-capa" data-capa tabIndex={-1} style={{ ['--acento' as string]: '#ffc23a' }}><div className="mn-velo" />
    <Cabeza titulo="¿Con cuál te quedas?" nota="Solo cabe uno. El otro se queda en el suelo." volver={null} />
    <div className="mn-cartas">
      {([[nuevo, 'El que encontraste', 'es-nueva'], [mio, 'El que llevas', '']] as const).map(([x, titulo, clase], i) => <section key={titulo} className={`mn-carta ${clase}`}>
        <small>{titulo}</small>
        <div className="mn-carta-dibujo"><Icono id={x.id} ancho={amplio ? 160 : 84} /></div>
        <h2>{nombre(x.name)}</h2><p>{frase(diceDe(e, x.id))}</p>
        {i === 0 ? <Boton id="cambiar" tipo="oro" principal onClick={() => a.cambiarActivo()}>Cambiar</Boton> : <Boton id="mio" onClick={() => a.noCambiar()}>Quedarme con el mío</Boton>}
      </section>)}
    </div>
  </div>;
}
