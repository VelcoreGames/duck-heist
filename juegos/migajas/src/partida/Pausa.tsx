// Lo que no es jugar: pausa, amigos, la conexión, el final bueno y el malo.
import { useState } from 'react';
import { CASA } from '../casa.ts';
import { enPc } from '../lugar.ts';
import { clave, completa, type Entero } from '../motor/aspecto.ts';
import { parejaDe } from '../motor/amores.ts';
import { PISTAS } from '../motor/datos.ts';
import { CABEN } from '../red/cable.ts';
import { traje } from '../pinta/gente.ts';
import { Boton, Busto, Cara, Hoja, Icono, Retrato } from '../piezas/Piezas.tsx';
import { useMedida } from '../piezas/medida.ts';
import { Creador } from '../piezas/Creador.tsx';
import { Escena } from '../piezas/Escena.tsx';
import { Ajustes } from './Ajustes.tsx';
import type { Partida } from './partida.ts';
import { preparaFinal } from './Vecino.tsx';

type P = { p: Partida; alSalir: (a?: 'otro') => void };
export function Pausa({ p, alSalir }: P) {
  const invita = !p.espejo, m = p.motor, { bajo } = useMedida(); return <Hoja titulo={p.solo ? 'Pausa' : 'Menú'} icono="signo:pausa" alCerrar={() => p.abre(null)} clase="pausa" llena>
    <aside className="p-mapa"><span className="p-quien"><Busto clave={`yo${clave(p.yo.aspecto)}${p.yo.niv.armadura}`} traje={() => traje(p.yo.aspecto, p.yo.niv.armadura)} alto={bajo ? 8.4 : 11} /></span><h3>{m.mapa.nombre}</h3><ul className="datos"><li><Icono q="signo:sol" t={1.35} /><span>Día {m.dia}</span></li><li><Icono q="signo:hoja" t={1.35} /><span>{m.pistasLeidas()} de {PISTAS} hojas</span></li><li><Icono q="signo:semilla" t={1.35} /><span>Semilla <b className="copia">{m.mapa.semilla}</b></span></li></ul></aside>
    <div className="p-botones"><Boton color="oro" grande icono="signo:sigue" onClick={() => p.abre(null)}>Seguir</Boton>
      <Boton icono="signo:mapa" onClick={() => p.abre({ q: 'mapa' })}>Mapa</Boton><Boton icono="signo:amigos" onClick={() => p.abre({ q: 'amigos' })}>{invita ? p.anfitrion ? `Amigos: ${p.anfitrion.adentro}` : 'Invitar amigos' : 'Quién está'}</Boton>
      <Boton icono="signo:espejo" onClick={() => p.abre({ q: 'aspecto' })}>Mi aspecto</Boton><Boton icono="signo:ajustes" onClick={() => p.abre({ q: 'ajustes' })}>Ajustes</Boton>
      <Boton icono="signo:barco" className="sale" onClick={() => alSalir()}>{p.espejo ? 'Salir del mapa' : 'Guardar y salir'}</Boton>{!p.solo && <p className="nota">Hay alguien más en el mapa: el tiempo sigue corriendo.</p>}</div>
  </Hoja>;
}
export const AjustesDentro = ({ p }: { p: Partida }) => <Ajustes alCerrar={() => p.abre({ q: 'pausa' })} />;

/** Cambiarse de ropa o de peinado a media partida. */
export function CambiaAspecto({ p }: { p: Partida }) { const [a, setA] = useState<Entero>(() => completa(p.yo.aspecto)), sale = () => p.abre({ q: 'pausa' }); return <Creador titulo="Tu aspecto" alCerrar={sale} aspecto={a} pon={setA} boton="Guardar" alHacer={() => { p.ordena({ q: 'aspecto', a }); p.abre(null); }} />; }

