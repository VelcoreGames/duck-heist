import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { llegaIcono } from '../efectos';
import { codigoDe, llamar } from '../nube';
import { IconoModo } from '../piezas/Trazos';
import { ListaModos } from '../piezas/ListaModos';
import { Atras } from '../piezas/Renglon';
import { CampoNombre } from '../piezas/CampoNombre';
import { Estrella } from '../piezas/Sugerir';
import { caraGuardada, esFamiliar, guardarCara, guardarLargo, guardarNombre, largoGuardado, nombreGuardado } from '../gustos';
import { Guia } from '../pantallas';
import { G } from '../textosGente';
import { Icono } from '../piezas/Icono';
import { llevarCara } from '../miCara';
import { esDeUno } from '../celular';
import { H } from '../textosNoche';
import type { Duracion, Modo, Tipo } from '../tipos';
import { DURACIONES, T, comoVa, esCaliente, esDeGrandes, maximoDe, mensajeError, minimoDe, modoDe } from '../textos';
import { Falla } from '../piezas/Falla';
import { LlaveFamiliar } from '../piezas/Familiar';
import { Largos } from '../piezas/Largo';
import { conLargo } from '../textosAjustes';

const CORAZON = 'M50 84 C20 62 8 46 8 31 A21 21 0 0 1 50 24 A21 21 0 0 1 92 31 C92 46 80 62 50 84 Z';

