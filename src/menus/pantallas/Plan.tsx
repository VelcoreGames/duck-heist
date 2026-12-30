import { compa, escogido } from '../../banda/banda';
import { DIFFICULTY_MODES } from '../../game/engine';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import { LARGO_CODIGO } from '../acciones';
import { useMenus } from '../contexto';
import { Pollito, Sirenas } from '../dibujos';
import { Escenario, Telon } from '../escenario';
import { corte, pintaBanco, pintaCerco } from '../escenas/banco';
import { Signo } from '../iconos';
import { Boton, Pantalla, Tecla } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';
import { abierto, cartel, nivelVa, yaGano } from '../../sebusca/sebusca';
import { DIFICULTAD } from '../textos';
import { Cartelito } from './SeBusca';

/** Cuántas sirenas prende el banco con un nivel de Se busca. */
export const sirenasDe = (n: number) => n < 4 ? 2 : n < 7 ? 3 : 4;

/** Los nombres de los pisos, cada uno sobre el suyo. */
function Pisos({ aqui, corto }: { aqui?: number; corto: boolean }) {
  return <ol className="mn-pisos" aria-label="Los seis pisos del banco">{FLOOR_NAMES_ES.map((n, i) => <li key={n} data-aqui={aqui === i || undefined}><b>{i + 1}</b>{(!corto || aqui === i) && <span>{nombre(n)}</span>}</li>)}</ol>;
}
/** El dibujo del banco y sus letreros comparten medidas, así cada nombre cae en su piso. */
export function Banco({ nivel, aspecto, piso, clave, corto = false, busca = 0 }: { nivel: number; aspecto: string; /** El nivel de Se busca: cuelga su cartel junto a la puerta. */ busca?: number; piso?: number; clave: string; /** En un escenario angosto solo dice el nombre del piso donde vas. */ corto?: boolean }) {
  const { amplio } = useMenus(), px = amplio ? 2 : 1, tapado = amplio ? { izq: 20, abajo: corto ? 72 : 60 } : { izq: 22, abajo: corto ? 92 : 80 };
  return <div className="mn-banco"><Telon px={px} clave={clave} pinta={(c, w, h, t) => {
    const m = corte(w, h, tapado), caja = c.canvas.parentElement, medida = `${w}|${h}`;
    if (caja && caja.dataset.corte !== medida) { caja.dataset.corte = medida; for (const [k, n] of [['x', m.x], ['y', m.calle + 4], ['h', m.alto]] as const) caja.style.setProperty(`--${k}`, `${n * px}px`); }
    pintaBanco(c, w, h, t, { nivel, aspecto, piso, busca, tapado, letrero: corto ? 0 : amplio ? 122 : 200 });
  }} /><Pisos aqui={piso} corto={corto} /></div>;
}

/** Plan del atraco: quién entra, qué tan difícil, con qué código y a entrar. Sirve igual para el atraco sin fin. */
export default function Plan() {
  const { e, a, mando, amplio } = useMenus(), sinFin = e.pendingMode === 'endless', i = e.difficultyIndex;
  const c = compa(escogido(e)), aspecto = c.id === 'pollito' ? e.equippedSkin : c.id, r = e.endlessRecords[DIFFICULTY_MODES[i]], clave = `${i}|${aspecto}`;
  // Con un nivel de Se busca, el banco se ve tan movido como ese nivel.
  const busca = !sinFin && yaGano(e), va = busca ? nivelVa(e) : 0, duro = va ? sirenasDe(va) : i + 1;
  return <Pantalla clase="plan" acento={sinFin ? '#c7a6ff' : '#ffc23a'} titulo={sinFin ? 'Atraco sin fin' : 'Plan del atraco'}
    escenario={<Escenario fondo={sinFin ? <Telon clave={clave} pinta={(q, w, h, t) => pintaCerco(q, w, h, t, { nivel: i + 1, aspecto })} /> : <Banco nivel={duro} busca={va} aspecto={aspecto} clave={`${clave}|${va}`} />}>
      {sinFin && <div className="mn-letrero"><small>{DIFICULTAD[i].nombre}</small><b>{r?.round ? `Ronda ${numero(r.round)}` : 'Sin récord'}</b><p>{r?.round ? `Tu mejor marca: ${cuenta(r.score, 'punto', 'puntos')}.` : 'Todavía no la juegas.'} Cada 10 rondas llega el mercado.</p></div>}
      <Boton id="entrar" tipo="primario" principal onClick={() => a.entrar()}>Entrar al banco<Tecla t="Enter" control="A" /></Boton>
    </Escenario>}>
    <div className="mn-dificultades" role="radiogroup" aria-label="Dificultad" data-cinco={busca || undefined}>
      {DIFFICULTY_MODES.map((modo, n) => {
        const d = DIFICULTAD[n], cerrada = modo === 'mad' && !e.madUnlocked, elegida = !va && i === n;
        return <button key={modo} type="button" role="radio" aria-checked={elegida} aria-disabled={cerrada || undefined} data-id={'dificultad-' + modo} className="mn-fila mn-dificultad"
          onClick={() => { if (a.elegirDificultad(n) && mando.teclas) mando.foco.ponerId('entrar'); }}>
          <span><b>{d.nombre}</b><small>{cerrada ? 'Termina un atraco para abrirlo.' : d.texto}</small></span>
          {cerrada ? <Signo de="candado" ancho={amplio ? 30 : 22} color="#cbb8cf" hueco="#2b1939" /> : <Sirenas cuantas={n + 1} ancho={amplio ? 30 : 20} />}
        </button>;
      })}
      {busca && <button type="button" role="radio" aria-checked={va > 0} data-id="se-busca" className="mn-fila mn-dificultad" onClick={() => { mando.foco.olvidar('sebusca'); a.abrirSeBusca(); }}>
        <span><b>Se busca</b><small>{va ? `Nivel ${va}: ${cartel(va)!.nombre.toLowerCase()}` : 'Diez niveles para quien ya ganó.'}</small></span>
        <em>{va ? 'Cambiar' : 'Ver'}</em><Cartelito n={va || abierto(e)} e={e} ancho={amplio ? 46 : 30} /></button>}
    </div>
    <div className="mn-plan-pie">
      <Boton id="quien" tipo="limpio" className="mn-fila mn-quien-va" aria-label={`Entra ${c.nombre}. Cambiar`} onClick={() => a.bandaDesdePlan()}>
        <Pollito aspecto={aspecto} ancho={amplio ? 58 : 40} /><span><small>Entra </small><b>{c.nombre}</b></span><em>Cambiar</em></Boton>
      {!sinFin && <label className="mn-fila mn-codigo"><small>Código del atraco</small>
        <input data-id="codigo" value={e.seedInput} placeholder="Al azar" maxLength={LARGO_CODIGO} spellCheck={false} autoComplete="off" autoCapitalize="characters" enterKeyHint="done" onChange={ev => a.codigo(ev.target.value)} /></label>}
    </div>
  </Pantalla>;
}
