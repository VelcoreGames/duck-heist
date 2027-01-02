import { RARITY_NAMES, ITEMS, WEAPONS } from '../../game/data';
import { endlessMarketOptions } from '../../game/engine';
import type { EndlessRewardOption } from '../../game/types';
import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { cuenta, frase, nombre, numero, tecla } from '../nombres';
import { Boton, Tecla } from '../piezas';
import { COLOR_RAREZA } from '../textos';
import { Combina } from '../../objetos/Piezas';
import { combinaCon, conDeCerca } from '../../objetos/objetos';
import { armaDe, seQueda } from '../../taller/taller';
import { enPuros, ROJO } from '../../puros/dichos';
import { presion } from './Llevo';

const iconoDe = (o: EndlessRewardOption) => o.itemId ?? (o.kind === 'heal' ? 'emergency_bread' : 'crumb_bag');
const claseDe = (o: EndlessRewardOption) => o.kind === 'heal' ? 'Curación' : o.kind === 'weapon' ? 'Arma' : o.kind === 'item' ? 'Objeto' : 'Migajas';
const PUESTO = {
  heal: { nombre: 'Pan de emergencia', texto: 'Recuperas 1 corazón.', icono: 'emergency_bread' },
  shield: { nombre: 'Blindaje de pan', texto: 'Un escudo que aguanta un golpe. Caben 2.', icono: 'reinforced_shell' },
  boost: { nombre: 'Contacto adentro', texto: 'La próxima recompensa sale mejor.', icono: 'clandestine_account' },
};

/** Entre rondas del atraco sin fin: elegir una caja o, cada diez rondas, comprar en el mercado. */
export default function Recompensa() {
  const { e, a, amplio } = useMenus(), s = e.endless, migajas = Math.floor(e.player.crumbs), ico = amplio ? 144 : 72;
  const ronda = enPuros(e) ? `Ganaste la pelea ${numero(Math.max(1, s.round))}.${e.juntos || s.marketOpen ? '' : ' Recuperaste un corazón.'}` : `Ronda ${numero(Math.max(1, s.round))} superada. ${presion(e)}`;
  return <div className="mn-capa mn-recompensa mn-cartas-capa" data-capa tabIndex={-1} style={{ ['--acento' as string]: enPuros(e) ? ROJO : '#c7a6ff' }}><div className="mn-velo" />
    <header className="mn-cabeza"><div className="mn-titulo"><h1>{s.marketOpen ? 'El mercado abrió un rato' : 'Elige una caja'}</h1><p>{ronda}{s.marketOpen && ` Traes ${cuenta(migajas, 'migaja', 'migajas')}.`}</p></div></header>
    <div className="mn-cartas mn-cajas" data-n={s.marketOpen ? 3 : s.rewardOptions.length}>
      {s.marketOpen ? endlessMarketOptions(e).map((o, i) => {
        const p = PUESTO[o.id], no = o.id === 'heal' && e.player.hp >= e.player.maxHp ? 'Ya tienes la vida completa' : o.id === 'shield' && e.player.shield >= 2 ? 'Ya traes 2 escudos' : migajas < o.cost ? `Te faltan ${numero(o.cost - migajas)}` : '';
        return <Boton key={o.id} id={'caja-' + i} tipo="limpio" className="mn-carta mn-caja" principal={i === 0} apagado={!!no} porque={no && `${no}.`} onClick={() => a.tomarRecompensa(i)}>
          <span className="mn-carta-dibujo"><Icono id={p.icono} ancho={ico} /></span><b>{p.nombre}</b><span className="mn-caja-texto">{p.texto}</span>
          <span className="mn-caja-pie">{no || cuenta(o.cost, 'migaja', 'migajas')}</span></Boton>;
      }) : s.rewardOptions.map((o, i) => {
        const def = o.itemId ? (o.kind === 'weapon' ? WEAPONS[o.itemId] : ITEMS[o.itemId]) : undefined, deja = o.kind === 'weapon' && o.itemId ? seQueda(e, armaDe(o.itemId)) : null;
        return <Boton key={i} id={'caja-' + i} tipo="limpio" className="mn-carta mn-caja" principal={i === 0} style={{ ['--r' as string]: COLOR_RAREZA[def?.rarity ?? 0] }} onClick={() => a.tomarRecompensa(i)}>
          <span className="mn-carta-dibujo"><Icono id={iconoDe(o)} ancho={ico} /></span><b>{nombre(o.label)}</b><span className="mn-caja-texto">{frase(o.description)}{o.itemId && conDeCerca(e, o.itemId) ? ` ${conDeCerca(e, o.itemId)}` : ''}</span>{o.itemId && <Combina l={combinaCon(e, o.itemId)} ancho={amplio ? 30 : 25} corto={!amplio} />}{deja && <span className="mn-deja"><b>Dejas {nombre(WEAPONS[deja.id].name)}.</b>{(amplio || !combinaCon(e, o.itemId!).length) && ` ${deja.dice}`}</span>}
          <span className="mn-caja-pie">{claseDe(o)}{def ? `, ${nombre(RARITY_NAMES[def.rarity]).toLowerCase()}` : o.amount && o.kind === 'crumbs' ? `, ${numero(o.amount)}` : ''}</span></Boton>;
      })}
    </div>
    <Boton id="todo" onClick={() => a.cambiarRecompensa()}>{s.marketOpen ? 'Guardar mis migajas' : `Cambiar todo por ${numero(10 + s.alert * 4)} migajas`}<Tecla t={tecla(e.bindings.recycle)} /></Boton>
  </div>;
}
