import { useEffect, useRef, useState } from 'react';
import { puedeMandar } from '../presumir';
import { P } from '../textosApp';
import { Hoja } from './Hoja';
import { Icono } from './Icono';

/** Enseña la imagen antes de mandarla. Donde no se pueda compartir, se guarda. */
export function Presume({ haz, texto, alCerrar }: { haz: () => Promise<Blob>; texto: string; alCerrar: () => void }) {
  const [f, setF] = useState<File | null>(null), [url, setUrl] = useState(''), [aviso, setAviso] = useState(''), al = useRef(haz), manda = !!f && puedeMandar(f);
  useEffect(() => {
    let vivo = true, u = '';
    al.current().then(b => { if (!vivo) return; u = URL.createObjectURL(b); setF(new File([b], 'chiripa.png', { type: 'image/png' })); setUrl(u); }).catch(() => { if (vivo) setAviso(P.fallo); });
    return () => { vivo = false; if (u) setTimeout(() => URL.revokeObjectURL(u), 2000); };
  }, []);
  const guarda = () => { const a = document.createElement('a'); a.href = url; a.download = 'chiripa.png'; a.click(); setAviso(P.guardada); };
  const comparte = async () => { try { await navigator.share({ files: [f!], text: texto }); } catch (e) { if (!(e instanceof DOMException && e.name === 'AbortError')) guarda(); } };
  return <Hoja titulo={P.titulo} alCerrar={alCerrar}><div className="presume">
    {url ? <img src={url} alt={texto} /> : <span role="status">{aviso || P.haciendo}</span>}
    <button type="button" className="boton amarillo con-icono" disabled={!f} onClick={() => (manda ? void comparte() : guarda())}><Icono de={manda ? 'compartir' : 'bajar'} />{manda ? P.manda : P.guarda}</button>
    {manda && <button type="button" className="enlace" onClick={guarda}>{P.guarda}</button>}
    {url && aviso && <p role="status">{aviso}</p>}
  </div></Hoja>;
}
