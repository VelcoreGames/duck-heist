import { guardarLargo } from '../gustos';
import { A } from '../textosAjustes';
import type { Estado, Largo, Tipo } from '../tipos';
import type { Conexion } from '../useSala';
import { Falla } from './Falla';
import { useAjuste } from './Familiar';
import { Hoja } from './Hoja';

const LARGOS: Largo[] = [-1, 0, 1], nombre = (n: Largo) => A.largos[`${n}`];

/** Corta, normal o larga. `de`: cuántas cartas, manos o turnos son con cada una. */
export const Largos = ({ va, tipo, de, poner, apagado = false, titulo = A.cuanto }: { va: Largo; tipo: Tipo; de?: readonly number[] | null; poner: (n: Largo) => void; apagado?: boolean; titulo?: string }) => (
  <fieldset className="largos">
    <legend>{titulo}</legend>
    <div className="opciones">{LARGOS.map(n => <button key={n} type="button" className="opcion" data-suena="voto" aria-pressed={va === n} disabled={apagado} onClick={() => poner(n)}>{nombre(n)}{de && <small>{A.son(tipo, de[n + 1])}</small>}</button>)}</div>
  </fieldset>
);

/** Para todos los de la sala; si ya empezaron, se ajusta el juego que va. */
export function HojaLargo({ estado, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const { error, ocupado, hacer } = useAjuste(estado, conexion), { sala } = estado;
  return (
    <Hoja titulo={A.cuanto} alCerrar={alCerrar}>
      <p>{A.cuantoSub}</p>
      {error && <Falla>{error}</Falla>}
      <Largos titulo="" va={sala.largo} tipo={sala.tipo} de={sala.cuantas} apagado={ocupado} poner={n => { if (n !== sala.largo) void hacer('largo', { p_largo: n }).then(ok => { if (ok) guardarLargo(n); }); }} />
      <button type="button" className="boton amarillo" onClick={alCerrar}>{A.listo}</button>
    </Hoja>
  );
}
/** "Corta: 8 cartas". */
export const comoVaLargo = ({ sala }: Estado) => (sala.cuantas ? `${nombre(sala.largo)}: ${A.son(sala.tipo, sala.cuantas[sala.largo + 1])}` : nombre(sala.largo));
