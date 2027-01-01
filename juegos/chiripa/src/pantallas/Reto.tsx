import { useEffect, useState } from 'react';
import { CASA, NOMBRE } from '../casa';
import { compartir } from '../compartir';
import { useCuenta } from '../cuenta';
import { cambiaGustos, gustos } from '../gustos';
import { EntrarGoogle } from '../piezas/Google';
import { Icono } from '../piezas/Icono';
import { Atras } from '../piezas/Renglon';
import { IconoJuego } from '../piezas/IconoJuego';
import { Presume } from '../piezas/Presume';
import { presumeReto } from '../presumir';
import { NIVELES, claveDia, misRetos, paraMandar, partidaReto, rachaRetos, retosDe, semana, van, type Reto } from '../reto';
import { hayTabla, salirDeTabla, tablaDeHoy, type Falla, type Tabla } from '../tabla';
import { grupoDe, juegoDe, reloj } from '../textos';
import { P, R, T } from '../textosApp';

/** El Reto del día: los tres de hoy, la semana y la tabla de mejores. */
export function PantallaReto({ alVolver, juega }: { alVolver: () => void; juega: (dia: string, r: Reto) => void }) {
  const [dia] = useState(claveDia), { vez } = useCuenta(), todos = misRetos(), hoy = todos[dia] ?? [], lleva = van(hoy), racha = rachaRetos(todos, dia), [aviso, setAviso] = useState(''), [presume, setPresume] = useState(false);
  const manda = async () => { const r = await compartir(paraMandar(dia, hoy, NOMBRE), `${location.origin}${CASA}?reto`); setAviso(r === 'copiado' ? R.copiado : r === 'fallo' ? R.noSePudo : ''); };
  return (
    <main className="pantalla clara perfil reto">
      <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{R.titulo}</h1></header>
      <p className="reto-que">{R.que}</p>
      <section className="racha" aria-label={R.racha(racha)}><p><Icono de="llama" tam={30} /><b>{racha}</b><span>{racha === 1 ? R.dia : R.dias}</span></p><ol aria-hidden="true">{semana(todos, dia).map(x => <li key={x.d} data-n={x.hechos || undefined} data-hoy={x.hoy || undefined}>{x.letra}</li>)}</ol></section>
      <div className="reto-tres">{retosDe(dia).map(r => { const v = hoy[r.n] ?? 0, ya = v > 0, g = ya ? null : partidaReto(dia, r.n); return (
        <button key={r.n} type="button" className={`reto-juego g-${grupoDe(r.id)}`} data-ya={ya || undefined} disabled={ya} onClick={() => juega(dia, r)}>
          <IconoJuego de={r.id} /><span><small>{NIVELES[r.n]}</small><b>{juegoDe(r.id)!.t}</b></span>
          <strong>{ya ? <><Icono de="listo" />{reloj(v)}</> : g ? R.sigue : v < 0 ? R.otra : R.juega}</strong>
        </button>); })}</div>
      {lleva.hechos > 0 && <div className="reto-manda"><p>{lleva.hechos === 3 ? R.completo(reloj(lleva.seg)) : R.van(lleva.hechos)}</p><button type="button" className="boton blanco con-icono" onClick={() => void manda()}><Icono de="compartir" />{R.manda}</button><button type="button" className="boton amarillo con-icono" onClick={() => setPresume(true)}><Icono de="copa" />{P.presume}</button>{aviso && <p role="status">{aviso}</p>}</div>}
      {presume && <Presume haz={() => presumeReto(dia, hoy, racha)} texto={`Mi Reto del día en ${NOMBRE} · velcoregames.com/chiripa`} alCerrar={() => setPresume(false)} />}
      <Mejores key={vez} hechos={lleva.hechos} />
    </main>
  );
}

function Mejores({ hechos }: { hechos: number }) {
  const { quien } = useCuenta(), [t, setT] = useState<Tabla | Falla | null>(quien ? null : 'apagada'), [esta, setEsta] = useState(!!gustos().tabla);
  useEffect(() => { let vivo = true; if (!quien) void hayTabla().then(si => { if (vivo) setT(si ? null : 'apagada'); }); else void tablaDeHoy().then(x => { if (vivo) setT(x); }); return () => { vivo = false; }; }, [quien, esta]);
  if (t === 'apagada') return null;
  const pon = async (si: boolean) => { if (!si && typeof await salirDeTabla() === 'string') return setT('sin_red'); cambiaGustos({ tabla: si }); setT(null); setEsta(si); };
  return (
    <section className="mejores"><h2 className="subtitulo">{R.mejores}</h2>
      {!quien ? <div className="tu-cuenta"><p>{R.entra}</p><EntrarGoogle /></div>
        : t === null ? <p className="suave" role="status">{R.carga}</p>
          : t === 'nombre' ? <div className="tu-cuenta"><p>{R.nombre}</p><a className="boton amarillo" href={`/entrar/?volver=${encodeURIComponent(`${CASA}?reto`)}`}>{R.escoge}</a></div>
            : typeof t === 'string' ? <p className="suave" role="status">{T.sinInternet}</p>
              : <>
                {t.gente.length ? <ol className="tabla">{t.gente.map(f => <li key={f.u} data-yo={f.yo || undefined}><i>{f.l}</i><b>{f.u}</b><span aria-label={R.van(f.n)}>{[0, 1, 2].map(k => <u key={k} data-ya={k < f.n || undefined} />)}</span><strong>{reloj(f.s)}</strong></li>)}</ol> : <p className="suave">{R.nadie}</p>}
                {esta ? <p className="suave">{hechos ? '' : `${R.faltas} `}<button type="button" className="enlace" onClick={() => void pon(false)}>{R.salte}</button></p>
                  : <div className="tu-cuenta"><p>{R.participaSub}</p><button type="button" className="boton amarillo" onClick={() => void pon(true)}>{R.participa}</button></div>}
              </>}
    </section>
  );
}
