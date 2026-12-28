import { useMenus } from '../contexto';
import { Icono } from '../dibujos';
import { Cabeza, Pestanas } from '../piezas';
import { tecla } from '../nombres';

const RECETA: [string, string, string][] = [
  ['quack_blaster', 'Limpia la sala', 'Las puertas se abren cuando cae el último guardia.'],
  ['crumb_bag', 'Júntate buen equipo', 'Armas y objetos salen en cofres, tiendas y salas especiales.'],
  ['blessed_bread', 'Cúrate con pan', 'La comida te regresa corazones.'],
  ['broken_alarm', 'Cuida las sirenas', 'Cada una trae más guardias y más migajas.'],
  ['vault_map', 'Gánale al jefe', 'Cuida las escaleras de cada piso.'],
  ['el_pan_dorado', 'Baja al siguiente piso', 'Son seis. En el último está el Pan Dorado: levántalo y corre a la calle.'],
];
const DEDOS: [string, string][] = [
  ['Moverte', 'Desliza el pulgar izquierdo.'], ['Disparar', 'Mantén el botón rosa: apunta solo. Arrástralo para apuntar tú.'], ['Esquivar', 'Pasa entre las balas. Tarda un poco en recargar.'],
  ['Usar', 'Aparece junto a cofres, puertas y tiendas.'], ['Cuac', 'Tu objeto. Úsalo cuando muestre “!”.'], ['Arma', 'Cambia entre tus dos armas.'], ['Mapa y pausa', 'Tócalos en las esquinas de arriba.'],
];
const CONTROL: [string, string[]][] = [
  ['Moverte', ['Palanca izquierda']], ['Apuntar', ['Palanca derecha']], ['Disparar', ['RT']], ['Esquivar', ['B']], ['Usar, abrir y comprar', ['A']], ['Tu objeto', ['Y']], ['Cambiar de arma', ['LB', 'RB']], ['Mapa', ['View']], ['Pausa', ['Start']],
];

export default function Como() {
  const { e, a, entrada, amplio } = useMenus(), b = e.bindings, t = (...k: string[]) => k.map(tecla);
  const flechas = [b.shootUp, b.shootLeft, b.shootDown, b.shootRight].join() === 'arrowup,arrowleft,arrowdown,arrowright';
  const teclado: [string, string[]][] = [
    ['Moverte', t(b.moveUp, b.moveLeft, b.moveDown, b.moveRight)], ['Disparar', ['Clic', ...(flechas ? ['Flechas'] : t(b.shootUp, b.shootLeft, b.shootDown, b.shootRight))]], ['Esquivar', ['Clic derecho', tecla(b.dash)]],
    ['Usar, abrir y comprar', t(b.interact)], ['Tu objeto', t(b.active)], ['Cambiar de arma', ['Rueda', ...t(b.weapon1, b.weapon2)]], ['Mapa', t(b.map)], ['Pausa', t(b.pause)], ['Reciclar (sin fin)', t(b.recycle)],
  ];
  const controles = <section aria-label="Controles"><h2>Tus controles</h2>
    {entrada === 'dedos' ? <dl className="mn-dedos">{DEDOS.map(([n, d]) => <div key={n}><dt>{n}</dt><dd>{d}</dd></div>)}</dl>
      : <dl className="mn-teclas">{(entrada === 'control' ? CONTROL : teclado).map(([n, k]) => <div key={n}><dt>{n}</dt><dd>{k.map(x => <kbd key={x} className="mn-tecla">{x}</kbd>)}</dd></div>)}</dl>}
  </section>;
  const receta = <section aria-label="Receta"><h2>Receta para un atraco</h2>
    <ol>{RECETA.map(([id, n, d], i) => <li key={id}><Icono id={id} ancho={amplio ? 60 : 46} /><span><b>{i + 1}. {n}</b><small>{d}</small></span></li>)}</ol></section>;
  return <div className="mn-capa mn-madera mn-como" data-capa tabIndex={-1}><div className="mn-marco">
    <Cabeza titulo="Cómo jugar" medio={amplio ? undefined : <Pestanas nombre="Cómo jugar" activa={a.vista.como} lista={[{ id: 'controles', nombre: 'Controles' }, { id: 'receta', nombre: 'Receta' }]} alCambiar={v => a.verComo(v)} />} />
    <div className="mn-papel mn-recetario">{amplio ? <>{controles}{receta}</> : a.vista.como === 'receta' ? receta : controles}</div>
  </div></div>;
}
