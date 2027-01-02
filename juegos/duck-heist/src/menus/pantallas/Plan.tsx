import { compa, escogido } from '../../banda/banda';
import { DIFFICULTY_MODES, recordsDe } from '../../game/engine';
import { FLOOR_NAMES_ES } from '../../game/i18n';
import { donde, esTren, lugarDe, PISOS_SUCURSAL, tramo, TRAMOS, type Lugar } from '../../tren/tren';
import { LARGO_CODIGO } from '../acciones';
import { useMenus } from '../contexto';
import { Lienzo, Pollito, Sirenas } from '../dibujos';
import { Escenario, Telon } from '../escenario';
import { corte, pintaBanco, pintaCerco } from '../escenas/banco';
import { corteTren, pintaTren } from '../escenas/tren';
import { pintaFila } from '../escenas/puros';
import { Signo } from '../iconos';
import { Boton, Pantalla, Tecla } from '../piezas';
import { cuenta, nombre, numero } from '../nombres';
import { abierto, cartel, nivelVa, yaGano } from '../../sebusca/sebusca';
import { disco, r } from '../../game/sala/pincel';
import { DIFICULTAD } from '../textos';
import { DIFICULTAD_JEFES, ROJO, vaAPuros } from '../../puros/dichos';
import { Cartelito } from './SeBusca';

/** Cuántas sirenas prende el banco con un nivel de Se busca. */
export const sirenasDe = (n: number) => n < 4 ? 2 : n < 7 ? 3 : 4;

/** Los nombres de los pisos o de los tramos, cada uno sobre el suyo. */
const PISOS: Record<Lugar, [string, readonly string[]]> = { banco: ['Los seis pisos del banco', FLOOR_NAMES_ES], tren: ['Los cuatro tramos del tren', TRAMOS], sucursal: ['Los tres pisos de la sucursal', PISOS_SUCURSAL] };
function Pisos({ aqui, corto, lugar }: { aqui?: number; corto: boolean; lugar: Lugar }) {
  return <ol className="mn-pisos" aria-label={PISOS[lugar][0]}>{PISOS[lugar][1].map((n, i) => <li key={n} data-aqui={aqui === i || undefined}><b>{i + 1}</b>{(!corto || aqui === i) && <span>{nombre(n)}</span>}</li>)}</ol>;
}
/** El dibujo del banco, el del tren o el de la sucursal, y sus letreros comparten medidas: así cada nombre cae en su piso. */
export function Banco({ nivel, aspecto, piso, clave, corto = false, busca = 0, lugar = piso === undefined ? 'banco' : lugarDe(piso), aviso = false }: { /** Encima del botón va un renglón más: el dibujo se encoge para que no tape el último tramo. */ aviso?: boolean; /** Sin decirlo, sale del piso en el que vas. */ lugar?: Lugar; nivel: number; aspecto: string; /** El nivel de Se busca: cuelga su cartel junto a la puerta. */ busca?: number; piso?: number; clave: string; /** En un escenario angosto solo dice el nombre del piso donde vas. */ corto?: boolean }) {
  const { amplio } = useMenus(), px = amplio ? 2 : 1, tren = lugar === 'tren', sucursal = lugar === 'sucursal', tapado = amplio ? { izq: 20, abajo: (corto ? 72 : 60) + (aviso ? 20 : 0) } : { izq: 22, abajo: (corto ? 92 : 80) + (aviso ? 50 : 0) };
  return <div className="mn-banco" data-lugar={lugar}><Telon px={px} clave={`${lugar}|${aviso}|${clave}`} pinta={(c, w, h, t) => {
    const m = tren ? corteTren(w, h, tapado) : corte(w, h, tapado, sucursal), caja = c.canvas.parentElement, medida = `${lugar}|${aviso}|${w}|${h}`;
    if (caja && caja.dataset.corte !== medida) { caja.dataset.corte = medida; for (const [k, n] of [['x', m.x], ['y', m.calle + 4], ['h', m.alto]] as const) caja.style.setProperty(`--${k}`, `${n * px}px`); }
    if (tren) pintaTren(c, w, h, t, { nivel, aspecto, tramo: piso !== undefined && esTren(piso) ? tramo(piso) : undefined, busca, tapado, letrero: corto ? 0 : amplio ? 96 : 118, suyo: amplio ? 96 : 118 });
    else pintaBanco(c, w, h, t, { sucursal, nivel, aspecto, piso, busca, tapado, letrero: corto ? 0 : amplio ? 122 : 200, suyo: amplio ? 122 : 200 });
  }} /><Pisos aqui={piso === undefined ? undefined : donde(piso).n - 1} corto={corto} lugar={lugar} /></div>;
}

