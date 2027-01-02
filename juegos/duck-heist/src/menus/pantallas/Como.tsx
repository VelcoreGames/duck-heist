import { useState } from 'react';
import { compa, escogido } from '../../banda/banda';
import { useMenus } from '../contexto';
import { Escenario, Telon } from '../escenario';
import { pintaPaso } from '../escenas/golpe';
import { pintaCelular, pintaControl } from '../escenas/mandos';
import { pintaTelon } from '../escenas/telon';
import { Pantalla, Pestanas } from '../piezas';
import { tecla } from '../nombres';
import { Teclado } from '../Teclado';

const PASOS: [string, string][] = [
  ['Limpia la sala', 'Las puertas se abren cuando cae el último guardia.'],
  ['Júntate buen equipo', 'Busca armas y objetos en cada piso y mejora tus armas en el taller.'],
  ['Cúrate con pan', 'La comida te regresa corazones.'],
  ['Cuida las sirenas', 'Cada una trae más guardias y más migajas.'],
  ['Gánale al jefe', 'Cuida las escaleras de cada piso.'],
  ['Llévate el Pan Dorado', 'Son seis pisos. En el último está el pan: levántalo y corre a la calle.'],
];
const DEDOS: [string, string][] = [
  ['Moverte', 'Desliza el pulgar izquierdo.'], ['Disparar', 'Mantén el botón rojo: apunta solo. Arrástralo para apuntar tú.'], ['Esquivar', 'Pasa entre las balas. Tarda un poco en recargar.'],
  ['Usar', 'Aparece junto a cofres, puertas y tiendas.'], ['Tu objeto', 'Úsalo cuando se ponga dorado.'], ['Arma', 'Cambia entre tus dos armas.'], ['Mapa y pausa', 'Tócalos en las esquinas de arriba.'],
];
const CONTROL: [string, string[]][] = [
  ['Moverte', ['Palanca izquierda']], ['Apuntar', ['Palanca derecha']], ['Disparar', ['RT']], ['Esquivar', ['B']], ['Usar, abrir y comprar', ['A']], ['Tu objeto', ['Y']], ['Cambiar de arma', ['LB', 'RB']], ['Mapa', ['View']], ['Pausa', ['Start']],
];

/** Cómo jugar: los seis pasos actuados y los controles señalados en tu teclado, tu control o tu celular. */
export default function Como() {
  const { e, a, mando, entrada, amplio } = useMenus(), [paso, setPaso] = useState(0), [boton, setBoton] = useState(0), b = e.bindings;
  const c = compa(escogido(e)), aspecto = c.id === 'pollito' ? e.equippedSkin : c.id, receta = a.vista.como === 'receta';
  const flechas = [b.shootUp, b.shootLeft, b.shootDown, b.shootRight].join() === 'arrowup,arrowleft,arrowdown,arrowright';
  const teclado: [string, string[], string[]?][] = [
    ['Moverte', [b.moveUp, b.moveLeft, b.moveDown, b.moveRight]], ['Disparar', [b.shootUp, b.shootLeft, b.shootDown, b.shootRight], ['Clic', ...(flechas ? ['Flechas'] : [b.shootUp, b.shootLeft, b.shootDown, b.shootRight].map(tecla))]],
    ['Esquivar', [b.dash], ['Clic derecho', tecla(b.dash)]], ['Usar, abrir y comprar', [b.interact]], ['Tu objeto', [b.active]], ['Cambiar de arma', [b.weapon1, b.weapon2], ['Rueda', tecla(b.weapon1), tecla(b.weapon2)]], ['Mapa', [b.map]], ['Pausa', [b.pause]], ['Reciclar (sin fin)', [b.recycle]],
  ];
  const elige = (i: number, pon: (n: number) => void) => ({ onFocus: () => { if (mando.teclas) pon(i); }, onClick: () => pon(i) });
  const cuantos = entrada === 'dedos' ? DEDOS.length : teclado.length, cual = Math.min(boton, cuantos - 1), nombreDe = entrada === 'dedos' ? DEDOS[cual][0] : entrada === 'control' ? CONTROL[cual][0] : teclado[cual][0];
  return <Pantalla clase="como" acento="#ff8ab0" titulo="Cómo jugar" riel={undefined}
    escenario={receta ? <Escenario fondo={<Telon clave={`paso${paso}`} siempre pinta={(q, w, h, t) => pintaPaso(q, w, h, t, paso, aspecto)} />}>
      <div className="mn-letrero" key={paso}><small>Paso {paso + 1} de {PASOS.length}</small><b>{PASOS[paso][0]}</b>{!amplio && <p>{PASOS[paso][1]}</p>}</div></Escenario>
      : <Escenario fondo={<Telon siempre={entrada !== 'teclado'} clave={`${entrada}${cual}`} pinta={(q, w, h, t) => { pintaTelon(q, w, h, t, 'como', w / 2 + 4, Math.round(h * .74)); if (entrada === 'dedos') pintaCelular(q, w, h, t, cual, aspecto, w / 2 + 5); else if (entrada === 'control') pintaControl(q, w, h, t, cual, w / 2 + 5); }} />}>
        {entrada === 'teclado' && <Teclado marca={teclado[cual][1]} />}
        <div className="mn-letrero" key={cual}><b>{nombreDe}</b>{entrada === 'dedos' ? <p>{DEDOS[cual][1]}</p> : entrada === 'teclado' && <p>Presiona una tecla y mira cómo se prende.</p>}</div></Escenario>}>
    <Pestanas nombre="Cómo jugar" activa={a.vista.como} lista={[{ id: 'receta', nombre: 'El atraco', icono: 'banda' }, { id: 'controles', nombre: 'Tus controles', icono: 'controles' }]} alCambiar={v => a.verComo(v)} />
    {receta ? <div className="mn-lista" role="group" aria-label="Los pasos de un atraco">{PASOS.map(([n, d], i) => <button key={n} type="button" data-id={`paso-${i}`} data-principal={i === paso ? '' : undefined} aria-pressed={i === paso} className="mn-fila mn-paso-fila" {...elige(i, setPaso)}>
      <strong>{i + 1}</strong><span><b>{n}</b>{amplio && <small>{d}</small>}</span></button>)}</div>
      : <div className="mn-lista mn-lista-controles" role="group" aria-label="Controles">{entrada === 'dedos'
        ? DEDOS.map(([n], i) => <button key={n} type="button" data-id={`control-${i}`} data-principal={i === cual ? '' : undefined} aria-pressed={i === cual} className="mn-fila" {...elige(i, setBoton)}><b>{n}</b></button>)
        : (entrada === 'control' ? CONTROL.map(([n, k]) => [n, k] as const) : teclado.map(([n, k, dice]) => [n, dice ?? k.map(tecla)] as const)).map(([n, k], i) => <button key={n} type="button" data-id={`control-${i}`} data-principal={i === cual ? '' : undefined} aria-pressed={i === cual} className="mn-fila" {...elige(i, setBoton)}>
          <b>{n}</b><i className="mn-sus-teclas">{k.map(x => <kbd key={x} className="mn-tecla">{x}</kbd>)}</i></button>)}</div>}
  </Pantalla>;
}
