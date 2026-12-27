-- Me Debes Una: modos de juego. Clásico, Turbo, Infinito, Calientes y Pregunta o reto.
-- Va después de 20261227_me_debes_una_nombre_sala.sql. Se puede aplicar más de una vez.
begin;

-- ---------------------------------------------------------------- tablas

-- "mazo" dice dónde sale una carta: normal, rapida (también en Turbo) o turno (solo en Pregunta o reto).
alter table public.mdu_cartas add column if not exists mazo text not null default 'normal';
alter table public.mdu_cartas drop constraint if exists mdu_cartas_mazo_check, add constraint mdu_cartas_mazo_check check (mazo in ('normal','rapida','turno'));
alter table public.mdu_cartas drop constraint if exists mdu_cartas_familia_check, add constraint mdu_cartas_familia_check check (familia in ('favor','mando','juntos','carino','reto','verde','pregunta'));

-- "tipo" es el modo de juego y "duracion" el ritmo. Sin tipo (null) es una sala de un celular con la
-- versión anterior: se juega como clásico y solo recibe las cartas que ese celular conoce (1 a 150).
alter table public.mdu_salas add column if not exists tipo text;
alter table public.mdu_salas add column if not exists turno_id uuid;
alter table public.mdu_salas add column if not exists turno_desde timestamptz;
alter table public.mdu_salas drop constraint if exists mdu_salas_tipo_check, add constraint mdu_salas_tipo_check check (tipo in ('clasico','turbo','infinito','caliente','verdad'));
alter table public.mdu_salas drop constraint if exists mdu_salas_duracion_check, add constraint mdu_salas_duracion_check check (duracion in ('noche','semana','mes','turbo','infinito'));

-- ---------------------------------------------------------------- cartas

