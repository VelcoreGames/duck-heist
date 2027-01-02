import { useState } from 'react';
import { manoDePoker } from '../baraja';
import type { DeMesa } from '../mesas';
import { CartaDe, Cartas, Pila, Titulo } from '../piezas/Baraja';
import { Hoja } from '../piezas/Hoja';
import { U } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';

/** Póker Texas: dos cartas mías, cinco al centro, y por turnos se pasa, se iguala, se sube o se va uno. */
export function Poker({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, estado: { yo, sala } } = d;
  const [sube, setSube] = useState<number | null>(null), [ayuda, setAyuda] = useState(false);
  const mia = m.turno === yo.id, va = m.dato.va ?? 0, bote = m.asientos.reduce((s, a) => s + a.apuesta, 0);
  const falta = Math.max(0, va - (mio?.ronda ?? 0)), pago = Math.min(falta, mio?.fichas ?? 0), tope = (mio?.ronda ?? 0) + (mio?.fichas ?? 0), minimo = Math.min(tope, va + (m.dato.sube ?? 0));
  // Subir solo sirve si alguien más todavía puede contestar.
  const puedeSubir = tope > va && m.asientos.some(a => a.id !== yo.id && a.juega && a.estado === null);
  const t = !mio?.juega && mio?.estado !== 'fuera' ? U.leToca(nombre(m.turno)) : mio.estado === 'fuera' ? B.teFuiste : mio.estado === 'todo' ? B.conTodo : mia ? U.teToca : U.leToca(nombre(m.turno));
  const rapidos: [string, number][] = [[B.minimo, minimo], [B.medio, va + Math.round((bote + falta) / 2)], [B.bote_, va + bote + falta], [B.todo, tope]];
  const manda = (que: string, valor?: Record<string, unknown>) => { setSube(null); void hacer(que, valor); };
  return (
    <>
      <Titulo t={t} sub={!mio?.juega && mio?.estado !== 'fuera' ? B.entras : B.vanA(va)} />
      <div className="pano poker-pano">
        <span className="bote" key={bote}><Pila n={bote} /><b>{bote}</b><small>{B.bote}</small></span>
        <span className="cartas poker-mesa" role="group" aria-label={B.mesa}>{[0, 1, 2, 3, 4].map(i => (m.mesa[i] === undefined ? <span key={i} className="hueco" /> : <span key={i} data-c={`mesa ${i} ${m.mesa[i]}`}><CartaDe juego={m.juego} n={m.mesa[i]} /></span>))}</span>
        <span className="ultima-paso" role="status">{cronicaMesa(m.juego, m.ultimo, yo.id, nombre)}</span>
      </div>
      <div className="crece" />
      {mio && mio.cartas.length > 0 && <div className="poker-mia" data-fuera={mio.estado === 'fuera' || undefined}>
        <Cartas juego={m.juego} l={mio.cartas} clave="mia" ancho={78} />
        <span className="poker-traes">{sala.ayuda && m.tengo && <b>{manoDePoker(m.tengo)}</b>}<button type="button" className="chico" onClick={() => setAyuda(true)}>{B.quePoker}</button></span>
      </div>}
      {mio?.juega && mio.estado === null && <div className="mandos" data-tres={(falta > 0 && puedeSubir) || undefined}>
        {falta > 0 && <button type="button" className="boton oscuro" data-suena="paso" disabled={!mia || ocupado} onClick={() => manda('retirarse')}>{B.retirarse}</button>}
        {falta > 0
          ? <button type="button" className="boton verde" data-suena="ficha" disabled={!mia || ocupado} onClick={() => manda('igualar')}>{pago < falta || pago === mio.fichas ? B.todoIgualar(pago) : B.igualar(pago)}</button>
          : <button type="button" className="boton verde" data-suena="toque" disabled={!mia || ocupado} onClick={() => manda('pasar')}>{B.pasar}</button>}
        {puedeSubir && <button type="button" className="boton amarillo" disabled={!mia || ocupado} onClick={() => setSube(minimo)}>{B.subir}</button>}
      </div>}
      {sube !== null && mia && <Hoja titulo={B.subirA} alCerrar={() => setSube(null)}>
        <div className="subir">
          <span className="apuesta-va" aria-live="polite"><Pila key={sube} n={sube - (mio?.ronda ?? 0)} /><b className="apuesta-n">{sube}</b></span>
          <input type="range" min={minimo} max={tope} step={1} value={sube} aria-label={B.subirA} onChange={e => setSube(Number(e.target.value))} />
          <div className="opciones">{rapidos.map(([n, x]) => { const v = Math.max(minimo, Math.min(tope, x)); return <button key={n} type="button" className="opcion" data-suena="ficha" aria-pressed={sube === v} onClick={() => setSube(v)}>{n}</button>; })}</div>
          <button type="button" className="boton amarillo" data-suena="fichas" disabled={ocupado} onClick={() => manda('subir', { n: sube })}>{B.subirCon(sube, sube === tope)}</button>
        </div>
      </Hoja>}
      {ayuda && <Hoja titulo={B.quePoker} alCerrar={() => setAyuda(false)}><ol className="juegos-poker">{B.juegos.map(([n, x]) => <li key={n}><b>{n}</b><small>{x}</small></li>)}</ol></Hoja>}
    </>
  );
}
