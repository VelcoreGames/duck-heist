import type { Estado, Jugador, Ronda, Tarjeta } from './tipos';
import { R, lista } from './textos.ts';

export const HUECO = '____';
/** La frase con su respuesta puesta en el hueco, en tres partes: antes, respuesta y después. */
export function completar(frase: string, respuesta: string | null): [string, string | null, string] {
  const [antes, despues = ''] = frase.split(HUECO);
  return [antes, respuesta, despues];
}

export interface Fila { id: string; cara?: Jugador; titulo: string; detalle: string; n: number; marca: boolean; }
export interface Resultado { titulo: string; sub: string; filas: Fila[]; }

/** Lo que se ve cuando se revela una carta: quién contestó qué, con lo ganador marcado. */
export function resultado({ jugadores, yo }: Pick<Estado, 'jugadores' | 'yo'>, r: Ronda, tarjeta: (num: number) => Tarjeta): Resultado {
  const nombre = (id: string) => (id === yo.id ? 'tú' : jugadores.find(j => j.id === id)?.nombre ?? '');
  // "Tú" siempre va primero, para encontrarme rápido.
  const nombres = (ids: string[]) => { const l = [...ids].sort((a, b) => Number(b === yo.id) - Number(a === yo.id)).map(nombre); return l.map((n, i) => (i === 0 && n === 'tú' ? 'Tú' : n)); };
  const de = (fase: string) => r.respuestas.filter(a => a.fase === fase);
  const quienes = (fase: string, valor: string) => de(fase).filter(a => a.valor === valor).map(a => a.jugador);
  const votos = (fase: string): Fila[] => {
    const filas = r.van.map(id => ({ id, v: quienes(fase, id) })).filter(x => x.v.length).sort((a, b) => b.v.length - a.v.length);
    const max = filas[0]?.v.length ?? 0;
    return filas.map(({ id, v }) => {
      const cara = jugadores.find(j => j.id === id);
      return { id, cara, titulo: id === yo.id ? 'Tú' : nombre(id), detalle: v.length === 1 ? (v[0] === yo.id ? 'Votaste tú' : R.votaron(nombres(v))) : R.votaronVarios([...v].sort((a, b) => Number(a === yo.id) - Number(b === yo.id)).map(nombre)), n: v.length, marca: v.length === max && max > 1 };
    });
  };

  switch (r.juego) {
    case 'nunca': {
      const si = quienes('responder', 'si'), no = quienes('responder', 'no');
      return {
        titulo: !si.length ? R.nadieHa : !no.length ? R.todosHan : R.hanN(si.length, si.length + no.length), sub: '',
        filas: [{ id: 'si', titulo: R.yoSi, detalle: lista(nombres(si)), n: si.length, marca: si.length > 0 }, { id: 'no', titulo: R.yoNunca, detalle: lista(nombres(no)), n: no.length, marca: false }].filter(f => f.n),
      };
    }
    case 'probable': {
      const filas = votos('responder'), ganan = filas.filter(f => f.marca);
      return ganan.length === 1 ? { titulo: ganan[0].id === yo.id ? R.ganaste : R.gana(ganan[0].titulo), sub: '', filas }
        : ganan.length ? { titulo: R.empatan(ganan.map(f => (f.titulo === 'Tú' ? 'tú' : f.titulo))), sub: '', filas }
        : { titulo: R.sinAcuerdo, sub: R.sinAcuerdoSub, filas };
    }
    case 'conoces': {
      const buena = de('responder').find(a => a.jugador === r.quien)?.valor;
      return {
        titulo: r.quien === yo.id ? R.contestaste : R.contesto(nombre(r.quien ?? '')), sub: '',
        filas: (tarjeta(r.carta!).opciones ?? []).map((o, i) => { const v = quienes('responder', String(i)).filter(id => id !== r.quien); return { id: String(i), titulo: o, detalle: lista(nombres(v)), n: v.length, marca: String(i) === buena }; }),
      };
    }
    case 'impostor': {
      const mio = r.quien === yo.id, gano = r.puntos[r.quien ?? ''] ?? 0;
      return {
        titulo: mio ? R.erasImpostor : R.eraImpostor(nombre(r.quien ?? '')),
        sub: gano === 3 ? (mio ? R.escapaste : R.escapo) : gano === 2 ? (mio ? R.adivinaste : R.adivino) : mio ? R.atrapadoTu : R.atrapado,
        filas: votos('votar').map(f => ({ ...f, marca: f.id === r.quien })),
      };
    }
    default: {
      const filas = de('responder').map(a => { const v = quienes('elegir', a.valor); return { id: a.jugador, titulo: tarjeta(Number(a.valor)).nombre, detalle: a.jugador === yo.id ? R.tuya : R.deQuien(nombre(a.jugador)), n: v.length, marca: false }; }).sort((a, b) => b.n - a.n);
      const max = filas[0]?.n ?? 0, ganan = filas.filter(f => max > 0 && f.n === max);
      for (const f of ganan) f.marca = true;
      return { titulo: !ganan.length ? R.sinVotos : ganan.length > 1 ? R.empatan(ganan.map(f => nombre(f.id))) : ganan[0].id === yo.id ? R.mejorTuya : R.mejor(nombre(ganan[0].id)), sub: '', filas };
    }
  }
}
