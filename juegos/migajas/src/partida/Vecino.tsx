// Hablar con la gente de los pueblos: platicar, regalar, coquetear, andar, casarse y también tronar. Lo que siente cada quien lo decide el motor; aquí solo se ve y se escoge.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { lazoDe, noPuede, parejaDe, type OrdenAmor } from '../motor/amores.ts';
import { completa } from '../motor/aspecto.ts';
import { fijo } from '../motor/azar.ts';
import { CELOS, habla } from '../motor/charlas.ts';
import { COSAS, NOMBRE_COSA, type Cosa } from '../motor/datos.ts';
import { coqueteo, corazones, comoVan, ESTILO, etapa, regalo, type Lazo, type Quien } from '../motor/vecinos.ts';
import { gustos } from '../gustos.ts';
import { ponPareja, ponProtagonista } from '../pinta/escenas.ts';
import { claveDe, deVecino } from '../pinta/gente.ts';
import type { Gesto } from '../pinta/retrato.ts';
import { Escena } from '../piezas/Escena.tsx';
import { Boton, Busto, Hoja, Icono, Pregunta } from '../piezas/Piezas.tsx';
import { suena } from '../sonido/sonido.ts';
import type { Partida } from './partida.ts';

/** Las respuestas salen revueltas: la buena no siempre está arriba. Con la misma plática salen igual. */
const revueltas = (n: number, v: Quien, k: number) => Array.from({ length: n }, (_, r) => r).sort((a, b) => fijo(a, k, v.charCodeAt(v.length - 1)) - fijo(b, k, v.charCodeAt(v.length - 1)));
type Modo = 'menu' | 'platica' | 'regala' | 'coquetea' | 'celos';
/** Lo que se dice sale letra por letra; con un toque sale completo. */
export function Dicho({ t }: { t: string }) {
  const [n, setN] = useState(0), ya = n >= t.length; useEffect(() => { if (gustos().quieto) { setN(t.length); return; } setN(0); let k = 0; const h = setInterval(() => { k += 2; setN(k); if (k >= t.length) clearInterval(h); }, 24); return () => clearInterval(h); }, [t]);
  return <p className="globo dicho" onClick={() => setN(t.length)}><span className="oculto" aria-live="polite">{t}</span><span aria-hidden="true">{t.slice(0, n)}{!ya && <s>{t.slice(n)}</s>}</span></p>;
}
/** Los diez corazones. */
const Corazones = ({ l }: { l: Lazo | undefined }) => { const n = corazones(l); return <span className="corazones" role="img" aria-label={`${n} de 10 corazones`}>{Array.from({ length: 10 }, (_, k) => <Icono key={k} q={k < n ? 'signo:corazon' : 'signo:hueco'} t={1.05} />)}</span>; };
const CAYO = (q: string, n: number): [string, string] => q === 'pareja' || q === 'prometidos' ? ['Dijo que sí', 'bien'] : q === 'ayuda' || q === 'besa' ? ['', ''] : n >= 6 ? ['Le encantó', 'bien'] : n >= 3 ? ['Le gustó', 'bien'] : n > 0 ? ['Ni fu ni fa', ''] : n < 0 ? ['Le cayó mal', 'mal'] : ['', ''];

