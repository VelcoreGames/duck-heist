// La flota vista desde arriba, con la punta a la derecha. Cada casilla mide 20 de ancho.
import type { ReactNode } from 'react';

const Avion = ({ x, y, c }: { x: number; y: number; c: string }) => <path transform={`translate(${x} ${y})`} d="M3.4 0 1.2.7.5 3H-.6L-.3.7-2 .6-2.7 1.5H-3.4L-3 0-3.4-1.5H-2.7L-2-.6-.3-.7-.6-3H.5L1.2-.7Z" fill={c} stroke="#16242e" strokeWidth=".35" />;
/** Torre con cañones: de `r` de radio, apuntando a la derecha (1) o a la izquierda (-1). */
const Torre = ({ x, r = 3.1, a = 1 }: { x: number; r?: number; a?: 1 | -1 }) => <g transform={`translate(${x} 10) scale(${a} 1)`}><path d={`M${r * .5}-1.3H${r * 2.3}M${r * .5} 1.3H${r * 2.3}`} stroke="#33424f" strokeWidth="1.1" strokeLinecap="round" /><rect x={-r} y={-r * .9} width={r * 1.9} height={r * 1.8} rx={r * .45} fill="#dde6ee" stroke="#33424f" strokeWidth=".7" /><circle cx={-r * .2} r={r * .36} fill="#8499ab" /></g>;

