// El aviso de la guarida: los logros que se cobraron al llegar, con lo que dieron.
import { useMenus } from '../menus/contexto';
import { Pollito } from '../menus/dibujos';
import { Signo } from '../menus/iconos';
import { cuenta, nombre } from '../menus/nombres';
import { Boton } from '../menus/piezas';
import { getSkin } from '../game/data';
import { enLista } from '../sebusca/sebusca';
import { logroDe } from './logros';

/** Se queda hasta que lo veas o lo cierres. Si alguien te está invitando, espera su turno. */
export function AvisoLogros() {
  const { e, a, amplio } = useMenus(), q = e.logrosNuevos; if (!q?.avisa) return null;
  const l = q.ids.flatMap(id => logroDe(id) ?? []), ropa = l.filter(x => x.ropa), monedas = l.reduce((t, x) => t + (x.monedas ?? 0), 0);
  const da = [monedas > 0 && cuenta(monedas, 'moneda', 'monedas'), ropa.length > 0 && (ropa.length === 1 ? `el ${nombre(getSkin(ropa[0].ropa!).name, true)}` : cuenta(ropa.length, 'aspecto', 'aspectos'))].filter((x): x is string => !!x);
  return <section className="am-tarjeta es-logros" role="status">{ropa[0] ? <Pollito aspecto={ropa[0].ropa!} ancho={amplio ? 92 : 56} vida /> : <span><Signo de="carrera" ancho={amplio ? 64 : 40} color="#ffc23a" /></span>}
    <p><b>{l.length === 1 ? l[0].nombre : `${l.length} logros`}</b> {l.length === 1 ? 'Logro cumplido' : 'Ya cumplidos'}: {enLista(da)}.</p>
    <div><Boton id="logros-ver" tipo="oro" onClick={() => a.avisoLogros(true)}>Ver</Boton><Boton id="logros-listo" onClick={() => a.avisoLogros(false)}>Listo</Boton></div></section>;
}