export function Vecino({ p, v, nueva }: { p: Partida; v: Quien; nueva: boolean }) {
  const m = p.motor, j = p.yo, P = m.persona(v)!, S = m.suyo(v), l = lazoDe(m, j.id, v), yo = { nombre: j.nombre, mujer: completa(j.aspecto).sexo === 1 }, di = (t: string, c = '') => habla(t, yo, c), V = S.voz ?? null, D = S.dichos ?? [];
  const hola = () => { if (!V) return di(D[m.dia % D.length]); if (nueva) return di(V.primera); if (l?.celos) return di(V.celos, m.persona(l.celos)!.corto); const s = V.hola[Math.max(0, etapa(l) - 1)]; return di(s[m.dia % s.length]); };
  const [dice, setDice] = useState(hola), [modo, setModo] = useState<Modo>(l?.celos ? 'celos' : 'menu'), [gesto, setGesto] = useState<Gesto>(l?.celos ? 'triste' : etapa(l) > 2 ? 'feliz' : 'normal'), [cayo, setCayo] = useState<{ id: number; q: string; n: number } | null>(null), [corta, setCorta] = useState(false), [dichos, setDichos] = useState(1);
  /** Lo que va a contestar si la orden sale bien. */ const va = useRef<{ texto: string; gesto: Gesto } | null>(null), visto = useRef(0), a = p.amor;
  useEffect(() => { if (!a || a.v !== v || a.id === visto.current || !V) return; visto.current = a.id; if (a.n) setCayo({ id: a.id, q: a.q, n: a.n });
    const r: Record<string, [string, Gesto]> = { ayuda: [V.ayuda, 'feliz'], pareja: [V.ramoSi, 'pena'], ramo_no: [V.ramoNo, 'triste'], prometidos: [V.anilloSi, 'feliz'], anillo_no: [V.anilloNo, 'triste'], besa: [V.beso[m.dia % V.beso.length], 'cerrados'], perdona: [V.perdona, 'triste'], enojo: [V.noPerdona, 'enojo'], truena: [V.noPerdona, 'enojo'], termina: [V.adios, 'triste'] }, q = r[a.q];
    if (q) { setDice(di(q[0])); setGesto(q[1]); } else if (va.current) { setDice(va.current.texto); setGesto(va.current.gesto); } va.current = null; setModo('menu'); });
  // Con más gente en el mapa el tiempo corre: se le pide que no se vaya.
  useEffect(() => { const h = setInterval(() => { if (!p.parado) p.ordena({ q: 'saluda', v }, true); }, 20000); return () => clearInterval(h); }, [p, v]);
  const pide = (o: OrdenAmor, r?: { texto: string; gesto: Gesto }) => { va.current = r ?? null; p.ordena(o); }, no = (q: OrdenAmor['q']) => noPuede(m, j, q, v), cierra = () => p.abre(null), e = l?.e ?? 0, juntos = e >= 1 && e <= 3, charla = V ? V.charlas[(l?.n ?? 0) % V.charlas.length] : null;
  const accion = (q: OrdenAmor['q'], texto: string, icono: string, f: () => void, clase = '') => { const t = no(q); return <button key={q} type="button" className={`v-op ${t ? 'no' : ''} ${clase}`} aria-disabled={!!t} onClick={() => { if (t) { p.dice(t, true); return; } suena('toca'); f(); }}><Icono q={icono} t={1.7} /><span><b>{texto}</b>{t && <small>{t}</small>}</span></button>; };
  const regresa = <button type="button" className="v-op v-regresa" onClick={() => { suena('cierra'); setModo('menu'); setDice(hola()); }}><Icono q="signo:cierra" t={1.4} /><span><b>Mejor no</b></span></button>;
  let ops: ReactNode;
  if (!V) ops = <><button type="button" className="v-op" onClick={() => { suena('toca'); setDice(di(D[(m.dia + dichos) % D.length])); setDichos(dichos + 1); }}><Icono q="signo:platica" t={1.7} /><span><b>¿Y qué más?</b></span></button></>;
  else if (modo === 'celos' && l?.celos) ops = revueltas(CELOS.length, v, m.dia).map(r => <button key={r} type="button" className="v-op v-frase" onClick={() => { suena('toca'); pide({ q: 'celos', v, r }); }}><span><b>{CELOS[r][0]}</b></span></button>);
  else if (modo === 'platica' && charla) ops = <>{revueltas(charla.r.length, v, l?.n ?? 0).map(r => [r, ...charla.r[r]] as const).map(([r, t, vale, contesta]) => <button key={r} type="button" className="v-op v-frase" onClick={() => { suena('toca'); pide({ q: 'platica', v, r }, { texto: di(contesta), gesto: vale > 0 ? 'feliz' : vale < 0 ? 'enojo' : 'normal' }); }}><span><b>{di(t)}</b></span></button>)}</>;
  else if (modo === 'coquetea') ops = <>{ESTILO.map((t, k) => { const [tu, contesta] = V.liga[k][m.dia % V.liga[k].length], como = coqueteo(S.gusto!, k, !!j.efectos.alegre)[0]; return <button key={k} type="button" className="v-op v-frase" onClick={() => { suena('toca'); pide({ q: 'coquetea', v, e: k }, { texto: di(contesta), gesto: como === 'bien' ? k === 1 ? 'picaro' : 'pena' : como === 'mal' ? 'enojo' : 'normal' }); }}><span><small>{t}</small><b>{di(tu)}</b></span></button>; })}{regresa}</>;
  else if (modo === 'regala') { const tengo = COSAS.filter(c => (j.bolsa[c] ?? 0) > 0 && c !== 'ramo' && c !== 'anillo'); ops = <><div className="v-regalos">{tengo.map(c => <button key={c} type="button" className="celda" title={NOMBRE_COSA[c][0]} onClick={() => { suena('toca'); const [como] = regalo(S.gusto!, c as Cosa); pide({ q: 'regala', v, c }, { texto: di(V.regalo[como]), gesto: como === 'ama' ? 'pena' : como === 'gusta' ? 'feliz' : como === 'odia' ? 'enojo' : 'normal' }); }}><Icono q={`cosa:${c}`} t={2.2} nombre={NOMBRE_COSA[c][0]} /><b>{j.bolsa[c]}</b></button>)}{!tengo.length && <p className="nota">No traes nada que regalar.</p>}</div>{regresa}</>; }
  else ops = <>
    {accion('platica', 'Platicar', 'signo:platica', () => { setDice(di(charla!.dice)); setGesto('normal'); setModo('platica'); })}{accion('regala', 'Darle algo', 'signo:regalo', () => setModo('regala'))}{accion('coquetea', 'Coquetear', 'signo:coqueteo', () => { setGesto('normal'); setModo('coquetea'); })}
    {!juntos && accion('declara', e === 4 ? 'Darle un ramo y volver' : 'Darle el ramo', 'cosa:ramo', () => pide({ q: 'declara', v }))}{e === 1 && accion('propone', 'Pedirle matrimonio', 'cosa:anillo', () => pide({ q: 'propone', v }))}{e === 2 && accion('boda', 'Casarse hoy', 'signo:arco', () => pide({ q: 'boda', v }), 'v-oro')}{juntos && accion('besa', 'Besar', 'signo:corazon', () => pide({ q: 'besa', v }))}{juntos && accion('termina', 'Terminar', 'signo:roto', () => setCorta(true), 'v-mal')}</>;
  const pista = !V || juntos && e === 3 ? '' : e === 2 ? 'Para la boda: de día y con una cama bajo techo.' : e === 1 ? 'Con 8 corazones y un anillo de bodas puedes pedirle matrimonio.' : 'Con 5 corazones y un ramo de flores puedes pedirle que ande contigo.', [como, tono] = CAYO(cayo?.q ?? '', cayo?.n ?? 0);
  return <><Hoja titulo={P.nombre} mide="ancha" clase="vecino" alCerrar={cierra} pie={<><p className="nota">{pista}</p><Boton onClick={cierra}>{juntos ? 'Nos vemos al rato' : 'Despedirse'}</Boton></>}>
    <div className="v-quien"><span className="v-cara"><Busto clave={claveDe(P)} traje={() => deVecino(P)} gesto={gesto} alto={11} />{como && <em key={cayo!.id} className={`v-cayo ${tono}`}>{como}</em>}</span><div className="v-datos">{V && <><Corazones l={l} /><b>{comoVan(l, yo.mujer && P.mujer)}</b></>}<small>{P.oficio}</small><small>{P.edad} años</small></div></div>
    <div className="v-habla"><Dicho t={dice} /><div className={`v-ops v-${modo}`}>{ops}</div></div></Hoja>
    {corta && <Pregunta titulo={`¿Terminar con ${P.corto}?`} si="Terminar" malo alNo={() => setCorta(false)} alSi={() => { setCorta(false); pide({ q: 'termina', v }); }}><p>{e === 3 ? `${P.corto} se va de tu casa. ` : ''}Le va a doler, y volver a empezar cuesta trabajo.</p></Pregunta>}</>;
}

/** La boda: la escena, sus votos y a seguir la vida. */
export function Boda({ p, v }: { p: Partida; v: Quien }) {
  const j = p.yo, P = p.motor.persona(v)!, V = p.motor.suyo(v).voz!; ponProtagonista(j.aspecto); ponPareja(P, Object.values(p.motor.aldea.de)); return <Hoja titulo={`${j.nombre} y ${P.corto}`} icono="signo:arco" clase="boda" pie={<><p className="nota">Desde hoy {P.corto} vive en tu casa. Salúda{P.mujer ? 'la' : 'lo'} en las mañanas: casi siempre te tiene algo.</p><Boton color="oro" grande onClick={() => p.abre(null)}>Irse a casa</Boton></>}>
    <div className="final"><Escena n="boda" /><Dicho t={habla(V.votos, { nombre: j.nombre, mujer: completa(j.aspecto).sexo === 1 })} /></div></Hoja>;
}
/** Para el final de la historia: que salga con quien anda. */
export const preparaFinal = (p: Partida) => { ponProtagonista(p.yo.aspecto); const v = parejaDe(p.motor, p.yo.id); ponPareja(v ? p.motor.persona(v)! : null, Object.values(p.motor.aldea.de)); };
