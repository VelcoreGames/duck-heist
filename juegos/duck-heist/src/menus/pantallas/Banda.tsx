import { useRef } from 'react';
import { BANDA, compa, escogido, libre, rapidez, type Compa, type Quien } from '../../banda/banda';
import { DURA, MUESTRA_H, MUESTRA_W, pintaMuestra, pintaPreso, pintaRejas, silueta } from '../../banda/muestra';
import { WEAPONS } from '../../game/data';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import { useMenus } from '../contexto';
import { Icono, Lienzo, Pollito } from '../dibujos';
import { Escenario } from '../escenario';
import { cuenta, nombre } from '../nombres';
import { Barra, Boton, Pantalla } from '../piezas';

/** Cuántas veces por segundo se mueve la muestra: las mismas que un menú necesita, no las de la partida. */
const CADA = 40;
const CUAC = { nombre: 'Cuac de emergencia', texto: 'Un graznido que empuja a los guardias y borra las balas cercanas.' };
const celda = (c: Compa) => `En una celda del piso ${c.piso! + 1} · ${nombre(FLOOR_NAMES_ES[c.piso!])}`;

/** Quién entra al banco: los cinco de pie a un lado, y al otro lo que sabe hacer quien estás viendo. */
export default function Banda() {
  const { e, a, mando, amplio, quieto } = useMenus(), pie = useRef<HTMLParagraphElement>(null);
  const id = a.vista.banda, c = compa(id), suelto = libre(e, id), va = escogido(e), suyo = c.suyo ?? CUAC, k = amplio ? 3 : 2;
  const aspecto = (q: Quien) => q === 'pollito' ? e.equippedSkin : q, escapo = (q: Quien) => e.banda.marcas.includes(q);
  const pan = <span className="mn-panecito" title="Ya escapó con el Pan Dorado"><Icono id="el_pan_dorado" ancho={amplio ? 28 : 20} /></span>;
  return <Pantalla clase="banda" acento="#ff9fc0" riel="banda" titulo="La banda" nota={amplio ? `${e.banda.liberados.length + 1} de ${BANDA.length} libres` : undefined}
    escenario={<Escenario fondo={<div className="mn-foro mn-muestra">
      <Lienzo w={MUESTRA_W * k} h={MUESTRA_H * k} ancho={amplio ? 442 : 278} clave={`${id}|${suelto}|${quieto}|${e.equippedSkin}`} cada={quieto ? 0 : CADA} pinta={(q, n) => {
        const t = n * CADA / 1000, dice = suelto ? pintaMuestra(q, id, t % DURA[id], quieto, e.equippedSkin) : pintaPreso(q, id, t, quieto);
        if (pie.current && pie.current.textContent !== dice) pie.current.textContent = dice;
      }} /></div>}>
      <p ref={pie} className="mn-muestra-dice" aria-hidden="true" />
      <div className="mn-habilidad"><b>{suyo.nombre}</b><p>{suyo.texto}</p></div>
      {id === va ? <Boton id="escoger" className="es-grande" icono="bien" apagado porque={`${c.nombre} ya va a entrar.`}>Ya va a entrar</Boton>
        : suelto ? <Boton id="escoger" tipo="primario" onClick={() => a.escogerCompa(id)}>Que entre {c.nombre}</Boton>
          : <button type="button" data-id="escoger" aria-disabled className="mn-boton es-secundario es-grande" onClick={() => a.escogerCompa(id)}>Sigue en su celda</button>}
    </Escenario>}>
    <div className="mn-fila-compas" role="group" aria-label="La banda">{BANDA.map(q => {
      const preso = !libre(e, q.id), ancho = amplio ? 96 : 58;
      return <button key={q.id} type="button" className="mn-compa" data-id={'compa-' + q.id} data-principal={q.id === id ? '' : undefined} data-preso={preso || undefined} aria-pressed={q.id === id}
        aria-label={[q.nombre, q.id === va && 'va a entrar', preso && celda(q).toLowerCase(), escapo(q.id) && 'ya escapó con el Pan Dorado'].filter(Boolean).join(', ')}
        onFocus={() => { if (mando.teclas) a.verCompa(q.id); }} onClick={() => { a.verCompa(q.id); if (mando.teclas) mando.foco.ponerId('escoger'); }}>
        {q.id === va && <i>{amplio ? 'Va a entrar' : 'Entra'}</i>}
        {preso ? <Lienzo w={144} h={176} ancho={ancho} clave={'preso-' + q.id} style={{ marginTop: -ancho * 8 / 36 }} pinta={l => { l.drawImage(silueta(q.id), 0, 0); l.setTransform(4, 0, 0, 4, 0, 0); pintaRejas(l); }} />
          : <Pollito aspecto={aspecto(q.id)} ancho={ancho} vida={q.id === id && !quieto} />}
        <span>{amplio ? q.nombre : q.nombre.replace('Doña ', '')}</span>
      </button>;
    })}</div>
    <section className="mn-compa-datos" aria-label={c.nombre}>
      <h2>{c.nombre}{escapo(id) && pan}</h2>
      <p>{suelto ? c.frase : `${celda(c)}.`}</p>
      <dl>
        <div><dt>Corazones</dt><dd><span className="mn-corazones" role="img" aria-label={cuenta(c.corazones, 'corazón', 'corazones')}>{Array.from({ length: c.corazones }, (_, i) => <i key={i} />)}</span></dd></div>
        <div><dt>Velocidad</dt><dd><Barra n={rapidez(c)} de={4} texto={`${rapidez(c)} de 4`} /></dd></div>
        <div><dt>Arma</dt><dd><Icono id={c.arma} ancho={amplio ? 40 : 26} />{nombre(WEAPONS[c.arma].name)}</dd></div>
      </dl>
    </section>
  </Pantalla>;
}
