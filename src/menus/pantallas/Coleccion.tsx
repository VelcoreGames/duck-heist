import { useEffect, useRef, useState } from 'react';
import { CATALOG, COLLECTION_TABS, type CatalogEntry, type CollectionCategory } from '../../game/catalog';
import { collectionTab, collectionViewEntries, cycleCollectionFilter, cycleCollectionSort, known } from '../../game/collectionUI';
import { RARITY_NAMES, SKINS, SYNERGIES } from '../../game/data';
import { useMenus } from '../contexto';
import { Ficha } from '../dibujos';
import { Boton, Cabeza, Pestanas } from '../piezas';
import { cuenta, frase, nombre, nombreFicha, tecla } from '../nombres';
import { playUiMove, playUiSelect } from '../../game/audio';

const TITULO: Record<CollectionCategory, string> = { items: 'Objetos', weapons: 'Armas', enemies: 'Guardias', bosses: 'Jefes', skins: 'Aspectos', synergies: 'Combinaciones' };
const DONDE: Record<CollectionCategory, string> = {
  items: 'Sale en salas de objetos, cofres y tiendas.', weapons: 'Sale en cofres, tiendas y salas del tesoro.', enemies: 'Anda en alguna sala del banco. Derrótalo para ficharlo.',
  bosses: 'Te espera al fondo de algún piso o en una sala de minijefe.', skins: 'Está en el armario.', synergies: 'Sale al juntar las dos cosas correctas en un mismo atraco.',
};
const VER = { all: 'todo', known: 'descubierto', unknown: 'por descubrir' }, ORDEN = { default: 'normal', name: 'A a Z', rarity: 'rareza' };
const FICHA = new Map(CATALOG.map(c => [c.id, c]));
const COLOR_RAREZA = ['#6d6257', '#2f7a3b', '#2576ae', '#8a43c4', '#a35a00'];

/** Dibuja la pieza hasta que su lugar se asoma: hay 145 jefes y no hace falta pintarlos todos de golpe. */
function AlVer({ de, ancho }: { de: CatalogEntry; ancho: number }) {
  const ref = useRef<HTMLSpanElement>(null), [visto, setVisto] = useState(false);
  useEffect(() => {
    if (visto || !ref.current) return;
    const o = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) setVisto(true); }, { rootMargin: '160px' });
    o.observe(ref.current); return () => o.disconnect();
  }, [visto]);
  return <span ref={ref} style={{ width: ancho, height: ancho }}>{visto && <Ficha de={de} ancho={ancho} />}</span>;
}

export default function Coleccion() {
  const { e, mando, movil, amplio } = useMenus(), [, pinta] = useState(0), repinta = () => pinta(n => n + 1);
  const lista = collectionViewEntries(e), f = lista[Math.min(e.collectionIndex, lista.length - 1)], sabes = f && known(e, f);
  const total = CATALOG.filter(c => known(e, c)).length;
  const ver = (i: number) => { if (e.collectionIndex !== i) { e.collectionIndex = i; repinta(); } };
  const como = (c: CatalogEntry) => {
    if (c.category === 'skins') { const s = SKINS.find(k => k.id === c.id)!; return s.cost ? `Cuesta ${cuenta(s.cost, 'moneda', 'monedas')} en el armario.` : 'Es el tuyo desde el principio.'; }
    if (c.category === 'synergies') { const r = SYNERGIES.find(s => s.id === c.id)!.requires; return 'Junta ' + r.map(id => { const x = FICHA.get(id); return x ? nombre(x.name) : id; }).join(' con ') + '.'; }
    if (c.category === 'weapons') return 'Llevas dos armas a la vez.';
    if (c.mechanic.startsWith('ACTIVO')) return movil ? 'Lo usas con el botón Cuac.' : `Lo usas con ${tecla(e.bindings.active)}.`;
    if (c.mechanic.startsWith('PASIVO')) return 'Se aplica solo al recogerlo.';
    if (c.mechanic.startsWith('COMIDA')) return 'Te cura al recogerlo.';
    return '';
  };
  const texto = (c: CatalogEntry) => c.category === 'skins' ? 'Solo cambia cómo te ves.' : c.category === 'bosses' ? `“${frase(c.description)}”` : frase(c.description);
  const filtros = <div className="mn-filtros">
    <Boton id="ver" aria-label={`Ver: ${VER[e.collectionFilter]}. Cambiar`} onClick={() => { cycleCollectionFilter(e); playUiSelect(); repinta(); }}>Ver: {VER[e.collectionFilter]}</Boton>
    <Boton id="orden" aria-label={`Orden: ${ORDEN[e.collectionSort]}. Cambiar`} onClick={() => { cycleCollectionSort(e); playUiSelect(); repinta(); }}>Orden: {ORDEN[e.collectionSort]}</Boton>
  </div>;
  return <div className="mn-capa mn-coleccion" data-capa tabIndex={-1}><div className="mn-marco">
    <Cabeza titulo="Colección" nota={amplio ? `Llevas ${total} de ${CATALOG.length} cosas descubiertas.` : `${total} de ${CATALOG.length}`} medio={amplio ? undefined : <><span className="mn-hueco" />{filtros}</>} />
    <Pestanas nombre="Qué ver" activa={e.collectionTab} lista={COLLECTION_TABS.map(t => ({ id: t.id, nombre: TITULO[t.id] }))}
      alCambiar={id => { collectionTab(e, COLLECTION_TABS.findIndex(t => t.id === id)); playUiMove(); repinta(); }} />
    <div className="mn-vitrina-y-ficha">
      <div className="mn-vitrina mn-desliza" data-desliza key={`${e.collectionTab}${e.collectionFilter}${e.collectionSort}`}>
        {lista.length === 0 && <p className="mn-vacio">{e.collectionFilter === 'known' ? 'Todavía no descubres nada de esto.' : 'Ya descubriste todo lo de esta repisa.'}</p>}
        {lista.map((c, i) => { const s = known(e, c); return <button key={c.id} type="button" className="mn-pieza" data-id={'pieza-' + c.id} data-principal={i === e.collectionIndex ? '' : undefined}
          aria-pressed={i === e.collectionIndex} aria-label={s ? nombreFicha(c) : 'Por descubrir'} onFocus={() => { if (mando.teclas) ver(i); }} onClick={() => ver(i)}>
          {s ? <AlVer de={c} ancho={amplio ? 78 : 62} /> : <span className="mn-duda">?</span>}
        </button>; })}
      </div>
      <aside>
        <section className="mn-papel mn-ficha mn-desliza" data-desliza aria-live="polite">
          {f && <>
            <div className="mn-ficha-foto">{sabes ? <Ficha de={f} ancho={amplio ? 132 : 78} /> : <span className="mn-duda">?</span>}</div>
            <h2>{sabes ? nombreFicha(f) : 'Por descubrir'}</h2>
            {sabes && f.category !== 'enemies' && f.category !== 'skins' && <b className="mn-rareza" style={{ background: COLOR_RAREZA[f.rarity] }}>{nombre(RARITY_NAMES[f.rarity])}</b>}
            <p>{sabes ? texto(f) : DONDE[f.category]}</p>
            {sabes && como(f) && <p className="mn-como">{como(f)}</p>}
          </>}
        </section>
        {amplio && filtros}
      </aside>
    </div>
  </div></div>;
}