/** Dos pasos: primero a qué se juega (`tipo` null) y luego con quién y cómo te dicen. */
export function Crear({ tipo, escoger, alCrear, alVolver, unCelular }: { /** Estos también se juegan con un solo celular. */ unCelular: (t: Tipo) => void; tipo: Tipo | null; escoger: (t: Tipo) => void; alCrear: (id: string, codigo: string) => void; alVolver: () => void }) {
  const [conQuien, setConQuien] = useState<Modo>('pareja');
  const [dura, setDura] = useState<Duracion | null>(null);
  const [largo, setLargo] = useState(largoGuardado);
  const [nombre, setNombre] = useState(nombreGuardado);
  const [cara, setCara] = useState(caraGuardada);
  const [titulo, setTitulo] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false), [guia, setGuia] = useState(false), [familiar, setFamiliar] = useState(esFamiliar);
  const soloAmigos = !!tipo && minimoDe(tipo) > 2;
  const caliente = !!tipo && esCaliente(tipo), soloPareja = caliente || (!!tipo && maximoDe(tipo) === 2);
  // En modo familiar no se pregunta: las salas de pareja no van con niños ni abuelos.
  const enFamilia = familiar && !!tipo && !esDeGrandes(tipo) && !soloPareja;
  const modo = soloPareja ? 'pareja' : soloAmigos || enFamilia ? 'amigos' : conQuien;
  const duracion = dura ?? (tipo === 'caliente' ? 'noche' : 'semana');
  const conDuracion = tipo === 'clasico' || tipo === 'caliente';

  if (!tipo) return (
    <main className="pantalla">
      <div className="columna crece cascada">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{T.aQueJuegan}</h1></header>
        <LlaveFamiliar va={familiar} cambiar={setFamiliar} />
        <ListaModos familiar={familiar} escoger={m => { setError(''); escoger(m); }} />
      </div>
    </main>
  );

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    if (ocupado) return;
    if (Array.from(nombre.trim()).length < 2) return setError(mensajeError('nombre_invalido'));
    setOcupado(true); setError('');
    try {
      const r = await llamar<{ sala: string; codigo: string }>('crear_sala', { p_nombre: nombre, p_modo: modo, p_duracion: duracion, p_tipo: tipo });
      guardarNombre(nombre); guardarCara(cara);
      await llevarCara(r.sala, cara);
      if (enFamilia) await llamar('familiar', { p_sala: r.sala, p_si: true });
      guardarLargo(largo);
      if (largo && conLargo(tipo)) await llamar('largo', { p_sala: r.sala, p_largo: largo }).catch(() => {}); // igual se puede escoger ahí mismo
      // Si el nombre de la sala no se guarda, igual se entra: ahí mismo se puede poner.
      if (titulo.trim()) await llamar('nombrar', { p_sala: r.sala, p_titulo: titulo }).catch(() => {});
      alCrear(r.sala, r.codigo);
    } catch (x) { setError(mensajeError(codigoDe(x))); setOcupado(false); }
  };

  return (
    <main key={tipo} className="pantalla">
      <form className="columna crece cascada" onSubmit={crear} noValidate>
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><ModoEscogido tipo={tipo} />{!caliente && <Estrella tipo={tipo} />}</header>
        <p className="suave">{caliente ? T.paraDos : tipo === 'clasico' ? T.clasicoSub : comoVa({ tipo, duracion, meta: 20 })}</p>
        <button type="button" className="chico con-icono al-lado" onClick={() => setGuia(true)}><Icono de="libro" tam={18} />{G.verComo}</button>
        {!soloPareja && !soloAmigos && !enFamilia && <fieldset>
          <legend>{T.conQuien}</legend>
          <div className="opciones">
            <button type="button" className="modo pareja" aria-pressed={modo === 'pareja'} onClick={() => setConQuien('pareja')}>
              <span><b>{T.pareja}</b>{T.parejaSub}</span>
              <svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#fff" d={CORAZON} /><path fill="#6b0a20" d="M32 34 a5 5 0 1 0 .1 0 Z M68 34 a5 5 0 1 0 .1 0 Z M34 52 h32 a16 14 0 0 1 -32 0 Z" /></svg>
            </button>
            <button type="button" className="modo amigos" aria-pressed={modo === 'amigos'} onClick={() => setConQuien('amigos')}>
              <span><b>{T.amigos}</b>{T.amigosSub}</span>
              <svg viewBox="0 0 100 100" aria-hidden="true"><path fill="#c94a00" d="M22 34 a16 16 0 1 0 .1 0 Z M78 34 a16 16 0 1 0 .1 0 Z M0 92 a22 24 0 0 1 44 0 Z M56 92 a22 24 0 0 1 44 0 Z" /><path fill="#fff0e4" d="M50 16 a19 19 0 1 0 .1 0 Z M22 94 a28 34 0 0 1 56 0 Z" /></svg>
            </button>
          </div>
        </fieldset>}
        {conDuracion && <fieldset>
          <legend>{T.cuantoDura}</legend>
          <div className="opciones">
            {DURACIONES.map(d => <button key={d.id} type="button" className="opcion" aria-pressed={duracion === d.id} onClick={() => setDura(d.id)}>{d.t}</button>)}
          </div>
        </fieldset>}
        {conLargo(tipo) && <Largos va={largo} tipo={tipo} poner={setLargo} />}
        {enFamilia && <LlaveFamiliar va cambiar={setFamiliar} />}
        <CampoNombre t={T.comoTeDicen} nombre={nombre} setNombre={setNombre} cara={cara} setCara={setCara} />
        <label className="etiqueta">{T.nombreSalaOpcional}
          <input className="campo" value={titulo} onChange={e => setTitulo(e.target.value)} maxLength={24} placeholder={T.nombreSalaEj} autoComplete="off" enterKeyHint="go" />
        </label>
        <div className="pie en-columna">{error && <Falla>{error}</Falla>}<button type="submit" className="boton amarillo" disabled={ocupado}>{ocupado ? T.creando : T.crear}</button>{esDeUno(tipo) && <button type="button" className="enlace" onClick={() => unCelular(tipo)}>{H.unoSolo}</button>}</div>
      </form>
      {guia && <Guia repaso tipo={tipo} alTerminar={() => setGuia(false)} />}
    </main>
  );
}

/** El modo que escogieron. Su dibujo llega volando desde el cuadro donde lo tocaron. */
function ModoEscogido({ tipo }: { tipo: Tipo }) {
  const { t, color } = modoDe(tipo), ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => llegaIcono(ref.current?.querySelector('svg')), []);
  return <div ref={ref} className={`modo-escogido f-${color}`}><h1>{t}</h1><IconoModo tipo={tipo} /></div>;
}
