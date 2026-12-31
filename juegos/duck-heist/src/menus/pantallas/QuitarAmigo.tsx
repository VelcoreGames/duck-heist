import { useMenus } from '../contexto';
import { Ventana } from '../piezas';

export default function QuitarAmigo({ u }: { u: string }) {
  const { a } = useMenus();
  return <Ventana titulo={`¿Quitar a ${u}?`} cancelar="Dejarlo" aceptar="Quitar" alCancelar={() => a.volver()} alAceptar={() => void a.quitarAmigo(u)}>
    <p>Se quita de tu lista y tú de la suya. No le avisamos.</p><p>Si cambias de idea, le mandas otra solicitud.</p></Ventana>;
}
