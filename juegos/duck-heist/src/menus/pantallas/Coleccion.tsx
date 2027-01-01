import { useEffect, useRef, useState } from 'react';
import { CAMBIOS, NIVELES } from '../../taller/taller';
import { CATALOG, COLLECTION_TABS, type CatalogEntry, type CollectionCategory } from '../../game/catalog';
import { collectionTab, collectionViewEntries, cycleCollectionFilter, cycleCollectionSort, known } from '../../game/collectionUI';
import { RARITY_NAMES, SKINS, SYNERGIES } from '../../game/data';
import { useMenus } from '../contexto';
import { Ficha } from '../dibujos';
import { Escenario, Foro } from '../escenario';
import { Avance, Boton, Pantalla, Pestanas } from '../piezas';
import { COLOR_RAREZA } from '../textos';
import { cuenta, frase, nombre, nombreFicha, tecla } from '../nombres';
import { playUiMove, playUiSelect } from '../../game/audio';
import { APODO, fachasDe, NOMBRE_GUARDIA } from '../../guardias/quien';
import { enTurno } from '../../jefes/pinta/retrato';

const TITULO: Record<CollectionCategory, string> = { items: 'Objetos', weapons: 'Armas', enemies: 'Guardias', bosses: 'Jefes', skins: 'Aspectos', synergies: 'Combinaciones' };
const DONDE: Record<CollectionCategory, string> = {
  items: 'Sale en salas de objetos, cofres y tiendas.', weapons: 'Sale en cofres, tiendas y salas del tesoro.', enemies: 'Anda en alguna sala del banco. Derrótalo para ficharlo.',
  bosses: 'Te espera al fondo de algún piso o en una sala de minijefe.', skins: 'Está en el armario.', synergies: 'Sale al juntar las dos cosas correctas en un mismo atraco.',
};
const VER = { all: 'todo', known: 'descubierto', unknown: 'por descubrir' }, ORDEN = { default: 'normal', name: 'A a Z', rarity: 'rareza' };
const FICHA = new Map(CATALOG.map(c => [c.id, c]));

/** Dibuja la pieza hasta que su lugar se asoma: hay 149 jefes y no hace falta pintarlos todos de golpe. */
function AlVer({ de, ancho, oculta }: { de: CatalogEntry; ancho: number; oculta: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), [visto, setVisto] = useState(false);
  useEffect(() => {
    if (visto || !ref.current) return;
    const o = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) setVisto(true); }, { rootMargin: '160px' });
    o.observe(ref.current); return () => o.disconnect();
  }, [visto]);
  // Los jefes son dibujos grandes: salen de a pocos para que la lista no se trabe.
  const jefe = de.category === 'bosses', [toca, setToca] = useState(!jefe); useEffect(() => visto && !toca ? enTurno(() => setToca(true)) : undefined, [visto, toca]);
  return <span ref={ref} style={{ width: ancho, height: ancho }}>{visto && toca && <Ficha de={de} ancho={ancho} oculta={oculta} />}</span>;
}

