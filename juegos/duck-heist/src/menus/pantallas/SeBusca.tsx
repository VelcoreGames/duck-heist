import { escogido } from '../../banda/banda';
import { drawKawaiiDuck } from '../../game/kawaiiDuck';
import { CARTEL_H, CARTEL_W, CARTELITO_H, CARTELITO_W, pintaCartel, pintaCartelito, type Estado } from '../../sebusca/cartel';
import { muestraEstela, VUELTA } from '../../sebusca/estelas';
import { abierto, cartel, CARTELES, heredadas, tieneEstela, TOPE } from '../../sebusca/sebusca';
import type { GameEngine } from '../../game/types';
import { useMenus } from '../contexto';
import { Lienzo } from '../dibujos';
import { Escenario, Telon } from '../escenario';
import { pintaCallejon } from '../escenas/callejon';
import { Signo } from '../iconos';
import { Boton, Pantalla } from '../piezas';

const yoVoy = (e: GameEngine) => escogido(e) === 'pollito' ? e.equippedSkin : escogido(e);
/** Cómo está un nivel y quién sale en su foto: quien lo ganó o, si falta, quien entraría hoy. */
export function fichaDe(e: GameEngine, n: number): { estado: Estado; aspecto: string } {
  const gano = e.seBusca.ganados[n - 1]; return { estado: gano ? 'ganado' : n <= abierto(e) ? 'abierto' : 'cerrado', aspecto: gano ?? yoVoy(e) };
}
export const Cartelito = ({ n, ancho, e }: { n: number; ancho: number; e: GameEngine }) => {
  const { estado, aspecto } = fichaDe(e, n);
  return <Lienzo w={CARTELITO_W * 3} h={CARTELITO_H * 3} ancho={ancho} clave={`${n}|${estado}|${aspecto}`} pinta={c => { c.setTransform(3, 0, 0, 3, 0, 0); pintaCartelito(c, n, aspecto, estado); }} />;
};
/** El cartel grande. Las letras se pintan con la tipografía del juego, por eso va en puntos de más. */
export const Cartel = ({ n, ancho, e, className }: { n: number; ancho: number; e: GameEngine; className?: string }) => {
  const { estado, aspecto } = fichaDe(e, n);
  return <Lienzo w={CARTEL_W * 3} h={CARTEL_H * 3} ancho={ancho} className={className} clave={`${n}|${estado}|${aspecto}`} pinta={c => { c.setTransform(3, 0, 0, 3, 0, 0); pintaCartel(c, n, aspecto, estado); }} />;
};

/** Diez niveles que se abren al ganar: a un lado los carteles y su regla; al otro, el cartel en grande y la estela que da. */
export default function SeBusca() {
  const { e, a, mando, amplio, quieto } = useMenus(), n = a.vista.nivel, /* Al regresar al plan, lo que sigue es entrar. */ ir = () => { mando.foco.olvidar('plan'); a.irPorNivel(n); }, q = cartel(n)!, { estado } = fichaDe(e, n);
  const suya = tieneEstela(e, q.estela.id), puesta = suya && e.seBusca.estela === q.estela.id, yo = yoVoy(e);
  return <Pantalla clase="sebusca" acento="#ffe3a8" titulo="Se busca" nota={amplio ? `${e.seBusca.ganados.length} de ${TOPE} niveles ganados` : `${e.seBusca.ganados.length} de ${TOPE}`}
    escenario={<Escenario fondo={<div className="mn-foro mn-buscas">
      <Telon clave={`${n}|${yo}`} pinta={(c, w, h, t) => {
        const y = pintaCallejon(c, w, h, amplio ? .745 : .6), v = muestraEstela(c, q.estela.id, t, w * .16, w * .84, y, quieto); if (quieto || t % VUELTA > .2) drawKawaiiDuck(c, Math.round(v.x - 7), y - 19, t * 60, 'right', { aspecto: yo, moving: v.esquiva });
      }} />
      <Cartel key={n} n={n} e={e} ancho={amplio ? 348 : 152} className="mn-cartel" /></div>}>
      {estado === 'cerrado' ? <button type="button" data-id="ir" aria-disabled className="mn-boton es-secundario es-grande" onClick={ir}>Gana el nivel {n - 1}</button>
        : <Boton id="ir" tipo="primario" onClick={ir}>{estado === 'ganado' ? 'Repetir' : 'Ir por'} el nivel {n}</Boton>}
    </Escenario>}>
    <div className="mn-cartelitos" role="group" aria-label="Los diez niveles">{CARTELES.map((x, i) => { const f = fichaDe(e, i + 1); return <button key={i} type="button" className="mn-cartelito" data-id={`nivel-${i + 1}`} data-estado={f.estado} data-principal={i + 1 === n ? '' : undefined}
      aria-pressed={i + 1 === n} aria-label={`Nivel ${i + 1}, ${x.nombre.toLowerCase()}, ${f.estado}`} onFocus={() => { if (mando.teclas) a.verNivel(i + 1); }} onClick={() => { a.verNivel(i + 1); if (mando.teclas) mando.foco.ponerId('ir'); }}>
      <Cartelito n={i + 1} e={e} ancho={amplio ? 88 : 52} /></button>; })}</div>
    <section className="mn-regla" aria-label={`Nivel ${n}`}>
      <h2>{q.nombre}</h2><p>{q.regla}</p>
      {n > 1 && <p className="es-antes">{amplio ? <><b>También sigue lo de antes:</b> {heredadas(n)}.</> : n === 2 ? 'Y sigue la regla de antes.' : `Y siguen las ${n - 1} reglas de antes.`}</p>}
    </section>
    <Boton id="estela" tipo="limpio" className="mn-fila mn-premio" aria-label={`Premio: ${q.estela.nombre}. ${suya ? puesta ? 'Quitar' : 'Usar' : `Gana el nivel ${n} para usarla`}`} onClick={() => a.usarEstela(n)}>
      <span><small>Premio</small><b>{q.estela.nombre}</b></span>{suya ? <em>{puesta ? 'Quitar' : 'Usar'}</em> : <Signo de="candado" ancho={amplio ? 30 : 22} color="#cbb8cf" hueco="#2b1939" />}</Boton>
  </Pantalla>;
}