-- cartas:inicio
insert into public.mdu_cartas(num,familia,modo,picante,noche,nombre,mazo) values
  (1,'favor','todos',false,true,'El Antojo','normal'),
  (2,'favor','todos',false,true,'El Sazón','normal'),
  (3,'favor','todos',false,false,'El Cafecito','normal'),
  (4,'favor','todos',false,true,'Los Trastes','normal'),
  (5,'favor','todos',false,true,'El Repartidor','normal'),
  (6,'favor','todos',false,true,'La Última Rebanada','normal'),
  (7,'favor','todos',false,true,'El Chofer','normal'),
  (8,'favor','todos',false,true,'El Mandado','normal'),
  (9,'favor','pareja',false,true,'El Masaje','normal'),
  (10,'favor','todos',false,true,'El Cargador','normal'),
  (11,'favor','todos',false,false,'La Cama de Hotel','normal'),
  (12,'favor','todos',false,true,'El Vaso de Agua','normal'),
  (13,'favor','todos',false,false,'La Basura','normal'),
  (14,'favor','pareja',false,false,'El Desayuno','normal'),
  (15,'favor','todos',false,false,'El Trámite','normal'),
  (16,'favor','todos',false,true,'La Bolsa Pesada','normal'),
  (17,'favor','todos',false,false,'La Lavadora','normal'),
  (18,'favor','todos',false,false,'El Despertador','normal'),
  (19,'favor','todos',false,false,'El Postre','normal'),
  (20,'favor','todos',false,false,'El Guardarropa','normal'),
  (21,'favor','todos',false,true,'La Sesión','rapida'),
  (22,'favor','todos',false,true,'Soporte Técnico','normal'),
  (23,'favor','todos',false,true,'El Mejor Lugar','normal'),
  (24,'favor','todos',false,false,'La Fila','normal'),
  (25,'favor','todos',false,true,'La Botana','normal'),
  (26,'favor','todos',false,true,'El Cuidador','normal'),
  (27,'favor','todos',false,false,'La Agenda','normal'),
  (28,'favor','todos',false,true,'La Siesta','normal'),
  (29,'mando','todos',false,true,'El Control','normal'),
  (30,'mando','todos',false,true,'La Rocola','normal'),
  (31,'mando','todos',false,true,'El Menú','normal'),
  (32,'mando','todos',false,true,'El Clima','normal'),
  (33,'mando','todos',false,true,'La Razón','rapida'),
  (34,'mando','todos',false,true,'El Silencio','normal'),
  (35,'mando','todos',false,true,'El Apodo','normal'),
  (36,'mando','todos',false,true,'El Director','rapida'),
  (37,'mando','todos',false,true,'La Hora','normal'),
  (38,'mando','todos',false,true,'El Peinado','normal'),
  (39,'mando','todos',false,true,'El Fondo de Pantalla','rapida'),
  (40,'mando','todos',false,false,'El Sábado','normal'),
  (41,'mando','todos',false,true,'La Ruta','normal'),
  (42,'mando','todos',false,true,'La Película','normal'),
  (43,'mando','todos',false,true,'El Lado Bueno','normal'),
  (44,'mando','pareja',false,true,'La Cobija','normal'),
  (45,'mando','amigos',false,true,'El Juez','normal'),
  (46,'mando','todos',false,true,'La Palabra Prohibida','normal'),
  (47,'mando','todos',false,true,'El Semáforo','normal'),
  (48,'mando','todos',false,true,'El Accesorio','rapida'),
  (49,'mando','todos',false,true,'El Título','normal'),
  (50,'mando','todos',false,true,'El Volumen','normal'),
  (51,'mando','todos',false,true,'El Experimento','rapida'),
  (52,'mando','todos',false,true,'La Primera Fila','normal'),
  (53,'mando','todos',false,true,'La Libre','rapida'),
  (54,'mando','amigos',false,true,'El Nombre del Grupo','rapida'),
  (55,'juntos','todos',false,true,'El Modo Avión','normal'),
  (56,'juntos','todos',false,true,'La Caminata','normal'),
  (57,'juntos','todos',false,true,'El Aprendiz','normal'),
  (58,'juntos','todos',false,true,'La Receta','normal'),
  (59,'juntos','todos',false,false,'El Turista','normal'),
  (60,'juntos','todos',false,true,'El Picnic','normal'),
  (61,'juntos','todos',false,true,'La Revancha','normal'),
  (62,'juntos','todos',false,false,'El Amanecer','normal'),
  (63,'juntos','todos',false,true,'El Álbum','normal'),
  (64,'juntos','todos',false,true,'La Cápsula','normal'),
  (65,'juntos','todos',false,true,'El Maratón','normal'),
  (66,'juntos','todos',false,true,'El Karaoke','rapida'),
  (67,'juntos','todos',false,false,'El Mercado','normal'),
  (68,'juntos','todos',false,true,'La Lista','normal'),
  (69,'juntos','todos',false,true,'El Retrato','rapida'),
  (70,'juntos','todos',false,true,'El Entrenador','normal'),
  (71,'juntos','todos',false,false,'El Cajón','normal'),
  (72,'juntos','todos',false,true,'El Cine','normal'),
  (73,'juntos','todos',false,true,'La Fogata','normal'),
  (74,'juntos','todos',false,true,'El Rompecabezas','normal'),
  (75,'juntos','todos',false,true,'La Foto Repetida','rapida'),
  (76,'juntos','todos',false,false,'El Domingo','normal'),
  (77,'juntos','todos',false,false,'La Primera Vez','normal'),
  (78,'juntos','todos',false,false,'La Buena Obra','normal'),
  (79,'juntos','todos',false,true,'Las Estrellas','normal'),
  (80,'juntos','todos',false,true,'La Pista','rapida'),
  (81,'carino','pareja',false,true,'El Abrazo','rapida'),
  (82,'carino','pareja',false,true,'La Carta','normal'),
  (83,'carino','pareja',false,true,'El Piropo','normal'),
  (84,'carino','pareja',false,false,'La Primera Cita','normal'),
  (85,'carino','pareja',false,true,'El Beso','rapida'),
  (86,'carino','pareja',false,true,'La Cucharita','normal'),
  (87,'carino','pareja',false,true,'La Serenata','rapida'),
  (88,'carino','pareja',false,true,'La Tregua','normal'),
  (89,'carino','pareja',false,true,'El Recadito','normal'),
  (90,'carino','pareja',false,true,'Las Flores','normal'),
  (91,'carino','pareja',false,true,'El Recuerdo','rapida'),
  (92,'carino','pareja',false,true,'La Mano','normal'),
  (93,'carino','pareja',false,true,'El Brindis','normal'),
  (94,'carino','pareja',false,true,'Nuestra Canción','rapida'),
  (95,'carino','pareja',false,true,'El Baile Lento','rapida'),
  (96,'carino','pareja',false,true,'Los Cinco Motivos','rapida'),
  (97,'carino','pareja',true,true,'El Masaje Largo','normal'),
  (98,'carino','pareja',true,true,'La Vela','normal'),
  (99,'carino','pareja',true,true,'El Susurro','rapida'),
  (100,'carino','pareja',true,true,'El Beso Lento','rapida'),
  (101,'carino','pareja',true,true,'El Modelito','normal'),
  (102,'carino','pareja',true,true,'La Regadera','normal'),
  (103,'carino','pareja',true,true,'La Pregunta Atrevida','rapida'),
  (104,'carino','pareja',true,true,'La Noche Mía','normal'),
  (105,'reto','amigos',false,true,'La Nota de Voz','rapida'),
  (106,'reto','todos',false,true,'El Narrador','rapida'),
  (107,'reto','todos',false,true,'El Personaje','normal'),
  (108,'reto','todos',false,true,'El Estado','normal'),
  (109,'reto','todos',false,true,'La Estatua','rapida'),
  (110,'reto','todos',false,true,'La Rima','rapida'),
  (111,'reto','todos',false,true,'La Coreografía','rapida'),
  (112,'reto','amigos',false,true,'El Presentador','rapida'),
  (113,'reto','todos',false,true,'La Mano Contraria','normal'),
  (114,'reto','todos',false,true,'El Vendedor','rapida'),
  (115,'reto','todos',false,true,'Sin Reír','rapida'),
  (116,'reto','todos',false,true,'El Meme','rapida'),
  (117,'reto','todos',false,true,'El Trabalenguas','rapida'),
  (118,'reto','amigos',false,true,'La Imitación','rapida'),
  (119,'reto','todos',false,true,'Puros Emojis','normal'),
  (120,'reto','todos',false,true,'El Doblaje','rapida'),
  (121,'reto','todos',false,true,'El Chiste Malo','rapida'),
  (122,'reto','todos',false,true,'La Reverencia','normal'),
  (123,'reto','todos',false,true,'El Flamingo','rapida'),
  (124,'reto','amigos',false,true,'La Ronda de Halagos','rapida'),
  (125,'reto','todos',false,true,'El Superhéroe','rapida'),
  (126,'reto','todos',false,true,'El Noticiero','rapida'),
  (127,'reto','todos',false,true,'El Minuto de Arte','rapida'),
  (128,'reto','amigos',false,true,'El Arqueólogo','rapida'),
  (129,'reto','todos',false,true,'La Mímica','rapida'),
  (130,'reto','todos',false,true,'El Mudo','rapida'),
  (131,'reto','todos',false,true,'El Comercial','rapida'),
  (132,'reto','todos',false,true,'La Confesión','rapida'),
  (133,'reto','todos',false,true,'El Robot','rapida'),
  (134,'reto','amigos',false,true,'El Póster','rapida'),
  (135,'reto','todos',false,true,'El Equilibrista','rapida'),
  (136,'reto','todos',false,true,'La Pasarela','rapida'),
  (137,'reto','todos',false,true,'El Poeta','rapida'),
  (138,'reto','todos',false,true,'El No Cumpleaños','rapida'),
  (139,'verde','todos',false,true,'El Nel','rapida'),
  (140,'verde','todos',false,true,'El Rebote','rapida'),
  (141,'verde','todos',false,true,'El Ratero','rapida'),
  (142,'verde','todos',false,false,'El Mañana','normal'),
  (143,'verde','todos',false,true,'El Dos por Uno','rapida'),
  (144,'verde','todos',false,true,'El Regateo','rapida'),
  (145,'verde','amigos',false,true,'El Suplente','rapida'),
  (146,'verde','todos',false,true,'El Volado','rapida'),
  (147,'verde','todos',false,true,'El Escudo','normal'),
  (148,'verde','todos',false,true,'El Trueque','rapida'),
  (149,'verde','amigos',false,true,'La Bola','rapida'),
  (150,'verde','todos',false,true,'El Recibo','rapida'),
  (151,'favor','todos',false,true,'El Refil','rapida'),
  (152,'favor','todos',false,true,'El Abanico','rapida'),
  (153,'favor','todos',false,true,'La Almohada','rapida'),
  (154,'favor','todos',false,true,'El Rescate','rapida'),
  (155,'favor','todos',false,true,'Los Hombros','rapida'),
  (156,'favor','todos',false,true,'El Investigador','rapida'),
  (157,'favor','todos',false,true,'El Bocado','rapida'),
  (158,'favor','todos',false,true,'Mesa Limpia','rapida'),
  (159,'favor','todos',false,true,'El Porrista','rapida'),
  (160,'mando','todos',false,true,'El Dueto','rapida'),
  (161,'mando','todos',false,true,'El Cambio de Lugar','rapida'),
  (162,'mando','todos',false,true,'La Pose','rapida'),
  (163,'mando','todos',false,true,'El Tatuaje','rapida'),
  (164,'mando','todos',false,true,'Las Tres Órdenes','rapida'),
  (165,'mando','todos',false,true,'El Espejo','rapida'),
  (166,'mando','todos',false,true,'La Voz','rapida'),
  (167,'juntos','todos',false,true,'Las Vencidas','rapida'),
  (168,'juntos','todos',false,true,'Las Miradas','rapida'),
  (169,'juntos','todos',false,true,'Piedra, Papel o Tijera','rapida'),
  (170,'juntos','todos',false,true,'La Selfi Fea','rapida'),
  (171,'juntos','todos',false,true,'El Saludo Secreto','rapida'),
  (172,'juntos','todos',false,true,'La Historia','rapida'),
  (173,'juntos','todos',false,true,'Las Cinco Cosas','rapida'),
  (174,'juntos','todos',false,true,'La Ola','rapida'),
  (175,'carino','pareja',false,true,'El Beso Dirigido','rapida'),
  (176,'carino','pareja',false,true,'La Lluvia de Flores','rapida'),
  (177,'carino','pareja',false,true,'La Foto Favorita','rapida'),
  (178,'favor','pareja',true,true,'La Espalda','normal'),
  (179,'favor','pareja',true,true,'El Aceite','normal'),
  (180,'favor','pareja',true,true,'La Pluma','rapida'),
  (181,'favor','pareja',true,true,'El Cuello','rapida'),
  (182,'favor','pareja',true,true,'El Ambiente','normal'),
  (183,'favor','pareja',true,false,'Sin Despertador','normal'),
  (184,'mando','pareja',true,true,'Los Ojos Vendados','normal'),
  (185,'mando','pareja',true,true,'Sin Manos','rapida'),
  (186,'mando','pareja',true,true,'La Bocina','rapida'),
  (187,'mando','pareja',true,true,'La Prenda','rapida'),
  (188,'mando','pareja',true,true,'El Toque de Queda','normal'),
  (189,'mando','pareja',true,true,'El Perfume','rapida'),
  (190,'mando','pareja',true,true,'Las Instrucciones','rapida'),
  (191,'mando','pareja',true,true,'Luz Roja','rapida'),
  (192,'juntos','pareja',true,true,'A Oscuras','rapida'),
  (193,'juntos','pareja',true,true,'Quien Pierde','rapida'),
  (194,'juntos','pareja',true,true,'Los Desconocidos','normal'),
  (195,'juntos','pareja',true,false,'El Hotel','normal'),
  (196,'juntos','pareja',true,true,'La Cobija Chica','normal'),
  (197,'juntos','pareja',true,true,'La Película a Medias','normal'),
  (198,'juntos','pareja',true,true,'El Dado','rapida'),
  (199,'carino','pareja',true,true,'El Mensaje Atrevido','rapida'),
  (200,'carino','pareja',true,true,'La Vez Aquella','rapida'),
  (201,'carino','pareja',true,true,'Lo Que Me Encanta','rapida'),
  (202,'carino','pareja',true,true,'El Beso en Cadena','rapida'),
  (203,'carino','pareja',true,true,'El Antojo Secreto','rapida'),
  (204,'carino','pareja',true,true,'Las Buenas Noches','normal'),
  (205,'reto','pareja',true,true,'El Hielo','rapida'),
  (206,'reto','pareja',true,true,'La Seducción','rapida'),
  (207,'reto','pareja',true,true,'La Voz Ronca','rapida'),
  (208,'reto','pareja',true,true,'La Pasarela Privada','normal'),
  (209,'reto','pareja',true,true,'El Baile Privado','rapida'),
  (210,'reto','pareja',true,true,'El Botón','rapida'),
  (211,'pregunta','todos',false,true,'La Mentirita','turno'),
  (212,'pregunta','todos',false,true,'El Oso','turno'),
  (213,'pregunta','todos',false,true,'El Talento Oculto','turno'),
  (214,'pregunta','todos',false,true,'La Canción Culposa','turno'),
  (215,'pregunta','todos',false,true,'El Buscador','turno'),
  (216,'pregunta','todos',false,true,'La Manía','turno'),
  (217,'pregunta','todos',false,true,'El Miedo Tonto','turno'),
  (218,'pregunta','todos',false,true,'El Gasto','turno'),
  (219,'pregunta','todos',false,true,'La Primera Impresión','turno'),
  (220,'pregunta','todos',false,true,'El Regalo Feo','turno'),
  (221,'pregunta','todos',false,true,'El Pretexto','turno'),
  (222,'pregunta','todos',false,true,'El Salón de Clases','turno'),
  (223,'pregunta','todos',false,true,'El Amor Platónico','turno'),
  (224,'pregunta','todos',false,true,'La Foto Prohibida','turno'),
  (225,'pregunta','todos',false,true,'El Sueño Raro','turno'),
  (226,'pregunta','todos',false,true,'El Invisible','turno'),
  (227,'pregunta','todos',false,true,'La Lotería','turno'),
  (228,'pregunta','todos',false,true,'El Plato Fingido','turno'),
  (229,'pregunta','todos',false,true,'El Regaño','turno'),
  (230,'pregunta','todos',false,true,'El Día Repetido','turno'),
  (231,'pregunta','todos',false,true,'El Consejo','turno'),
  (232,'pregunta','todos',false,true,'La Envidia de la Buena','turno'),
  (233,'pregunta','todos',false,true,'El Chat Equivocado','turno'),
  (234,'pregunta','todos',false,true,'Lo Que No Soportas','turno'),
  (235,'pregunta','todos',false,true,'El Récord','turno'),
  (236,'pregunta','todos',false,true,'El Visto','turno'),
  (237,'pregunta','todos',false,true,'El Futuro','turno'),
  (238,'pregunta','todos',false,true,'Las Lágrimas','turno'),
  (239,'pregunta','todos',false,true,'El Propósito','turno'),
  (240,'pregunta','todos',false,true,'La Medalla','turno'),
  (241,'pregunta','amigos',false,true,'La Isla','turno'),
  (242,'pregunta','amigos',false,true,'La Caja Fuerte','turno'),
  (243,'pregunta','amigos',false,true,'La Boda','turno'),
  (244,'pregunta','amigos',false,true,'El Rumi','turno'),
  (245,'pregunta','amigos',false,true,'El Intercambio','turno'),
  (246,'pregunta','amigos',false,true,'Las Tres de la Mañana','turno'),
  (247,'pregunta','amigos',false,true,'La Cara de Piedra','turno'),
  (248,'pregunta','amigos',false,true,'El Jefe','turno'),
  (249,'pregunta','amigos',false,true,'El Mejor Recuerdo','turno'),
  (250,'pregunta','amigos',false,true,'El Estilo','turno'),
  (251,'pregunta','amigos',false,true,'Los Zombis','turno'),
  (252,'pregunta','amigos',false,true,'El Chisme','turno'),
  (253,'pregunta','amigos',false,true,'La Deuda','turno'),
  (254,'pregunta','amigos',false,true,'La Disculpa','turno'),
  (255,'pregunta','amigos',false,true,'La Suegra','turno'),
  (256,'pregunta','amigos',false,true,'El Apodo Secreto','turno'),
  (257,'pregunta','pareja',false,true,'El Flechazo','turno'),
  (258,'pregunta','pareja',false,true,'La Mejor Cita','turno'),
  (259,'pregunta','pareja',false,true,'La Costumbre','turno'),
  (260,'pregunta','pareja',false,true,'Más Seguido','turno'),
  (261,'pregunta','pareja',false,true,'El Boleto','turno'),
  (262,'pregunta','pareja',false,true,'La Señal','turno'),
  (263,'pregunta','pareja',false,true,'El Detalle','turno'),
  (264,'pregunta','pareja',false,true,'El Pleito Tonto','turno'),
  (265,'pregunta','pareja',false,true,'La Familia Política','turno'),
  (266,'pregunta','pareja',false,true,'La Sorpresa','turno'),
  (267,'pregunta','pareja',false,true,'Los Nervios','turno'),
  (268,'pregunta','pareja',false,true,'La Banda Sonora','turno'),
  (269,'pregunta','pareja',false,true,'El Equipo','turno'),
  (270,'pregunta','pareja',false,true,'Los Celos','turno'),
  (271,'pregunta','pareja',false,true,'Las Gracias','turno'),
  (272,'pregunta','pareja',false,true,'Los Viejitos','turno'),
  (273,'pregunta','pareja',true,true,'El Primer Beso','turno'),
  (274,'pregunta','pareja',true,true,'El Escondite','turno'),
  (275,'pregunta','pareja',true,true,'La Ropa Favorita','turno'),
  (276,'pregunta','pareja',true,true,'El Punto Débil','turno'),
  (277,'pregunta','pareja',true,true,'La Curiosidad','turno'),
  (278,'pregunta','pareja',true,true,'La Noche Aquella','turno'),
  (279,'pregunta','pareja',true,true,'La Distracción','turno'),
  (280,'pregunta','pareja',true,true,'El Encendedor','turno'),
  (281,'pregunta','pareja',true,true,'La Travesura','turno'),
  (282,'pregunta','pareja',true,true,'El Mensaje Borrado','turno'),
  (283,'pregunta','pareja',true,true,'Las Luces','turno'),
  (284,'pregunta','pareja',true,true,'El Primer Paso','turno'),
  (285,'reto','todos',false,true,'El Comentarista','turno'),
  (286,'reto','todos',false,true,'El Que Prohibido','turno'),
  (287,'reto','todos',false,true,'El Animal','turno'),
  (288,'reto','todos',false,true,'La Plancha','turno'),
  (289,'reto','todos',false,true,'El Estadio','turno'),
  (290,'reto','todos',false,true,'El Último Mensaje','turno'),
  (291,'reto','todos',false,true,'Los Tres Emojis','turno'),
  (292,'reto','todos',false,true,'La Cuchara','turno'),
  (293,'reto','todos',false,true,'La Portada','turno'),
  (294,'reto','todos',false,true,'El Acento','turno'),
  (295,'reto','todos',false,true,'La Firma','turno'),
  (296,'reto','todos',false,true,'El Comediante','turno'),
  (297,'reto','todos',false,true,'Mano Fría','turno'),
  (298,'reto','todos',false,true,'La Quinta Foto','turno'),
  (299,'reto','todos',false,true,'El Rapero','turno'),
  (300,'reto','todos',false,true,'El Objeto','turno'),
  (301,'reto','todos',false,true,'El Halago Serio','turno'),
  (302,'reto','todos',false,true,'Cámara Lenta','turno'),
  (303,'reto','todos',false,true,'El Abecedario','turno'),
  (304,'reto','todos',false,true,'La Oferta','turno'),
  (305,'reto','todos',false,true,'El Reloj Interno','turno'),
  (306,'reto','todos',false,true,'El Premio','turno'),
  (307,'reto','todos',false,true,'La Cucharadita','turno'),
  (308,'reto','todos',false,true,'El Baile Mudo','turno'),
  (309,'reto','todos',false,true,'La Garza','turno'),
  (310,'reto','amigos',false,true,'El Doble','turno'),
  (311,'reto','amigos',false,true,'El Fotógrafo','turno'),
  (312,'reto','amigos',false,true,'Las Mañanitas','turno'),
  (313,'reto','amigos',false,true,'La Telenovela','turno'),
  (314,'reto','amigos',false,true,'El Abrazo Grupal','turno'),
  (315,'reto','amigos',false,true,'El Masajista','turno'),
  (316,'reto','amigos',false,true,'La Foto de Perfil','turno'),
  (317,'reto','amigos',false,true,'El Mensaje Colectivo','turno'),
  (318,'reto','amigos',false,true,'El Juicio','turno'),
  (319,'reto','amigos',false,true,'La Pluma del Grupo','turno'),
  (320,'reto','amigos',false,true,'La Porra','turno'),
  (321,'reto','amigos',false,true,'El Mesero','turno'),
  (322,'reto','pareja',false,true,'La Declaración','turno'),
  (323,'reto','pareja',false,true,'El Vals','turno'),
  (324,'reto','pareja',false,true,'La Nota Relámpago','turno'),
  (325,'reto','pareja',false,true,'El Retrato Hablado','turno'),
  (326,'reto','pareja',false,true,'La Parodia','turno'),
  (327,'reto','pareja',false,true,'La Espalda Pizarrón','turno'),
  (328,'reto','pareja',false,true,'El Cargado','turno'),
  (329,'reto','pareja',false,true,'Los Novios Nuevos','turno'),
  (330,'reto','pareja',false,true,'El Secreto al Oído','turno'),
  (331,'reto','pareja',true,true,'El Beso Cronometrado','turno'),
  (332,'reto','pareja',true,true,'El Camino','turno'),
  (333,'reto','pareja',true,true,'La Mirada','turno'),
  (334,'reto','pareja',true,true,'Las Manos Quietas','turno'),
  (335,'reto','pareja',true,true,'El Desfile','turno'),
  (336,'reto','pareja',true,true,'El Masaje Exprés','turno'),
  (337,'reto','pareja',true,true,'La Voz Baja','turno'),
  (338,'reto','pareja',true,true,'El Baile Pegado','turno'),
  (339,'reto','pareja',true,true,'La Mordidita','turno'),
  (340,'reto','pareja',true,true,'El Antifaz','turno')