export default function Coleccion() {
  const { e, mando, movil, amplio, quieto } = useMenus(), [, pinta] = useState(0), repinta = () => pinta(n => n + 1);
  const lista = collectionViewEntries(e), f = lista[Math.min(e.collectionIndex, lista.length - 1)], sabes = f && known(e, f);
  // Un guardia que ya conoces se va cambiando de facha: así sale en cada piso.
  const fachas = f && sabes && f.category === 'enemies' ? fachasDe(f.id) : [], [va, setVa] = useState(0), facha = fachas[va % Math.max(1, fachas.length)];
  useEffect(() => { setVa(0); if (quieto || fachas.length < 2) return; const r = window.setInterval(() => setVa(n => n + 1), 2600); return () => clearInterval(r); }, [f?.id, fachas.length, quieto]);
  const total = CATALOG.filter(c => known(e, c)).length;
  const ver = (i: number) => { if (e.collectionIndex !== i) { e.collectionIndex = i; repinta(); } };
  const como = (c: CatalogEntry) => {
    if (c.category === 'skins') { const s = SKINS.find(k => k.id === c.id)!; return s.gana ? s.gana : s.cost ? `Cuesta ${cuenta(s.cost, 'moneda', 'monedas')} en el armario.` : 'Es el tuyo desde el principio.'; }
    if (c.category === 'synergies') { const r = SYNERGIES.find(s => s.id === c.id)!.requires; return 'Junta ' + r.map(id => { const x = FICHA.get(id); return x ? nombre(x.name) : id; }).join(' con ') + '.'; }
    if (c.mechanic.startsWith('ACTIVO')) return movil ? 'Lo usas con el botón Cuac.' : `Lo usas con ${tecla(e.bindings.active)}.`;
    if (c.mechanic.startsWith('PASIVO')) return 'Se aplica solo al recogerlo.';
    if (c.mechanic.startsWith('COMIDA')) return 'Te cura al recogerlo.';
    return '';
  };
  const texto = (c: CatalogEntry) => c.category === 'skins' ? 'Solo cambia cómo te ves.' : c.category === 'bosses' ? `“${frase(c.description)}”` : frase(c.description);
  const cambia = (hace: () => void) => { hace(); e.collectionIndex = 0; playUiSelect(); repinta(); };
  const color = f && sabes ? COLOR_RAREZA[f.rarity] : '#54356f', tab = (id: CollectionCategory) => { const l = CATALOG.filter(c => c.category === id); return `${l.filter(c => known(e, c)).length} de ${l.length}`; };
  return <Pantalla clase="coleccion" acento="#3fd6c2" riel="coleccion" titulo="Colección" nota={amplio ? `Llevas ${total} de ${CATALOG.length} cosas descubiertas` : undefined}
    lado={<span className="mn-llevas-tantas" aria-hidden="true"><b>{Math.round(total / CATALOG.length * 100)}%</b><Avance parte={total / CATALOG.length} /></span>}
    escenario={<Escenario fondo={<Foro tono="coleccion" color={color} alto={amplio ? .46 : .4} clave={f?.id}>{f && <Ficha key={f.id} de={f} ancho={amplio ? 176 : 92} oculta={!sabes} facha={facha} style={{ marginBottom: amplio ? -10 : -6 }} />}</Foro>}>
      {f && <section className="mn-letrero mn-ficha mn-desliza" data-desliza aria-live="polite">
        {sabes && f.category !== 'enemies' && f.category !== 'skins' && <span className="mn-rareza" style={{ backgroundColor: COLOR_RAREZA[f.rarity] }}>{nombre(RARITY_NAMES[f.rarity])}</span>}
        <b>{sabes ? nombreFicha(f) : 'Por descubrir'}</b>
        <p>{sabes ? texto(f) : DONDE[f.category]}</p>
        {fachas.length > 1 && <p className="mn-facha" aria-live="off"><i aria-hidden="true">{fachas.map(x => <i key={x} data-va={x === facha || undefined} />)}</i>{NOMBRE_GUARDIA[facha]}{APODO[facha][f.id] ? `: ${APODO[facha][f.id]}` : ''}</p>}
        {sabes && f.category === 'weapons' && CAMBIOS[f.id] ? amplio ? <><p className="mn-como-se-usa">Taller, nivel {NIVELES}:</p>{CAMBIOS[f.id].map(c => <p key={c.nombre} className="mn-su-cambio"><b>{c.nombre}.</b> {c.dice}</p>)}</>
          : <p className="mn-su-cambio">En el taller: <b>{CAMBIOS[f.id][0].nombre}</b> o <b>{CAMBIOS[f.id][1].nombre}</b>.</p> : sabes && como(f) && <p className="mn-como-se-usa">{como(f)}</p>}
      </section>}
    </Escenario>}>
    <Pestanas nombre="Qué ver" activa={e.collectionTab} lista={COLLECTION_TABS.map(t => ({ id: t.id, nombre: TITULO[t.id] }))}
      alCambiar={id => { collectionTab(e, COLLECTION_TABS.findIndex(t => t.id === id)); playUiMove(); repinta(); }} />
    <div className="mn-vitrina mn-desliza" data-desliza key={`${e.collectionTab}${e.collectionFilter}${e.collectionSort}`}>
      {lista.length === 0 && <p className="mn-vacio">{e.collectionFilter === 'known' ? 'Todavía no descubres nada de esto.' : 'Ya descubriste todo lo de esta repisa.'}</p>}
      {lista.map((c, i) => { const s = known(e, c); return <button key={c.id} type="button" className="mn-pieza" data-id={'pieza-' + c.id} data-principal={i === e.collectionIndex ? '' : undefined} data-falta={!s || undefined}
        style={s ? { ['--r' as string]: COLOR_RAREZA[c.rarity] } : undefined} aria-pressed={i === e.collectionIndex} aria-label={s ? nombreFicha(c) : 'Por descubrir'} onFocus={() => { if (mando.teclas) ver(i); }} onClick={() => ver(i)}>
        <AlVer de={c} ancho={amplio ? 74 : 47} oculta={!s} />
      </button>; })}
    </div>
    <div className="mn-filtros">
      <span className="mn-cuantas"><b>{tab(e.collectionTab)}</b></span>
      <Boton id="ver" aria-label={`Ver: ${VER[e.collectionFilter]}. Cambiar`} onClick={() => cambia(() => cycleCollectionFilter(e))}>Ver: {VER[e.collectionFilter]}</Boton>
      <Boton id="orden" aria-label={`Orden: ${ORDEN[e.collectionSort]}. Cambiar`} onClick={() => cambia(() => cycleCollectionSort(e))}>Orden: {ORDEN[e.collectionSort]}</Boton>
    </div>
  </Pantalla>;
}
