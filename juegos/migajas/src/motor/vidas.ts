// Lo que trae cada quien en la vida: lo que le pasó, lo que tiene con sus vecinos y lo que sabe la gente mayor.
// [él|ella] es quien habla; <él|ella>, la otra persona de quien habla, que se llama {otro}. {yo}, {todo}, {pueblo} y {cantina} se ponen al armar el mapa; lo de quien juega va como en charlas.ts.
import type { Charla } from './charlas.ts';
import type { Isleno } from './datos.ts';

/** Lo que le pasó antes. `solo`: no va con quien tiene a su familia en el pueblo. */
export const PASADOS: (Charla & { solo?: true })[] = [
  { solo: true, dice: 'Mi papá salió una noche a cobrarle una deuda a Rancio, allá en altamar. Volvió la lancha. Él no.', r: [['¿Qué necesitas saber para poder dormir?', 1, 'Nadie me había preguntado eso. Todos me dicen que lo suelte. Gracias.'], ['Lo siento mucho.', 0, 'Sí. Todos lo sienten. Está bien, no sabes qué más decir.'], ['A lo mejor se fue con otra.', -1, 'Te voy a perdonar esa porque hace poco tragaste mucha agua.']] },
  { dice: 'Estuve a punto de irme con <un marinero|una marinera>. Ya tenía la maleta. Me dijo que en la ciudad iban a enseñarme a ser alguien.', r: [['¿Le aventaste la maleta?', 1, '¡Al agua! Con toda mi ropa adentro. Una semana la anduvimos pescando.'], ['¿Te arrepientes?', 0, 'De la maleta. Era buena.'], ['Te habría servido un poco.', -1, 'Ajá. Ahí está la puerta. Alguien con modales la abriría sin que se lo digan.']] },
  { dice: 'Estuve [casado|casada]. Se llamaba <Julián|Clara>. Hizo la maleta mientras yo trabajaba. Lo peor fue que dejó la casa limpia.', r: [['Limpia, para que no tuvieras ni a qué enojarte.', 1, 'Eso. Nadie me lo había entendido. Me tardé un año en volver a ensuciar una taza.'], ['¿<Lo|La> has vuelto a ver?', 0, 'Una vez. De lejos. Traía sombrero nuevo. Le quedaba bien.'], ['Por algo se habrá ido.', -1, 'Por algo. Sí. Me acuerdo de qué cada vez que llueve.']] },
  { solo: true, dice: 'Mi madre me dejó una caja con llave y se murió sin decirme dónde estaba la llave. Ya la sacudí. Suena a una sola cosa.', r: [['¿Y qué quieres que sea?', 1, 'Una disculpa. ...No sabía que iba a decir eso. Dame un momento.'], ['Rómpela.', 0, 'Lo pienso cada domingo. Luego la sacudo otra vez y se me pasa.'], ['Seguro no es nada.', -1, 'Seguro. Gracias. Ya puedo dejar de quererla.']] },
  { dice: 'De [chico|chica] me caí a un pozo. Seis horas. Cantaba para que me oyeran. Por eso canto cuando tengo miedo y nadie se da cuenta de que es miedo.', r: [['Ayer te oí cantar.', 1, '...Sí. Ayer. ¿Te fijaste? Siéntate. No, no me preguntes todavía. Nada más siéntate.'], ['¿Quién te sacó?', 0, 'Un burro y mi vecino. En ese orden de mérito.'], ['Qué descuido.', -1, 'Tenía seis años. Pero anotado.']] },
  { dice: 'Le presté todo lo que tenía a mi mejor amigo. Para que abriera un negocio. Abrió uno: en otra isla, con otro nombre.', r: [['A mí también. Nada más que a mí además me aventó al mar.', 1, 'Jaja. Perdón. ¡Perdón! Es que por fin alguien me gana. Te invito la comida.'], ['¿Lo buscaste?', 0, 'Dos años. Luego me cansé de ser la segunda persona más importante de su historia.'], ['Uno no presta a los amigos.', -1, 'Eso me dijeron todos. Después.']] },
  { dice: 'Yo iba a la capital. Me bajé aquí a estirar las piernas. De eso hace siete años. Las piernas ya están bastante estiradas.', r: [['¿Y qué fue lo que te detuvo?', 1, 'Que alguien me saludó por mi nombre al segundo día. Allá nadie iba a hacerlo. Por eso también te saludo a ti.'], ['¿Te quieres ir?', 0, 'Los lunes. El martes se me pasa.'], ['Qué desperdicio.', -1, 'Dijo {un} {panadero} parad{o} en mi pueblo.']] },
  { dice: 'Hay una carta que no he abierto. Llegó hace dos inviernos. Conozco la letra. La uso para detener la ventana.', r: [['Si un día la abres, yo me siento afuera. Por si acaso.', 1, 'Afuera. Ni adentro ni lejos. ¿Cómo supiste que ahí es donde hacía falta alguien?'], ['¿Y no te da curiosidad?', 0, 'Mucha. Por eso la puse donde da el aire.'], ['Ya ábrela y se acabó.', -1, 'Claro. Así de fácil. ¿A ti te escriben seguido?']] },
  { dice: 'Firmé con Rancio. Un costal de harina, el invierno del hambre. Van cuatro años y ya lo pagué nueve veces. El papel dice que todavía debo.', r: [['Cuando lo encuentre, le voy a quitar ese papel.', 1, 'No me digas eso si no es cierto. ...Me lo dijiste viéndome. Está bien. Está bien. Te creo.'], ['¿Cuántos firmaron?', 0, 'Casi todos. Nadie lo dice. Por eso en la plaza se habla del clima.'], ['Hay que leer antes de firmar.', -1, 'Tenía hambre. Las letras no se comen. Qué bueno que tú siempre leíste.']] },
  { dice: 'Yo probé tu pan, sabes. Hace años, en el puerto grande. Me lo regaló alguien en una despedida. Todavía me acuerdo del pan. De la persona, ya no tanto.', r: [['Ese ya se enfrió. Te debo uno recién hecho.', 1, 'Con la corteza que truena. Me lo debes. Lo voy a cobrar, eh. Con intereses.'], ['¿De qué era?', 0, 'De sal. Del más sencillo. Qué tramposos son los sencillos.'], ['Ese pan ahora lo vende Rancio.', -1, 'No. Ese pan nadie lo vende. Pero gracias por quitarme el sabor.']] },
  { solo: true, dice: 'Tengo una hermana del otro lado del mar. Nos peleamos por una silla. Una silla fea. Llevamos seis años sin hablarnos y yo ni siquiera tengo la silla.', r: [['¿Cuál de las dos personas extraña a la otra primero?', 1, 'Yo. Desde el tercer día. Ay. Voy a escribirle. No me veas, que se me va el valor.'], ['¿Quién se quedó con ella?', 0, 'Nuestro primo. La usa para la ropa sucia.'], ['Qué pleito tan tonto.', -1, 'Todos son tontos. Hasta que son tuyos.']] },
  { dice: 'Un invierno me perdí tres días en el monte. Comí corteza. Cuando me encontraron, lo primero que pregunté fue si alguien había regado mis plantas.', r: [['¿Y las habían regado?', 1, '¡Sí! ¡Todo el pueblo! ¡Las ahogaron! Nunca me he sentido tan [querido|querida]. Ni tan [enojado|enojada].'], ['¿Tenías miedo?', 0, 'El segundo día. El primero estaba [perdido|perdida] y [orgulloso|orgullosa].'], ['Con no salir de noche basta.', -1, 'Claro. Qué tonto el que se pierde. Cuéntame otra vez cómo llegaste aquí.']] },
  { dice: 'Cuando me muera quiero que pongan música. De la mala, de la que se baila. Ya dejé pagado al del violín, y toca espantoso.', r: [['Yo llevo el pan. Y bailo peor de lo que él toca.', 1, 'Trato. ¿Ves? Ya casi me dan ganas. Falta mucho, eh. Falta muchísimo, ahora que lo pienso.'], ['¿Por qué lo piensas?', 0, 'Porque todos dicen "no hables de eso" y luego andan corriendo por flores.'], ['Qué tema tan feo.', -1, 'Es el único que nos toca a todos. Pero hablemos del clima.']] },
  { dice: 'Guardo el primer diente que se me cayó, una piedra con forma de pato y el recado de una persona que dijo que volvía. El más útil es el pato.', r: [['¿Me enseñas el pato?', 1, '¡Todos preguntan por el recado! Ven. Mira. Tiene hasta pico. Ahora tú sabes dónde vive.'], ['¿Y volvió?', 0, 'Volvió por su paraguas. No llovía.'], ['Yo tiraría todo.', -1, 'Ya sé. Hay gente que nació con los cajones vacíos.']] },
];

