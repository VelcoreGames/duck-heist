import type { Estado, Papel, Ronda } from './tipos';
import type { Fila, Resultado } from './rondas';
import { lista } from './textos.ts';
import { F } from './textosFamilia.ts';
import { N, PAPEL } from './textosNuevos.ts';

/** Los juegos por rondas de la 1.7. Su pantalla está en pantallas/RondasNuevas.tsx. */
export const NUEVOS = ['basta', 'paranoia', 'telepatia', 'piensen', 'dibujado', 'tres', 'lobo', 'fondo', 'ardientes', 'antojos'] as const;
export type Nuevo = typeof NUEVOS[number];
export const esNuevo = (j: string): j is Nuevo => (NUEVOS as readonly string[]).includes(j);

/** Quitar acentos y mayúsculas, para saber si una palabra va con la letra. */
export const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim();
export const vaConLetra = (t: string, letra: string) => sinAcentos(t).startsWith(sinAcentos(letra));

/** Un trazo es una lista de puntos en un cuadro de 300 × 300: "x,y,x,y;x,y,x,y". */
export const LADO = 300, TOPE_DIBUJO = 15900;
export const aTexto = (trazos: number[][]) => trazos.filter(t => t.length > 1).map(t => (t.length < 4 ? [...t, ...t] : t).join(',')).join(';');
export const aTrazos = (v: string | null) => (v ?? '').split(';').map(t => t.split(',').map(Number)).filter(t => t.length >= 4 && t.every(Number.isFinite));
/** Un trazo suave: pasa por la mitad entre punto y punto. */
export function curva(t: number[]): string {
  let d = `M${t[0]} ${t[1]}`;
  if (t.length < 6) return `${d}L${t[2] ?? t[0]} ${(t[3] ?? t[1]) + 0.01}`;
  for (let i = 2; i < t.length - 2; i += 2) d += `Q${t[i]} ${t[i + 1]} ${(t[i] + t[i + 2]) / 2} ${(t[i + 1] + t[i + 3]) / 2}`;
  return `${d}L${t[t.length - 2]} ${t[t.length - 1]}`;
}