on conflict (num) do update set familia=excluded.familia,modo=excluded.modo,picante=excluded.picante,noche=excluded.noche,nombre=excluded.nombre,mazo=excluded.mazo,activa=true;
update public.mdu_cartas set activa=false where num not in (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,223,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238,239,240,241,242,243,244,245,246,247,248,249,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,269,270,271,272,273,274,275,276,277,278,279,280,281,282,283,284,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300,301,302,303,304,305,306,307,308,309,310,311,312,313,314,315,316,317,318,319,320,321,322,323,324,325,326,327,328,329,330,331,332,333,334,335,336,337,338,339,340);
-- cartas:fin

-- ---------------------------------------------------------------- piezas internas

create or replace function private.mdu_plazo(p_duracion text,p_cual text)
returns interval language sql immutable set search_path='' as $$
  select case p_cual
    when 'partida' then case p_duracion when 'turbo' then interval '4 hours' when 'noche' then interval '8 hours' when 'semana' then interval '7 days' else interval '30 days' end
    when 'responder' then case p_duracion when 'turbo' then interval '3 minutes' when 'noche' then interval '30 minutes' else interval '24 hours' end
    when 'cumplir' then case p_duracion when 'turbo' then interval '10 minutes' when 'noche' then interval '8 hours' when 'semana' then interval '3 days' else interval '7 days' end
    when 'confirmar' then case p_duracion when 'turbo' then interval '3 minutes' else interval '24 hours' end
    when 'robo' then case p_duracion when 'turbo' then interval '5 minutes' when 'noche' then null else interval '24 hours' end
  end
