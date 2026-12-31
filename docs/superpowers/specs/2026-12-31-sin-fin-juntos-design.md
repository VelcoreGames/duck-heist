# Atraco sin fin juntos, de 2 a 4: diseño

Tercer paso del modo cooperativo, después de la prueba y del Atraco completo (`2026-12-30-atraco-juntos-design.md`). El dueño
lo pidió desde el principio: "el modo infinito que tenga cooperativo y también se adapte a la cantidad, pero el Diario no".
Las decisiones de diseño están delegadas.

## Qué se va a jugar
- **Se escoge en la sala de espera.** Quien abrió cambia entre Atraco y Sin fin, junto a la dificultad. Todos lo ven.
- **Una sola arena y rondas sin parar**, las mismas del Sin fin de siempre: jefes en la 5, la 8 y la 10, ronda especial en la 7.
- **La ronda empieza cuando están todos.**
- **Cada quien escoge su caja** y compra en su mercado. Nadie le quita nada a nadie.
- **Nadie detiene al equipo.** Cuando el primero termina de escoger, los demás tienen 25 segundos. Si se acaban, sus cajas se
  cambian por migajas y el mercado se cierra sin comprar. Quien ya escogió ve a quién espera y puede moverse.
- **Caer.** Un amigo te levanta. Si no alcanza, te levantas al terminar la ronda. Pierden si caen todos.
- **Llegar tarde.** Entras a la ronda en curso con objetos por las recompensas que ya pasaron.
- **Al final** se ve hasta qué ronda aguantaron y si es su mejor marca juntos en esa dificultad. La marca se guarda en cada aparato.
- **Lo de quien juega solo no se toca:** ni su Sin fin guardado, ni sus récords, ni su carrera.

## Cómo está hecho
Tres caminos: que cada aparato arme sus rondas con la misma semilla (el azar del motor se consume distinto en cada uno y se
separan), un modo aparte solo para varios (dos versiones del Sin fin que mantener), o **que cada ronda sea "una sala" de las
que ya sabe mandar `partida.ts`**. Va el tercero: el número de sala sube en cada ronda y todo lo que ya funciona (golpes, balas,
charcos, caídas, recargar, llegar tarde) sirve igual.
- Quien abrió lleva el director de rondas: qué sale, cuándo, la presión y los peligros. Los demás lo ven.
- La ronda viaja con su sala (`FotoLugar.r`) y lo que cambia en ella, en cada foto (`FotoCasa.r`).
- Cada invitado dice cuál es la última ronda que ya cerró (`FotoInvitado.r`). La siguiente empieza cuando todos cerraron.
- Al recargar, quien abrió repite la ronda en la que iba desde el principio.

## Dureza
La vida por jugador es la del Atraco (`POR_JUGADOR`). La cantidad crece con el equipo: más guardias en la ronda y más a la vez.
Los números salen de medir con jugadores automáticos, que la ronda en la que cae el equipo quede cerca de la de uno solo.

## No entra aquí
Lista de amigos e invitaciones rápidas (pide cambios en la base de datos y el visto bueno del dueño) y el Diario.
