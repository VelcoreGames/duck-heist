import { useState } from 'react';
import { useMenus } from '../menus/contexto';
import { Escenario } from '../menus/escenario';
import { Boton, Pantalla, Tecla } from '../menus/piezas';
import { useMarcas } from './marcas';
import { DosCajas } from './Piezas';
import { compara, junta, marcador, misRecords, tabla, type Cual } from './tabla';

/** Tus marcas contra las de alguien. Se abre encima de la tabla del Diario o de Con amigos, y Volver regresa ahí. */
export default function CaraACara({ u }: { u: string }) {
  const { e, a } = useMenus(), m = useMarcas(), t = tabla(e, m), yo = { ...t.yo, ...junta(misRecords(e), t.yo) };
  const suyo = m.gente.find(q => q.u === u) ?? { u, aspecto: 'robber' }, otra = m.dia === e.daily.key || t.filas.includes(suyo) ? suyo : { ...suyo, puntos: undefined };
  const l = compara(yo, otra), [cual, pon] = useState<Cual | null>(null), va = l.find(q => q.id === cual) ?? l.find(q => q.gana < 0) ?? l[0], total = marcador(l);
  return <Pantalla clase="cara" acento="#6cc8ff" titulo={u} nota={total || undefined}
    escenario={<Escenario fondo={<DosCajas yo={yo} otra={otra} gana={l.reduce((n, q) => n + q.gana, 0)} />}>
      {va && <div className="mn-letrero" role="status"><small>{va.nombre}</small><b>{va.dice}</b></div>}
      <Boton id="ir" tipo="primario" principal onClick={() => va ? a.irPorMarca(va) : a.abrir('diario')}>{va ? va.va : 'Abrir el Diario'}<Tecla t="Enter" control="A" /></Boton>
    </Escenario>}>
    {l.length ? <div className="mq-cara"><header><b>Tú</b><b>{u}</b></header>
      {l.map(q => <Boton key={q.id} id={'marca-' + q.id} tipo="limpio" className="mn-fila" aria-pressed={q === va} data-gana={q.gana} aria-label={`${q.nombre}. Tú: ${q.mio}. ${u}: ${q.suyo}. ${q.dice}`} onClick={() => pon(q.id)}><b>{q.mio}</b><small>{q.nombre}</small><b>{q.suyo}</b></Boton>)}</div>
      : <div className="am-vacia"><h2>Todavía no hay marcas</h2><p>Aquí se comparan cuando tú o {u} jueguen el Diario, el banco, el tren, Sin fin o Se busca.</p></div>}
  </Pantalla>;
}