/** Lo que tiene con alguien del mismo pueblo. */
export type Trama = 'amistad' | 'rival' | 'ex' | 'deuda' | 'celestino' | 'hermano' | 'padre';
export const TRAMAS: Record<Trama, Charla[]> = {
  amistad: [
    { dice: 'Si un día no me encuentras, pregúntale a {otro}. <Él|Ella> sabe dónde me escondo. Nunca me ha delatado. Me cobra, pero no me delata.', r: [['¿Y qué te cobra?', 1, 'Que le cuente todo. Es carísimo. Últimamente le he contado de ti. Nada, tonterías. Ya, cambia el tema.'], ['Qué bueno tener a alguien así.', 0, 'Sí. Tarda uno años en hacerse de uno.'], ['Yo no confiaría tanto.', -1, 'Por eso no te toca a ti saber dónde me escondo.']] },
    { dice: 'El invierno que me enfermé, {otro} me traía sopa. Sabía a zapato. Me la comía toda. Me daba más miedo que dejara de venir.', r: [['¿Ya se lo dijiste?', 1, '¿Lo de la sopa? No. ¿Lo otro? Tampoco. Uno cree que se nota. A lo mejor no se nota.'], ['¿Y te curaste?', 0, 'De puro susto.'], ['Te hubiera traído algo mejor.', -1, 'Nadie me trajo nada mejor. Ese es el punto.']] },
  ],
  rival: [
    { dice: '{otro} y yo no nos hablamos. Empezó por una gallina. La gallina ya se murió, de vieja, pero uno tiene principios.', r: [['¿Cómo se llamaba la gallina?', 1, 'Reconciliación. Así le puso <él|ella>. ...Ay, no te rías. Nunca lo había dicho en voz alta.'], ['¿De quién era?', 0, 'Mía. O suya. Ahí está el detalle.'], ['Qué ridículo.', -1, 'Se ve que nunca has querido a una gallina.']] },
    { dice: 'Todo lo que hago, {otro} lo hizo antes y mejor. Eso dice. Llevamos diez años compitiendo y nadie nos ha pedido que lo hagamos.', r: [['¿Y qué harías si se fuera del pueblo?', 1, 'Me... aburriría. Muchísimo. Dios mío. Voy a tener que llevarle un pastel. Que sea mejor que los suyos.'], ['¿Quién va ganando?', 0, 'Yo. Pregúntale y te va a decir lo mismo.'], ['A lo mejor tiene razón.', -1, 'Ya te convenció. Siempre llega primero.']] },
  ],
  ex: [
    { dice: '{otro} y yo anduvimos. Hace mucho. Cuando acabó, nos repartimos el pueblo: a mí me tocó la plaza en la mañana y a <él|ella>, en la tarde.', r: [['¿Y las noches?', 1, 'En la cantina. Terreno neutral. Nos saludamos con la ceja. Es una paz bonita, la verdad.'], ['¿Todavía te duele?', 0, 'Cuando llueve. Pero me duelen más las rodillas.'], ['Entonces todavía sientes algo.', -1, 'Siento que preguntas de más.']] },
    { dice: 'Te lo digo yo antes de que te lo digan: anduve con {otro}. Éramos un desastre. Como guardar vinagre en una botella de vino.', r: [['Gracias por decírmelo de frente. ¿Quién era el vinagre?', 1, 'Nos turnábamos. ¡Ja! Oye, qué bien se siente que no pongas esa cara.'], ['¿Y ahora cómo se llevan?', 0, 'Bien. De lejos somos maravillosos.'], ['No me gusta que se sigan viendo.', -1, 'Vive a cuarenta pasos. Dile al pueblo que se estire.']] },
  ],
  deuda: [
    { dice: '{otro} me sacó del agua una vez. Me agarró del pelo. Nunca me lo cobra, pero cada vez que me peino me acuerdo.', r: [['Hay deudas que uno no quiere acabar de pagar.', 1, 'Eso. Exactamente. Si se la pago, ¿con qué pretexto le llevo comida?'], ['¿Cómo fue?', 0, 'Por querer recuperar un sombrero. El sombrero se salvó solo.'], ['Entonces ya págale.', -1, '¿Con qué moneda? A ver. Dime tú que sabes de negocios.']] },
  ],
  celestino: [
    { dice: 'A {otro} le hace falta alguien. No lo dice. Pero pone dos platos y luego guarda uno. Si conoces a alguien bueno, avísame.', r: [['¿Y a ti quién te cuenta los platos?', 1, '...Nadie me los cuenta. Qué rápido volteas la mesa, {n}. Dos. También pongo dos.'], ['Voy a pensar en alguien.', 0, 'Que sepa callarse. Y que no cante en la mañana.'], ['Eso no es asunto tuyo.', -1, 'En un pueblo de este tamaño todo es asunto mío.']] },
  ],
  hermano: [
    { dice: '{otro} es mi <hermano|hermana>. De <chico|chica> se comía la tierra de las macetas. Ahora me da consejos. A mí. Con esos antecedentes.', r: [['¿Y son buenos los consejos?', 1, 'Buenísimos. Es lo que más coraje me da. Hoy me dio uno sobre ti. No te lo voy a decir.'], ['¿Se llevan bien?', 0, 'Nos peleamos a diario. Un día no nos peleamos y pensé que se había muerto.'], ['Se parecen muchísimo.', -1, 'Retira eso. Retíralo ahora.']] },
    { dice: 'Cuando se murieron los viejos, {otro} y yo nos repartimos las cosas. Yo me quedé con la casa. <Él|Ella>, con el carácter de mi papá. Salí ganando.', r: [['¿Y de ti quién se quedó a cargo?', 1, 'Nos hicimos cargo uno del otro. Mal. Con mucha sopa quemada. ...Hace años que nadie me lo preguntaba.'], ['¿Quién es mayor?', 0, 'Quien esté de peor humor ese día.'], ['Debieron vender la casa.', -1, 'Debieron. Sí. Así hablan los que nunca marcaron su estatura en una puerta.']] },
  ],
  padre: [
    { dice: 'Vivo con mi <papá|mamá>. Ya sé. A mi edad. Dice que es para cuidarme, y yo digo que es para <cuidarlo|cuidarla>. Ninguno se atreve a preguntar quién tiene razón.', r: [['A lo mejor los dos.', 1, 'Los dos. Sí. Ayer me tapó con una cobija. Ayer yo le escondí la sal. Estamos a mano.'], ['¿Y cómo se llevan?', 0, 'Me regaña por andar sin suéter. Traigo suéter.'], ['Ya deberías vivir aparte.', -1, 'Ya deberías conocerme mejor antes de acomodarme la vida.']] },
    { dice: '{otro} ya te vio. Mi <papá|mamá> se hace <el dormido|la dormida> en la silla, pero te está midiendo desde que llegaste. Ayer dijo que tienes manos honradas.', r: [['¿Y eso es bueno?', 1, 'En veinte años se lo ha dicho a dos personas. La otra era un burro. ¡Siéntete honrad{o}!'], ['¿Qué más dijo?', 0, 'Que comes poco. Te va a servir doble. No le digas que no.'], ['Que se meta en sus cosas.', -1, 'Yo soy sus cosas. Y tú acabas de perder el postre.']] },
  ],
};

