/* ---------- Poses y cuadros de ataque ----------
   Un cuadro es { m: [x, y, ángulo] mano que ataca, o: la otra mano, inc: inclinación del cuerpo en grados (+ hacia el rival), p: piernas }.
   Las manos se miden desde su hombro, así el mismo golpe sirve de frente, de espaldas, con la derecha o con la izquierda. */
const P_ = { firme: 0, corre: 1, rodilla: 2, guardia: 3, carga: 4, fondo: 5, salto: 6, remate: 7, corre2: 8, cede: 9 };
/* cómo se planta cada familia mientras espera */
const ESTAMPA = { espada: [3, 5], katana: [3, 9], dagas: [3, 13], guadana: [3, 7], hacha: [3, 6], mazo: [3, 3], mandoble: [3, 4], guanteletes: [3, 11], lanza: [4, 2], escudo: [3, 8], arco: [4, -1], baston: [0, 2] };
/* carga y golpe: [cuadro, milisegundos]. trae: cómo lleva el arma al correr. salto: altura del brinco */
const GOLPES = {
  tajo: [
    { carga: [[{ m: [-8, -16, 140], o: [12, 10, 20], inc: -8, p: 4 }, 110], [{ m: [-12, -20, 168], o: [16, 6, 10], inc: -14, p: 4 }, 90]], trae: { m: [-13, -16, 176], inc: 17 },
      golpe: [[{ m: [2, -31, 112], inc: 2, p: 5 }, 34], [{ m: [24, -22, 48], o: [-14, 6, 160], inc: 15, p: 5 }, 34], [{ m: [32, -2, -4], inc: 22, p: 5 }, 34], [{ m: [22, 18, -52], o: [-20, 0, 176], inc: 26, p: 5 }, 60]] },
    { inv: 1, carga: [[{ m: [2, 24, -70], o: [10, 4, 40], inc: 8, p: 4 }, 100], [{ m: [-14, 22, -138], o: [14, -2, 50], inc: 13, p: 7 }, 110]], trae: { m: [-18, 14, -160], inc: 22 },
      golpe: [[{ m: [-2, 28, -98], inc: 20, p: 7 }, 34], [{ m: [22, 20, -34], o: [-12, 8, 150], inc: 10, p: 5 }, 34], [{ m: [31, -8, 28], inc: -2, p: 5 }, 34], [{ m: [18, -29, 96], o: [-20, 6, 190], inc: -11, p: 3 }, 70]] }],
  mazazo: [
    { salto: 34, carga: [[{ m: [-6, -22, 120], inc: -10, p: 4 }, 150], [{ m: [-10, -27, 158], o: [16, -4, 60], inc: -19, p: 4 }, 130]], trae: { m: [-9, -29, 164], inc: -8, p: 6 },
      golpe: [[{ m: [6, -32, 104], inc: 4, p: 6 }, 40], [{ m: [27, -18, 40], inc: 20, p: 5 }, 34], [{ m: [30, 10, -22], o: [-18, -4, 150], inc: 30, p: 7 }, 34], [{ m: [22, 23, -46], inc: 34, p: 7 }, 60]] },
    { carga: [[{ m: [-12, 4, 170], inc: -8, p: 4 }, 140], [{ m: [-22, 8, 205], o: [18, -6, 30], inc: -16, p: 4 }, 130]], trae: { m: [-22, 10, 208], inc: 14 },
      golpe: [[{ m: [-14, -16, 150], inc: 0, p: 5 }, 40], [{ m: [14, -27, 70], inc: 14, p: 5 }, 34], [{ m: [32, -4, 6], o: [-20, 4, 170], inc: 24, p: 5 }, 34], [{ m: [20, 20, -50], inc: 28, p: 5 }, 60]] }],
  estocada: [
    { carga: [[{ m: [-14, 6, 30], o: [18, -4, 60], inc: -8, p: 4 }, 120], [{ m: [-24, 4, 14], o: [24, -8, 40], inc: -15, p: 4 }, 100]], trae: { m: [-20, 8, 16], inc: 20 },
      golpe: [[{ m: [14, 2, 14], inc: 16, p: 5 }, 34], [{ m: [33, -2, 10], o: [-22, 4, 170], inc: 27, p: 5 }, 40], [{ m: [6, 2, 18], inc: 14, p: 5 }, 60], [{ m: [33, -8, 16], o: [-26, 0, 180], inc: 30, p: 5 }, 60]] },
    { salto: 24, carga: [[{ m: [-8, -20, 60], inc: -8, p: 4 }, 120], [{ m: [-14, -26, 40], o: [20, -10, 60], inc: -16, p: 4 }, 100]], trae: { m: [-14, -28, 20], inc: 6, p: 6 },
      golpe: [[{ m: [10, -24, -10], inc: 18, p: 6 }, 40], [{ m: [30, 0, -20], o: [-22, -8, 160], inc: 30, p: 7 }, 60]] }],
  golpe: [
    { carga: [[{ m: [-12, 10, 40], o: [14, 0, 60], inc: -4, p: 4 }, 90], [{ m: [-22, 12, 20], o: [20, -4, 70], inc: -12, p: 4 }, 70]], trae: { m: [-18, 10, 30], inc: 24 },
      golpe: [[{ m: [-8, 8, 30], o: [32, -4, 20], inc: 16, p: 5 }, 40], [{ m: [30, -4, 12], o: [-10, 10, 60], inc: 26, p: 5 }, 40], [{ m: [6, 18, 10], o: [4, 6, 60], inc: 20, p: 7 }, 60], [{ m: [20, -26, 70], o: [-14, 12, 80], inc: -8, p: 5 }, 60]] },
    { carga: [[{ m: [-16, 2, 50], o: [16, 2, 60], inc: -10, p: 4 }, 100], [{ m: [-24, -6, 40], o: [22, 0, 60], inc: -17, p: 4 }, 80]], trae: { m: [-22, 0, 30], inc: 20 },
      golpe: [[{ m: [6, -12, 30], inc: 12, p: 5 }, 34], [{ m: [33, -2, 4], o: [-20, 12, 100], inc: 30, p: 5 }, 70]] }],
  conjuro: [
    { carga: [[{ m: [4, 6, 200], inc: -4, p: 4 }, 110], [{ m: [-8, -20, 340], inc: -12, p: 4 }, 130]], trae: { m: [-12, -10, 390], inc: 16 },
      golpe: [[{ m: [6, -28, 460], inc: 6, p: 5 }, 34], [{ m: [30, -10, 392], inc: 18, p: 5 }, 34], [{ m: [26, 14, 322], inc: 26, p: 5 }, 60]] }]
}; GOLPES.tiro = [GOLPES.tajo[1]];
/* remates de un solo tirón para los golpes que se repiten */
const REPITE = [[{ m: [30, -8, 6], o: [-18, 6, 160], inc: 26, p: 5 }, { m: [-6, 4, 60], inc: 8, p: 5 }], [{ m: [22, -24, 74], o: [-18, 10, 160], inc: 0, p: 5 }, { m: [18, 22, -44], inc: 24, p: 7 }]];
/* las dos armas en alto y el cruce final */
const CRUCE = { alza: { abre: 1, m: [8, -29, 84], o: [-6, -29, 98], inc: -10, p: 0 }, encoge: { m: [-10, -24, 150], o: [-14, -20, 160], inc: -20, p: 4 }, vuela: { m: [0, -32, 128], o: [-6, -32, 136], inc: 4, p: 6 }, uno: { m: [30, 8, -24], o: [-10, -28, 140], inc: 26, p: 5 }, equis: { m: [-10, 20, 200], o: [30, 10, -28], inc: 34, p: 7 } };
/* gestos sueltos */
const GESTO = {
  cubre: { m: [8, 6, 128], o: [16, 4, 58], inc: 14, p: 7 }, cubreUna: { m: [12, -4, 118], inc: 12, p: 7 }, bloquea: { m: [18, -8, 100], o: [16, -4, 70], inc: -6, p: 9 }, duele: { m: [-12, 6, 150], o: [14, -14, 30], inc: -13, p: 9 }, dueleMas: { m: [-20, -8, 190], o: [20, -20, 10], inc: -23, p: 9 }, esquiva: { m: [-10, 12, 160], o: [-6, 14, 150], inc: 26, p: 7 },
  invoca: { m: [6, -31, 90], o: [18, 14, 20], inc: -7, p: 0 }, reta: { m: [30, -10, 14], o: [-14, 14, 150], inc: 6, p: 3 }, gana: { m: [8, -32, 82], o: [-14, 18, 200], inc: -7, p: 0 }, cae: { m: [6, 30, -66], o: [-4, 30, 230], inc: 24, p: 2 }, desenvaina: { m: [-8, -26, 150], inc: 8, p: 7 },
  apunta: { m: [31, -8, 14], o: [18, -8, 14], inc: -3, p: 4 }, tensa: { m: [32, -9, 16], o: [-20, -7, 14], inc: -9, p: 4 }, suelta: { m: [30, -12, 24], o: [-28, 0, 40], inc: -13, p: 3 },
  junta: { m: [-6, -24, 118], o: [18, -14, 60], inc: -10, p: 4 }, lanza: { m: [31, -10, 18], o: [-18, 8, 150], inc: 21, p: 5 }
};
