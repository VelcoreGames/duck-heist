/** El sello de cada equipo de Papelitos: 0 es Sol y 1 es Luna. */
export const Equipo = ({ de }: { de: number }) => (
  <svg className="equipo" data-de={de} viewBox="0 0 24 24" aria-hidden="true">{de === 0
    ? <><circle cx="12" cy="12" r="5" /><path d="M12 1.5v3.5M12 19v3.5M1.5 12h3.5M19 12h3.5M4.6 4.6 7 7M17 17l2.4 2.4M4.6 19.4 7 17M17 7l2.4-2.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></>
    : <path d="M14.5 2.5a10 10 0 1 0 7 14.2A8.6 8.6 0 0 1 14.5 2.5Z" />}</svg>
);