/** Lo que dice la gente mayor. Se le juntan avisos de verdad sobre sus vecinos. */
export const MAYORES: string[] = [
  'De joven conquisté a mi <esposo|esposa> con una sardina. Hoy en día todos quieren flores. Junta cinco y haz un ramo, pues.',
  'Nadie se enamora en un día. Ven diario. Un día te van a extrañar, y ese día ya ganaste.',
  'Si un pez te sale pesado y no pelea, ábrelo. A veces traen perlas. A mí me salió una. La cambié por vino y no me arrepiento.',
  'El ramo es para pedir que anden. El anillo es para casarse, y lleva perla. No los confundas. Yo los confundí.',
  'Si les vas a pedir matrimonio, ten casa primero. Techo y cama. El amor aguanta todo menos las goteras.',
  'Yo iba a casarme. Llegué tarde a la iglesia. Cuarenta años tarde. Tú no dejes las cosas para después.',
  'Aquí las paredes oyen. Si andas con alguien y le coqueteas a otra persona, en la noche ya lo supo.',
  'Regala algo que le guste y te lo va a agradecer una semana. Regala algo que odie y te lo va a recordar toda la vida.',
  'He enterrado a tres médicos que me dijeron que dejara el vino. Saca tus conclusiones.',
  'Me acuerdo de Rancio cuando no tenía barco. Ya robaba, pero en chiquito. Uno tuvo que haberle jalado las orejas a tiempo.',
  'Dicen que soy [lento|lenta]. No soy [lento|lenta]. Lo que pasa es que ya no voy a ninguna parte que me interese.',
  'Ese pan tuyo me recuerda a alguien. No me acuerdo a quién, pero gracias por el recuerdo.',
  'A los jabalíes no les gusta la lumbre. A mis vecinos tampoco, desde lo del gallinero. Fue un accidente.',
  'Las bodas son de día. De noche la gente llora más y come menos.',
  'Cuando yo era joven este pueblo tenía dos casas y tres pleitos. Ahora tiene más casas. Los pleitos son los mismos.',
  'Si vas a la mar y ves humo en el agua, dale la vuelta. Es la bruma. Entra mucha gente. Sale su sombrero.',
];
/** Lo que dice quien atiende la cantina. */
export const CANTINEROS: string[] = [
  'En {cantina} todos lloran, pero de uno en uno, para que alcance el trapo.', 'Hoy la casa invita el agua. Siempre invita el agua.', 'No fío, no presto y no doy consejos. Bueno: regálale algo que le guste. Ya, ese fue gratis.',
  'Una copa te suelta la lengua para coquetear. Dos te la enredan. Tres, y hablas con la silla.', 'De aquí han salido cuatro matrimonios y un incendio. El incendio duró más.', 'Yo escucho todo y no digo nada. Por eso me dejan propina.',
  'Si buscas a alguien y no está en su trabajo, espérate a que baje el sol. Tarde o temprano todos pasan por esta puerta.', 'Antes de ser cantina esto fue una capilla. La gente sigue viniendo a confesarse.', 'Rancio tomó aquí una vez. Pagó con un pan. Lo usamos para atrancar la puerta.',
  'Hay dos tipos de clientes: los que vienen a olvidar y los que ya se olvidaron de a qué venían.', 'El vino está aguado, pero la plática no. Siéntate.', 'Esa silla rechina a propósito. Así me entero de quién se cambia de mesa.',
];
/** Avisos ciertos sobre un vecino. {cosa} es algo que le encanta; {mala}, algo que no soporta; {donde}, dónde anda de día. */
export const AVISOS = {
  ama: ['A {otro} llévale {cosa}. Se le ablanda hasta la voz.', '¿Quieres quedar bien con {otro}? {Cosa}. No me lo agradezcas.', 'Una vez le regalaron {cosa} a {otro} y anduvo cantando tres días.'],
  odia: ['A {otro} jamás le des {mala}. Jamás. Todavía nos acordamos de la última vez.', 'Un consejo: {mala} y {otro} no se juntan. Yo sé lo que te digo.'],
  modo: [['Con {otro} habla derecho. Nada de bromas raras ni de mañas. Diciéndole la verdad se derrite.', '{otro} ya oyó todos los versos. Dile algo sincero y vas a ver.'], ['A {otro} no le andes con rodeos. Le gusta la gente que se avienta.', '{otro} se hace <el duro|la dura>, pero con un poco de descaro se pone <rojo|roja>.'], ['A {otro} se le gana <haciéndolo|haciéndola> reír.', 'Si quieres a {otro}, llévale un chiste. Aunque sea malo. Sobre todo si es malo.']],
  donde: ['¿Buscas a {otro}? De día anda {donde}.', '{otro} se la pasa {donde}. En la noche, aquí o en su casa.'],
};
/** Lo que dice de su propia familia. {otro} es su hijo o su hija. */
export const FAMILIA: string[] = [
  '{otro} es mi <hijo|hija>. Lo terco le viene del otro lado de la familia.', 'A mi <hijo|hija> le encanta {cosa}. Desde que era así de <chiquito|chiquita>. No le digas que te dije.', 'Si haces llorar a {otro}, todavía sé usar un remo. Te lo digo con cariño.',
  'Ese pan se lo estás trayendo a {otro}, ¿verdad? No me contestes. Se te ve en las orejas.', 'Yo ya quiero nietos. No lo digo por ti. Bueno, un poquito.',
];
/** Lo que dice quien hace trueque, según qué atiende. */
export const MARCHANTES: Record<Isleno | 'todos' | 'barra', string[]> = {
  todos: [
    'Aquí se paga con pan, que el dinero no se come. ¿Qué te doy?', 'Huele a pan. Hace años que aquí solo comemos sal. ¿Hacemos trueque?', 'Te ves mejor que ayer. El hambre envejece más que el mar.', 'Rancio me debe tres costales de harina y una disculpa. La harina ya la di por perdida.',
    'No me regatees, que traigo hambre y pierdo siempre.', 'Mira, toca, pregunta. Oler no, que oler ya es probar.', 'Lo que ves es lo que hay. Lo que no ves, también, pero cuesta más.', 'Ayer vino uno a pagarme con promesas. Las tengo ahí, en ese frasco. No pesan nada.', 'Dame pan y te digo que sí a todo. Casi a todo.',
  ],
  barra: ['Enterré a dos <maridos|esposas> y a <los dos los|las dos las> conocí en esa mesa. Tú siéntate donde quieras.', 'El vino suelta la lengua. Si vas a hablar con alguien que te gusta, tómate una, no tres.', 'Una copa por un pan. Es el mejor negocio de esta isla y el peor para tu hígado.', 'En esa mesa se sentó Rancio. La lavé cinco veces.', 'Aquí se sirve vino, caldo y silencio. El silencio es lo que más me piden.', 'Cierro cuando se va el último. El último casi siempre soy yo.'],
  chela: ['Esa perla me la dejaron en prenda. Nunca volvieron por ella. Nunca vuelven.', 'Lo que trae el mar lo vendo yo. Lo que se lleva, no lo discuto.'], marea: ['La mina se tragó a mi hijo el invierno pasado. Desde entonces vendo todo lo que brilla y no me quedo nada.', 'El cobre de aquí es bueno. Lo malo es lo que cuesta sacarlo.'],
  herrero: ['Una hoja se forja a golpes. La gente también, pero esa no siempre aguanta.', 'Le hice una cerradura a Rancio. Nadie pone tres cerrojos si duerme tranquilo.', 'Con la nariz reconozco el fierro bueno. Y tu pan.'],
};
