/** Iconos de línea de los menús. Los dibujos de las cartas van aparte, en src/dibujos. */
const LINEAS = {
  atras: 'M15 4.5 7.5 12l7.5 7.5', sigue: 'M9 5l7 7-7 7', cerrar: 'M5 5l14 14M19 5 5 19', mas: 'M12 5v14M5 12h14',
  menu: 'M4 7h16M4 12h16M4 17h10',
  compartir: 'M12 15V4M7.5 8 12 3.5 16.5 8M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.5v2.5M20 14v2M14 20h2M19.5 19.5v.5',
  lapiz: 'M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8.5 19 4 20ZM14 6.5l3.5 3.5',
  basura: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5M14 11v5',
  campana: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 21h4', libro: 'M12 6.5C10 5 7 4.5 4 5v13.5c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5ZM12 6.5V20',
  cambiar: 'M4 9h13M13.5 5 17.5 9l-4 4M20 15H7M10.5 11l-4 4 4 4', casa: 'M4 11.5 12 4.5l8 7M6.5 10v9.5h11V10M10.5 19.5v-5h3v5',
  bandera: 'M6 21V4M6 5h11.5l-2.5 4 2.5 4H6', salir: 'M13 4H6v16h7M10.5 12H20M16.5 8l4 4-4 4',
  cartas: 'M8.5 6.5h9A1.5 1.5 0 0 1 19 8v11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 7 19V8a1.5 1.5 0 0 1 1.5-1.5ZM4.5 16.5 3.5 6A1.5 1.5 0 0 1 4.8 4.4L13 3.5',
  reloj: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3 2',
  copa: 'M7 4h10v5a5 5 0 0 1-10 0V4ZM7 5.5H4V7a3 3 0 0 0 3 3M17 5.5h3V7a3 3 0 0 1-3 3M12 14v3M8.5 20h7M10 17h4v3h-4z',
  copiar: 'M9.5 8.5h8A1.5 1.5 0 0 1 19 10v9a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 8 19v-9a1.5 1.5 0 0 1 1.5-1.5ZM5 15.5V5A1.5 1.5 0 0 1 6.5 3.5H14',
  celular: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3ZM12 7v6M9.5 11l2.5 2.5 2.5-2.5M10.5 17.5h3',
  boleto: 'M4 7h16v3.5a1.5 1.5 0 0 0 0 3V17H4v-3.5a1.5 1.5 0 0 0 0-3V7ZM14 7.5v1.5M14 11.3v1.4M14 15v1.5',
  gente: 'M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM2.5 20a6.5 6 0 0 1 13 0M16 5.5a3.3 3.3 0 0 1 0 6.2M18 14.5a6 6 0 0 1 3.5 5.5',
  escudo: 'M12 3.5 5 6v5.5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-2.5Z',
  sonido: 'M4 9.5v5h3.5L12.5 19V5L7.5 9.5H4ZM16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', silencio: 'M4 9.5v5h3.5L12.5 19V5L7.5 9.5H4ZM16.5 9.5l5 5M21.5 9.5l-5 5',
  listo: 'M5 12.5l5 5L19.5 7', sube: 'M12 19V5M5.5 11.5 12 5l6.5 6.5', bajar: 'M12 5v14M5.5 12.5 12 19l6.5-6.5',
  cara: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM9 9.8v.1M15 9.8v.1M8 14c1 1.700 2.300 2.500 4 2.500s3-.800 4-2.500', pausa: 'M8 5v14M16 5v14', luna: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z', pregunta: 'M5 4.500h14A1.500 1.500 0 0 1 20.500 6v9a1.500 1.500 0 0 1-1.500 1.500h-6L8 20.500v-4H5A1.500 1.500 0 0 1 3.500 15V6A1.500 1.500 0 0 1 5 4.500ZM9.800 8.700a2.300 2.300 0 1 1 3.300 2.100c-.700.300-1.100.700-1.100 1.300M12 14v.1',
  lupa: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.500 15.500 20 20', dorso: 'M7 3.500h10A1.500 1.500 0 0 1 18.500 5v14a1.500 1.500 0 0 1-1.500 1.500H7A1.500 1.500 0 0 1 5.500 19V5A1.500 1.500 0 0 1 7 3.500ZM12 8l3 4-3 4-3-4 3-4Z',
  corona: 'M4 18h16M4.5 15 3.5 7l5 4L12 5l3.5 6 5-4-1 8h-15Z',
};
export type NombreIcono = keyof typeof LINEAS;
export const Icono = ({ de, tam = 22 }: { de: NombreIcono; tam?: number }) => (
  <svg className="icono" viewBox="0 0 24 24" width={tam} height={tam} fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={LINEAS[de]} /></svg>
);
