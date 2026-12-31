# Agregar amigos e invitarlos con un toque: diseño

Cuarto y último paso del modo cooperativo. El dueño lo pidió así: "que puedas agregar a amigos para invitar rápido a partida, y
cualquier cosa que crees que podrías mejorar en este sentido". Las decisiones de diseño están delegadas. Va en PC y en celular.
**Dos cosas esperan su permiso:** cambiar la base de datos publicada y publicar el juego.

## Qué se va a poder hacer
- **Con amigos es una pantalla del juego**, como el plan del atraco. Ahí se abre una sala, se entra con un código y se ve la lista.
- **Agregar** por nombre de usuario, con tu enlace (`/duck-heist?amigo=TuNombre`) o a quien acabas de tener en la sala. La otra
  persona tiene que aceptar. Si los dos se agregan, quedan de amigos sin más pasos.
- **Ver quién está**: en la guarida, en un atraco, jugando con amigos o sin conexión. Solo lo ven tus amigos.
- **Invitar con un toque**: desde la lista (abre la sala e invita) o desde la sala de espera, donde tus amigos conectados aparecen
  en los lugares libres. El "+" abre la lista completa y ahí sigue "Mandar enlace" para quien no tiene cuenta.
- **Recibir la invitación**: una tarjeta en la guarida y en Con amigos con "Entrar" y "Ahora no". En los demás menús sale un aviso.
  A media partida, un letrero corto que se quita solo: la tarjeta te espera al salir. Dura 10 minutos o hasta que cierren la sala.
- **Quien invita se entera**: "Invitación mandada", "Ahora no puede", o lo ve llegar.
- **Sin cuenta todo sigue igual**: código y enlace. La pantalla ofrece crear la cuenta, y si la base no contesta, la lista no sale.

## Reglas para que nadie moleste
- Decir que no a una solicitud es en silencio: quien la mandó la sigue viendo pendiente y no puede insistir. Se deshace agregándolo tú.
- Quitar a alguien lo quita de los dos lados.
- Topes: 100 amigos, 30 solicitudes sin contestar, 20 solicitudes por hora, 40 invitaciones cada 10 minutos.
- Solo un amigo puede invitarte. Nunca se manda el correo ni ningún otro dato: solo el nombre de usuario, el aspecto y dónde andas.

## Cómo está hecho
Tres caminos para avisar: una conexión abierta por persona (Realtime con canales privados: rápida, pero otra pieza que cuidar y
con permisos propios), notificaciones del celular (piden permiso y otro servidor) o **preguntar cada pocos segundos**. Va el
tercero: una sola llamada dice que estás ahí y trae todo. Cada 8 segundos en la guarida, 5 en la sala de espera, 20 en lo demás, y
nunca con la ventana escondida.
- **Base**: `vg_amigos` (una fila por pareja), `vg_amigos_yo` (última vez, qué haces, topes) y `vg_invitaciones`. Cerradas a acceso
  directo, igual que las de cuentas; todo pasa por siete funciones `vg_amigos_*` que solo usan `auth.uid()`.
- **Juego**: `src/amigos/` con el estado que comparten las pantallas (`amigos.ts`), los avisos (`acompana.ts`) y sus piezas (`Piezas.tsx`). La sala
  manda el nombre de usuario de cada quien en su saludo; los aparatos con la versión anterior lo ignoran.
- Lo de quien juega solo no cambia. Sin cuenta no se hace ninguna llamada.