$$;

-- Con cuántos puntos se acaba la partida, si el modo tiene meta.
create or replace function private.mdu_meta(p_duracion text)
returns integer language sql immutable set search_path='' as $$ select case p_duracion when 'turbo' then 20 end $$;

-- Lo que cuesta pasar una carta o no cumplirla. Decir que no a una caliente nunca cuesta.
create or replace function private.mdu_castigo(p_carta smallint)
returns integer language sql stable set search_path='' as $$ select case when picante then 0 else 1 end from public.mdu_cartas where num=p_carta $$;

-- Escoge una carta al azar: primero las que nadie tiene, luego las menos usadas en la sala.
create or replace function private.mdu_escoger(p_sala uuid,p_familia text)
returns smallint language sql volatile set search_path='' as $$
  select c.num
  from public.mdu_salas s cross join public.mdu_cartas c
  where s.id=p_sala and c.activa
    and c.modo in ('todos',s.modo)
    and (not c.picante or s.picantes)
    and (s.duracion<>'noche' or c.noche)
    and (c.mazo='turno')=(s.tipo is not distinct from 'verdad')
    and (s.tipo is distinct from 'turbo' or c.mazo='rapida')
    and (s.tipo is distinct from 'caliente' or c.picante or c.familia='verde')
    and (s.tipo is not null or c.num<=150)
    and (c.num<>145 or private.mdu_activos(p_sala)>=3)
    and case when p_familia='accion' then c.familia<>'verde' else c.familia=p_familia end
  order by
    (select count(*) from public.mdu_manos m where m.sala_id=p_sala and m.carta=c.num)
      +(select count(*) from public.mdu_jugadas g where g.sala_id=p_sala and g.carta=c.num and g.estado in ('lanzada','aceptada','por_confirmar')),
    (select count(*) from public.mdu_jugadas g where g.sala_id=p_sala and (g.carta=c.num or g.respuesta=c.num)),
    random()
  limit 1