/** Cómo salió cada quien, cuando se revela. */
export function resultadoNuevo({ jugadores, yo }: Pick<Estado, 'jugadores' | 'yo'>, r: Ronda): Resultado {
  const tu = (id: string) => (id === yo.id ? 'tú' : jugadores.find(j => j.id === id)?.nombre ?? ''), Tu = (id: string) => (id === yo.id ? 'Tú' : tu(id));
  const cara = (id: string) => jugadores.find(j => j.id === id), m = r.mas ?? {}, quien = r.quien ?? '';
  const nombres = (ids: string[]) => lista([...ids].sort((a, b) => Number(b === yo.id) - Number(a === yo.id)).map((id, i) => (i ? tu(id) : Tu(id))));
  const de = (id: string, detalle: string, n: number, marca: boolean): Fila => ({ id, cara: cara(id), titulo: Tu(id), detalle, n, marca });
  switch (r.juego) {
    case 'basta': {
      const hojas = (m.hojas ?? []).map(h => ({ ...h, suma: h.palabras.reduce((s, p) => s + p.vale, 0) })).sort((a, b) => b.suma - a.suma), max = hojas[0]?.suma ?? 0;
      const ganan = hojas.filter(h => max > 0 && h.suma === max), eq = r.equipos?.hojas;
      if (r.equipos && eq) {
        const gana = eq[0] === eq[1] ? -1 : eq[0] > eq[1] ? 0 : 1, suyo = (id: string) => (r.equipos!.de[0].includes(id) ? 0 : 1);
        return {
          titulo: !eq[0] && !eq[1] ? N.sinHojas : gana < 0 ? F.hojasIguales : F.hojaDe(gana), sub: eq[0] || eq[1] ? F.hojas(eq[0], eq[1]) : '',
          filas: hojas.map(h => de(h.jugador, h.palabras.filter(p => p.vale).map(p => p.t).join(', ') || N.nada, h.suma, suyo(h.jugador) === gana)),
        };
      }
      return {
        titulo: !max ? N.sinHojas : ganan.length > 1 ? N.hojasIguales : N.laMejorHoja(tu(ganan[0].jugador)), sub: '',
        filas: hojas.map(h => de(h.jugador, h.palabras.filter(p => p.vale).map(p => p.t).join(', ') || N.nada, h.suma, max > 0 && h.suma === max)),
      };
    }
    case 'paranoia': {
      const id = m.nombro ?? '';
      return { titulo: m.salio ? N.seSupo : N.secreto, sub: m.salio ? N.seSupoSub(tu(id)) : N.secretoSub(tu(quien)), filas: [] };
    }
    case 'telepatia': case 'piensen': {
      const grupos = m.grupos ?? [], ganan = (g: { de: string[] }) => g.de.some(id => (r.puntos[id] ?? 0) > 0);
      const filas = grupos.map((g, i) => ({ id: String(i), titulo: g.t, detalle: nombres(g.de), n: g.de.length, marca: ganan(g) }));
      if (r.juego === 'telepatia') return { titulo: m.iguales ? N.losDosIgual : N.distinto, sub: '', filas };
      const max = grupos[0]?.de.length ?? 0, raro = Object.keys(r.puntos).find(id => r.puntos[id] < 0), gano = grupos.find(ganan);
      return { titulo: grupos.length === 1 && max > 1 ? N.todosIgual : max < 2 ? N.nadieIgual : gano ? N.ganaron(gano.t) : N.empate, sub: raro ? N.oveja(tu(raro)) : '', filas };
    }
    case 'tres': {
      const votos = (v: string) => r.respuestas.filter(a => a.fase === 'votar' && a.valor === v).map(a => a.jugador), si = votos('si'), no = votos('no'), logro = (r.puntos[quien] ?? 0) > 0;
      return {
        titulo: (logro ? N.logro : N.noLogro)(tu(quien)), sub: '',
        filas: [{ id: 'si', titulo: N.dijeronSi, detalle: nombres(si), n: si.length, marca: logro }, { id: 'no', titulo: N.dijeronNo, detalle: nombres(no), n: no.length, marca: !logro }].filter(f => f.n),
      };
    }
    case 'antojos': return { titulo: m.coinciden ? N.coinciden : N.noCoinciden, sub: m.coinciden === 2 ? N.siSub : m.coinciden ? N.talvezSub : N.noCoincidenSub, filas: [] };
    case 'dibujado': {
      const n = (id: string) => r.puntos[id] ?? 0, max = Math.max(0, ...r.van.map(n)), ganan = r.van.filter(id => max > 0 && n(id) === max);
      return {
        titulo: !max ? N.sinEstrellas : ganan.length > 1 ? N.empatEstrellas : N.masEstrellas(tu(ganan[0])), sub: '',
        filas: [...r.van].filter(id => cara(id)).sort((a, b) => n(b) - n(a)).map(id => de(id, N.estrellas(n(id)), 0, max > 0 && n(id) === max)),
      };
    }
    case 'lobo': {
      const papeles = m.papeles ?? {}, lobos = m.gana === 'lobo', es = (id: string) => papeles[id] as Papel | undefined, sigue = new Set(m.vivos ?? []);
      return {
        titulo: lobos ? N.ganaLobos : N.ganaPueblo, sub: lobos ? N.ganaLobosSub : N.ganaPuebloSub,
        filas: r.van.filter(id => cara(id) && es(id)).sort((a, b) => Number(es(b) === 'lobo') - Number(es(a) === 'lobo')).map(id => de(id, `${PAPEL[es(id)!]}${sigue.has(id) ? '' : `, ${N.salio}`}`, 0, (es(id) === 'lobo') === lobos)),
      };
    }
    default: return { titulo: '', sub: '', filas: [] };
  }
}
