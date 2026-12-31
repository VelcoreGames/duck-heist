import { BANDA_DESDE, compa, delDia, libre } from '../../banda/banda';
import { DAILY_MEDAL_MIN, DAILY_REWARD, nextMedal } from '../../game/dailyChallenge';
import type { DailyModifier } from '../../game/types';
import { useMenus } from '../contexto';
import { Icono, Pollito } from '../dibujos';
import { Escenario, Telon } from '../escenario';
import { pintaTelon, tarima } from '../escenas/telon';
import { Boton, Pantalla, Tecla } from '../piezas';
import { cuenta, numero } from '../nombres';
import { COLOR_MEDALLA, MEDALLA, REGLA_DIA } from '../textos';

const letra = (d: Date, o: Intl.DateTimeFormatOptions) => { const s = d.toLocaleDateString('es-MX', o); return s[0].toUpperCase() + s.slice(1); };
const ICONO: Record<DailyModifier, string> = { SECURITY_SURGE: 'reinforced_shell', ELITE_AUDIT: 'monocle', SPEED_CHECK: 'running_feet', GLASS_BEAK: 'golden_beak', NO_LUNCH: 'sandwich', HOT_START: 'broken_alarm' };
const PASOS = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'] as const, TOPE = DAILY_MEDAL_MIN.PLATINUM;

export default function Diario() {
  const { e, a, amplio } = useMenus(), hoy = e.dailyProfile.current, racha = e.dailyProfile.currentStreak;
  const [y, m, d] = hoy.key.split('-').map(Number), fecha = new Date(y, m - 1, d), falta = nextMedal(hoy.bestScore);
  // Antes de que hubiera banda entraba siempre el pollito, y no hacía falta decirlo.
  const presta = e.daily.key >= BANDA_DESDE ? compa(delDia(e.daily.key)) : null, suyo = !presta || libre(e, presta.id);
  const aspecto = !presta || presta.id === 'pollito' ? e.equippedSkin : presta.id;
  return <Pantalla clase="diario" acento="#ff8a7a" titulo="Desafío diario" nota="El mismo banco para todos, solo hoy"
    escenario={<Escenario fondo={<Telon clave={aspecto} pinta={(c, w, h, t) => { const s = pintaTelon(c, w, h, t, 'diario', w / 2, Math.round(h * (amplio ? .6 : .58))); tarima(c, w / 2, s, Math.min(46, w * .3), '#ff8a7a'); }} />}>
      <time className="mn-dia" dateTime={hoy.key}><span>{letra(fecha, { weekday: 'long' })}</span><b>{d}</b><span>{letra(fecha, { month: 'long' })}</span></time>
      <Pollito aspecto={aspecto} ancho={amplio ? 200 : 112} vida className="mn-heroe" />
      <p className="mn-presta">{presta ? <><b>Hoy entra {presta.nombre}</b>{suyo ? 'Igual que para todos.' : 'Solo por hoy, aunque siga en su celda.'}</> : 'Aquí no cuentan tus mejoras.'}</p>
      <Boton id="empezar" tipo="primario" principal onClick={() => a.entrar()}>{hoy.attempts ? 'Otro intento' : 'Empezar'}<Tecla t="Enter" control="A" /></Boton>
    </Escenario>}>
    <ul className="mn-reglas">{e.daily.modifiers.map(r => <li key={r} className="mn-fila"><i className="mn-hueco-icono"><Icono id={ICONO[r]} ancho={amplio ? 48 : 32} /></i><span><b>{REGLA_DIA[r].nombre}</b><small>{REGLA_DIA[r].texto}</small></span></li>)}</ul>
    <section className="mn-medallas" aria-label="Medallas de hoy">
      <header><span><small>Tu mejor marca</small><b>{hoy.bestScore ? numero(hoy.bestScore) : 'Sin jugar'}</b></span><span><small>Racha</small><b>{cuenta(racha, 'día', 'días')}</b></span></header>
      <div className="mn-pista"><i style={{ width: `${Math.min(1, hoy.bestScore / TOPE) * 100}%` }} />{PASOS.map(p => <span key={p} data-lista={hoy.bestScore >= DAILY_MEDAL_MIN[p] || undefined} style={{ left: `${DAILY_MEDAL_MIN[p] / TOPE * 100}%`, ['--m' as string]: COLOR_MEDALLA[p] }}><i /><b>{MEDALLA[p]}</b>{amplio && <small>+{DAILY_REWARD[p]} monedas</small>}</span>)}</div>
      <p>{falta ? `Te faltan ${cuenta(falta.missing, 'punto', 'puntos')} para ${MEDALLA[falta.medal].toLowerCase()}.` : 'Ya tienes la medalla más alta de hoy.'}</p>
    </section>
  </Pantalla>;
}
