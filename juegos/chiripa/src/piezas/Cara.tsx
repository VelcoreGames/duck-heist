import { CARAS } from '../dibujos/caras';
import { gustos } from '../gustos';

export const DibujoCara = ({ de }: { de: string }) => <svg className="cara-t" viewBox="0 0 100 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: CARAS[de].d }} />;
/** La cara que escogió, o la inicial de su nombre. */
export const Cara = ({ nombre }: { nombre: string }) => { const c = gustos().cara; return <i aria-hidden="true">{c && CARAS[c] ? <DibujoCara de={c} /> : nombre.slice(0, 1).toUpperCase()}</i>; };
