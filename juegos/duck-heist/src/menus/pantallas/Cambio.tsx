import { ACTIVE_ITEMS, WEAPONS, type WeaponDef } from '../../game/data';
import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { frase, nombre } from '../nombres';
import { Barra, Boton, Cabeza } from '../piezas';
import { getContentOf } from '../../game/engine';
import { cambioDe, hallada, nivelDe } from '../../taller/taller';
import { Combina } from '../../objetos/Piezas';
import { combinaCon, diceDe, yaCombina } from '../../objetos/objetos';
import { Niveles } from './Taller';

const BARRAS = [['dmg', 'Daño'], ['rate', 'Cadencia'], ['range', 'Alcance'], ['speed', 'Velocidad']] as const;

function Arma({ w, contra, titulo }: { w: WeaponDef; contra?: WeaponDef; titulo: string }) {
  const { e, amplio } = useMenus();
  return <>
    <small>{titulo}</small>
    <div className="mn-carta-dibujo"><Icono id={w.id} ancho={amplio ? 128 : 64} /></div><h2>{nombre(w.name)}</h2>
    {e.gameMode !== 'endless' && <p className="mn-taller-nivel"><Niveles n={nivelDe(w)} /> Nivel {nivelDe(w)}{cambioDe(w) && contra ? `: ${cambioDe(w)!.nombre}` : ''}</p>}
    <dl>{BARRAS.map(([k, texto]) => {
      const dif = contra ? w.bars[k] - contra.bars[k] : 0;
      return <div key={k}><dt>{texto}</dt><dd><Barra n={w.bars[k]} de={5} texto={`${w.bars[k]} de 5`} />
        {contra && <b data-dif={dif < 0 ? 'menos' : dif > 0 ? 'mas' : undefined}>{dif > 0 ? `+${dif}` : dif < 0 ? `−${-dif}` : 'igual'}</b>}</dd></div>;
    })}</dl>
  </>;
}

/** Encontraste un arma y ya cargas dos. */
export default function Cambio() {
  const { e, a, amplio } = useMenus(), id = e.swap?.itemId ?? '', nueva = WEAPONS[id] && hallada(e, id, e.swap?.from === 'floor' ? getContentOf(e).items[e.swap.srcIndex] : null), c = cambioDe(nueva);
  if (!nueva) return null;
  return <div className="mn-capa mn-cambio mn-cartas-capa" data-capa tabIndex={-1} style={{ ['--acento' as string]: '#ffc23a' }}><div className="mn-velo" />
    <Cabeza titulo="¿Cuál dejas aquí?" nota="Solo puedes cargar dos armas." volver="No cambiar" conTexto />
    <div className="mn-cartas">
      <section className="mn-carta es-nueva"><Arma w={nueva} titulo="La que encontraste" /><p className="mn-carta-dice">{c ? <><b>{c.nombre}.</b> {c.dice}</> : frase(nueva.special)}</p><Combina l={combinaCon(e, nueva.id)} ancho={amplio ? 30 : 25} corto={!amplio} /></section>
      {e.player.weapons.map((w, i) => w && <section key={i} className="mn-carta">
        <Arma w={w} contra={nueva} titulo={i === e.player.activeWeapon ? 'Llevas en la mano' : 'Llevas guardada'} />
        <Combina l={yaCombina(e, w.id)} ya ancho={amplio ? 30 : 25} corto={!amplio} />
        <Boton id={'dejar-' + i} tipo="oro" principal={i === 0} aria-label={`Dejar ${nombre(w.name)}`} onClick={() => a.dejarArma(i)}>Dejar esta</Boton>
      </section>)}
    </div>
  </div>;
}

/** Lo mismo con el objeto que se usa con un botón: solo cabe uno. */
export function CambioActivo() {
  const { e, a, amplio } = useMenus(), nuevo = ACTIVE_ITEMS[e.activeSwap?.itemId ?? ''], mio = ACTIVE_ITEMS[e.player.activeItem ?? ''];
  if (!nuevo || !mio) return null;
  return <div className="mn-capa mn-cambio mn-cartas-capa es-activo" data-capa tabIndex={-1} style={{ ['--acento' as string]: '#ffc23a' }}><div className="mn-velo" />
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