/** Comparte con lo que traiga el aparato, o copia. */
export async function comparte(texto: string, url: string): Promise<'compartido' | 'copiado' | null> {
  if (!enPc && navigator.share) try { await navigator.share({ text: texto, url }); return 'compartido'; } catch (e) { if ((e as Error).name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(`${texto} ${url}`); return 'copiado'; } catch { return null; }
}
export const enlaceMapa = (c: string) => `${location.origin}${CASA}?mapa=${c}`;
export function Amigos({ p }: { p: Partida }) {
  const a = p.anfitrion, [ya, setYa] = useState(''), gente = [...p.motor.gente.values()], lista = <ul className="filas gente">{gente.map(j => <li key={j.id} className="fila"><Cara aspecto={j.aspecto} alto={2.6} /><span className="d-texto"><b>{j.nombre}</b><small>{j === p.yo ? 'Tú' : p.espejo && j.nombre === p.invitado?.de ? 'Es su mapa' : 'De visita'}</small></span></li>)}</ul>, red = a?.cable.enCanal, sinRed = !navigator.onLine;
  if (p.espejo) return <Hoja titulo="Quién está aquí" icono="signo:amigos" mide="chica" alCerrar={() => p.abre({ q: 'pausa' })}><p className="nota">Este mapa es de {p.invitado!.de}. Lo que traes en la mochila y tus herramientas se van contigo.</p>{lista}</Hoja>;
  return <Hoja titulo="Amigos en tu mapa" icono="signo:amigos" mide="chica" alCerrar={() => p.abre({ q: 'pausa' })} pie={a ? <><Boton color="rojo" onClick={() => p.cierraMapa()}>Cerrar mapa</Boton><Boton color="oro" icono="signo:amigos" onClick={async () => { const r = await comparte(`Entra a mi mapa de Migajas. El código es ${p.codigo}.`, enlaceMapa(p.codigo)); setYa(r === 'copiado' ? 'Copiado: ya puedes pegarlo' : ''); }}>{enPc ? 'Copiar invitación' : 'Compartir'}</Boton></> : undefined}>
    {a ? <><p className="texto">Pásales este código. Entran desde <b>Jugar con amigos</b>, en celular o computadora.</p><output className="codigo" aria-label="Código del mapa">{p.codigo}</output><p className={`nota ${sinRed ? 'malo' : ''}`} role="status">{ya || (red && !sinRed ? `Tu mapa está abierto. Caben ${CABEN}. Ciérralo o sal, y ellos salen también.` : sinRed ? 'Sin internet no pueden entrar. Seguimos intentando…' : 'Abriendo tu mapa…')}</p>{lista}</>
      : <><div className="texto"><p>Abre tu mapa y pásales el código: hasta {CABEN - 1} amigos entran con su propio panadero, construyen contigo y te ayudan contra Don Rancio.</p><p>Mientras estén aquí, el juego no se pausa. Ellos pueden usar tus cofres y quitar lo construido.</p></div><Boton color="oro" grande icono="signo:amigos" onClick={() => p.abreMapa()}>Abrir mi mapa</Boton></>}
  </Hoja>;
}

const RED: Record<string, [string, string]> = {
  tocando: ['Buscando el mapa…', 'Si tarda, pídele a tu amigo que revise que su mapa esté abierto.'], bajando: ['Entrando…', 'Ya casi pisas la arena.'], perdido: ['Se perdió la conexión', 'Lo que traías quedó guardado. Estamos intentando regresar.'],
  llena: ['El mapa está lleno', `Caben ${CABEN} personas a la vez.`], version: ['Versiones distintas', 'Actualicen los dos a la versión más nueva y vuelvan a intentar.'], repetido: ['Ya estás adentro', 'Este panadero ya está en ese mapa desde otro aparato.'], cerrado: ['Tu amigo cerró su mapa', 'Lo que traías quedó guardado con tu panadero.'],
};
export function Red({ p, alSalir }: P) {
  const v = p.va ?? 'tocando', [t, d] = RED[v] ?? RED.tocando, sigue = v === 'tocando' || v === 'bajando' || v === 'perdido'; return <Hoja titulo={t} icono="signo:amigos" mide="chica" pie={<Boton color={sigue ? 'pan' : 'oro'} onClick={() => alSalir()}>{sigue ? 'Cancelar' : 'Ir al inicio'}</Boton>}><div className="red">{sigue && <Retrato aspecto={p.panadero.aspecto} anda lado={1} alto={5} />}<p className="texto">{d}</p>{p.codigo && <output className="codigo">{p.codigo}</output>}</div></Hoja>;
}

const CAUSA: Record<string, string> = { hambre: 'El hambre pudo más', jabali: 'Un jabalí te ganó', rancio: 'Don Rancio te ganó', tormenta: 'La tormenta fue más fuerte', mar: 'El mar te ganó', frio: 'El frío te ganó' };
export function Fin({ p, alSalir }: P) {
  const q = p.cuadro!; return <Hoja titulo="Aquí termina este mapa" icono="signo:luna" mide="chica" pie={<><Boton onClick={() => alSalir()}>Ir al inicio</Boton><Boton color="oro" grande onClick={() => alSalir('otro')}>Empezar otro mapa</Boton></>}><div className="fin"><Icono q={({ tormenta: 'signo:tormenta', mar: 'signo:barco', frio: 'signo:frio', hambre: 'signo:hambre' } as Record<string, string>)[q.texto ?? ''] ?? 'signo:golpe'} t={4} /><p className="texto"><b>{CAUSA[q.texto ?? ''] ?? 'Ya no pudiste más'}.</b> Llegaste al día {q.n}.</p><p className="texto">No había un cofre donde despertar. {p.yo.nombre} conserva sus herramientas para el siguiente mapa.</p><p className="nota">La próxima vez haz una mesa de trabajo y pon un cofre: así, si mueres, despiertas junto a él.</p></div></Hoja>;
}
export function Final({ p, alSalir }: P) {
  const ch = p.motor.animales.filter(a => a.tipo === 'chango' && a.dueno).length, amor = parejaDe(p.motor, p.yo.id); preparaFinal(p); return <Hoja titulo="Recuperaste lo tuyo" icono="cosa:pan" mide="ancha" pie={<><Boton onClick={() => alSalir()}>Ir al inicio</Boton><Boton color="oro" grande onClick={() => p.abre(null)}>Seguir en la isla</Boton></>}><div className="final"><Escena n="final" /><p className="texto">La masa madre te reconoció y volvió a respirar. Cien años de trabajo, otra vez en tus manos. A Don Rancio lo dejaste con vida, un costal de pan duro y mucho tiempo para pensarlo.{amor && ` ${p.motor.persona(amor)!.corto} te esperaba en el muelle, sin dormir.`}</p><ul className="cuentas"><li><b>{p.motor.dia}</b>{p.motor.dia === 1 ? 'día' : 'días'}</li>{amor ? <li><b>{Math.floor((p.motor.mapa.lazos?.[p.yo.id]?.[amor]?.p ?? 0) / 10)}</b>corazones</li> : <li><b>{PISTAS}</b>hojas leídas</li>}<li><b>{ch}</b>{ch === 1 ? 'chango amigo' : 'changos amigos'}</li></ul><p className="nota">Ahora cada horneada te da el doble de pan. La isla es tuya: sigue construyendo.</p></div></Hoja>;
}
