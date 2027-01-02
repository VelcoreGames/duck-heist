import { useEffect, useRef, useState } from 'react';
import { cantadas, linea } from '../baraja';
import { CARTAS } from '../cartas';
import { FRIJOL } from '../dibujos';
import { DIBUJOS } from '../dibujos/cartas';
import { brinca, sacude } from '../efectos';
import type { DeMesa } from '../mesas';
import { Titulo } from '../piezas/Baraja';
import { Carta } from '../piezas/Carta';
import { Trazos } from '../piezas/Trazos';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { suena } from '../sonidos';
import type { Mesa } from '../tipos';
import { B } from '../textosBaraja';
import { useTic } from '../useSala';
import { calla, di, hayVoz, vozPrendida } from '../voz';

const FRIJOLES = 'mdu_frijoles', VOZ = 'mdu_canta';
const leer = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };
const canta = (num: number) => di(CARTAS[num].nombre);

const Casilla = ({ num, marcada }: { num: number; marcada: boolean }) => <><Trazos d={DIBUJOS[num]} /><b data-larga={CARTAS[num].nombre.split(' ').some(x => x.length > 11) || undefined}>{CARTAS[num].nombre}</b>{marcada && <span className="frijol"><Trazos d={FRIJOL} /></span>}</>;

/** Lotería: las cartas salen solas y cada quien marca su tabla. */
export function Loteria({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, ahora, tu, estado: { sala } } = d;
  useTic(200);
  const ritmo = m.dato as { cada: number; antes: number }, seg = (ahora() - new Date(m.desde).getTime()) / 1000, van = cantadas(m.mesa.length, seg, ritmo), salieron = m.mesa.slice(0, van);
  // Los frijoles se quedan en el celular, para que no se pierdan si se recarga la página.
  const clave = `${sala.id} ${m.mano} ${m.desde}`, [marcas, setMarcas] = useState<number[]>(() => { const [k, l] = leer(FRIJOLES).split('|'); return k === clave && l ? l.split(',').map(Number) : []; });
  const [todas, setTodas] = useState(false), [voz, setVoz] = useState(() => (leer(VOZ) ? leer(VOZ) === 'si' : vozPrendida())), [no, setNo] = useState(0), antes = useRef(van);
  const actual = van ? m.mesa[van - 1] : null, tabla = mio?.juega ? mio.cartas : [], gane = tabla.length > 0 && linea(tabla, c => marcas.includes(c) && salieron.includes(c)) !== null;
  // Quien canta en falso espera a que salgan tres cartas más.
  const falta = Math.max(0, (mio?.ronda ?? 0) - van), falso = m.ultimo?.que === 'falsa' && m.asientos.some(a => a.id === m.ultimo?.quien && a.ronda > van) ? m.ultimo.quien! : null;
  useEffect(() => {
    if (van === antes.current) return;
    antes.current = van;
    if (!actual) return;
    suena('carta', { db: -4 });
    if (voz) canta(actual);
  }, [van]);
  useEffect(() => calla, []);
  useEffect(() => { if (!no) return; const t = setTimeout(() => setNo(0), 1600); return () => clearTimeout(t); }, [no]);
  const tocar = (num: number, e: HTMLElement) => {
    if (!salieron.includes(num)) { suena('error'); sacude(e, 6); setNo(num); return; }
    suena(marcas.includes(num) ? 'paso' : 'ficha');
    if (!marcas.includes(num)) brinca(e, 1.1);
    const l = marcas.includes(num) ? marcas.filter(x => x !== num) : [...marcas, num];
    setMarcas(l); guardar(FRIJOLES, `${clave}|${l.join()}`);
  };
  const cambiaVoz = (si: boolean) => { setVoz(si); guardar(VOZ, si ? 'si' : 'no'); if (si && actual) canta(actual); else calla(); };
  return (
    <>
      <div className="loteria-arriba">
        <span className="loteria-sale" key={van}>{actual ? <Carta num={actual} mini /> : <span className="loteria-espera">{Math.max(1, Math.ceil(ritmo.antes - seg))}</span>}</span>
        <div className="loteria-lado">
          <Titulo t={actual ? (van >= m.mesa.length ? B.seAcabaron : CARTAS[actual].nombre) : B.preparate} />
          <p className="suave" role="status">{!tabla.length ? B.entras : no ? B.noHaSalido : falso ? B.cantoFalso(tu(falso)) : van ? B.van_(van, m.mesa.length) : B.pon}</p>
          <button type="button" className="loteria-antes" disabled={!van} aria-label={B.yaSalieron} onClick={() => setTodas(true)}>{salieron.slice(-5, -1).reverse().map(n => <span key={n} className={`f-${CARTAS[n].familia}`}><Trazos d={DIBUJOS[n]} /></span>)}</button>
        </div>
      </div>
      {tabla.length > 0 && <div className="tabla" role="group" aria-label={B.tuTabla}>{tabla.map(n => (
        <button key={n} type="button" data-suena="" className={`f-${CARTAS[n].familia}`} aria-pressed={marcas.includes(n)} onClick={e => tocar(n, e.currentTarget)}><Casilla num={n} marcada={marcas.includes(n)} /></button>
      ))}</div>}
      <div className="crece" />
      {tabla.length > 0 && (sala.ayuda ? gane ? <button type="button" className="boton amarillo pegado cantar" data-suena="gana" disabled={ocupado} onClick={() => hacer('loteria')}>{B.loteria}</button> : <p className="suave centrado">{B.faltaMarcar}</p>
        : <button type="button" className="boton amarillo pegado" data-suena="lanza" disabled={ocupado || !van || falta > 0} onClick={() => hacer('loteria')}>{falta > 0 ? B.esperaCartas(falta) : B.loteria}</button>)}
      {todas && <Hoja titulo={B.yaSalieron} alCerrar={() => setTodas(false)}>
        {hayVoz && <div className="renglones"><label className="renglon interruptor"><span className="renglon-icono"><Icono de="sonido" /></span><span className="renglon-texto"><b>{B.cantarSi}</b></span><input type="checkbox" role="switch" checked={voz} onChange={e => cambiaVoz(e.target.checked)} /></label></div>}
        <div className="salieron">{[...salieron].reverse().map(n => <Carta key={n} num={n} mini />)}</div>
      </Hoja>}
    </>
  );
}

/** La tabla con la que alguien ganó, con sus cuatro en grande. */
export function TablaGanadora({ m }: { m: Mesa }) {
  const tabla = m.asientos.find(a => a.id === m.gano)?.cartas ?? [], salieron = new Set(m.mesa.slice(0, m.dato.van)), linea = m.dato.linea ?? [];
  return <div className="tabla ganadora">{tabla.map((n, i) => <span key={n} className={`f-${CARTAS[n].familia}`} data-linea={linea.includes(i + 1) || undefined}><Casilla num={n} marcada={salieron.has(n)} /></span>)}</div>;
}
