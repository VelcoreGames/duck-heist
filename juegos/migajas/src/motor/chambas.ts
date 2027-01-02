// Lo que cuenta cada quien de su trabajo. Mismas marcas que en temples.ts, y además {todo} (nombre completo), {pueblo} y {cantina}.
import type { Charla } from './charlas.ts';
import type { Chamba } from './oficios.ts';

export const CUENTA: Record<Chamba, { primera: string[]; hola: string[]; charlas: Charla[]; ayuda: string }> = {
  pescador: {
    primera: ['Tú eres {e} que escupió el mar. Te vi en la playa y pensé que eras un muerto más. Me llamo {yo}. Saco peces, y a veces saco gente.', 'No me pises la red. Gracias. {todo}. Si se mueve en el agua, lo vendo; si no se mueve, lo entierro. Tú te movías.'],
    hola: ['Hoy picaron poco. El mar sabe cuando uno trae prisa.', 'Huelo a sardina desde los doce años. Ya ni me disculpo.'],
    charlas: [
      { dice: 'Hay pescadores que le ponen nombre a la lancha. Yo no. Si se hunde, no quiero tener que llorar por alguien.', r: [['¿Y cómo le dices cuando nadie te oye?', 1, '...Catalina. Si se lo cuentas a alguien, te uso de carnada.'], ['Tiene lógica.', 0, 'La lógica flota. Es lo único que siempre flota.'], ['Es nomás una lancha.', -1, 'Y el tuyo es nomás un horno. ¿Verdad que se siente feo?']] },
      { dice: 'El mejor pez que saqué en mi vida lo devolví. Medía lo que tú. Me miró y me dio vergüenza. No se lo he dicho a nadie en el muelle.', r: [['Yo tampoco horneo la masa que me sale demasiado bonita.', 1, '¿Ves? Alguien que entiende. Dicen que es tontería. Es respeto.'], ['¿No tenías hambre?', 0, 'Muchísima. Por eso me acuerdo.'], ['Habrías comido un mes.', -1, 'Y me habría mirado un mes.']] },
      { dice: 'La red se remienda de noche, cuando ya no ves. Así aprenden los dedos. Mi primera red parecía que la había mordido un perro.', r: [['Enséñame un nudo. Uno fácil.', 1, 'Dame las manos. Por aquí, por atrás y jalas. Mira nada más. Ya no te vas a poder soltar.'], ['¿Cuánto tardas?', 0, 'Lo que dure la plática. Si no hay plática, el doble.'], ['¿No sale más barato comprar otra?', -1, 'Sale más barato no hablar.']] },
    ], ayuda: 'Me levanté antes que tú. Hay pescado fresco.',
  },
  buzo: {
    primera: ['Espérate, que traigo agua en el oído. Ya. {todo}. Bajo por lo que los demás tiran. También bajé por tu baúl, pero ya lo habían abierto los cangrejos.', '{yo}. Aguanto tres minutos abajo y como dos platicando. Así que aprovecha.'],
    hola: ['Hoy bajé veinte brazas y no había nadie. Una maravilla.', 'Se me arrugaron los dedos. Dicen que ya se me quedaron así.'],
    charlas: [
      { dice: 'Cuando buceas hondo hay un momento en que ya no quieres subir. Todo está callado y te sientes bien. Ese es el momento en que te mueres.', r: [['¿Y qué te hace subir?', 1, 'La curiosidad. Siempre quiero ver quién se equivocó hoy allá arriba.'], ['Suena tranquilo.', 0, 'Lo es. Por eso da miedo.'], ['Deberías dejar de hacerlo.', -1, 'Y tú deberías dejar de prender hornos. Cada quien con su lumbre.']] },
      { dice: 'Encontré esto abajo: un arete de oro, en un barco hundido. Solo uno. Llevo años bajando por el otro.', r: [['¿Y si lo que te gusta es buscarlo?', 1, 'Shh. No lo digas tan fuerte, que se entera el mar y me lo devuelve.'], ['¿Cuánto vale?', 0, 'Un costal de harina. Dos, si lloro.'], ['Qué manera de perder el tiempo.', -1, 'El mío. Tú pierde el tuyo allá.']] },
      { dice: 'Abajo hay una mesa puesta. Te lo juro. Un comedor entero, de un barco de ricos, con sus platos. A veces me siento un ratito.', r: [['¿Y quién se sienta enfrente?', 1, 'Un pulpo. No habla, pero escucha muy bien. Un día te lo presento.'], ['¿No te da miedo?', 0, 'Más miedo me dan los comedores con gente.'], ['Te los hubieras traído.', -1, 'Claro. Y luego pongo una tienda. Qué falta de imaginación.']] },
    ], ayuda: 'Bajé temprano. Te traje lo que se dejó agarrar.',
  },
  carpintero: {
    primera: ['Buenas. {yo}. Hago barcos. Bueno, los remiendo: hace dos años que nadie encarga uno nuevo. Perdona el aserrín.', 'Agárrame aquí. Más fuerte. Ya. Gracias. {todo}, [carpintero|carpintera] de ribera. Ya me ayudaste y ni nos conocíamos.'],
    hola: ['Cuidado con los clavos.', 'Le hablé bonito a un tablón toda la mañana y al final se rajó. Así es esto.'],
    charlas: [
      { dice: 'Te debo decir algo antes de que te enteres por otro lado. El barco en el que Rancio te trajo lo hice yo. Me pagó al contado. No pregunté para qué lo quería.', r: [['No tenías cómo saberlo.', 1, 'Eso me digo. Oírtelo a ti es distinto. Gracias.'], ['¿Cuánto te pagó?', 0, 'Lo suficiente para dormir mal.'], ['Entonces también es culpa tuya.', -1, 'Sí. Ya lo había pensado. Con permiso.']] },
      { dice: 'Llevo meses haciendo un barco que nadie me encargó. Es chico, de dos plazas. No sé por qué le puse dos.', r: [['Creo que sí sabes.', 1, 'Sí. Creo que sí. Me da un miedo terrible.'], ['Es mejor que sobre lugar.', 0, 'Eso le digo a la gente cuando se burla.'], ['Véndelo de una plaza, sale más barato.', -1, 'No está en venta.']] },
      { dice: 'La madera vieja no miente. Le pegas con los nudillos y te dice si aguanta. Ojalá se pudiera con las personas. Bueno, sí se puede, pero se enojan.', r: [['Pégame aquí, a ver qué suena.', 1, 'Toc, toc. Encino. Te lo digo en serio. Del bueno.'], ['¿Y cómo suena la que no aguanta?', 0, 'Bonito. Suena muy bonito. Ese es el problema.'], ['Yo no me dejaría.', -1, 'Ya sé. Con eso me dijiste todo.']] },
    ], ayuda: 'Corté leña antes de que despertaras.',
  },
  geologo: {
    primera: ['No pises ahí. Ni ahí. Listo, ya lo pisaste. {todo}, [geólogo|geóloga]. Esa piedra tenía cuarenta millones de años y tú la acabas de mover.', '{yo}. Leo piedras. Son más honestas que los periódicos y traen menos anuncios.'],
    hola: ['Cuidado con esa caja. Son piedras. Sí, todas distintas. Sí, importa.', 'Si tiembla, sal al patio. Si no tiembla, también, que hace buen día.'],
    charlas: [
      { dice: 'El derrumbe del invierno pasado lo avisé por escrito. Dos veces. El patrón dijo que el miedo no era un estudio. Murieron once.', r: [['¿Guardaste las copias?', 1, 'Las tres. Y un día las voy a leer en voz alta en esa plaza. Me caes bien.'], ['Hiciste lo que pudiste.', 0, 'Hice lo que debía. Poder, habría podido gritar más.'], ['Habrías insistido más.', -1, 'Gracias. No se me había ocurrido ninguna de estas noches.']] },
      { dice: '¿Sabes qué es el cobre? Sangre vieja de volcán. Se enfría millones de años, y luego llega un señor y lo vuelve cazuela.', r: [['Y en la cazuela yo derrito mantequilla. Alguien tenía que terminar el trabajo.', 1, 'Ja. Maldita sea. Es la mejor defensa de la cazuela que he oído.'], ['Nunca lo había visto así.', 0, 'Casi nadie. Por eso cobro poco.'], ['¿Y eso de qué sirve?', -1, 'De nada. Como el arte, los besos y esta conversación.']] },
      { dice: 'Esta isla se mueve. Dos dedos por año, hacia el norte. Nadie me cree porque nadie lo siente. Así pasa con casi todo lo importante.', r: [['Entonces llevamos viajando todo este rato.', 1, 'Sí. Exactamente. Juntos y sin equipaje. No lo había visto así.'], ['¿Y adónde va?', 0, 'A chocar. Pero en nueve millones de años. Da tiempo de cenar.'], ['¿Y a quién le importa?', -1, 'A mí. Pensé que se notaba.']] },
    ], ayuda: 'Traje cobre de la veta. De nada.',
  },
  minero: {
    primera: ['No te doy la mano, que te la dejo negra. {yo}. Diez horas abajo y catorce tratando de que se me olvide.', '{todo}. Barreno, pico y pala. Lo que brilla es para el patrón; lo que tose soy yo.'],
    hola: ['Habla fuerte, que de este oído ya no. Fue un barreno.', 'Hoy vi el sol a mediodía. Casi no lo reconozco.'],
    charlas: [
      { dice: 'Abajo llevamos un pájaro en una jaula. Cuando deja de cantar, corres. Una vez se calló y salimos todos. Estaba dormido, el desgraciado.', r: [['¿Y qué le hicieron?', 1, 'Lo jubilamos. Vive en mi cocina. Se llama Patrón, porque no hace nada.'], ['Mejor así que al revés.', 0, 'Eso dijimos. Luego nos descontaron la media hora.'], ['Qué susto tan tonto.', -1, 'Los otros sustos no los cuento. No te iban a parecer tontos.']] },
      { dice: 'Cuando se apaga la lámpara allá abajo, no es como cerrar los ojos. Es más negro. Uno se toca la cara para ver si todavía está.', r: [['¿Y qué haces?', 1, 'Canto. Espantoso. Y alguien me contesta igual de espantoso. Con eso se llega a la salida.'], ['¿Cuánto dura?', 0, 'Lo que tardes en acordarte dónde dejaste los cerillos. Una vida, más o menos.'], ['Yo no aguantaría.', -1, 'No. No creo.']] },
      { dice: 'Le debo a la tienda de la mina once meses. Me muero hoy y todavía van a tener que bajar a cobrarme.', r: [['Que te cobren en pan. De eso sí tengo.', 1, '...No me digas eso, que se me sale lo sentimental. ¿Hablas en serio? Hablas en serio.'], ['¿Once meses?', 0, 'De botas, velas y jabón. El jabón fue un lujo.'], ['Uno no debe gastar lo que no tiene.', -1, 'Gracias, {panadero}. ¿Le beso la mano o la dejo pasar?']] },
    ], ayuda: 'Me desperté a la hora del turno. La costumbre. Te piqué piedra.',
  },
  medico: {
    primera: ['Siéntese. ¿Dónde le duele? Ah, no viene enferm{o}. Disculpa, es la costumbre. {todo}. Curo, saco muelas y, si hace falta, doy el pésame.', 'Te revisé el día que te trajo la marea. Estabas inconsciente, así que técnicamente ya nos conocíamos. {yo}.'],
    hola: ['¿Comiste? ¿Dormiste? Bien. Era consulta. No te la cobro.', 'Hoy saqué tres muelas. Dos eran las correctas.'],
    charlas: [
      { dice: 'Cuando el accidente, me trajeron a diecinueve. Salvé a ocho. La gente me da las gracias por los ocho. Yo me sé los nombres de los otros once.', r: [['Dímelos. Así ya somos dos.', 1, '...Matías. Rosendo. Los hermanos Luna. Espera. Espera, no puedo con todos hoy. Gracias.'], ['Ocho es mucho.', 0, 'Es lo que me dicen. Un día me lo voy a creer.'], ['Hay que ser más duro para esto.', -1, 'Conocí a uno así. No atendía: llenaba formularios.']] },
      { dice: 'Ayer nació una niña. Casi perdemos a las dos. Cuando lloró, lloré yo. La partera me dio una cachetada para que cortara el cordón.', r: [['¿La cachetada viene en el manual?', 1, 'Edición revisada. Capítulo tres: "Cuando el que estorba eres tú".'], ['¿Cómo le pusieron?', 0, '{yo}. Traté de impedirlo.'], ['Qué poco profesional.', -1, 'Espero no serlo nunca más.']] },
      { dice: 'La mitad de mis pacientes no está enferma. Está sola. Les receto agua tibia y que vuelvan el martes. El martes vuelven peinados.', r: [['¿Y a ti quién te receta los martes?', 1, 'Nadie... nadie me había hecho esa pregunta. ¿Tú qué haces los martes?'], ['¿Y funciona?', 0, 'Mejor que el jarabe. El jarabe es agua con anís.'], ['Les robas su dinero.', -1, 'Me pagan con huevos. Ya me voy a robar otro. Buenas tardes.']] },
    ], ayuda: 'Junté bayas y hierbas en el camino.',
  },
  cantante: {
    primera: ['Shh. Estoy contando cuánta gente me mira a los ojos. Van cero. Ah, tú sí. Qué raro. {todo}. Canto de noche y de día me arrepiento.', '¿Eres {e} que va a hacer pan? Por fin. {yo}. Llevo tres años cantándole a gente que huele a cebolla.'],
    hola: ['¿Vienes a oírme o a pedir "esa que cantas tú"?', 'Hoy tengo la voz de una puerta. Así que platica tú.'],
    charlas: [
      { dice: 'Hay canciones que no puedo cantar [sobrio|sobria]. Y unas que no puedo cantar [borracho|borracha]. Las buenas son las segundas.', r: [['Cántame una de las buenas. Cuando quieras. Aunque no sea hoy.', 1, 'Nadie dice "aunque no sea hoy". Todos la quieren ahorita. Te la voy a cantar.'], ['¿Cuál es tu favorita?', 0, 'Una que no he acabado de escribir.'], ['A mí me gustan las alegres.', -1, 'Claro. A todos. Para eso pagan.']] },
      { dice: 'En la capital me pusieron otro nombre. Luces, trajes, mi cara en las paredes. Todo a nombre de alguien más. Hasta la cara.', r: [['¿Y cómo te llamaban antes de eso?', 1, 'Chía. Mi abuela me decía Chía. Hace años que nadie... no lo uses todavía. Pero guárdatelo.'], ['Suena a que tenías fama.', 0, 'La tenía. La fama es que todos te conozcan menos tú.'], ['¿Y por qué dejaste todo eso?', -1, '"Todo eso". Ya. Otro día te enseño la cicatriz y me repites la pregunta.']] },
      { dice: 'Le debo dinero a un hombre que no escribe cartas: manda gente. Cada que atraca un barco nuevo canto de espaldas al público hasta saber quién bajó.', r: [['La próxima vez dime y me siento junto a la puerta.', 1, 'Ni siquiera sabes pelear. Y me dieron ganas de llorar. Siéntate junto a la puerta, pues.'], ['¿Cuánto le debes?', 0, 'Más de lo que vale este pueblo. Menos de lo que me quitó.'], ['Uno tiene que pagar lo que debe.', -1, 'Ya pagué. Con seis años. No me los aceptó.']] },
    ], ayuda: 'Te traje algo de la cantina. Me deben varias.',
  },
  guardia: {
    primera: ['Alto. Nombre y a qué vienes. ...{n}. {panadero}. Está bien. {todo}. Cuido la entrada. Si oyes gritos de noche, soy yo. Sueño feo. No te alarmes.', 'Manos donde las vea. Ah. Es harina. {yo}. Aquí la única regla es que nadie sangre en la plaza.'],
    hola: ['Sin novedad. Así me gusta.', 'Tres jabalíes anoche. Ninguno preguntó por ti.'],
    charlas: [
      { dice: 'Once años de uniforme. Me dieron una medalla por una noche que no quiero recordar. La vendí. Compré una cobija y un perro.', r: [['¿Cómo se llamaba el perro?', 1, 'Sargento. Yo solo fui cabo. Me daba órdenes. ...Gracias por preguntar por él y no por la medalla.'], ['¿Qué pasó esa noche?', 0, 'No. Otro día. O nunca.'], ['¿Mataste a alguien?', -1, 'Eso es lo único que la gente quiere saber. Buenas tardes.']] },
      { dice: 'Rancio me ofreció trabajo. Cobrar deudas. Pagaba el triple. Le pregunté qué hacía con los que no podían pagar, y se rio.', r: [['¿Y qué hiciste tú?', 1, 'Le rompí la risa. Dos dientes. Por eso cuido una puerta y no un palacio.'], ['Era mucho dinero.', 0, 'Mucho. Lo pensé una noche entera. Eso no me lo perdono.'], ['Hubieras aceptado y avisado a la gente.', -1, 'Así empieza siempre. "Desde adentro". Conozco a varios que siguen adentro.']] },
      { dice: 'No me gusta que me agarren por atrás. Ni los ruidos de pronto. Ni los fuegos artificiales. Te lo digo para que no creas que eres tú.', r: [['Entendido. Siempre de frente, y te aviso.', 1, 'Así de fácil. Llevo años explicándolo y tú lo entendiste en una frase.'], ['¿Y los truenos?', 0, 'Los truenos avisan. El cielo es más educado que la gente.'], ['Tienes que superarlo.', -1, 'Lo supero todos los días. Hoy ya van dos.']] },
    ], ayuda: 'Hice la ronda. Traje piedra y un pescado.',
  },
  herrero: {
    primera: ['Si buscas una espada que no se te quiebre en la mano, soy yo. {todo}. Y sí, todo lo de esa pared lo hice [yo solo|yo sola]. Siempre preguntan.', 'Hazte para allá, que salta la chispa. {yo}. ¿Traes algo roto o nada más curiosidad?'],
    hola: ['Cuidado con esa chispa. Ya te quemó. Bueno, ya sabes.', 'Hoy el fierro no quiso. Hay días así. Con la gente también.'],
    charlas: [
      { dice: 'Quien me enseñó el oficio me recogió a los catorce. Y cuando una espada mía ganó en la feria, le puso su firma.', r: [['¿Y le has dicho que te dolió?', 1, '...No. Le he dicho muchas groserías. Eso, no. Maldita sea, {n}.'], ['¿Todavía le hablas?', 0, 'Le debo el oficio. Se le habla aunque sea a gritos.'], ['A lo mejor te ayudó más de lo que crees.', -1, 'O a lo mejor siempre firman los mismos. Piénsalo.']] },
      { dice: 'El acero no se hace duro con el calor. Se hace duro cuando lo metes de golpe en el agua fría. A mí me pasó a los diecinueve.', r: [['Y si queda demasiado duro, se quiebra. ¿Tú ya te templaste otra vez?', 1, 'Revenido. Se llama revenido. ¿Cómo sabe eso {un} {panadero}? ...En eso ando.'], ['¿Qué pasó a los diecinueve?', 0, 'La vida. Otro día, con más vino.'], ['Por eso eres tan [duro|dura] con la gente.', -1, 'No. Contigo iba a hacer una excepción. Ya se me pasó.']] },
      { dice: 'Me pidieron una espada para colgarla en una pared. Le dije que con esa no iba a cortar ni mantequilla. Dijo que no importaba. No he dormido bien desde entonces.', r: [['Es como si me pidieran un pan de yeso.', 1, '¡ESO! ¡Un pan de yeso! ¿Ves qué horror? Te voy a hacer un cuchillo. Uno que corte.'], ['Te pagaron, ¿no?', 0, 'Muy bien. Eso es lo peor.'], ['¿Y qué tiene de malo?', -1, 'Nada. También hay gente que nada más sirve de adorno.']] },
    ], ayuda: 'Te dejé hierro limpio. Hoy me sobró brazo.',
  },
  farero: {
    primera: ['Perdona, no te oí llegar. {yo}. Prendo el faro. Alguien tiene que decirles a los barcos que aquí no.', '{todo}. Ciento doce escalones de subida y ciento doce de bajada. Si me ves con mala cara, voy en el noventa.'],
    hola: ['Te saludé desde arriba. Creo que no se vio.', 'Hoy pasaron tres barcos. Ninguno se paró. Mejor: significa que me vieron.'],
    charlas: [
      { dice: 'El invierno pasado el faro se apagó veinte minutos. Me había quedado [dormido|dormida]. No pasó nada. Ningún barco. Todavía sueño que sí.', r: [['Veinte minutos en cuatro años. Yo quemo más pan que eso en una semana.', 1, 'Gracias por no decir "no fue nada". Y por el pan. Es una proporción muy humana.'], ['Pero no pasó nada.', 0, 'No. Es lo peor de la culpa: no necesita motivo.'], ['Qué irresponsable.', -1, 'Sí. Me lo digo cada noche, a las dos y cuarto.']] },
      { dice: 'Desde arriba se ven cosas. Quién sale de qué casa. Quién llora en la playa. Nunca digo nada. Ese es el verdadero trabajo.', r: [['¿Y a ti quién te ve?', 1, 'Nadie. Está muy oscuro detrás de la luz. ...Qué buena pregunta. Qué fea y qué buena.'], ['¿Me has visto a mí?', 0, 'El primer día. Te caíste tres veces y te levantaste cuatro. Una fue de más.'], ['Cuéntame un chisme.', -1, 'No. Por eso me dejaron las llaves.']] },
      { dice: 'Mi familia tiene barcos. Muchos. Me toca heredarlos. Me vine a cuidar la única luz que les dice por dónde no pasar.', r: [['Suena a que los sigues cuidando, a tu manera.', 1, 'Nunca... Llevo cuatro años creyendo que huí. Voy a tener que volver a pensar todo.'], ['¿Saben dónde estás?', 0, 'Mi hermana. Me manda tabaco y noticias de bodas.'], ['¿Y dejaste todo ese dinero?', -1, 'Hablas igual que mi tío. Es una voz muy particular.']] },
    ], ayuda: 'Salí a caminar y volví con trigo. El aire me sienta bien.',
  },
  hortelano: {
    primera: ['Camina por el surco, no por la mata. ¡Por el surco! Ya. Buenas. {yo}. Siembro lo que el salitre me deja, o sea, puros milagros.', '¿Tú eres {e} que necesita trigo? Pues vamos a llevarnos bien. {todo}. Tengo tierra en las uñas desde que nací.'],
    hola: ['Va a llover. No me preguntes cómo sé. Me duele la rodilla.', 'Hoy salió el primer brote. Le canté. No le digas a nadie.'],
    charlas: [
      { dice: 'La gente cree que las plantas son calmadas. Mentira. Se pelean toda la noche. Nada más que despacito. Ayer la calabaza ahorcó a un jitomate.', r: [['¿Y tú a quién le ibas?', 1, 'Al jitomate. Siempre al jitomate. ¿Ves? Por eso nunca gano.'], ['¿Y no las separas?', 0, 'Con un palito. Y les explico. Explicarles ayuda.'], ['Son plantas.', -1, 'Y tú eres harina con patas. Cada quien.']] },
      { dice: 'Sembré un árbol el día que llegué. Da fruta en doce años. Todos se rieron. "¿Quién sabe si vas a estar?" Pues el árbol sabe.', r: [['En doce años te hago una tarta con eso.', 1, 'Doce años. Lo dijiste como si nada. ...Te voy a tomar la palabra, eh. El árbol te oyó.'], ['¿Cuánto lleva?', 0, 'Dos. Ya me llega a la cintura. Ya hasta da sombra, si te sientas muy chiquit{o}.'], ['Yo habría sembrado algo más rápido.', -1, 'Cebollas. Sí. Te va la cebolla.']] },
      { dice: 'Mi pelea es con los conejos. Empezó hace tres veranos. Puse una cerca y la brincaron. Puse un espantapájaros y le robaron el sombrero. Es este. Lo recuperé.', r: [['¿Y qué piden para firmar la paz?', 1, 'Una fila de lechugas. Cada primavera. Ya la estoy sembrando. No me veas así, es diplomacia.'], ['Ponles una trampa.', 0, 'Puse una. Me cayó a mí. Se reunieron a verme.'], ['Cómetelos.', -1, 'Tienen nombre. Ya les puse nombre. Ese fue mi error, y no voy a hablar de eso contigo.']] },
    ], ayuda: 'Salió tempranito el trigo. Ya te lo corté.',
  },
  boticario: {
    primera: ['No toques ese frasco. Ni huelas ese otro. {yo}. Curo la tos, el insomnio y la curiosidad, aunque lo último duele.', '{todo}. Remedios, ungüentos y consejos. Los consejos no se devuelven.'],
    hola: ['Traes cara de manzanilla. Bueno, de que necesitas una.', 'Hoy huelo a alcanfor. Ayer, a cosas peores.'],
    charlas: [
      { dice: 'La diferencia entre un remedio y un veneno es la cuchara. Lo digo en serio. Tengo una cuchara para cada cosa, y una que no presto.', r: [['¿Y cuál usas para el café?', 1, '...Oye. Esa es una pregunta buenísima. Ahora vengo.'], ['¿Te has equivocado?', 0, 'Una vez. El señor vivió. Azul, pero vivió.'], ['Qué peligro eres.', -1, 'Peligro es quien no lee la etiqueta.']] },
      { dice: 'Vino Rancio hace años. Pidió algo para dormir a una persona. Le dije que no. Alguien más le dijo que sí, y tú amaneciste en la playa.', r: [['Tú dijiste que no. Eso es lo que cuenta.', 1, 'Pude avisar. Me he tomado muchas tilas pensando en eso. Gracias por decirlo así.'], ['¿Quién se lo vendió?', 0, 'Alguien del puerto. Ya no vende nada. El láudano no perdona a quien lo prueba.'], ['¿Y no avisaste a nadie?', -1, 'No. Y ya ves. Aquí lo traigo, para que no se me olvide.']] },
      { dice: 'Me piden pociones de amor. Les doy agua con canela y les digo: "Tómatela enfrente de esa persona y mírala a los ojos". Funciona la mitad de las veces.', r: [['¿Traes canela ahorita?', 1, 'Traigo. ...Ah. Ah, ya. Me estás mirando a los ojos. Qué [tramposo|tramposa] me salió el remedio.'], ['¿Y la otra mitad?', 0, 'Vuelven por algo para el estómago.'], ['O sea que los engañas.', -1, 'Les vendo valor con canela. Tú vendes aire con harina.']] },
    ], ayuda: 'Salí por hierbas. Te junté bayas y unas flores.',
  },
  costurero: {
    primera: ['No te muevas. Traes la costura del hombro volteada. Ya. Ahora sí, hola. {todo}. No puedo platicar con alguien mal cosido.', '{yo}. Hago velas para los barcos y mortajas para los dueños. Es la misma tela, no le digas a nadie.'],
    hola: ['¿Quién te cortó esa manga? ¿Un enemigo?', 'Traigo un alfiler en la boca. Si no contesto, es eso.'],
    charlas: [
      { dice: 'Yo sé todo de la gente por la ropa. Quién engordó de gusto, quién adelgazó de pena. Quién me pide que le quite un nombre bordado.', r: [['¿Y la mía qué dice?', 1, 'Que duermes poco, que cargas mucho del lado izquierdo y que nadie te ha abrazado en un rato. Perdón. Preguntaste.'], ['¿Y se los quitas?', 0, 'Se los quito. Pero la tela se acuerda. Queda la sombra.'], ['Qué metiche.', -1, 'El hilo es metiche. Yo nada más lo sigo.']] },
      { dice: 'Hice un traje de boda que nadie recogió. Lleva cinco años colgado. Todos los domingos lo sacudo. Ya se lo platiqué todo.', r: [['A lo mejor no era para quien lo encargó.', 1, 'Ay. No me digas eso. Ahora lo voy a tener que ver con otros ojos.'], ['¿Por qué no lo recogieron?', 0, 'Se arrepintió la novia. O el novio. Me dieron dos versiones y las dos lloraban.'], ['Véndelo.', -1, 'Se dice fácil cuando uno vende cosas que se hacen viejas en un día.']] },
      { dice: 'Aquí entre nos: no veo bien de cerca. Coso de memoria. Si alguien se entera, me quedo sin trabajo.', r: [['Yo te ensarto las agujas. Cada mañana. Nadie tiene que saber.', 1, 'Cada mañana. ...Mira, ahora además no veo por otra cosa. Dame un pañuelo.'], ['¿Y desde cuándo?', 0, 'Desde el invierno. Primero se fueron las agujas. Luego, los botones chicos.'], ['Deberías decirles.', -1, 'Y tú deberías no haber oído nada.']] },
    ], ayuda: 'Me sobró fibra de la buena. Te la dejé doblada.',
  },
  maestro: {
    primera: ['Siéntate derech{o}. Ay, perdón. La costumbre. {todo}. Doy clases a siete niños y a un señor que dice que viene a cuidar al suyo.', '{yo}. Enseño a leer. Empecé con cuarenta alumnos. Luego abrieron la mina.'],
    hola: ['Hoy uno me preguntó para qué sirve la historia. Le dije que para no volver a invitarla.', 'Traigo gis hasta en el café. Tú traes harina. Nos entendemos.'],
    charlas: [
      { dice: 'Un niño escribió en su tarea: "Mi papá es como el mar, a veces está". Le puse diez. Luego me salí a respirar.', r: [['Yo también le habría puesto diez. Y luego un pan.', 1, 'Tráele uno. Se llama Nico. Le gusta la orilla. Se va a hacer el valiente y luego no va a poder.'], ['¿Y qué dijo el papá?', 0, 'No sabe leer. Viene a clase desde el lunes.'], ['Tenía falta de puntuación, supongo.', -1, 'Sí. Supongo que esa es una manera de verlo.']] },
      { dice: 'Tengo once libros. Los he leído tanto que ya les cambio el final. Ayer, en el de los náufragos, los rescatan.', r: [['En el mío también. Nada más que tardaron.', 1, '...Sí. Supongo que soy parte de ese final. No lo había leído así.'], ['¿Y cuál es el mejor?', 0, 'El que le falta la última hoja. Ese es distinto cada vez.'], ['Once son muy pocos.', -1, 'Once más que los que traías tú cuando llegaste.']] },
      { dice: 'Me dijeron que enseñar aquí era tirar el gis al agua. Y ayer la hija del minero me corrigió una suma. ¡A mí! ¡Y tenía razón!', r: [['¿Cuánto te tardaste en dejar de sonreír?', 1, 'No he dejado. Mira. Ni para dormir. Me duele la cara.'], ['¿Qué suma era?', 0, 'Una muy fácil. No vamos a hablar de qué tan fácil.'], ['¿Te equivocaste en una suma?', -1, 'Sí. Y tú te equivocaste de parte de la historia.']] },
    ], ayuda: 'Los niños me regalan de todo. Hoy tocó fruta y unas flores.',
  },
  cartografo: {
    primera: ['¡No te recargues ahí, que está fresca la tinta! ...Ya quedó una isla nueva. {todo}. Voy a tener que ponerle tu nombre.', '{yo}. Dibujo lo que hay. La gente prefiere lo que quisiera que hubiera, y por eso se hunde.'],
    hola: ['¿Viste alguna costa rara en tu viaje? ¿No? Piénsale. Dime que sí.', 'Hoy medí la plaza. Creció un paso. O yo me encogí.'],
    charlas: [
      { dice: 'En cada mapa pongo un error a propósito. Una piedra que no existe. Así sé quién me copia. Rancio trae uno de los míos, con todo y piedra.', r: [['O sea que un día le va a sacar la vuelta a nada.', 1, '¡Y va a perder dos horas! Llevo años riéndome [solo|sola] de eso. Qué gusto poder contarlo.'], ['¿Y si alguien se estrella?', 0, 'La pongo donde estorba, no donde hace falta. Tengo ética. Poquita.'], ['Entonces tus mapas no sirven.', -1, 'El tuyo te trajo a naufragar. No traía ni un error.']] },
      { dice: 'Hay un pedazo de mar que nadie ha dibujado. Lo dejo en blanco y le pongo "aquí hay bruma". La verdad es "aquí me dio miedo".', r: [['Podrías poner las dos cosas.', 1, '"Aquí hay bruma y me dio miedo". Sería el primer mapa honesto de la historia. Lo voy a hacer.'], ['¿Qué viste ahí?', 0, 'Nada. Eso fue lo que me dio miedo.'], ['Otro lo habría dibujado.', -1, 'Otro. Sí. Su viuda me vendió sus compases.']] },
      { dice: 'Me preguntan cuál es mi lugar favorito. Les digo que el que me falta. Últimamente ya no me estoy apurando en buscarlo. Qué cosa.', r: [['A lo mejor ya andas [parado|parada] en él.', 1, 'No digas esas cosas con ese tono, que voy a tener que dibujar una equis.'], ['Ya llegará.', 0, 'Los lugares no llegan. Ese es su mayor defecto.'], ['Será la edad.', -1, 'Será. O será que hoy me topé contigo. Las dos desaniman.']] },
    ], ayuda: 'Salí a medir la costa y volví con las bolsas llenas.',
  },
  apicultor: {
    primera: ['Quiet{o}. No manotees. ...Ya se fue. {yo}. Tienes una abeja menos y un piquete menos. De nada.', '{todo}. Cuarenta mil empleadas y ninguna me hace caso. Como cualquier patrón, nada más que yo lo admito.'],
    hola: ['Me picaron dos. Hoy andan sentimentales.', 'Si zumba grave, pasa. Si zumba agudo, corre. Ahorita está grave.'],
    charlas: [
      { dice: 'Cuando alguien se muere, hay que ir a avisarles a las abejas. Si no, se van. Cuando murió mi madre tardé tres días. Me faltaban las palabras. Me esperaron.', r: [['¿Y qué les dijiste?', 1, '"Ya no va a venir". Nada más. Y dejaron de zumbar. Todas. Te lo juro. ...Nadie me lo había preguntado.'], ['Qué costumbre tan bonita.', 0, 'Bonita no. Necesaria. Pero sí, también.'], ['Son insectos.', -1, 'Sí. Y de todos modos esperaron.']] },
      { dice: 'Una abeja trabaja toda su vida y hace una cucharadita. Una. Yo le pongo eso al té y me da vergüenza.', r: [['Por eso yo no tiro ni las migajas.', 1, 'Ahí está. Ahí está. Ven, te voy a dar a probar de la buena. De la que no vendo.'], ['¿Y les das las gracias?', 0, 'Cada tarde. Me contestan. Bueno, zumban. Es casi lo mismo.'], ['Es lo que les toca.', -1, 'Eso mismo dice el patrón de la mina. Con la misma cara.']] },
      { dice: 'La gente se asusta del aguijón. Nadie piensa que la que pica se muere. Hay que estar muy [desesperado|desesperada] para defenderse así.', r: [['¿Alguna vez picaste a alguien así?', 1, 'Una vez. Con palabras. Y sí, algo se me murió. ...Qué rápido lees a la gente.'], ['No lo sabía.', 0, 'Ya sabes. Ahora cada piquete te va a dar tristeza. De nada.'], ['Pues que no piquen.', -1, 'Pues que no las molesten.']] },
    ], ayuda: 'Las flores de las colmenas ya sobraban. Y unas bayas.',
  },
  pintor: {
    primera: ['¡No te muevas! Así. Justo así. ...Ya te moviste. {todo}. Iba a ser la mejor sombra de mi carrera y era la tuya.', '{yo}. Pinto retratos. Los ricos pagan por salir guapos y los pobres por salir, nada más.'],
    hola: ['Traes una luz horrible. No eres tú, es el mediodía.', 'Hoy pinté el mar y me salió el vino. Me gustó más.'],
    charlas: [
      { dice: 'Retraté a Rancio. Me pagó por adelantado. Cuando lo vio, mandó taparlo con una sábana. No le puse nada que no estuviera ahí.', r: [['¿Qué tenía en los ojos?', 1, 'Miedo. Lo pinté chiquito, en el reflejo. Él fue el único que lo encontró. Tú habrías sido la segunda persona.'], ['¿Te pidió que lo cambiaras?', 0, 'Me ofreció el doble. Le dije que el doble de miedo no cabía.'], ['Le hubieras pintado lo que quería.', -1, 'Para eso hay espejos viejos. Salen más baratos.']] },
      { dice: 'Hay un color que vi una vez, a los siete años, en una tormenta. Llevo toda la vida mezclando a ver si me sale.', r: [['¿Qué sentiste cuando lo viste?', 1, 'Que todo iba a estar bien. ...No buscaba un color, ¿verdad? Ay, {n}. Veinte años de pintura.'], ['¿Cómo era?', 0, 'Entre verde y campana. No me veas así. Era verde y campana.'], ['Seguro te lo imaginaste.', -1, 'Seguro. De eso vivo.']] },
      { dice: 'Vendí un cuadro en la capital. Ponía una manzana. El comprador dijo que representaba la soledad. Era una manzana. Yo tenía hambre.', r: [['¿Y te la comiste?', 1, '¡Claro! ¡Por eso se acaba ahí el cuadro! ¡Nadie me lo había preguntado!'], ['¿Cuánto te dieron?', 0, 'Para cuarenta manzanas. Me las comí todas y no pinté ninguna.'], ['A lo mejor tenía razón.', -1, 'Siempre hay quien sabe más de tu hambre que tú.']] },
    ], ayuda: 'Salí por la luz de la mañana y volví con flores. Y con madera para un marco, que no voy a hacer.',
  },
  alfarero: {
    primera: ['Ah, otra persona con horno. Por fin. {yo}. Tú metes masa y sale pan; yo meto masa y sale algo para servirlo.', '{todo}. Hago cazuelas, platos y urnas. Todo mundo acaba usando alguna de las tres.'],
    hola: ['Se me tronaron cuatro. Las cuatro más bonitas, claro.', 'Dame la mano. No, la limpia no. La otra. Ahí está: gente de horno.'],
    charlas: [
      { dice: 'El barro se acuerda. Si lo doblas y luego lo enderezas, en el horno se vuelve a doblar. Uno cree que ya se le pasó, y nada más le faltaba calor.', r: [['¿Y a ti qué se te volvió a doblar?', 1, '...Un nombre. Hace rato, cuando abriste la puerta, no me acordé. Es la primera vez. Nada más te aviso.'], ['¿Y no tiene arreglo?', 0, 'Volver a amasar. Desde el principio. Da mucha flojera.'], ['Pues no lo dobles.', -1, 'Qué fácil se ve todo desde la puerta.']] },
      { dice: 'Le puse a una taza un asa muy grande, por distracción. Nadie la quiso. Luego vino una señora con las manos malas, y lloró. Ahora hago una así en cada hornada.', r: [['Yo hago un pan suave, para los que ya no tienen dientes.', 1, '¿Ves? Nadie nos va a hacer una estatua. Y va a estar llena la casa. Siéntate, {n}.'], ['¿Y se venden?', 0, 'No las vendo. Las dejo en la puerta de quien las necesita. Las ollas las cobro al doble.'], ['O sea que fue un error.', -1, 'Las mejores cosas que he hecho. Tú sigue haciendo todo bien, a ver qué tal.']] },
      { dice: 'Hice mi propia urna. La tengo de florero, mientras. La gente se pone rara cuando les digo.', r: [['¿Y le quedan bien las flores?', 1, '¡Preciosas! Es lo único que hay que preguntar. Ya te quiero. De amistad. Creo.'], ['¿Por qué la hiciste?', 0, 'Porque nadie sabe qué color me gusta. Iban a escoger café.'], ['Qué mal gusto.', -1, 'Ya veremos la tuya. Te la voy a hacer café.']] },
    ], ayuda: 'Saqué barro temprano. Lo demás es piedra, pero de la buena.',
  },
  enterrador: {
    primera: ['No te asustes. Vengo de trabajar. {todo}. Entierro gente. Contigo ya había empezado a medir, y de pronto tosiste.', '{yo}. Del panteón. Aquí todos me saludan de lejos. Tú te acercaste. O eres valiente o eres nuev{o}.'],
    hola: ['Hoy no hubo trabajo. Qué bonita noticia, ¿no?', 'Cambié las flores de los que ya no tienen quien se las cambie.'],
    charlas: [
      { dice: 'Les platico. A los del panteón. Les cuento quién se casó, a cómo está la harina. Son muy buen público. Nadie se sale.', r: [['¿Y qué les contaste de mí?', 1, 'Que tosiste. Que haces pan. Que hoy me preguntaste algo bonito. Eso último se los cuento al rato.'], ['¿Y te contestan?', 0, 'No. Ese día me voy del pueblo.'], ['Eso da escalofríos.', -1, 'Más escalofríos da que nadie les platique.']] },
      { dice: 'Nadie quiere tomar conmigo en la cantina. Creen que les voy a tomar medidas. Una vez lo hice, pero fue sin querer.', r: [['Siéntate conmigo. Mido uno sesenta y pico.', 1, 'Uno cincuenta y ocho. Perdón. ¡Perdón! ...Te estás riendo. Nadie se ríe. Qué gusto.'], ['¿Y a quién mediste?', 0, 'Al cantinero. Todavía me sirve menos.'], ['Es que sí das un poco de miedo.', -1, 'Ya sé. Gracias por confirmarlo.']] },
      { dice: 'Hay una tumba sin nombre, allá en la esquina. Me tocó a mí, el primer invierno. Le pongo un nombre distinto cada mes, por si le atino.', r: [['¿Y este mes cómo se llama?', 1, 'Julio. Le queda. ¿Quieres escoger el que sigue? No se lo he ofrecido a nadie.'], ['¿Nunca supieron quién era?', 0, 'Lo trajo el mar, como a ti. Nada más que llegó un día tarde.'], ['¿Y para qué? Ya está bajo tierra.', -1, 'Para que alguien lo llame. ¿Tú para qué quieres el tuyo?']] },
    ], ayuda: 'Emparejé el camino. Sobró piedra, y unas flores que no eran de nadie.',
  },
  contrabandista: {
    primera: ['Tú no me viste y yo no te vi. Ahora sí, mucho gusto. {yo}. Comerciante. Si preguntan qué vendo, di que telas.', '{todo}, para servirte. ¿Esos barriles? Aceitunas. ¿Que se mueven? Aceitunas frescas.'],
    hola: ['¿Alguien preguntó por mí? ¿Alguien con botas finas? ¿No? Qué lindo día.', 'Te vendo un reloj. No preguntes la hora. Nunca preguntes la hora.'],
    charlas: [
      { dice: 'Le robé un cargamento a Rancio. Harina. Cuarenta costales. Los repartí en tres islas y dije que era de un santo. Ya hay una que le reza.', r: [['¿Y cómo se llama el santo?', 1, 'San Fulano de la Harina. ¡No me aguanté! Tienen una velita y todo. No se lo digas a nadie. O sí.'], ['¿Te descubrió?', 0, 'Sospechó. Le di el pésame por su pérdida. Muy sentido, me salió.'], ['Robar es robar.', -1, 'Ya me habían dicho que eras de buenas costumbres. Qué lástima.']] },
      { dice: 'En este negocio hay tres nombres: el que dices, el que escribes y el que te sabes. Con el tercero nadie me ha hablado en nueve años.', r: [['No me lo digas. Nada más dime si es bonito.', 1, '...Es ridículo. Y es mío. Te lo voy a decir un día, y vas a tener que no reírte.'], ['¿Cuál es este?', 0, 'El primero. Con derecho a un pedazo del segundo.'], ['O sea que mientes siempre.', -1, 'No siempre. Ahorita, por ejemplo: me caíste mal.']] },
      { dice: 'Podría haberme ido con una fortuna hace dos inviernos. El barco listo. La marea buena. Y me quedé a cenar.', r: [['¿Qué había de cenar?', 1, 'Frijoles. Con gente que me guardó un plato sin preguntar de dónde venía. Carísimos, los frijoles. Nunca me he arrepentido.'], ['¿Y te arrepientes?', 0, 'Los días de lluvia. Hasta que huelo la cocina.'], ['Qué mal negociante.', -1, 'El peor. Ya te puedes ir, que no te voy a vender nada.']] },
    ], ayuda: 'Te dejé una botella en la cocina. Se cayó de un barco. Solita.',
  },
};