const D: ReactNode[] = [
  // Portaaviones
  <><path d="M5 1.8H80L97.5 7.2V12.8L82 18.2H5Q2 18.2 2 15.4V4.6Q2 1.8 5 1.8Z" fill="#aebdca" stroke="#22323e" strokeWidth=".9" /><path d="M6 3.2H79.5L94.5 8V12L81 16.8H6Q3.6 16.8 3.6 14.6V5.4Q3.6 3.2 6 3.2Z" fill="#4b5d6c" />
    <path d="M7 10.6H92" stroke="#fff" strokeWidth=".9" strokeDasharray="4.5 3" /><path d="M7 15.4 62 4.6" stroke="#ffd23f" strokeWidth=".8" /><path d="M6.2 6v8.6M8.4 6v8.6" stroke="#fff" strokeWidth=".7" opacity=".8" />
    <rect x="66" y="11.6" width="7" height="4.2" fill="#6d8192" stroke="#ffd23f" strokeWidth=".4" /><rect x="42" y="12.6" width="13" height="4.8" rx="1" fill="#e6edf3" stroke="#22323e" strokeWidth=".7" /><rect x="44.5" y="13.7" width="3.4" height="2.5" rx=".5" fill="#2f4250" /><circle cx="51.6" cy="15" r="1.3" fill="#ff5a6f" />
    <Avion x={20} y={6.2} c="#ff8a3d" /><Avion x={29} y={6.2} c="#ff8a3d" /><Avion x={82} y={7.6} c="#fff" /></>,
  // Acorazado
  <><path d="M4 4.2Q2 4.6 2 7V13Q2 15.4 4 15.8L30 18H52Q68 17 78 10 68 3 52 2H30Z" fill="#8fa3b5" stroke="#22323e" strokeWidth=".9" /><path d="M5.4 5.8Q4 6.2 4 7.6V12.4Q4 13.8 5.4 14.2L30 16.2H51Q64 15.4 73 10 64 4.6 51 3.8H30Z" fill="#c8955a" /><path d="M6 8.2H68M6 11.8H68" stroke="#a87440" strokeWidth=".5" />
    <rect x="27" y="5.4" width="18" height="9.2" rx="2" fill="#e6edf3" stroke="#22323e" strokeWidth=".7" /><rect x="39.4" y="7.2" width="3.6" height="5.6" rx="1" fill="#2f4250" /><circle cx="30.6" cy="10" r="1.9" fill="#22323e" /><circle cx="35.4" cy="10" r="1.9" fill="#22323e" /><path d="M29.4 10h2.4M34.2 10h2.4" stroke="#ff8a3d" strokeWidth=".8" />
    <Torre x={51} /><Torre x={60.5} r={2.7} /><Torre x={19} a={-1} /></>,
  // Crucero
  <><path d="M4 4.6Q2 5 2 7V13Q2 15 4 15.4L22 17H38Q50 16 58 10 50 4 38 3H22Z" fill="#f2f6fa" stroke="#22323e" strokeWidth=".9" /><path d="M5.4 6.2Q4 6.4 4 7.6V12.4Q4 13.6 5.4 13.8L22 15.3H37Q47 14.6 53.4 10 47 5.4 37 4.7H22Z" fill="#3d8f8a" />
    <circle cx="10.4" cy="10" r="3.7" fill="#2b6e6a" stroke="#fff" strokeWidth=".7" /><path d="M9 8.2v3.6M11.8 8.2v3.6M9 10h2.8" stroke="#fff" strokeWidth=".8" />
    <rect x="18" y="6" width="16" height="8" rx="2" fill="#f2f6fa" stroke="#22323e" strokeWidth=".7" /><rect x="29" y="7.3" width="3" height="5.4" rx=".9" fill="#2f4250" /><circle cx="21.6" cy="10" r="1.7" fill="#22323e" /><path d="M25.6 7.6v4.8" stroke="#ff5a6f" strokeWidth="1.1" strokeLinecap="round" /><Torre x={40} r={2.7} /></>,
  // Submarino
  <><path d="M2.4 6.4v7.2M1.8 10h4" stroke="#ffd23f" strokeWidth="1.5" strokeLinecap="round" /><path d="M7 4.2 11.4 7v6L7 15.8Z" fill="#1d3d4d" /><path d="M6 10Q9 4.6 24 4.4H46Q57 5 58 10 57 15 46 15.6H24Q9 15.4 6 10Z" fill="#2f6177" stroke="#10242f" strokeWidth=".9" /><path d="M12 8.2Q20 6 30 6H46Q51.6 6.2 54 7.8 48 7.2 42 7.4H28Q18 7.4 12 8.2Z" fill="#7fb4c9" opacity=".75" />
    <rect x="38.6" y="2.6" width="3.6" height="14.8" rx="1.4" fill="#1d3d4d" /><rect x="29" y="7" width="13" height="6" rx="3" fill="#1d3d4d" stroke="#10242f" strokeWidth=".6" /><circle cx="33" cy="10" r="1.5" fill="#ffd23f" /><path d="M37 10h3" stroke="#bfe3f2" strokeWidth="1" strokeLinecap="round" /><path d="M17 10h6M48 10h4" stroke="#10242f" strokeWidth=".8" strokeDasharray="1 1" /></>,
  // Lancha
  <><path d="M4 4.2Q2.4 4.4 2.4 6V14Q2.4 15.6 4 15.8L20 16.4Q31 15.6 38 10 31 4.4 20 3.6Z" fill="#ff5a4d" stroke="#22323e" strokeWidth=".9" /><path d="M5 6H20Q28 6.6 33.6 10 28 13.4 20 14H5Z" fill="#fff" /><path d="M6 7.4H14V12.6H6Z" fill="#c8955a" /><path d="M16 6.4H21.4Q24.4 7.6 25.2 10 24.4 12.4 21.4 13.6H16Z" fill="#2f4250" /><path d="M21 7.4Q23.4 8.4 24 10" stroke="#9fdcf5" strokeWidth=".9" fill="none" strokeLinecap="round" /><circle cx="28.6" cy="10" r="1.5" fill="#33424f" /><path d="M28.6 10h5" stroke="#33424f" strokeWidth="1" strokeLinecap="round" /><path d="M2.8 7.6H.8M2.8 12.4H.8" stroke="#33424f" strokeWidth="1.8" strokeLinecap="round" /></>,
];
const N = [5, 4, 3, 3, 2];
/** `parado`: con la punta para abajo. La espuma solo se ve en el agua. */
export const DibujoBarco = ({ k, parado, espuma }: { k: number; parado?: boolean; espuma?: boolean }) => {
  const w = N[k] * 20;
  return <svg viewBox={parado ? `0 0 20 ${w}` : `0 0 ${w} 20`} aria-hidden="true"><g transform={parado ? 'translate(20 0) rotate(90)' : undefined}>{espuma && <path className="espuma" d={`M${w - 1} 10Q${w - 9} 1 ${w * .6} .4M${w - 1} 10Q${w - 9} 19 ${w * .6} 19.6M1 7Q-4 6-7 3M1 13Q-4 14-7 17`} fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />}{D[k]}</g></svg>;
};