$$;

create or replace function private.mdu_robar(p_sala uuid,p_jugador uuid,p_familia text,p_solo_para uuid default null)
returns void language sql volatile set search_path='' as $$
  insert into public.mdu_manos(sala_id,jugador_id,carta,solo_para)
  select p_sala,p_jugador,x.carta,p_solo_para from (select private.mdu_escoger(p_sala,p_familia) as carta) x where x.carta is not null
$$;

create or replace function private.mdu_repartir(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_familia text;
begin
  select * into s from public.mdu_salas where id=p_sala;
  if s.tipo is distinct from 'verdad' then
    foreach v_familia in array case
      when s.tipo='caliente' then array['accion','accion','accion','accion','accion','verde']
      when s.modo='pareja' then array['favor','mando','juntos','carino','reto','verde']
      else array['favor','mando','juntos','reto','reto','verde'] end
    loop
      perform private.mdu_robar(p_sala,p_jugador,v_familia);
    end loop;
  end if;
  update public.mdu_jugadores set robo_desde=now() where id=p_jugador;
end;
$$;

-- Le toca a quien sigue, en el orden en que entraron.
create or replace function private.mdu_siguiente(p_sala uuid)
returns void language sql volatile set search_path='' as $$
  update public.mdu_salas s set turno_desde=now(),turno_id=(
    select j.id from public.mdu_jugadores j where j.sala_id=s.id and j.salio_en is null
    order by j.unido_en<=(select t.unido_en from public.mdu_jugadores t where t.id=s.turno_id),j.unido_en limit 1)
  where s.id=p_sala
$$;

-- Desde cuándo los demás pueden saltar el turno: 1 minuto sin escoger o 3 con la carta en la mesa.
create or replace function private.mdu_saltar(s public.mdu_salas)
returns timestamptz language sql stable set search_path='' as $$
  select s.turno_desde+case when exists(select 1 from public.mdu_jugadas g where g.sala_id=s.id and g.estado='aceptada') then interval '3 minutes' else interval '1 minute' end
$$;

create or replace function private.mdu_cumplida(g public.mdu_jugadas)
returns void language plpgsql volatile set search_path='' as $$
declare
  v_duracion text;
  v_mano uuid;
begin
  perform private.mdu_cerrar(g.id,'cumplida');
  update public.mdu_jugadores set puntos=puntos+3,cumplidas=cumplidas+1 where id=g.para;
  if g.respuesta=149 then
    update public.mdu_jugadores set puntos=puntos+1 where sala_id=g.sala_id and id<>g.para and salio_en is null;
  else
    update public.mdu_jugadores set puntos=puntos+case when g.respuesta=143 then 3 else 1 end where id=g.de;
  end if;

  if exists(select 1 from public.mdu_jugadores where id=g.para and salio_en is null) then
    if g.respuesta=141 then
      insert into public.mdu_manos(sala_id,jugador_id,carta) values(g.sala_id,g.para,g.carta);
    elsif g.respuesta=148 then
      select id into v_mano from public.mdu_manos where jugador_id=g.de order by random() limit 1;
      update public.mdu_manos set jugador_id=g.para,solo_para=null,recibida_en=clock_timestamp() where id=v_mano;
    elsif g.respuesta=150 and exists(select 1 from public.mdu_jugadores where id=g.de and salio_en is null) then
      perform private.mdu_robar(g.sala_id,g.para,'favor',g.de);
    end if;
  end if;

  select duracion into v_duracion from public.mdu_salas where id=g.sala_id;
  if v_duracion in ('noche','turbo') and exists(select 1 from public.mdu_jugadores where id=g.de and salio_en is null) then
    perform private.mdu_robar_azar(g.sala_id,g.de);
  end if;
end;
$$;

create or replace function private.mdu_hay_vencidos(p_sala uuid)
returns boolean language sql stable set search_path='' as $$
  select exists(
    select 1 from public.mdu_salas s where s.id=p_sala and s.estado='jugando' and (
      s.termina_en<=now()
      or exists(select 1 from public.mdu_jugadas g where g.sala_id=s.id and g.estado in ('lanzada','aceptada','por_confirmar') and g.vence_en<=now())
      or exists(select 1 from public.mdu_jugadores j where j.sala_id=s.id and j.salio_en is null
        and (j.robo_desde<=now()-private.mdu_plazo(s.duracion,'robo') or j.puntos>=private.mdu_meta(s.duracion)))
    ))
$$;

create or replace function private.mdu_poner_al_dia(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  g public.mdu_jugadas%rowtype;
  j public.mdu_jugadores%rowtype;
  v_robo interval;
  v_veces integer;
begin
  if not private.mdu_hay_vencidos(p_sala) then return; end if;
  select * into s from public.mdu_salas where id=p_sala;

  for g in select * from public.mdu_jugadas
    where sala_id=p_sala and estado in ('lanzada','aceptada','por_confirmar') and vence_en<=now() and vence_en<s.termina_en
    order by vence_en
  loop
    if g.estado='lanzada' then
      perform private.mdu_cerrar(g.id,'vencida');
      perform private.mdu_regresar(g);
    elsif g.estado='aceptada' then
      perform private.mdu_cerrar(g.id,'no_cumplida');
      update public.mdu_jugadores set puntos=greatest(0,puntos-private.mdu_castigo(g.carta)) where id=g.para;
      perform private.mdu_regresar(g);
    else
      perform private.mdu_cumplida(g);
    end if;
  end loop;

  if s.termina_en<=now() or exists(select 1 from public.mdu_jugadores where sala_id=p_sala and salio_en is null and puntos>=private.mdu_meta(s.duracion)) then
    perform private.mdu_terminar(p_sala);
    return;
  end if;

  v_robo:=private.mdu_plazo(s.duracion,'robo');
  for j in select * from public.mdu_jugadores where sala_id=p_sala and salio_en is null and robo_desde<=now()-v_robo order by unido_en loop
    v_veces:=floor(extract(epoch from now()-j.robo_desde)/extract(epoch from v_robo))::integer;
    for i in 1..least(v_veces,10) loop perform private.mdu_robar_azar(p_sala,j.id); end loop;
    update public.mdu_jugadores set robo_desde=robo_desde+v_veces*v_robo where id=j.id;
  end loop;
  perform private.mdu_tocar(p_sala);
end;
$$;

create or replace function private.mdu_limpiar()
returns void language plpgsql volatile set search_path='' as $$
begin
  delete from public.mdu_salas where id in (
    select s.id from public.mdu_salas s
    where (s.estado<>'espera' and s.termina_en<now()-interval '30 days') or (s.estado='espera' and s.creada_en<now()-interval '7 days')
      -- Las que no tienen final: abrirlas mueve "robo_desde", así que esto es 90 días sin que nadie entre.
      or (s.estado='jugando' and not isfinite(s.termina_en)
        and not exists(select 1 from public.mdu_jugadores j where j.sala_id=s.id and j.salio_en is null and j.robo_desde>now()-interval '90 days'))
    limit 200 for update skip locked);
  delete from public.mdu_intentos where en<now()-interval '1 day';
  -- Invitados (sin correo) que ya no están en ninguna sala. Si no se pueden borrar, el juego sigue igual.
  begin
    delete from auth.users where id in (
      select u.id from auth.users u
      where u.is_anonymous and u.created_at<now()-interval '30 days'
        and not exists(select 1 from public.mdu_jugadores j where j.user_id=u.id)
      limit 200);
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
end;
$$;

-- ---------------------------------------------------------------- acciones

-- La versión de tres datos se quita para que no haya dos con el mismo nombre. Quien la llame así sigue entrando a esta.
drop function if exists public.mdu_crear_sala(text,text,text);
drop function if exists private.mdu_crear_sala(text,text,text);

create or replace function private.mdu_crear_sala(p_nombre text,p_modo text,p_duracion text,p_tipo text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_nombre text:=private.mdu_nombre(p_nombre);
  v_duracion text:=case p_tipo when 'turbo' then 'turbo' when 'infinito' then 'infinito' when 'verdad' then 'noche' else p_duracion end;
  v_sala uuid;
  v_codigo text;
  v_jugador uuid;
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if v_nombre is null then return private.mdu_error('nombre_invalido'); end if;
  if coalesce(p_modo,'') not in ('pareja','amigos') or p_tipo not in ('clasico','turbo','infinito','caliente','verdad')
    or (coalesce(p_tipo,'clasico') in ('clasico','caliente') and coalesce(p_duracion,'') not in ('noche','semana','mes')) then
    return private.mdu_error('datos_invalidos');
  end if;
  if p_tipo='caliente' and p_modo<>'pareja' then return private.mdu_error('solo_pareja'); end if;
  if (select count(*) from public.mdu_salas where creada_por=v_user and creada_en>now()-interval '1 hour')>=10 then
    return private.mdu_error('demasiadas_salas');
  end if;
  perform private.mdu_limpiar();
  v_codigo:=private.mdu_codigo_nuevo();
  insert into public.mdu_salas(codigo,modo,duracion,tipo,creada_por) values(v_codigo,p_modo,v_duracion,p_tipo,v_user) returning id into v_sala;
  insert into public.mdu_jugadores(sala_id,user_id,nombre,nombre_norm) values(v_sala,v_user,v_nombre,lower(v_nombre)) returning id into v_jugador;
  update public.mdu_salas set creador_id=v_jugador where id=v_sala;
  return jsonb_build_object('ok',true,'sala',v_sala,'codigo',v_codigo);
end;
$$;

create or replace function private.mdu_empezar(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  v_picantes boolean;
  v_jugador uuid;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'espera' then return private.mdu_error('ya_empezo'); end if;
  if s.creador_id<>yo.id then return private.mdu_error('solo_creador'); end if;
  if private.mdu_activos(p_sala)<2 then return private.mdu_error('faltan_jugadores'); end if;
  v_picantes:=s.modo='pareja' and (select bool_and(acepta_picantes) from public.mdu_jugadores where sala_id=p_sala and salio_en is null);
  if s.tipo='caliente' and not v_picantes then return private.mdu_error('falta_aceptar'); end if;
  update public.mdu_salas set
    estado='jugando',empezada_en=now(),picantes=v_picantes,
    termina_en=case when duracion='infinito' then 'infinity'::timestamptz else now()+private.mdu_plazo(duracion,'partida') end,
    turno_id=case when tipo='verdad' then (select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() limit 1) end,
    turno_desde=now(),rev=rev+1
  where id=p_sala;
  for v_jugador in select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() loop
    perform private.mdu_repartir(p_sala,v_jugador);
  end loop;
  return jsonb_build_object('ok',true);
end;
$$;

-- Cualquiera de la sala termina la partida. Cuenta lo que ya se avisó como cumplido.
create or replace function private.mdu_acabar(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  if (select estado from public.mdu_salas where id=p_sala)<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  perform private.mdu_terminar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Pregunta o reto. La carta del turno es una jugada de alguien para sí: 'aceptada' mientras está en la mesa.
create or replace function private.mdu_turno(p_sala uuid,p_accion text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  g public.mdu_jugadas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.tipo is distinct from 'verdad' or coalesce(p_accion,'') not in ('pregunta','reto','listo','paso','saltar') then return private.mdu_error('datos_invalidos'); end if;
  if s.estado<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  select * into g from public.mdu_jugadas where sala_id=p_sala and estado='aceptada' limit 1;

  if p_accion='saltar' then
    if s.turno_id=yo.id or private.mdu_saltar(s)>now() then return private.mdu_error('aun_no'); end if;
    if g.id is not null then perform private.mdu_cerrar(g.id,'vencida'); end if;
  elsif s.turno_id is distinct from yo.id then return private.mdu_error('no_es_tu_turno');
  elsif p_accion in ('pregunta','reto') then
    if g.id is not null then return private.mdu_error('ya_escogiste'); end if;
    insert into public.mdu_jugadas(sala_id,carta,de,para,estado,vence_en) values(p_sala,private.mdu_escoger(p_sala,p_accion),yo.id,yo.id,'aceptada',s.termina_en);
    update public.mdu_salas set turno_desde=now(),rev=rev+1 where id=p_sala;
    return jsonb_build_object('ok',true);
  elsif g.id is null then return private.mdu_error('falta_escoger');
  elsif p_accion='listo' then
    perform private.mdu_cerrar(g.id,'cumplida');
    update public.mdu_jugadores set cumplidas=cumplidas+1,puntos=puntos+case (select familia from public.mdu_cartas where num=g.carta) when 'pregunta' then 1 else 2 end where id=yo.id;
  else
    perform private.mdu_cerrar(g.id,'pasada');
  end if;

  perform private.mdu_siguiente(p_sala);
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_salir(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  g public.mdu_jugadas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;

  if s.estado='espera' then
    delete from public.mdu_jugadores where id=yo.id;
    if private.mdu_activos(p_sala)=0 then
      delete from public.mdu_salas where id=p_sala;
      return jsonb_build_object('ok',true);
    end if;
  else
    update public.mdu_jugadores set salio_en=now() where id=yo.id;
    delete from public.mdu_manos where jugador_id=yo.id;
    update public.mdu_manos set solo_para=null where sala_id=p_sala and solo_para=yo.id;
    for g in select * from public.mdu_jugadas where sala_id=p_sala and (de=yo.id or para=yo.id) and estado in ('lanzada','aceptada','por_confirmar') loop
      if g.estado='por_confirmar' then
        perform private.mdu_cumplida(g);
      else
        perform private.mdu_cerrar(g.id,'cancelada');
        if g.para=yo.id then perform private.mdu_regresar(g); end if;
      end if;
    end loop;
    if s.estado='jugando' and private.mdu_activos(p_sala)<2 then perform private.mdu_terminar(p_sala);
    elsif s.turno_id=yo.id then perform private.mdu_siguiente(p_sala); end if;
  end if;
  perform private.mdu_heredar(p_sala);
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Igual que antes, pero pasar una carta caliente no quita puntos.
create or replace function private.mdu_responder(p_jugada uuid,p_accion text,p_mano uuid default null,p_datos jsonb default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  g public.mdu_jugadas%rowtype;
  v_verde smallint;
  v_estado text:='aceptada';
  v_trato text:='';
  v_volado text;
  v_para uuid;
  v_problema text;
  v_responder timestamptz;
  v_cumplir timestamptz;
begin
  select * into g from public.mdu_jugadas where id=p_jugada;
  if not found then return private.mdu_error('no_estas'); end if;
  yo:=private.mdu_entrar(g.sala_id);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into g from public.mdu_jugadas where id=p_jugada;
  if g.para<>yo.id then return private.mdu_error('no_es_para_ti'); end if;
  if g.estado<>'lanzada' then return private.mdu_error('ya_respondida'); end if;
  select * into s from public.mdu_salas where id=g.sala_id;
  v_responder:=least(now()+private.mdu_plazo(s.duracion,'responder'),s.termina_en);
  -- Las cartas de varios días (mañana, el sábado…) dan una semana para cumplir.
  v_cumplir:=now()+case when (select noche from public.mdu_cartas where num=g.carta) then private.mdu_plazo(s.duracion,'cumplir')
    else greatest(private.mdu_plazo(s.duracion,'cumplir'),interval '7 days') end;

  if p_accion='acepto' then
    update public.mdu_jugadas set estado='aceptada',vence_en=least(v_cumplir,s.termina_en) where id=g.id;

  elsif p_accion='no' then
    perform private.mdu_cerrar(g.id,'pasada');
    update public.mdu_jugadores set puntos=greatest(0,puntos-private.mdu_castigo(g.carta)) where id=yo.id;
    perform private.mdu_regresar(g);

  elsif p_accion='verde' then
    if g.sin_verde then return private.mdu_error('sin_verde'); end if;
    select carta into v_verde from public.mdu_manos where id=p_mano and jugador_id=yo.id;
    if not found then return private.mdu_error('carta_no_es_tuya'); end if;
    if (select familia from public.mdu_cartas where num=v_verde)<>'verde' then return private.mdu_error('no_es_verde'); end if;

    case v_verde
      when 139 then v_estado:='cancelada';
      when 140 then
        v_estado:='rebotada';
        insert into public.mdu_jugadas(sala_id,carta,de,para,nota,sin_verde,vence_en) values(g.sala_id,g.carta,yo.id,g.de,g.nota,true,v_responder);
      when 142 then v_cumplir:=v_cumplir+interval '24 hours';
      when 144 then
        v_trato:=private.mdu_texto(p_datos->>'trato',120);
        if v_trato='' then return private.mdu_error('falta_trato'); end if;
      when 145 then
        v_para:=private.mdu_uuid(p_datos->>'para');
        if v_para is null or v_para in (yo.id,g.de) then return private.mdu_error('persona_invalida'); end if;
        v_problema:=private.mdu_objetivo(g.sala_id,v_para);
        if v_problema is not null then return private.mdu_error(v_problema); end if;
        v_estado:='suplida';
        insert into public.mdu_jugadas(sala_id,carta,de,para,nota,sin_verde,vence_en) values(g.sala_id,g.carta,g.de,v_para,g.nota,true,v_responder);
      when 146 then
        v_volado:=case when get_byte(extensions.gen_random_bytes(1),0)<128 then 'gana' else 'pierde' end;
        if v_volado='gana' then v_estado:='cancelada'; end if;
      when 147 then
        v_estado:='cancelada';
        update public.mdu_jugadores set escudo_hasta=now()+interval '24 hours' where id=yo.id;
      else null; -- 141, 143, 148, 149 y 150 se aceptan: su efecto llega al cumplirla.
    end case;

    delete from public.mdu_manos where id=p_mano;
    update public.mdu_jugadas set
      estado=v_estado,respuesta=v_verde,trato=v_trato,volado=v_volado,
      vence_en=case when v_estado='aceptada' then least(v_cumplir,s.termina_en) else vence_en end,
      cerrada_en=case when v_estado='aceptada' then null else clock_timestamp() end
    where id=g.id;

  else
    return private.mdu_error('datos_invalidos');
  end if;

  perform private.mdu_tocar(g.sala_id);
  return jsonb_build_object('ok',true,'volado',v_volado);
end;
$$;

create or replace function private.mdu_cumplir(p_jugada uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  g public.mdu_jugadas%rowtype;
  s public.mdu_salas%rowtype;
begin
  select * into g from public.mdu_jugadas where id=p_jugada;
  if not found then return private.mdu_error('no_estas'); end if;
  yo:=private.mdu_entrar(g.sala_id);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into g from public.mdu_jugadas where id=p_jugada;
  if g.para<>yo.id then return private.mdu_error('no_es_para_ti'); end if;
  if g.de=g.para then return private.mdu_error('datos_invalidos'); end if;
  if g.estado<>'aceptada' then return private.mdu_error('ya_cerrada'); end if;
  if g.rechazos>0 then
    perform private.mdu_cumplida(g);
  else
    select * into s from public.mdu_salas where id=g.sala_id;
    update public.mdu_jugadas set estado='por_confirmar',vence_en=least(now()+private.mdu_plazo(s.duracion,'confirmar'),s.termina_en) where id=g.id;
  end if;
  perform private.mdu_tocar(g.sala_id);
  return jsonb_build_object('ok',true,'cerrada',g.rechazos>0);
end;
$$;

-- Iguales que antes, con el modo, la meta y el turno.
create or replace function private.mdu_estado(p_sala uuid,p_rev bigint default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  select * into yo from public.mdu_jugadores where sala_id=p_sala and user_id=auth.uid() and salio_en is null;
  if not found then
    return private.mdu_error(case when p_sala is null or exists(select 1 from public.mdu_salas where id=p_sala) then 'no_estas' else 'sala_borrada' end);
  end if;
  if private.mdu_hay_vencidos(p_sala) then yo:=private.mdu_entrar(p_sala); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if not found then return private.mdu_error('sala_borrada'); end if;
  if p_rev=s.rev then return jsonb_build_object('ok',true,'sinCambios',true,'rev',s.rev,'ahora',now()); end if;

  return jsonb_build_object(
    'ok',true,'rev',s.rev,'ahora',now(),
    'sala',jsonb_build_object(
      'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'tipo',coalesce(s.tipo,'clasico'),'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,
      'empezada',s.empezada_en,'termina',case when isfinite(s.termina_en) then s.termina_en end,'meta',private.mdu_meta(s.duracion),
      'turno',s.turno_id,'saltar',case when s.turno_id is not null then private.mdu_saltar(s) end,'soyCreador',s.creador_id=yo.id,
      'revancha',(select r.codigo from public.mdu_salas r where r.id=s.revancha_id)),
    'yo',jsonb_build_object(
      'id',yo.id,'nombre',yo.nombre,'puntos',yo.puntos,'aceptaPicantes',yo.acepta_picantes,
      'escudoHasta',case when yo.escudo_hasta>now() then yo.escudo_hasta end,
      'proximaCarta',case when s.estado='jugando' then yo.robo_desde+private.mdu_plazo(s.duracion,'robo') end),
    'jugadores',(select jsonb_agg(jsonb_build_object(
        'id',j.id,'nombre',j.nombre,'puntos',j.puntos,'cumplidas',j.cumplidas,
        'cartas',(select count(*) from public.mdu_manos m where m.jugador_id=j.id),
        'pendientes',private.mdu_pendientes(j.id),
        'escudo',coalesce(j.escudo_hasta>now(),false),
        'creador',j.id=s.creador_id,'activo',j.salio_en is null,'aceptaPicantes',j.acepta_picantes
      ) order by j.unido_en) from public.mdu_jugadores j where j.sala_id=s.id and (j.salio_en is null or s.estado<>'espera')),
    'mano',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'carta',m.carta,'soloPara',m.solo_para) order by m.recibida_en,m.id)
      from public.mdu_manos m where m.jugador_id=yo.id),'[]'::jsonb),
    'jugadas',coalesce((select jsonb_agg(jsonb_build_object(
        'id',g.id,'carta',g.carta,'de',g.de,'para',g.para,'nota',g.nota,'estado',g.estado,'respuesta',g.respuesta,
        'sinVerde',g.sin_verde,'trato',g.trato,'volado',g.volado,'rechazos',g.rechazos,
        'creada',g.creada_en,'vence',g.vence_en,'cerrada',g.cerrada_en
      ) order by coalesce(g.cerrada_en,'infinity') desc,g.creada_en desc)
      from (
        (select * from public.mdu_jugadas where sala_id=s.id and estado in ('lanzada','aceptada','por_confirmar'))
        union all
        (select * from public.mdu_jugadas where sala_id=s.id and estado not in ('lanzada','aceptada','por_confirmar') order by cerrada_en desc limit 20)
      ) g),'[]'::jsonb)
  );
end;
$$;

create or replace function private.mdu_mis_salas()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  return jsonb_build_object('ok',true,'salas',coalesce((
    select jsonb_agg(x.fila order by x.orden desc) from (
      select coalesce(s.empezada_en,s.creada_en) as orden, jsonb_build_object(
        'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'tipo',coalesce(s.tipo,'clasico'),'duracion',s.duracion,
        'estado',case when s.estado='jugando' and s.termina_en<=now() then 'terminada' else s.estado end,
        'termina',case when isfinite(s.termina_en) then s.termina_en end,
        'con',coalesce((select jsonb_agg(o.nombre order by o.unido_en) from public.mdu_jugadores o where o.sala_id=s.id and o.id<>j.id and o.salio_en is null),'[]'::jsonb),
        'porResponder',(select count(*) from public.mdu_jugadas g where g.estado='lanzada' and g.vence_en>now() and g.para=j.id)
      ) as fila
      from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id
      where j.user_id=v_user and j.salio_en is null and (s.estado='espera' or s.termina_en>now()-interval '7 days')
      order by orden desc limit 20
    ) x),'[]'::jsonb));
end;
$$;

create or replace function private.mdu_revancha(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  v_codigo text;
  r jsonb;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'terminada' then return private.mdu_error('no_ha_terminado'); end if;
  select codigo into v_codigo from public.mdu_salas where id=s.revancha_id;
  if v_codigo is not null then return private.mdu_unirse(v_codigo,yo.nombre); end if;
  r:=private.mdu_crear_sala(yo.nombre,s.modo,s.duracion,s.tipo);
  if (r->>'ok')::boolean then
    update public.mdu_salas set revancha_id=(r->>'sala')::uuid,rev=rev+1 where id=p_sala;
    update public.mdu_salas set titulo=s.titulo where id=(r->>'sala')::uuid;
  end if;
  return r;
end;
$$;

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_crear_sala(p_nombre text,p_modo text,p_duracion text,p_tipo text default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_crear_sala(p_nombre,p_modo,p_duracion,p_tipo) $$;
create or replace function public.mdu_acabar(p_sala uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_acabar(p_sala) $$;
create or replace function public.mdu_turno(p_sala uuid,p_accion text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_turno(p_sala,p_accion) $$;

-- Permisos: todo cerrado, y abierto solo lo que tiene puerta pública, solo con sesión.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as firma from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname in ('public','private') and p.proname like 'mdu\_%'
  loop
    execute format('revoke all on function %s from public,anon,authenticated',f.firma);
  end loop;
  for f in select p.oid::regprocedure as firma from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname in ('public','private') and p.proname in (
      select q.proname from pg_catalog.pg_proc q join pg_catalog.pg_namespace m on m.oid=q.pronamespace where m.nspname='public' and q.proname like 'mdu\_%')
  loop
    execute format('grant execute on function %s to authenticated',f.firma);
  end loop;
end $$;

commit;
