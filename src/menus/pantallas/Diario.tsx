import { nextMedal } from '../../game/dailyChallenge';
import { useMenus } from '../contexto';
import { Boton, Cabeza, Tecla } from '../piezas';
import { cuenta } from '../nombres';
import { COLOR_MEDALLA, MEDALLA, REGLA_DIA } from '../textos';

const letra = (d: Date, o: Intl.DateTimeFormatOptions) => { const s = d.toLocaleDateString('es-MX', o); return s[0].toUpperCase() + s.slice(1); };

export default function Diario() {
  const { e, a, amplio } = useMenus(), hoy = e.dailyProfile.current, racha = e.dailyProfile.currentStreak;
  const [y, m, d] = hoy.key.split('-').map(Number), fecha = new Date(y, m - 1, d), falta = nextMedal(hoy.bestScore);
  const marca = hoy.bestScore ? cuenta(hoy.bestScore, 'punto', 'puntos') : 'Sin jugar';
  const medalla = <><i className="mn-medalla" style={{ background: COLOR_MEDALLA[hoy.bestMedal] }} />{MEDALLA[hoy.bestMedal]}</>;
  const siguiente = falta ? `Te faltan ${cuenta(falta.missing, 'punto', 'puntos')} para ${MEDALLA[falta.medal].toLowerCase()}.` : 'Ya tienes la medalla más alta de hoy.';
  return <div className="mn-capa mn-diario" data-capa tabIndex={-1}><div className="mn-marco">
    <section className="mn-hoja-dia" aria-label={letra(fecha, { weekday: 'long', day: 'numeric', month: 'long' })}>
      <header>{letra(fecha, { month: 'long' })}</header>
      <b>{d}</b><span>{letra(fecha, { weekday: 'long' })}</span>
      {amplio ? <p>El mismo banco para todos, solo hoy.</p>
        : <dl><div><dt>Hoy</dt><dd>{marca}</dd></div><div><dt>Medalla</dt><dd>{medalla}</dd></div><div><dt>Racha</dt><dd>{cuenta(racha, 'día', 'días')}</dd></div></dl>}
    </section>
    <div className="mn-dia">
      <Cabeza titulo="Desafío diario" />
      <ul className="mn-reglas">{e.daily.modifiers.map(r => <li key={r}><b>{REGLA_DIA[r].nombre}</b><span>{REGLA_DIA[r].texto}</span></li>)}</ul>
      {amplio && <dl className="mn-marcas-dia">
        <div><dt>Tu mejor marca de hoy</dt><dd>{marca}</dd></div><div><dt>Medalla</dt><dd>{medalla}</dd></div><div><dt>Racha</dt><dd>{cuenta(racha, 'día', 'días')}</dd></div>
      </dl>}
      <p className="mn-nota-dia">{siguiente} Aquí no cuentan tus mejoras: todos juegan igual.</p>
      <Boton id="empezar" tipo="primario" principal onClick={() => a.entrar()}>{hoy.attempts ? 'Intentarlo otra vez' : 'Empezar el desafío'}<Tecla t="Enter" control="A" /></Boton>
    </div>
  </div></div>;
}
