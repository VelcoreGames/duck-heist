/* ============================================================
   MÓDULO 37 · RIVALES: cada quien con su propia figura.
   cue: 4 coloso  5 armadura rota  6 brujo    (sin él, el traje de siempre)
   cab: 7 cráneo con astas  8 yelmo de cuernos  9 máscara con halo  10 verdugo  11 vendas  12 sombrero ancho
   alto: tamaño en combate (1 = el más grande que cabe)   jor: qué tan encorvado camina (grados)
   Al despertar, un Corrompido recupera su cara y su ropa (ver despierto, módulo 31).
   ============================================================ */
{
  const C = (cab, alto) => ({ cue: 4, alto: alto || 1, ...(cab && { cab }) }), R = (cab, jor = 8, alto = .93) => ({ cue: 5, jor, alto, ...(cab && { cab }) }), B = (cab, alto = .96, jor = 0) => ({ cue: 6, alto, jor, ...(cab && { cab }) }), K = (cab, jor = 0, alto = .95) => ({ cab, jor, alto });
  const F = {
    /* gente de los caminos */
    p1: { alto: .88 }, p2: K(12), p3: { alto: 1 }, b3: B(0, .94), b4: { alto: .9 }, v1: C(0, .96), v2: { alto: .93 }, r1: B(0, .93), r2: C(8), r4: K(8),
    /* Pradera y Vendaval */
    vd1: B(10), vd2: R(11, 14, .9), vd3: C(8, .97), vd4: R(10, 6, .9), garra: R(12, 6, .95), vera: R(0, 6, .98),
    /* Bosque */
    bq1: B(7), bq2: B(11, .9, 10), rh1: R(8, 4, .96), rh2: C(11, .97), bruno: C(0), rh3: B(9), segador: B(9, 1), silvana: B(7, 1),
    /* Costa y puerto */
    co1: C(10, .97), co2: R(11, 14), doscaras: R(8, 2, 1), co3: K(12), co4: R(0, 10, .91), pu1: K(10), pu2: R(12, 8), pu3: R(0, 4, .93), ta1: C(8, .96), ta2: B(9), ta3: B(11, .92, 8), ancla: C(10), teo: R(0, 4, .9), ta4: B(12, .93, 12), nerea: B(0, .99),
    /* Volcán y cañón */
    vo1: K(11), vo2: C(10), vo3: R(8, 4, .96), hollin: R(11, 12, .9), ho1: B(10), ho2: R(0, 10), ho3: C(11, .96), ho4: K(12), ignar: C(8), ca1: K(12), ca2: R(12, 12, .92), ca3: B(9, .92), ca4: K(10), ca5: R(0, 12, .9), pala: C(12), mi1: C(8, .98), mi2: R(10, 6), mi3: B(0, .9, 12), mi4: B(9), tarek: R(12, 4, .98),
    /* Ruinas */
    ru1: C(8, .98), ru2: B(11, .92, 14), ru3: K(10), invierno: B(7, .98), ar1: B(9, .94, 8), ar2: R(8, 4), ar3: R(0, 10, .86), eira: B(9, 1),
    /* Cumbre y bastión */
    cu1: K(12), cu2: R(7, 12, .92), cu3: B(10, .93), cu4: B(12, .92, 12), cu5: C(10), to1: B(9), to2: R(11, 12, .9), to3: R(8, 4), to4: B(0, .92, 10), urraca: R(12, 8, .94), zenon: R(8, 2, 1), s2: C(8, .98), s3: C(0, .97), ba1: R(10, 6), ba2: R(0, 12, .87), cp1: B(10), cp2: K(9), cp3: B(9, .88), cp4: B(0, .96, 10), mediodia: B(9, 1), aurelio: C(9),
    /* Umbría y Ciudad */
    um1: B(7), um2: R(10, 6), um3: B(11, .9, 12), um4: C(12), cr1: R(8, 4), cr2: B(9, .95, 10), cr3: K(10), cr4: B(0, .85, 6), sinnombre: R(11, 14, .97), tomas: R(0, 6, .97), ci1: C(8), ci2: K(10), ci3: R(8, 4, .96), ci4: C(11, .95), ci5: K(12), capataz: C(10), jimena: R(0, 4, .96), fo1: C(10, .99), fo2: B(9), fo3: B(7), fo4: R(11, 10), brasa: C(0, .97),
    /* ataques a la aldea */
    asalto1: R(11, 14, .95), asalto2: R(8, 8, .94)
  };
  for (const k in F) if (TR[k]) TR[k].look = { ...TR[k].look, ...F[k] };
}
/* Un arma salvaje mueve la armadura que encontró: bestia de cuernos para el hierro pesado, sin rostro para el filo, y el caballero de siempre */
function errante(foe) { const w = foe[0], n = (FAM_IDS.indexOf(w.f) * 5 + TYPE_IDS.indexOf(w.t[0]) * 3 + foe.length) % 5; return PESADO.includes(w.f) ? n < 4 ? { esp: 2 } : {} : FILO.includes(w.f) ? n < 3 ? { esp: 3 } : {} : [{}, { esp: 2 }, { esp: 3 }, {}, { esp: 3 }][n]; }
