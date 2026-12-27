-- Me Debes Una (velcoregames.com/me-debes-una): salas, cartas y jugadas.
-- Todas las reglas viven aquí: el celular solo pide acciones y muestra el estado.
-- No toca tablas ni funciones vg_*. Se puede aplicar más de una vez.
-- El bloque de cartas se genera con juegos/me-debes-una/herramientas/cartas-a-sql.mjs

begin;

create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- tablas

create table if not exists public.mdu_cartas (
  num smallint primary key,
  familia text not null check (familia in ('favor','mando','juntos','carino','reto','verde')),
  modo text not null check (modo in ('todos','pareja','amigos')),
  picante boolean not null default false,
  noche boolean not null default true,
  nombre text not null,
  activa boolean not null default true
);

create table if not exists public.mdu_salas (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique check (codigo ~ '^[A-HJKM-Z2-9]{5}$'),
  modo text not null check (modo in ('pareja','amigos')),
  duracion text not null check (duracion in ('noche','semana','mes')),
  estado text not null default 'espera' check (estado in ('espera','jugando','terminada')),
  picantes boolean not null default false,
  creador_id uuid,
  creada_por uuid references auth.users(id) on delete set null,
  revancha_id uuid references public.mdu_salas(id) on delete set null,
  rev bigint not null default 1,
  creada_en timestamptz not null default now(),
  empezada_en timestamptz,
  termina_en timestamptz
);
create index if not exists mdu_salas_creada_por_idx on public.mdu_salas(creada_por,creada_en);
create index if not exists mdu_salas_revancha_idx on public.mdu_salas(revancha_id);

create table if not exists public.mdu_jugadores (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid not null references public.mdu_salas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 16),
  nombre_norm text not null,
  puntos integer not null default 0 check (puntos >= 0),
  cumplidas integer not null default 0,
  acepta_picantes boolean not null default false,
  escudo_hasta timestamptz,
  robo_desde timestamptz,
  unido_en timestamptz not null default clock_timestamp(),
  salio_en timestamptz,
  unique (sala_id,user_id)
);
create unique index if not exists mdu_jugadores_nombre_idx on public.mdu_jugadores(sala_id,nombre_norm) where salio_en is null;
create index if not exists mdu_jugadores_user_idx on public.mdu_jugadores(user_id);

create table if not exists public.mdu_manos (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid not null references public.mdu_salas(id) on delete cascade,
  jugador_id uuid not null references public.mdu_jugadores(id) on delete cascade,
  carta smallint not null references public.mdu_cartas(num),
  solo_para uuid references public.mdu_jugadores(id) on delete set null,
  recibida_en timestamptz not null default clock_timestamp()
);
create index if not exists mdu_manos_sala_idx on public.mdu_manos(sala_id,carta);
create index if not exists mdu_manos_jugador_idx on public.mdu_manos(jugador_id);
create index if not exists mdu_manos_solo_para_idx on public.mdu_manos(solo_para);

create table if not exists public.mdu_jugadas (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid not null references public.mdu_salas(id) on delete cascade,
  carta smallint not null references public.mdu_cartas(num),
  de uuid not null references public.mdu_jugadores(id) on delete cascade,
  para uuid not null references public.mdu_jugadores(id) on delete cascade,
  solo_para uuid references public.mdu_jugadores(id) on delete set null,
  nota text not null default '',
  estado text not null default 'lanzada' check (estado in (
    'lanzada','aceptada','por_confirmar',
    'cumplida','cancelada','rebotada','suplida','pasada','vencida','no_cumplida','terminada')),
  respuesta smallint,
  sin_verde boolean not null default false,
  trato text not null default '',
  volado text check (volado in ('gana','pierde')),
  rechazos smallint not null default 0,
  creada_en timestamptz not null default clock_timestamp(),
  vence_en timestamptz not null,
  cerrada_en timestamptz
);
create index if not exists mdu_jugadas_sala_idx on public.mdu_jugadas(sala_id,estado);
create index if not exists mdu_jugadas_de_idx on public.mdu_jugadas(de);
create index if not exists mdu_jugadas_para_idx on public.mdu_jugadas(para);
create index if not exists mdu_jugadas_solo_para_idx on public.mdu_jugadas(solo_para);

create table if not exists public.mdu_intentos (
  user_id uuid not null references auth.users(id) on delete cascade,
  en timestamptz not null default clock_timestamp()
);
create index if not exists mdu_intentos_idx on public.mdu_intentos(user_id,en);

