import { compa, escogido } from '../../banda/banda';
import { DIFFICULTY_MODES } from '../../game/engine';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import { esTren, lugarDe, tramo, TRAMOS, type Lugar } from '../../tren/tren';
import { LARGO_CODIGO } from '../acciones';
import { useMenus } from '../contexto';
import { Lienzo, Pollito, Sirenas } from '../dibujos';
import { Escenario, Telon } from '../escenario';
import { corte, pintaBanco, pintaCerco } from '../escenas/banco';
import { corteTren, pintaTren } from '../escenas/tren';
import { Signo } from '../iconos';
import { Boton, Pantalla, Tecla } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';
import { abierto, cartel, nivelVa, yaGano } from '../../sebusca/sebusca';
import { disco, r } from '../../game/sala/pincel';
import { DIFICULTAD } from '../textos';
import { Cartelito } from './SeBusca';

/** Cuántas sirenas prende el banco con un nivel de Se busca. */
export const sirenasDe = (n: number) => n < 4 ? 2 : n < 7 ? 3 : 4;

/** Los nombres de los pisos o de los tramos, cada uno sobre el suyo. */
function Pisos({ aqui, corto, tren }: { aqui?: number; corto: boolean; tren: boolean }) {
  return <ol className="mn-pisos" aria-label={tren ? 'Los cuatro tramos del tren' : 'Los seis pisos del banco'}>{(tren ? TRAMOS : FLOOR_NAMES_ES).map((n, i) => <li key={n} data-aqui={aqui === i || undefined}><b>{i + 1}</b>{(!corto || aqui === i) && <span>{nombre(n)}</span>}</li>)}</ol>;
}
/** El dibujo del banco, o el del tren, y sus letreros comparten medidas: así cada nombre cae en su piso. */
export function Banco({ nivel, aspecto, piso, clave, corto = false, busca = 0, lugar = piso === undefined ? 'banco' : lugarDe(piso), aviso = false }: { /** Encima del botón va un renglón más: el dibujo se encoge para que no tape el último tramo. */ aviso?: boolean; /** Sin decirlo, sale del piso en el que vas. */ lugar?: Lugar; nivel: number; aspecto: string; /** El nivel de Se busca: cuelga su cartel junto a la puerta. */ busca?: number; piso?: number; clave: string; /** En un escenario angosto solo dice el nombre del piso donde vas. */ corto?: boolean }) {
  const { amplio } = useMenus(), px = amplio ? 2 : 1, tren = lugar === 'tren', tapado = amplio ? { izq: 20, abajo: (corto ? 72 : 60) + (aviso ? 20 : 0) } : { izq: 22, abajo: (corto ? 92 : 80) + (aviso ? 50 : 0) };
  return <div className="mn-banco" data-lugar={lugar}><Telon px={px} clave={`${lugar}|${aviso}|${clave}`} pinta={(c, w, h, t) => {
    const m = (tren ? corteTren : corte)(w, h, tapado), caja = c.canvas.parentElement, medida = `${lugar}|${aviso}|${w}|${h}`;
    if (caja && caja.dataset.corte !== medida) { caja.dataset.corte = medida; for (const [k, n] of [['x', m.x], ['y', m.calle + 4], ['h', m.alto]] as const) caja.style.setProperty(`--${k}`, `${n * px}px`); }
    if (tren) pintaTren(c, w, h, t, { nivel, aspecto, tramo: piso !== undefined && esTren(piso) ? tramo(piso) : undefined, busca, tapado, letrero: corto ? 0 : amplio ? 96 : 118, suyo: amplio ? 96 : 118 });
    else pintaBanco(c, w, h, t, { nivel, aspecto, piso, busca, tapado, letrero: corto ? 0 : amplio ? 122 : 200, suyo: amplio ? 122 : 200 });
  }} /><Pisos aqui={piso !== undefined && tren ? tramo(piso) : piso} corto={corto} tren={tren} /></div>;
}

