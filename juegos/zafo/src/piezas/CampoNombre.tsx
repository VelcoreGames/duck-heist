import { BotonCara } from './Caras';

/** Cómo te dicen, con tu cara a un lado. */
export function CampoNombre({ t, nombre, setNombre, cara, setCara }: { t: string; nombre: string; setNombre: (n: string) => void; cara: number; setCara: (n: number) => void }) {
  return (
    <div className="con-cara">
      <BotonCara va={cara} mia escoger={setCara} />
      <label className="etiqueta">{t}<input className="campo" value={nombre} onChange={e => setNombre(e.target.value)} maxLength={16} autoComplete="nickname" enterKeyHint="go" /></label>
    </div>
  );
}
