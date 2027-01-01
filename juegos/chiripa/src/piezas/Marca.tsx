import { AMARILLO, MARCA } from '../dibujos/marca';

export const Marca = () => <svg className="marca" viewBox="-12 -12 124 124" aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<rect x="-12" y="-12" width="124" height="124" rx="26" fill="${AMARILLO}"/>${MARCA}` }} />;
/** El nombre, con los signos de sorpresa en lugar de las íes. Quien lo escucha oye el nombre tal cual. */
export const Nombre = ({ de }: { de: string }) => <h1 className="nombre-marca" aria-label={de}><span aria-hidden="true">{[...de].map((c, n) => c === 'i' ? <b key={n}>{de.indexOf('i') === n ? '¡' : '!'}</b> : c)}</span></h1>;
