// Para hacer a una persona: hombre o mujer, cuerpo, cara, pelo y ropa. Cada opción se ve dibujada en quien se está haciendo.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { alAzar, BARBAS, clave, completa, CUERPOS, ESTILOS, GORROS, NOMBRE_OJOS, NOMBRE_PELO, NOMBRE_PIEL, NOMBRE_ROPA, PEINADOS, SEXOS, type Aspecto, type Entero } from '../motor/aspecto.ts';
import { vibra } from '../gustos.ts';
import * as gente from '../pinta/gente.ts';
import { css } from '../pinta/lienzo.ts';
import { retrato } from '../pinta/retrato.ts';
import { suena } from '../sonido/sonido.ts';
import { useMedida } from './medida.ts';
import { Boton, Busto, Corre, Figura, Hoja, Icono, recorta, Retrato, Riel } from './Piezas.tsx';

const LADOS = [gente.ABAJO, gente.DERECHA, gente.ARRIBA, gente.IZQUIERDA];
/** Con cuáles peinados se ve bien cada quien: los demás siguen estando, pero al final. */
const PRIMERO = [[0, 1, 2, 3, 4, 9, 5, 6, 8, 10, 7, 11], [7, 6, 5, 8, 9, 10, 4, 2, 3, 0, 1, 11]];
type Parte = 'cuerpo' | 'cara' | 'pelo' | 'ropa';
/** Cambiar de hombre a mujer, o al revés, sin dejar barbas ni peinados que no eligió. */
const deSexo = (a: Entero, sexo: number): Entero => a.sexo === sexo ? a : { ...a, sexo, barba: 0, peinado: PRIMERO[sexo][0], estilo: !sexo && a.estilo === 4 ? 0 : a.estilo };