/** Adónde: el banco o el tren. En PC va arriba de las dificultades; en el celular, junto al título. */
function Lugares() {
  const { e, a, amplio } = useMenus(), k = amplio ? 1.5 : 1;
  const dibujo = (l: Lugar, color: string, hueco: string) => <Lienzo w={l === 'tren' ? 44 : 30} h={26} ancho={(l === 'tren' ? 44 : 30) * k} clave={`${l}|${color}`} pinta={c => {
    if (l === 'banco') { for (let i = 0; i < 8; i++) r(c, 15 - Math.round((i + 1) * 1.8), i, Math.round((i + 1) * 3.6), 1, color); r(c, 1, 8, 28, 4, color); for (const x of [3, 9, 18, 24]) r(c, x, 12, 3, 11, color); r(c, 1, 23, 28, 3, color); return; }
    r(c, 2, 6, 14, 13, color); r(c, 0, 3, 18, 3, color); r(c, 5, 9, 8, 6, hueco); r(c, 16, 10, 22, 9, color); r(c, 30, 3, 5, 8, color); r(c, 28, 1, 9, 3, color); r(c, 38, 19, 5, 3, color); for (const x of [7, 18, 28, 36]) disco(c, x, 21, 4, color);
  }} />;
  return <div className="mn-lugares" role="group" aria-label="Adónde vas">{([['banco', 'Banco'], ['tren', 'Tren']] as const).map(([l, texto]) => { const va = e.lugar === l;
    return <button key={l} type="button" data-id={'lugar-' + l} aria-pressed={va} className="mn-fila mn-lugar" onClick={() => a.elegirLugar(l)}>{amplio && dibujo(l, va ? '#1d1026' : '#dfe6f4', va ? '#ffc23a' : '#2b1939')}<b>{texto}</b></button>; })}</div>;
}

/** Plan del atraco: quién entra, qué tan difícil, con qué código y a entrar. Sirve igual para el atraco sin fin. */
export default function Plan() {
  const { e, a, mando, amplio } = useMenus(), sinFin = e.pendingMode === 'endless', i = e.difficultyIndex;
  const c = compa(escogido(e)), aspecto = c.id === 'pollito' ? e.equippedSkin : c.id, r = e.endlessRecords[DIFFICULTY_MODES[i]], clave = `${i}|${aspecto}`;
  // Con un nivel de Se busca, el banco se ve tan movido como ese nivel.
  const busca = !sinFin && yaGano(e), va = busca ? nivelVa(e) : 0, duro = va ? sirenasDe(va) : i + 1;
  const tren = !sinFin && e.lugar === 'tren', avisa = tren && !yaGano(e);
  return <Pantalla clase="plan" acento={sinFin ? '#c7a6ff' : '#ffc23a'} titulo={sinFin ? 'Atraco sin fin' : 'Plan del atraco'} lado={!sinFin && !amplio ? <Lugares /> : undefined}
    escenario={<Escenario fondo={sinFin ? <Telon clave={clave} pinta={(q, w, h, t) => pintaCerco(q, w, h, t, { nivel: i + 1, aspecto })} /> : <Banco lugar={tren ? 'tren' : 'banco'} aviso={avisa} nivel={duro} busca={va} aspecto={aspecto} clave={`${clave}|${va}`} />}>
      {sinFin && <div className="mn-letrero"><small>{DIFICULTAD[i].nombre}</small><b>{r?.round ? `Ronda ${numero(r.round)}` : 'Sin récord'}</b><p>{r?.round ? `Tu mejor marca: ${cuenta(r.score, 'punto', 'puntos')}.` : 'Todavía no la juegas.'} Cada 10 rondas llega el mercado.</p></div>}
      {avisa && <p className="mn-plan-aviso">Más difícil que el banco. Te conviene conocerlo primero.</p>}
      <Boton id="entrar" tipo="primario" principal onClick={() => a.entrar()}>{tren ? 'Subir al tren' : 'Entrar al banco'}<Tecla t="Enter" control="A" /></Boton>
    </Escenario>}>
    {!sinFin && amplio && <Lugares />}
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
        <Pollito aspecto={aspecto} ancho={amplio ? 58 : 40} /><span><small>Entra </small><b>{amplio ? c.nombre : c.nombre.replace('Doña ', '')}</b></span><em>Cambiar</em></Boton>
      {!sinFin && <label className="mn-fila mn-codigo"><small>Código del atraco</small>
        <input data-id="codigo" data-largo={e.seedInput.length > (amplio ? 24 : 21) || undefined} value={e.seedInput} placeholder="Al azar" maxLength={LARGO_CODIGO} spellCheck={false} autoComplete="off" autoCapitalize="characters" enterKeyHint="done" onChange={ev => a.codigo(ev.target.value)} /></label>}
    </div>
  </Pantalla>;
}