do $$
declare t text;
begin
  foreach t in array array['mdu_cartas','mdu_salas','mdu_jugadores','mdu_manos','mdu_jugadas','mdu_intentos'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('drop policy if exists "sin acceso directo" on public.%I',t);
    execute format('create policy "sin acceso directo" on public.%I as restrictive for all to anon,authenticated using (false) with check (false)',t);
  end loop;
end $$;

-- ---------------------------------------------------------------- cartas

-- cartas:inicio
insert into public.mdu_cartas(num,familia,modo,picante,noche,nombre) values
  (1,'favor','todos',false,true,'El Antojo'),
  (2,'favor','todos',false,true,'El Sazón'),
  (3,'favor','todos',false,false,'El Cafecito'),
  (4,'favor','todos',false,true,'Los Trastes'),
  (5,'favor','todos',false,true,'El Repartidor'),
  (6,'favor','todos',false,true,'La Última Rebanada'),
  (7,'favor','todos',false,true,'El Chofer'),
  (8,'favor','todos',false,true,'El Mandado'),
  (9,'favor','pareja',false,true,'El Masaje'),
  (10,'favor','todos',false,true,'El Cargador'),
  (11,'favor','todos',false,false,'La Cama de Hotel'),
  (12,'favor','todos',false,true,'El Vaso de Agua'),
  (13,'favor','todos',false,false,'La Basura'),
  (14,'favor','pareja',false,false,'El Desayuno'),
  (15,'favor','todos',false,false,'El Trámite'),
  (16,'favor','todos',false,true,'La Bolsa Pesada'),
  (17,'favor','todos',false,false,'La Lavadora'),
  (18,'favor','todos',false,false,'El Despertador'),
  (19,'favor','todos',false,false,'El Postre'),
  (20,'favor','todos',false,false,'El Guardarropa'),
  (21,'favor','todos',false,true,'La Sesión'),
  (22,'favor','todos',false,true,'Soporte Técnico'),
  (23,'favor','todos',false,true,'El Mejor Lugar'),
  (24,'favor','todos',false,false,'La Fila'),
  (25,'favor','todos',false,true,'La Botana'),
  (26,'favor','todos',false,true,'El Cuidador'),
  (27,'favor','todos',false,false,'La Agenda'),
  (28,'favor','todos',false,true,'La Siesta'),
  (29,'mando','todos',false,true,'El Control'),
  (30,'mando','todos',false,true,'La Rocola'),
  (31,'mando','todos',false,true,'El Menú'),
  (32,'mando','todos',false,true,'El Clima'),
  (33,'mando','todos',false,true,'La Razón'),
  (34,'mando','todos',false,true,'El Silencio'),
  (35,'mando','todos',false,true,'El Apodo'),
  (36,'mando','todos',false,true,'El Director'),
  (37,'mando','todos',false,true,'La Hora'),
  (38,'mando','todos',false,true,'El Peinado'),
  (39,'mando','todos',false,true,'El Fondo de Pantalla'),
  (40,'mando','todos',false,false,'El Sábado'),
  (41,'mando','todos',false,true,'La Ruta'),
  (42,'mando','todos',false,true,'La Película'),
  (43,'mando','todos',false,true,'El Lado Bueno'),
  (44,'mando','pareja',false,true,'La Cobija'),
  (45,'mando','amigos',false,true,'El Juez'),
  (46,'mando','todos',false,true,'La Palabra Prohibida'),
  (47,'mando','todos',false,true,'El Semáforo'),
  (48,'mando','todos',false,true,'El Accesorio'),
  (49,'mando','todos',false,true,'El Título'),
  (50,'mando','todos',false,true,'El Volumen'),
  (51,'mando','todos',false,true,'El Experimento'),
  (52,'mando','todos',false,true,'La Primera Fila'),
  (53,'mando','todos',false,true,'La Libre'),
  (54,'mando','amigos',false,true,'El Nombre del Grupo'),
  (55,'juntos','todos',false,true,'El Modo Avión'),
  (56,'juntos','todos',false,true,'La Caminata'),
  (57,'juntos','todos',false,true,'El Aprendiz'),
  (58,'juntos','todos',false,true,'La Receta'),
  (59,'juntos','todos',false,false,'El Turista'),
  (60,'juntos','todos',false,true,'El Picnic'),
  (61,'juntos','todos',false,true,'La Revancha'),
  (62,'juntos','todos',false,false,'El Amanecer'),
  (63,'juntos','todos',false,true,'El Álbum'),
  (64,'juntos','todos',false,true,'La Cápsula'),
  (65,'juntos','todos',false,true,'El Maratón'),
  (66,'juntos','todos',false,true,'El Karaoke'),
  (67,'juntos','todos',false,false,'El Mercado'),
  (68,'juntos','todos',false,true,'La Lista'),
  (69,'juntos','todos',false,true,'El Retrato'),
  (70,'juntos','todos',false,true,'El Entrenador'),
  (71,'juntos','todos',false,false,'El Cajón'),
  (72,'juntos','todos',false,true,'El Cine'),
  (73,'juntos','todos',false,true,'La Fogata'),
  (74,'juntos','todos',false,true,'El Rompecabezas'),
  (75,'juntos','todos',false,true,'La Foto Repetida'),
  (76,'juntos','todos',false,false,'El Domingo'),
  (77,'juntos','todos',false,false,'La Primera Vez'),
  (78,'juntos','todos',false,false,'La Buena Obra'),
  (79,'juntos','todos',false,true,'Las Estrellas'),
  (80,'juntos','todos',false,true,'La Pista'),
  (81,'carino','pareja',false,true,'El Abrazo'),
  (82,'carino','pareja',false,true,'La Carta'),
  (83,'carino','pareja',false,true,'El Piropo'),
  (84,'carino','pareja',false,false,'La Primera Cita'),
  (85,'carino','pareja',false,true,'El Beso'),
  (86,'carino','pareja',false,true,'La Cucharita'),
  (87,'carino','pareja',false,true,'La Serenata'),
  (88,'carino','pareja',false,true,'La Tregua'),
  (89,'carino','pareja',false,true,'El Recadito'),
  (90,'carino','pareja',false,true,'Las Flores'),
  (91,'carino','pareja',false,true,'El Recuerdo'),
  (92,'carino','pareja',false,true,'La Mano'),
  (93,'carino','pareja',false,true,'El Brindis'),
  (94,'carino','pareja',false,true,'Nuestra Canción'),
  (95,'carino','pareja',false,true,'El Baile Lento'),
  (96,'carino','pareja',false,true,'Los Cinco Motivos'),
  (97,'carino','pareja',true,true,'El Masaje Largo'),
  (98,'carino','pareja',true,true,'La Vela'),
  (99,'carino','pareja',true,true,'El Susurro'),
  (100,'carino','pareja',true,true,'El Beso Lento'),
  (101,'carino','pareja',true,true,'El Modelito'),
  (102,'carino','pareja',true,true,'La Regadera'),
  (103,'carino','pareja',true,true,'La Pregunta Atrevida'),
  (104,'carino','pareja',true,true,'La Noche Mía'),
  (105,'reto','amigos',false,true,'La Nota de Voz'),
  (106,'reto','todos',false,true,'El Narrador'),
  (107,'reto','todos',false,true,'El Personaje'),
  (108,'reto','todos',false,true,'El Estado'),
  (109,'reto','todos',false,true,'La Estatua'),
  (110,'reto','todos',false,true,'La Rima'),
  (111,'reto','todos',false,true,'La Coreografía'),
  (112,'reto','amigos',false,true,'El Presentador'),
  (113,'reto','todos',false,true,'La Mano Contraria'),
  (114,'reto','todos',false,true,'El Vendedor'),
  (115,'reto','todos',false,true,'Sin Reír'),
  (116,'reto','todos',false,true,'El Meme'),
  (117,'reto','todos',false,true,'El Trabalenguas'),
  (118,'reto','amigos',false,true,'La Imitación'),
  (119,'reto','todos',false,true,'Puros Emojis'),
  (120,'reto','todos',false,true,'El Doblaje'),
  (121,'reto','todos',false,true,'El Chiste Malo'),
  (122,'reto','todos',false,true,'La Reverencia'),
  (123,'reto','todos',false,true,'El Flamingo'),
  (124,'reto','amigos',false,true,'La Ronda de Halagos'),
  (125,'reto','todos',false,true,'El Superhéroe'),
  (126,'reto','todos',false,true,'El Noticiero'),
  (127,'reto','todos',false,true,'El Minuto de Arte'),
  (128,'reto','amigos',false,true,'El Arqueólogo'),
  (129,'reto','todos',false,true,'La Mímica'),
  (130,'reto','todos',false,true,'El Mudo'),
  (131,'reto','todos',false,true,'El Comercial'),
  (132,'reto','todos',false,true,'La Confesión'),
  (133,'reto','todos',false,true,'El Robot'),
  (134,'reto','amigos',false,true,'El Póster'),
  (135,'reto','todos',false,true,'El Equilibrista'),
  (136,'reto','todos',false,true,'La Pasarela'),
  (137,'reto','todos',false,true,'El Poeta'),
  (138,'reto','todos',false,true,'El No Cumpleaños'),
  (139,'verde','todos',false,true,'El Nel'),
  (140,'verde','todos',false,true,'El Rebote'),
  (141,'verde','todos',false,true,'El Ratero'),
  (142,'verde','todos',false,false,'El Mañana'),
  (143,'verde','todos',false,true,'El Dos por Uno'),
  (144,'verde','todos',false,true,'El Regateo'),
  (145,'verde','amigos',false,true,'El Suplente'),
  (146,'verde','todos',false,true,'El Volado'),
  (147,'verde','todos',false,true,'El Escudo'),
  (148,'verde','todos',false,true,'El Trueque'),
  (149,'verde','amigos',false,true,'La Bola'),
  (150,'verde','todos',false,true,'El Recibo')
on conflict (num) do update set familia=excluded.familia,modo=excluded.modo,picante=excluded.picante,noche=excluded.noche,nombre=excluded.nombre,activa=true;
update public.mdu_cartas set activa=false where num not in (1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150);
-- cartas:fin

-- ---------------------------------------------------------------- piezas internas

create or replace function private.mdu_error(p_code text)
returns jsonb language sql immutable set search_path='' as $$
  select jsonb_build_object('ok',false,'code',p_code)
$$;

create or replace function private.mdu_plazo(p_duracion text,p_cual text)
returns interval language sql immutable set search_path='' as $$
  select case p_cual
    when 'partida' then case p_duracion when 'noche' then interval '8 hours' when 'semana' then interval '7 days' else interval '30 days' end
    when 'responder' then case p_duracion when 'noche' then interval '30 minutes' else interval '24 hours' end
    when 'cumplir' then case p_duracion when 'noche' then interval '8 hours' when 'semana' then interval '3 days' else interval '7 days' end
    when 'confirmar' then interval '24 hours'
  end
$$;

-- Nombre limpio, o null si no sirve.
create or replace function private.mdu_nombre(p_nombre text)
returns text language sql immutable set search_path='' as $$
  select case when char_length(n) between 2 and 16 and n ~ '[[:alnum:]]' and n !~ '[[:cntrl:]]' then n end
  from (select btrim(regexp_replace(regexp_replace(coalesce(p_nombre,''),U&'[\200B-\200F\202A-\202E\2060-\2064\FEFF]','','g'),' +',' ','g')) as n) x
$$;

-- Texto libre corto en una sola línea.
create or replace function private.mdu_texto(p_texto text,p_max integer)
returns text language sql immutable set search_path='' as $$
  select btrim(left(btrim(regexp_replace(regexp_replace(left(coalesce(p_texto,''),2000),U&'[\202A-\202E\2066-\2069]','','g'),'[[:space:][:cntrl:]]+',' ','g')),p_max))
$$;

create or replace function private.mdu_uuid(p_texto text)
returns uuid language sql immutable set search_path='' as $$
  select case when p_texto ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then p_texto::uuid end
$$;

create or replace function private.mdu_codigo_nuevo()
returns text language plpgsql volatile set search_path='' as $$
declare
  v_letras constant text:='ABCDEFGHJKMNOPQRSTUVWXYZ23456789';
  v_azar bytea;
  v_codigo text;
begin
  loop
    v_azar:=extensions.gen_random_bytes(5);
    v_codigo:='';
    for i in 0..4 loop v_codigo:=v_codigo||substr(v_letras,(get_byte(v_azar,i) & 31)+1,1); end loop;
    exit when not exists(select 1 from public.mdu_salas where codigo=v_codigo);
  end loop;
  return v_codigo;
end;
$$;

create or replace function private.mdu_activos(p_sala uuid)
returns integer language sql stable set search_path='' as $$
  select count(*)::integer from public.mdu_jugadores where sala_id=p_sala and salio_en is null
$$;

create or replace function private.mdu_tocar(p_sala uuid)
returns void language sql volatile set search_path='' as $$
  update public.mdu_salas set rev=rev+1 where id=p_sala
$$;

-- Da una carta al azar: primero las que nadie tiene, luego las menos usadas en la sala.
create or replace function private.mdu_robar(p_sala uuid,p_jugador uuid,p_familia text,p_solo_para uuid default null)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_activos integer:=private.mdu_activos(p_sala);
  v_carta smallint;
begin
  select * into s from public.mdu_salas where id=p_sala;
  select c.num into v_carta
  from public.mdu_cartas c
  where c.activa
    and c.modo in ('todos',s.modo)
    and (not c.picante or s.picantes)
    and (s.duracion<>'noche' or c.noche)
    and (c.num<>145 or v_activos>=3)
    and case when p_familia='accion' then c.familia<>'verde' else c.familia=p_familia end
  order by
    (select count(*) from public.mdu_manos m where m.sala_id=p_sala and m.carta=c.num)
      +(select count(*) from public.mdu_jugadas g where g.sala_id=p_sala and g.carta=c.num and g.estado in ('lanzada','aceptada','por_confirmar')),
    (select count(*) from public.mdu_jugadas g where g.sala_id=p_sala and (g.carta=c.num or g.respuesta=c.num)),
    random()
  limit 1;
  if v_carta is not null then
    insert into public.mdu_manos(sala_id,jugador_id,carta,solo_para) values(p_sala,p_jugador,v_carta,p_solo_para);
  end if;
end;
$$;

create or replace function private.mdu_robar_azar(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
begin
  if (select count(*) from public.mdu_manos where jugador_id=p_jugador)<10 then
    perform private.mdu_robar(p_sala,p_jugador,case when random()<0.2 then 'verde' else 'accion' end);
  end if;
end;
$$;

create or replace function private.mdu_repartir(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  v_modo text;
  v_familia text;
begin
  select modo into v_modo from public.mdu_salas where id=p_sala;
  foreach v_familia in array case v_modo
    when 'pareja' then array['favor','mando','juntos','carino','reto','verde']
    else array['favor','mando','juntos','reto','reto','verde'] end
  loop
    perform private.mdu_robar(p_sala,p_jugador,v_familia);
  end loop;
  update public.mdu_jugadores set robo_desde=now() where id=p_jugador;
end;
$$;

-- La carta vuelve a la mano de quien la lanzó, si sigue en la sala.
create or replace function private.mdu_regresar(g public.mdu_jugadas)
returns void language sql volatile set search_path='' as $$
  insert into public.mdu_manos(sala_id,jugador_id,carta,solo_para)
  select g.sala_id,j.id,g.carta,(select x.id from public.mdu_jugadores x where x.id=g.solo_para and x.salio_en is null)
  from public.mdu_jugadores j where j.id=g.de and j.salio_en is null
$$;

create or replace function private.mdu_cerrar(p_jugada uuid,p_estado text)
returns void language sql volatile set search_path='' as $$
  update public.mdu_jugadas set estado=p_estado,cerrada_en=clock_timestamp() where id=p_jugada
$$;

-- Reparte puntos y premios de una carta cumplida.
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
  if v_duracion='noche' and exists(select 1 from public.mdu_jugadores where id=g.de and salio_en is null) then
    perform private.mdu_robar_azar(g.sala_id,g.de);
  end if;
end;
$$;

create or replace function private.mdu_terminar(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare g public.mdu_jugadas%rowtype;
begin
  for g in select * from public.mdu_jugadas where sala_id=p_sala and estado='por_confirmar' loop
    perform private.mdu_cumplida(g);
  end loop;
  update public.mdu_jugadas set estado='terminada',cerrada_en=clock_timestamp() where sala_id=p_sala and estado in ('lanzada','aceptada');
  update public.mdu_salas set estado='terminada',termina_en=least(termina_en,now()),rev=rev+1 where id=p_sala;
end;
$$;

create or replace function private.mdu_hay_vencidos(p_sala uuid)
returns boolean language sql stable set search_path='' as $$
  select exists(
    select 1 from public.mdu_salas s where s.id=p_sala and s.estado='jugando' and (
      s.termina_en<=now()
      or exists(select 1 from public.mdu_jugadas g where g.sala_id=s.id and g.estado in ('lanzada','aceptada','por_confirmar') and g.vence_en<=now())
      or (s.duracion<>'noche' and exists(select 1 from public.mdu_jugadores j where j.sala_id=s.id and j.salio_en is null and j.robo_desde<=now()-interval '24 hours'))
    ))
$$;

-- El reloj del juego: no hay procesos de fondo, cada visita pone la sala al día.
-- Quien la llame ya debe tener bloqueada la fila de la sala.
create or replace function private.mdu_poner_al_dia(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  g public.mdu_jugadas%rowtype;
  j public.mdu_jugadores%rowtype;
  v_dias integer;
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
      update public.mdu_jugadores set puntos=greatest(0,puntos-1) where id=g.para;
      perform private.mdu_regresar(g);
    else
      perform private.mdu_cumplida(g);
    end if;
  end loop;

  if s.termina_en<=now() then
    perform private.mdu_terminar(p_sala);
    return;
  end if;

  if s.duracion<>'noche' then
    for j in select * from public.mdu_jugadores where sala_id=p_sala and salio_en is null and robo_desde<=now()-interval '24 hours' order by unido_en loop
      v_dias:=floor(extract(epoch from now()-j.robo_desde)/86400)::integer;
      for i in 1..least(v_dias,10) loop perform private.mdu_robar_azar(p_sala,j.id); end loop;
      update public.mdu_jugadores set robo_desde=robo_desde+v_dias*interval '24 hours' where id=j.id;
    end loop;
  end if;
  perform private.mdu_tocar(p_sala);
end;
$$;

-- Bloquea la sala, la pone al día y regresa a quien está llamando (null si no está en ella).
create or replace function private.mdu_entrar(p_sala uuid)
returns public.mdu_jugadores language plpgsql volatile set search_path='' as $$
declare j public.mdu_jugadores%rowtype;
begin
  if not exists(select 1 from public.mdu_jugadores where sala_id=p_sala and user_id=auth.uid() and salio_en is null) then return null; end if;
  perform 1 from public.mdu_salas where id=p_sala for update;
  perform private.mdu_poner_al_dia(p_sala);
  select * into j from public.mdu_jugadores where sala_id=p_sala and user_id=auth.uid() and salio_en is null;
  return j;
end;
$$;

create or replace function private.mdu_pendientes(p_jugador uuid)
returns integer language sql stable set search_path='' as $$
  select count(*)::integer from public.mdu_jugadas where para=p_jugador and estado in ('lanzada','aceptada')
$$;

-- ¿Se le puede lanzar una carta a esta persona? null = sí.
create or replace function private.mdu_objetivo(p_sala uuid,p_para uuid)
returns text language plpgsql stable set search_path='' as $$
declare j public.mdu_jugadores%rowtype;
begin
  select * into j from public.mdu_jugadores where id=p_para and sala_id=p_sala and salio_en is null;
  if not found then return 'persona_invalida'; end if;
  if j.escudo_hasta>now() then return 'tiene_escudo'; end if;
  if private.mdu_pendientes(j.id)>=2 then return 'ya_tiene_dos'; end if;
  return null;
end;
$$;

create or replace function private.mdu_limpiar()
returns void language plpgsql volatile set search_path='' as $$
begin
  delete from public.mdu_salas where id in (
    select id from public.mdu_salas
    where (estado<>'espera' and termina_en<now()-interval '30 days') or (estado='espera' and creada_en<now()-interval '7 days')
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

-- Al repetir todas las migraciones, 20261228 ya dejó una versión con cuatro datos: se quita y esa migración la vuelve a poner.
drop function if exists public.mdu_crear_sala(text,text,text,text);
drop function if exists private.mdu_crear_sala(text,text,text,text);
create or replace function private.mdu_crear_sala(p_nombre text,p_modo text,p_duracion text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_nombre text:=private.mdu_nombre(p_nombre);
  v_sala uuid;
  v_codigo text;
  v_jugador uuid;
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if v_nombre is null then return private.mdu_error('nombre_invalido'); end if;
  if coalesce(p_modo,'') not in ('pareja','amigos') or coalesce(p_duracion,'') not in ('noche','semana','mes') then
    return private.mdu_error('datos_invalidos');
  end if;
  if (select count(*) from public.mdu_salas where creada_por=v_user and creada_en>now()-interval '1 hour')>=10 then
    return private.mdu_error('demasiadas_salas');
  end if;
  perform private.mdu_limpiar();
  v_codigo:=private.mdu_codigo_nuevo();
  insert into public.mdu_salas(codigo,modo,duracion,creada_por) values(v_codigo,p_modo,p_duracion,v_user) returning id into v_sala;
  insert into public.mdu_jugadores(sala_id,user_id,nombre,nombre_norm) values(v_sala,v_user,v_nombre,lower(v_nombre)) returning id into v_jugador;
  update public.mdu_salas set creador_id=v_jugador where id=v_sala;
  return jsonb_build_object('ok',true,'sala',v_sala,'codigo',v_codigo);
end;
$$;

create or replace function private.mdu_unirse(p_codigo text,p_nombre text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_nombre text:=private.mdu_nombre(p_nombre);
  v_codigo text:=translate(regexp_replace(upper(left(coalesce(p_codigo,''),40)),'[^A-Z0-9]','','g'),'0','O');
  s public.mdu_salas%rowtype;
  j public.mdu_jugadores%rowtype;
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if (select count(*) from public.mdu_intentos where user_id=v_user and en>now()-interval '10 minutes')>=10 then
    return private.mdu_error('demasiados_intentos');
  end if;
  select * into s from public.mdu_salas where codigo=v_codigo for update;
  if not found then
    insert into public.mdu_intentos(user_id) values(v_user);
    return private.mdu_error('codigo_no_existe');
  end if;
  perform private.mdu_poner_al_dia(s.id);
  select * into s from public.mdu_salas where id=s.id;

  select * into j from public.mdu_jugadores where sala_id=s.id and user_id=v_user;
  if found then
    if j.salio_en is not null then return private.mdu_error('ya_saliste'); end if;
    return jsonb_build_object('ok',true,'sala',s.id,'codigo',s.codigo);
  end if;
  if s.estado='terminada' then return private.mdu_error('sala_terminada'); end if;
  if private.mdu_activos(s.id)>=(case s.modo when 'pareja' then 2 else 10 end) then return private.mdu_error('sala_llena'); end if;
  if v_nombre is null then return private.mdu_error('nombre_invalido'); end if;
  if exists(select 1 from public.mdu_jugadores where sala_id=s.id and nombre_norm=lower(v_nombre) and salio_en is null) then
    return private.mdu_error('nombre_repetido');
  end if;
  insert into public.mdu_jugadores(sala_id,user_id,nombre,nombre_norm) values(s.id,v_user,v_nombre,lower(v_nombre)) returning * into j;
  if s.estado='jugando' then perform private.mdu_repartir(s.id,j.id); end if;
  perform private.mdu_tocar(s.id);
  return jsonb_build_object('ok',true,'sala',s.id,'codigo',s.codigo);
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
        'id',s.id,'codigo',s.codigo,'modo',s.modo,'duracion',s.duracion,
        'estado',case when s.estado='jugando' and s.termina_en<=now() then 'terminada' else s.estado end,
        'termina',s.termina_en,
        'con',coalesce((select jsonb_agg(o.nombre order by o.unido_en) from public.mdu_jugadores o where o.sala_id=s.id and o.id<>j.id and o.salio_en is null),'[]'::jsonb),
        'porResponder',(select count(*) from public.mdu_jugadas g where g.estado='lanzada' and g.vence_en>now() and g.para=j.id)
      ) as fila
      from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id
      where j.user_id=v_user and j.salio_en is null and (s.estado='espera' or s.termina_en>now()-interval '7 days')
      order by orden desc limit 20
    ) x),'[]'::jsonb));
end;
$$;

create or replace function private.mdu_estado(p_sala uuid,p_rev bigint default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  select * into yo from public.mdu_jugadores where sala_id=p_sala and user_id=auth.uid() and salio_en is null;
  if not found then return private.mdu_error('no_estas'); end if;
  if private.mdu_hay_vencidos(p_sala) then yo:=private.mdu_entrar(p_sala); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if p_rev=s.rev then return jsonb_build_object('ok',true,'sinCambios',true,'rev',s.rev,'ahora',now()); end if;

  return jsonb_build_object(
    'ok',true,'rev',s.rev,'ahora',now(),
    'sala',jsonb_build_object(
      'id',s.id,'codigo',s.codigo,'modo',s.modo,'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,
      'empezada',s.empezada_en,'termina',s.termina_en,'soyCreador',s.creador_id=yo.id,
      'revancha',(select r.codigo from public.mdu_salas r where r.id=s.revancha_id)),
    'yo',jsonb_build_object(
      'id',yo.id,'nombre',yo.nombre,'puntos',yo.puntos,'aceptaPicantes',yo.acepta_picantes,
      'escudoHasta',case when yo.escudo_hasta>now() then yo.escudo_hasta end,
      'proximaCarta',case when s.estado='jugando' and s.duracion<>'noche' then yo.robo_desde+interval '24 hours' end),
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

create or replace function private.mdu_picantes(p_sala uuid,p_acepto boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.modo<>'pareja' then return private.mdu_error('solo_pareja'); end if;
  if s.estado<>'espera' then return private.mdu_error('ya_empezo'); end if;
  update public.mdu_jugadores set acepta_picantes=coalesce(p_acepto,false) where id=yo.id;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_empezar(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  v_jugador uuid;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'espera' then return private.mdu_error('ya_empezo'); end if;
  if s.creador_id<>yo.id then return private.mdu_error('solo_creador'); end if;
  if private.mdu_activos(p_sala)<2 then return private.mdu_error('faltan_jugadores'); end if;
  update public.mdu_salas set
    estado='jugando',empezada_en=now(),termina_en=now()+private.mdu_plazo(s.duracion,'partida'),
    picantes=(s.modo='pareja' and (select bool_and(acepta_picantes) from public.mdu_jugadores where sala_id=p_sala and salio_en is null)),
    rev=rev+1
  where id=p_sala;
  for v_jugador in select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() loop
    perform private.mdu_repartir(p_sala,v_jugador);
  end loop;
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_heredar(p_sala uuid)
returns void language sql volatile set search_path='' as $$
  update public.mdu_salas s set creador_id=(select id from public.mdu_jugadores where sala_id=s.id and salio_en is null order by unido_en limit 1)
  where s.id=p_sala and not exists(select 1 from public.mdu_jugadores where id=s.creador_id and salio_en is null)
$$;

create or replace function private.mdu_salir(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  v_estado text;
  g public.mdu_jugadas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select estado into v_estado from public.mdu_salas where id=p_sala;

  if v_estado='espera' then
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
    if v_estado='jugando' and private.mdu_activos(p_sala)<2 then perform private.mdu_terminar(p_sala); end if;
  end if;
  perform private.mdu_heredar(p_sala);
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_sacar(p_sala uuid,p_jugador uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.creador_id<>yo.id then return private.mdu_error('solo_creador'); end if;
  if s.estado<>'espera' then return private.mdu_error('ya_empezo'); end if;
  update public.mdu_jugadores set salio_en=now() where id=p_jugador and sala_id=p_sala and id<>yo.id and salio_en is null;
  if not found then return private.mdu_error('persona_invalida'); end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_lanzar(p_sala uuid,p_mano uuid,p_para uuid,p_nota text default '')
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  m public.mdu_manos%rowtype;
  v_problema text;
  v_id uuid;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  select * into m from public.mdu_manos where id=p_mano and jugador_id=yo.id;
  if not found then return private.mdu_error('carta_no_es_tuya'); end if;
  if (select familia from public.mdu_cartas where num=m.carta)='verde' then return private.mdu_error('carta_de_respuesta'); end if;
  if p_para is null or p_para=yo.id then return private.mdu_error('persona_invalida'); end if;
  if m.solo_para<>p_para then return private.mdu_error('solo_para_otra_persona'); end if;
  v_problema:=private.mdu_objetivo(p_sala,p_para);
  if v_problema is not null then return private.mdu_error(v_problema); end if;
  delete from public.mdu_manos where id=m.id;
  insert into public.mdu_jugadas(sala_id,carta,de,para,solo_para,nota,vence_en)
  values(p_sala,m.carta,yo.id,p_para,m.solo_para,private.mdu_texto(p_nota,120),least(now()+private.mdu_plazo(s.duracion,'responder'),s.termina_en))
  returning id into v_id;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true,'jugada',v_id);
end;
$$;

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
    update public.mdu_jugadores set puntos=greatest(0,puntos-1) where id=yo.id;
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
  v_termina timestamptz;
begin
  select * into g from public.mdu_jugadas where id=p_jugada;
  if not found then return private.mdu_error('no_estas'); end if;
  yo:=private.mdu_entrar(g.sala_id);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into g from public.mdu_jugadas where id=p_jugada;
  if g.para<>yo.id then return private.mdu_error('no_es_para_ti'); end if;
  if g.estado<>'aceptada' then return private.mdu_error('ya_cerrada'); end if;
  if g.rechazos>0 then
    perform private.mdu_cumplida(g);
  else
    select termina_en into v_termina from public.mdu_salas where id=g.sala_id;
    update public.mdu_jugadas set estado='por_confirmar',vence_en=least(now()+private.mdu_plazo('','confirmar'),v_termina) where id=g.id;
  end if;
  perform private.mdu_tocar(g.sala_id);
  return jsonb_build_object('ok',true,'cerrada',g.rechazos>0);
end;
$$;

create or replace function private.mdu_confirmar(p_jugada uuid,p_ok boolean)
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
  if g.de<>yo.id then return private.mdu_error('no_es_tuya'); end if;
  if g.estado<>'por_confirmar' then return private.mdu_error('ya_cerrada'); end if;
  if coalesce(p_ok,false) then
    perform private.mdu_cumplida(g);
  else
    select * into s from public.mdu_salas where id=g.sala_id;
    update public.mdu_jugadas set estado='aceptada',rechazos=rechazos+1,
      vence_en=least(now()+private.mdu_plazo(s.duracion,'cumplir'),s.termina_en) where id=g.id;
  end if;
  perform private.mdu_tocar(g.sala_id);
  return jsonb_build_object('ok',true);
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
  r:=private.mdu_crear_sala(yo.nombre,s.modo,s.duracion);
  if (r->>'ok')::boolean then
    update public.mdu_salas set revancha_id=(r->>'sala')::uuid,rev=rev+1 where id=p_sala;
  end if;
  return r;
end;
$$;

-- ---------------------------------------------------------------- puerta pública
-- Mismo patrón que las cuentas: la función pública solo llama a la privada.

create or replace function public.mdu_crear_sala(p_nombre text,p_modo text,p_duracion text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_crear_sala(p_nombre,p_modo,p_duracion) $$;
create or replace function public.mdu_unirse(p_codigo text,p_nombre text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_unirse(p_codigo,p_nombre) $$;
create or replace function public.mdu_mis_salas()
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_mis_salas() $$;
create or replace function public.mdu_estado(p_sala uuid,p_rev bigint default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_estado(p_sala,p_rev) $$;
create or replace function public.mdu_picantes(p_sala uuid,p_acepto boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_picantes(p_sala,p_acepto) $$;
create or replace function public.mdu_empezar(p_sala uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_empezar(p_sala) $$;
create or replace function public.mdu_salir(p_sala uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_salir(p_sala) $$;
create or replace function public.mdu_sacar(p_sala uuid,p_jugador uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_sacar(p_sala,p_jugador) $$;
create or replace function public.mdu_lanzar(p_sala uuid,p_mano uuid,p_para uuid,p_nota text default '')
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_lanzar(p_sala,p_mano,p_para,p_nota) $$;
create or replace function public.mdu_responder(p_jugada uuid,p_accion text,p_mano uuid default null,p_datos jsonb default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_responder(p_jugada,p_accion,p_mano,p_datos) $$;
create or replace function public.mdu_cumplir(p_jugada uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_cumplir(p_jugada) $$;
create or replace function public.mdu_confirmar(p_jugada uuid,p_ok boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_confirmar(p_jugada,p_ok) $$;
create or replace function public.mdu_revancha(p_sala uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_revancha(p_sala) $$;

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

comment on table public.mdu_salas is 'Me Debes Una: salas de juego. Solo se usan a través de las funciones mdu_*.';

commit;