interface PropsCreador { titulo: string; alCerrar: () => void; aspecto: Aspecto; pon: (a: Entero) => void; /** Va debajo del retrato: el nombre. */ extra?: ReactNode; boton: string; alHacer: () => void }
export function Creador({ titulo, alCerrar, aspecto, pon, extra, boton, alHacer }: PropsCreador) {
  const a = completa(aspecto), [parte, setParte] = useState<Parte>('cuerpo'), [giro, setGiro] = useState(0), [anda, setAnda] = useState(false), [feliz, setFeliz] = useState(false), k = clave(a), { bajo } = useMedida();
  useEffect(() => { const t = setInterval(() => setAnda(x => !x), 3200); return () => clearInterval(t); }, []); useEffect(() => { setFeliz(true); const t = setTimeout(() => setFeliz(false), 900); return () => clearTimeout(t); }, [k]);
  const cambia = (c: Partial<Entero>) => { suena('toca'); vibra(6); pon({ ...a, ...c }); };
  const colores = (c: 'piel' | 'pelo' | 'ojos' | 'ropa', titulo: string, l: readonly (readonly number[])[], nombres: readonly string[], tono = 3) => <Grupo titulo={titulo} dice={nombres[a[c]]}><div className="tintas" role="radiogroup" aria-label={titulo}>{l.map((r, i) => <button key={i} type="button" role="radio" aria-checked={a[c] === i} aria-label={nombres[i]} title={nombres[i]} className={a[c] === i ? 'va' : ''} style={{ background: `linear-gradient(${css(r[Math.min(r.length - 1, tono)])} 55%,${css(r[Math.max(0, tono - 1)])} 55%)` }} onClick={() => cambia({ [c]: i })} />)}</div></Grupo>;
  const muestras = (c: 'peinado' | 'barba' | 'gorro' | 'estilo' | 'cuerpo', titulo: string, nombres: readonly string[], orden?: number[]) => <Grupo titulo={titulo} dice={nombres[a[c]]}><div className={`muestras m-${c}`} role="radiogroup" aria-label={titulo}>{(orden ?? nombres.map((_, i) => i)).map(i => <button key={i} type="button" role="radio" aria-checked={a[c] === i} aria-label={nombres[i]} title={nombres[i]} className={`muestra ${a[c] === i ? 'va' : ''}`} onClick={() => cambia({ [c]: i })}><Muestra a={a} c={c} i={i} bajo={bajo} /></button>)}</div></Grupo>;
  return <Hoja titulo={titulo} icono="signo:espejo" mide="ancha" llena clase="h-creador" alCerrar={alCerrar} riel={<Riel nombre={titulo} va={parte} pon={setParte} lista={[['cuerpo', 'Cuerpo', 'signo:cuenta'], ['cara', 'Cara', 'signo:cara'], ['pelo', 'Pelo', 'signo:tijeras'], ['ropa', 'Ropa', 'signo:camisa']]} />}>
    <Corre className="c-partes" key={parte}>
      {parte === 'cuerpo' && <><Grupo titulo="Eres" dice=""><div className="sexos" role="radiogroup" aria-label="Hombre o mujer">{SEXOS.map((t, i) => <button key={t} type="button" role="radio" aria-checked={a.sexo === i} className={a.sexo === i ? 'va' : ''} onClick={() => { suena('toca'); vibra(6); pon(deSexo(a, i)); }}>{t}</button>)}</div></Grupo>{colores('piel', 'Piel', gente.PIELES, NOMBRE_PIEL)}{muestras('cuerpo', 'Complexión', CUERPOS)}</>}
      {parte === 'cara' && <>{colores('ojos', 'Ojos', gente.IRIS.map(q => Array.isArray(q) ? q : [q]) as number[][], NOMBRE_OJOS, 2)}{!a.sexo ? muestras('barba', 'Barba', BARBAS) : null}{muestras('gorro', 'En la cabeza', GORROS)}</>}
      {parte === 'pelo' && <>{colores('pelo', 'Color', gente.PELOS, NOMBRE_PELO, 2)}{muestras('peinado', 'Peinado', PEINADOS, PRIMERO[a.sexo])}</>}
      {parte === 'ropa' && <>{muestras('estilo', 'Ropa', ESTILOS, a.sexo ? undefined : [0, 1, 2, 3])}{colores('ropa', 'Color', gente.ROPAS, NOMBRE_ROPA, 2)}<label className="marca"><input type="checkbox" checked={!!a.mandil} onChange={e => cambia({ mandil: e.target.checked ? 1 : 0 })} /><i aria-hidden="true">{a.mandil ? <Icono q="signo:bien" t={1.3} /> : null}</i><span>Con mandil</span></label></>}
    </Corre>
    <aside className="detalle tarima"><div className="t-yo"><Busto clave={`yo${k}`} traje={() => gente.traje(a)} gesto={feliz ? 'feliz' : 'normal'} alto={bajo ? 9.2 : 18} /><span className="t-cuerpo"><Retrato aspecto={a} alto={bajo ? 5.9 : 14} lado={LADOS[giro % 4]} anda={anda} /></span>
      <span className="t-botones"><button type="button" className="redondo" aria-label="Girar" title="Girar" onClick={() => { suena('toca'); vibra(6); setGiro(giro + 1); }}><Icono q="signo:gira" t={1.6} /></button><button type="button" className="redondo" aria-label="Al azar" title="Al azar" onClick={() => { suena('pagina'); vibra(6); pon(alAzar(Math.random)); }}><Icono q="signo:azar" t={1.6} /></button></span></div>
      {extra}<div className="d-pie"><Boton color="oro" grande onClick={alHacer}>{boton}</Boton></div></aside></Hoja>;
}
const Grupo = ({ titulo, dice, children }: { titulo: string; dice: string; children: ReactNode }) => <section className="c-grupo"><h3>{titulo}{dice && <small>{dice}</small>}</h3>{children}</section>;
/** Cómo se vería con esa opción. */
function Muestra({ a, c, i, bajo }: { a: Entero; c: 'peinado' | 'barba' | 'gorro' | 'estilo' | 'cuerpo'; i: number; bajo: boolean }) {
  const b = useMemo(() => ({ ...a, [c]: i, ...(c !== 'gorro' && { gorro: 0 }), ...(c === 'estilo' && { mandil: 0 }) }), [a, c, i]), k = clave(b); return c === 'estilo' || c === 'cuerpo' ? <Figura clave={`m:${k}`} f={() => recorta(gente.persona(gente.traje(b), gente.ABAJO, -1), 14, 44, 52, 76)} alto={bajo ? 3.8 : 4.3} /> : <Figura clave={`n:${c === 'barba' ? 'b' : ''}${k}`} f={() => c === 'barba' ? recorta(retrato(gente.traje(b)), 36, 42, 88, 88) : recorta(retrato(gente.traje(b)), 24, 9, 112, 120)} alto={3.3} />;
}
