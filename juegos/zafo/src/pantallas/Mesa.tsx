import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CARTAS } from '../cartas';
import { convienePreguntar, yaPregunte } from '../avisos';
import { codigoDe } from '../nube';
import { Arriba, Pestanas } from '../piezas/Arriba';
import { useAvisos } from '../piezas/Avisos';
import { PreguntaAvisos } from '../piezas/AvisosCel';
import { Carta } from '../piezas/Carta';
import { chorro, coloresDe, inclinable, quieto } from '../efectos';
import { suena } from '../sonidos';
import { tragoDeJugada } from '../tragos';
import type { Estado, Jugada } from '../tipos';
import { T, cronica, loQueQueda, mensajeError } from '../textos';
import { useTic, type Conexion } from '../useSala';
import { esVerde, impedimento, novedades, porHacer, tiempoRestante } from '../utiles';
import { Guia, guiaVista } from './Guia';
import { Marcador } from './Marcador';
import { Pendientes } from './Pendientes';
import { Recibe } from './Recibe';

type Pestana = 'mano' | 'pendientes' | 'marcador';
const pausa = (ms: number) => new Promise<void>(r => setTimeout(r, quieto() ? 0 : ms));

export function Mesa({ estado, conexion, alSalir }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores, mano } = estado;
  const { accion, ahora } = conexion;
  useTic();
  const [pestana, setPestana] = useState<Pestana>('mano');
  const [guia, setGuia] = useState(() => !guiaVista());
  const [elegida, setElegida] = useState('');
  const [rivalId, setRivalId] = useState('');
  const [nota, setNota] = useState('');
  const [vuela, setVuela] = useState<number | null>(null);
  const [recibe, setRecibe] = useState<Jugada | null>(null);
  const [pregunta, setPregunta] = useState(false);
  const [avisar, avisos] = useAvisos(pestana !== 'mano');
  const vistas = useRef(new Set<string>());
  const repartidas = useRef(new Set<string>());
  const oidas = useRef(new Set<string>());
  const anterior = useRef<Estado | null>(null);

  const nombre = useCallback((id: string) => jugadores.find(j => j.id === id)?.nombre ?? '', [jugadores]);

  // Avisa lo que cambió y abre la carta que me acaban de lanzar.
  useEffect(() => {
    for (const g of novedades(anterior.current, estado).reverse()) {
      avisar({ texto: cronica(g, yo.id, nombre, n => CARTAS[n].nombre) + tragoDeJugada(g, estado), carta: g.estado === 'cumplida' ? g.carta : g.respuesta ?? g.carta });
    }
    anterior.current = estado;
    setRecibe(r => r ?? estado.jugadas.filter(g => g.estado === 'lanzada' && g.para === yo.id && !vistas.current.has(g.id)).at(-1) ?? null);
  }, [estado, yo.id, nombre, avisar]);

  // Cada carta que me reparten suena al caer en su lugar.
  useEffect(() => {
    if (pestana !== 'mano' || guia) return;
    mano.forEach((m, i) => { if (!oidas.current.has(m.id)) suena('carta', { cuando: 0.3 + Math.min(i, 9) * 0.09, db: -3 }); oidas.current.add(m.id); });
  }, [mano, pestana, guia]);

  const otros = useMemo(() => jugadores.filter(j => j.activo && j.id !== yo.id), [jugadores, yo.id]);
  const carta = mano.find(m => m.id === elegida) ?? mano.find(m => !esVerde(m.carta)) ?? mano[0];
  const verde = !!carta && esVerde(carta.carta);
  const candidatos = carta?.soloPara ? otros.filter(j => j.id === carta.soloPara) : otros;
  const rival = candidatos.find(j => j.id === rivalId && !impedimento(j)) ?? (candidatos.length === 1 && !impedimento(candidatos[0]) ? candidatos[0] : null);
  const bloqueo = candidatos.length === 1 ? impedimento(candidatos[0]) : null;
  const hacer = porHacer(estado);
  const faltan = hacer.responder.length + hacer.cumplir.length + hacer.confirmar.length;

  // Lo que se contesta en minutos se juega con el celular en la mano: ahí no se pregunta.
  const varios = sala.duracion !== 'noche' && sala.duracion !== 'turbo';
  const preguntar = useCallback(() => { if (varios && convienePreguntar()) setPregunta(true); }, [varios]);
  const cerrarPregunta = useCallback(() => { yaPregunte(); setPregunta(false); }, []);

  const lanzar = async () => {
    if (!carta || verde || !rival || vuela) return;
    setVuela(carta.carta);
    suena('lanza');
    // La carta se agacha un instante y sale disparada: el papel vuela cuando arranca.
    const c = document.querySelector('.carta-grande');
    chorro(c, { cuantos: 22, colores: coloresDe(c?.querySelector('.carta')), formas: ['papel', 'papel', 'naipe'], fuerza: [140, 420], hacia: 90, abre: 110, g: 420, espera: 0.14, ancho: true });
    try {
      await Promise.all([accion('lanzar', { p_sala: sala.id, p_mano: carta.id, p_para: rival.id, p_nota: nota }), pausa(480)]);
      setNota('');
      avisar({ texto: T.lanzada(CARTAS[carta.carta].nombre, rival.nombre), carta: carta.carta });
      preguntar();
    } catch (e) { avisar({ texto: mensajeError(codigoDe(e)), malo: true }); }
    finally { setVuela(null); }
  };

  const cerrarRecibe = useCallback((g: Jugada, aviso?: string) => {
    vistas.current.add(g.id);
    setRecibe(null);
    if (aviso) avisar({ texto: aviso }); else preguntar();
  }, [avisar, preguntar]);

  const mitad = (mano.length - 1) / 2;
  const escudo = yo.escudoHasta && new Date(yo.escudoHasta).getTime() > ahora() ? tiempoRestante(yo.escudoHasta, ahora()) : '';

  return (
    <main className="pantalla mesa">
      <Arriba estado={estado} conexion={conexion} alSalir={alSalir} sub={loQueQueda(sala, ahora())} escudo={escudo} />
      <Pestanas va={pestana} ir={setPestana} de={[{ id: 'mano', t: T.miMano, icono: 'cartas' }, { id: 'pendientes', t: T.pendientes, icono: 'reloj', n: faltan }, { id: 'marcador', t: T.marcador, icono: 'copa' }]} />

      {pestana === 'mano' && !guia && (
        <section className="mi-mano" aria-label={T.miMano}>
          <div className="centro-carta">
            {(vuela ?? carta) && <i className={`rayos f-${CARTAS[vuela ?? carta!.carta].familia}`} aria-hidden="true" />}
            {vuela ? <div className="carta-grande vuela"><Carta num={vuela} /></div>
              : carta ? <div className="carta-grande baila" {...inclinable}><div key={carta.id} className="cambia"><Carta num={carta.carta} /></div></div>
              : <div className="vacio"><h2>{T.sinCartas}</h2><p>{yo.proximaCarta ? T.proxima(tiempoRestante(yo.proximaCarta, ahora())) : T.robasAlCumplir}</p></div>}
          </div>
          {carta && <>
            {!verde && candidatos.length > 1 && (
              <div className="rivales" role="group" aria-label={T.escogeA}>
                {candidatos.map(j => {
                  const no = impedimento(j);
                  return (
                    <button key={j.id} type="button" className="opcion" aria-pressed={rival?.id === j.id} disabled={!!no} onClick={() => setRivalId(j.id)}>
                      {j.nombre}{no && <small>{no === 'escudo' ? T.conEscudo : T.yaTiene2}</small>}
                    </button>
                  );
                })}
              </div>
            )}
            {!verde && <input className="campo nota" value={nota} onChange={e => setNota(e.target.value)} maxLength={120} placeholder={T.detalle} aria-label={T.detalle} enterKeyHint="done" onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />}
            <button type="button" className={`boton ${verde ? 'verde' : 'amarillo'}`} disabled={verde || !rival || !!vuela} onClick={lanzar}>
              {verde ? T.guardala : rival ? T.lanzarA(rival.nombre) : bloqueo ? `${candidatos[0].nombre}: ${bloqueo === 'escudo' ? T.conEscudo : T.yaTiene2}` : T.escogeA}
            </button>
          </>}
          <div className="abanico" style={{ '--n': Math.max(mano.length - 1, 1) } as CSSProperties}>
            {mano.map((m, i) => {
              const sel = m.id === carta?.id, lejos = mitad ? Math.abs(i - mitad) / mitad : 0;
              return (
                <button
                  key={m.id} type="button" data-suena="escoge" aria-label={CARTAS[m.carta].nombre} aria-pressed={sel} onClick={() => setElegida(m.id)}
                  style={{ '--i': i - mitad, transform: `translateY(${lejos * 13 - (sel ? 26 : 0)}px) rotate(${(i - mitad) * Math.min(5, 32 / mano.length)}deg)` } as CSSProperties}
                >
                  <div className={repartidas.current.has(m.id) ? undefined : 'reparte'} style={{ animationDelay: `${Math.min(i, 9) * 0.09}s` }} onAnimationEnd={() => repartidas.current.add(m.id)}><Carta num={m.carta} mini /></div>
                </button>
              );
            })}
          </div>
        </section>
      )}
      {pestana === 'pendientes' && <Pendientes estado={estado} conexion={conexion} ver={setRecibe} fallo={m => avisar({ texto: m, malo: true })} />}
      {pestana === 'marcador' && <Marcador estado={estado} conexion={conexion} />}

      {guia && <Guia sala={sala} rival={otros[0]?.nombre ?? ''} alTerminar={() => setGuia(false)} />}
      {recibe && !guia && <Recibe key={recibe.id} jugada={recibe} estado={estado} conexion={conexion} alCerrar={cerrarRecibe} />}
      {pregunta && !guia && !recibe && <PreguntaAvisos rival={otros.length === 1 ? otros[0].nombre : null} alCerrar={cerrarPregunta} />}
      {avisos}
    </main>
  );
}
