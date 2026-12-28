import { compa, escogido } from '../../banda/banda';
import { DIFFICULTY_MODES } from '../../game/engine';
import { TOTAL_FLOORS } from '../../game/data';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import { LARGO_CODIGO } from '../acciones';
import { useMenus } from '../contexto';
import { Arte, Icono, Pollito, Sirenas } from '../dibujos';
import { Boton, Cabeza, Tecla } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';
import { DIFICULTAD } from '../textos';

/** Plan del atraco: quién entra, qué tan difícil, con qué código y a entrar. Sirve igual para el atraco sin fin. */
export default function Plan() {
  const { e, a, mando, amplio } = useMenus(), sinFin = e.pendingMode === 'endless';
  const entrar = <Boton id="entrar" tipo="primario" principal onClick={() => a.entrar()}>Entrar al banco<Tecla t="Enter" control="A" /></Boton>;
  const c = compa(escogido(e)), quien = <Boton id="quien" className="mn-quien-va" aria-label={`Entra ${c.nombre}. Cambiar`} onClick={() => a.bandaDesdePlan()}>
    <Pollito aspecto={c.id === 'pollito' ? e.equippedSkin : c.id} ancho={amplio ? 54 : 42} /><span>Entra {c.nombre}</span><small>Cambiar</small></Boton>;
  const codigo = !sinFin && <label className="mn-codigo"><span>Código del atraco</span>
    <input data-id="codigo" value={e.seedInput} placeholder="Al azar" maxLength={LARGO_CODIGO} spellCheck={false} autoComplete="off" autoCapitalize="characters" enterKeyHint="done"
      onChange={ev => a.codigo(ev.target.value)} /></label>;
  return <div className="mn-capa mn-madera" data-capa tabIndex={-1}><div className="mn-marco mn-plano">
    <Cabeza titulo={sinFin ? 'Atraco sin fin' : 'Plan del atraco'} lado={quien} />
    <div className={`mn-plan${sinFin ? ' es-sinfin' : ''}`}>
      <div className="mn-dificultades" role="radiogroup" aria-label="Dificultad">
        {DIFFICULTY_MODES.map((modo, i) => {
          const d = DIFICULTAD[i], cerrada = modo === 'mad' && !e.madUnlocked, elegida = e.difficultyIndex === i;
          return <button key={modo} type="button" role="radio" aria-checked={elegida} aria-disabled={cerrada || undefined} data-id={'dificultad-' + modo} className="mn-dificultad"
            onClick={() => { if (a.elegirDificultad(i) && mando.teclas) mando.foco.ponerId('entrar'); }}>
            <span><b>{d.nombre}</b><small>{cerrada ? 'Termina un atraco para abrirlo.' : d.texto}</small></span>
            {cerrada ? <Arte de="candado" ancho={amplio ? 40 : 30} alto={amplio ? 40 : 30} /> : <Sirenas cuantas={i + 1} ancho={amplio ? 30 : 20} />}
          </button>;
        })}
      </div>
      {amplio ? codigo : null}
      {amplio && !sinFin && <div className="mn-banco" aria-label="Los seis pisos del banco" role="img"><i className="mn-techo" />
        <ol>{FLOOR_NAMES_ES.map((n, i) => <li key={n}><b>{i + 1}</b><span>{nombre(n)}</span>{i === TOTAL_FLOORS - 1 && <Icono id="el_pan_dorado" ancho={46} />}</li>)}</ol></div>}
      {amplio && sinFin && <div className="mn-marcas">
        <h2>Tu mejor marca</h2>
        <dl>{DIFFICULTY_MODES.map((modo, i) => { const r = e.endlessRecords[modo]; return <div key={modo}><dt>{DIFICULTAD[i].nombre}</dt><dd>{r?.round ? <>Ronda {numero(r.round)}<small>{cuenta(r.score, 'punto', 'puntos')}</small></> : <small>Todavía no la juegas</small>}</dd></div>; })}</dl>
        <p>Cada 10 rondas sube la alerta y llega el mercado.</p>
      </div>}
      {!amplio && <p className="mn-nota-plan">{sinFin
        ? (() => { const r = e.endlessRecords[DIFFICULTY_MODES[e.difficultyIndex]]; return `${r?.round ? `Tu mejor marca aquí: ronda ${numero(r.round)}.` : 'Todavía no juegas esta dificultad.'} Cada 10 rondas llega el mercado.`; })()
        : 'Son seis pisos: de la entrada del banco a la cámara del Pan Dorado.'}</p>}
      <footer>{!amplio && codigo}{entrar}</footer>
    </div>
  </div></div>;
}