/** Adónde: el banco, el tren o la sucursal. En PC va arriba de las dificultades; en el celular, junto al título. */
function Lugares() {
  const { e, a, amplio } = useMenus(), k = amplio ? 1.5 : 1;
  const dibujo = (l: Lugar, color: string, hueco: string) => <Lienzo w={l === 'tren' ? 44 : 30} h={26} ancho={(l === 'tren' ? 44 : 30) * k} clave={`${l}|${color}`} pinta={c => {
    if (l === 'banco') { for (let i = 0; i < 8; i++) r(c, 15 - Math.round((i + 1) * 1.8), i, Math.round((i + 1) * 3.6), 1, color); r(c, 1, 8, 28, 4, color); for (const x of [3, 9, 18, 24]) r(c, x, 12, 3, 11, color); r(c, 1, 23, 28, 3, color); return; }
    if (l === 'sucursal') { r(c, 1, 9, 28, 17, color); r(c, 0, 7, 30, 5, color); for (let i = 0; i < 5; i++) r(c, 3 + i * 6, 12, 3, 3, hueco); disco(c, 15, 5, 5, color); r(c, 4, 17, 7, 5, hueco); r(c, 13, 17, 5, 9, hueco); r(c, 20, 17, 7, 5, hueco); return; }
    r(c, 2, 6, 14, 13, color); r(c, 0, 3, 18, 3, color); r(c, 5, 9, 8, 6, hueco); r(c, 16, 10, 22, 9, color); r(c, 30, 3, 5, 8, color); r(c, 28, 1, 9, 3, color); r(c, 38, 19, 5, 3, color); for (const x of [7, 18, 28, 36]) disco(c, x, 21, 4, color);
  }} />;
  return <div className="mn-lugares" role="group" aria-label="Adónde vas">{([['banco', 'Banco'], ['tren', 'Tren'], ['sucursal', 'Sucursal']] as const).map(([l, texto]) => { const va = e.lugar === l;
    return <button key={l} type="button" data-id={'lugar-' + l} aria-pressed={va} className="mn-fila mn-lugar" onClick={() => a.elegirLugar(l)}>{amplio && dibujo(l, va ? '#1d1026' : '#dfe6f4', va ? '#ffc23a' : '#2b1939')}<b>{texto}</b></button>; })}</div>;
}

/** Plan del atraco: quién entra, qué tan difícil, con qué código y a entrar. Sirve igual para el atraco sin fin. */
export default function Plan() {
  const { e, a, mando, amplio } = useMenus(), sinFin = e.pendingMode === 'endless', jefes = vaAPuros(e), i = e.difficultyIndex;
  const c = compa(escogido(e)), aspecto = c.id === 'pollito' ? e.equippedSkin : c.id, r = recordsDe(e, jefes)[DIFFICULTY_MODES[i]], clave = `${i}|${aspecto}`;
  // Con un nivel de Se busca, el banco se ve tan movido como ese nivel. En la sucursal no hay niveles.
  const corta = !sinFin && e.lugar === 'sucursal', busca = !sinFin && !corta && yaGano(e), va = busca ? nivelVa(e) : 0, duro = va ? sirenasDe(va) : i + 1;
  const tren = !sinFin && e.lugar === 'tren', aviso = tren && !yaGano(e) ? 'Más difícil que el banco. Te conviene conocerlo primero.' : corta ? 'Atraco corto: tres pisos y su propio jefe final. Entras con un arma y dos objetos.' : '';
  return <Pantalla clase="plan" acento={jefes ? ROJO : sinFin ? '#c7a6ff' : '#ffc23a'} titulo={jefes ? 'Puros jefes' : sinFin ? 'Atraco sin fin' : amplio ? 'Plan del atraco' : 'Plan'} lado={!sinFin && !amplio ? <Lugares /> : undefined}
    escenario={<Escenario fondo={jefes ? <Telon clave={clave} pinta={(q, w, h, t) => pintaFila(q, w, h, t, { nivel: i + 1, aspecto, tapa: amplio ? 78 : 84 })} /> : sinFin ? <Telon clave={clave} pinta={(q, w, h, t) => pintaCerco(q, w, h, t, { nivel: i + 1, aspecto })} /> : <Banco lugar={sinFin ? 'banco' : e.lugar} aviso={!!aviso} nivel={duro} busca={va} aspecto={aspecto} clave={`${clave}|${va}`} />}>
      {sinFin && <div className="mn-letrero"><small>{DIFICULTAD[i].nombre}</small><b>{r?.round ? `${jefes ? 'Pelea' : 'Ronda'} ${numero(r.round)}` : 'Sin récord'}</b><p>{r?.round ? `Tu mejor marca: ${cuenta(r.score, 'punto', 'puntos')}.` : 'Todavía no la juegas.'} {jefes ? 'Cada 5 peleas abre el mercado.' : 'Cada 10 rondas llega el mercado.'}</p></div>}
      {aviso && <p className="mn-plan-aviso">{aviso}</p>}
      <Boton id="entrar" tipo="primario" principal onClick={() => a.entrar()}>{jefes ? 'Entrar a pelear' : tren ? 'Subir al tren' : corta ? 'Entrar a la sucursal' : 'Entrar al banco'}<Tecla t="Enter" control="A" /></Boton>
    </Escenario>}>
    {!sinFin && amplio && <Lugares />}
    <div className="mn-dificultades" role="radiogroup" aria-label="Dificultad" data-cinco={busca || undefined}>
      {DIFFICULTY_MODES.map((modo, n) => {
        const d = DIFICULTAD[n], cerrada = modo === 'mad' && !e.madUnlocked, elegida = !va && i === n;
        return <button key={modo} type="button" role="radio" aria-checked={elegida} aria-disabled={cerrada || undefined} data-id={'dificultad-' + modo} className="mn-fila mn-dificultad"
          onClick={() => { if (a.elegirDificultad(n) && mando.teclas) mando.foco.ponerId('entrar'); }}>
          <span><b>{d.nombre}</b><small>{cerrada ? 'Termina un atraco para abrirlo.' : jefes ? DIFICULTAD_JEFES[n] : d.texto}</small></span>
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
