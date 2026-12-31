-- Zafo: dieciocho modos más, el modo tragos y los niveles de las cartas calientes.
-- Por rondas: ¡Basta!, Paranoia, Telepatía, Piensen igual, Teléfono dibujado, Di 3, El lobo, Más a fondo, Preguntas calientes y Antojos.
-- En la mesa: La pirámide, El autobús, La pirinola, Presidente, Dudo, Conquián, Memorama con premio y Papelitos.
-- Va después de 20270104_me_debes_una_baraja.sql. Se puede aplicar más de una vez.
begin;

-- ---------------------------------------------------------------- tablas

alter table public.mdu_salas drop constraint if exists mdu_salas_tipo_check, add constraint mdu_salas_tipo_check
  check (tipo in ('clasico','turbo','infinito','caliente','verdad','impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba','ultima',
    'piedad','veintiuna','siete','poker','mayor','caballos','mentirosa','burro','loteria','rey',
    'basta','paranoia','telepatia','piensen','dibujado','tres','lobo','fondo','ardientes','antojos',
    'piramide','autobus','pirinola','presidente','dudo','conquian','memorama','papelitos'));

-- Calientes: 1 coqueto, 2 caliente, 3 sin censura. Cada quien escoge hasta dónde, y la sala se queda en el más bajo.
-- "tragos": quien pierde toma, o cumple un reto. Nunca va junto con las calientes.
alter table public.mdu_salas add column if not exists nivel smallint not null default 1 check (nivel between 1 and 3),
  add column if not exists tragos boolean not null default false;
alter table public.mdu_jugadores add column if not exists nivel_picante smallint not null default 1 check (nivel_picante between 1 and 3),
  add column if not exists sin_alcohol boolean not null default false;
alter table public.mdu_cartas add column if not exists nivel smallint not null default 1 check (nivel between 1 and 3);
alter table public.mdu_tarjetas add column if not exists nivel smallint not null default 1 check (nivel between 1 and 3);

-- "secreto" nunca sale completo de la base: papeles de El lobo, papelitos escritos, la moneda de Paranoia.
alter table public.mdu_rondas alter column carta drop not null;
alter table public.mdu_rondas add column if not exists secreto jsonb not null default '{}';
alter table public.mdu_mesas add column if not exists secreto jsonb not null default '{}';
alter table public.mdu_rondas drop constraint if exists mdu_rondas_juego_check, add constraint mdu_rondas_juego_check
  check (juego in ('impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba',
    'basta','paranoia','telepatia','piensen','dibujado','tres','lobo','fondo','ardientes','antojos'));
alter table public.mdu_rondas drop constraint if exists mdu_rondas_fase_check, add constraint mdu_rondas_fase_check
  check (fase in ('preparar','jugar','ver','responder','votar','adivinar','elegir','resultado',
    'entregar','revisar','escribir','dibujar','describir','album','papel','noche','bruja','dia','atardecer'));

-- ---------------------------------------------------------------- qué modo es de qué

create or replace function private.mdu_ronda_nueva(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo in ('basta','paranoia','telepatia','piensen','dibujado','tres','lobo','fondo','ardientes','antojos'),false)
$$;
create or replace function private.mdu_por_rondas(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo in ('impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba'),false) or private.mdu_ronda_nueva(p_tipo)
$$;
create or replace function private.mdu_mesa_nueva(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo in ('piramide','autobus','pirinola','presidente','dudo','conquian','memorama','papelitos'),false)
$$;
create or replace function private.mdu_de_mesa(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo in ('veintiuna','siete','poker','mayor','caballos','mentirosa','burro','loteria','rey'),false) or private.mdu_mesa_nueva(p_tipo)
$$;
create or replace function private.mdu_minimo(p_tipo text)
returns integer language sql immutable set search_path='' as $$
  select case when p_tipo='lobo' then 5 when p_tipo='papelitos' then 4
    when p_tipo in ('impostor','probable','frase','mentirosa','paranoia','piensen','dibujado','piramide','presidente') then 3 else 2 end
$$;
create or replace function private.mdu_maximo(p_tipo text)
returns integer language sql immutable set search_path='' as $$ select case p_tipo when 'telepatia' then 2 when 'conquian' then 3 when 'memorama' then 4 else 10 end $$;
-- Los que son puras calientes: solo en pareja, y solo si los dos aceptaron.
create or replace function private.mdu_es_caliente(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(p_tipo in ('caliente','ardientes','antojos'),false) $$;
-- Lo que falta de gente, dicho con su número.
create or replace function private.mdu_falta_gente(p_tipo text)
returns text language sql immutable set search_path='' as $$ select case private.mdu_minimo(p_tipo) when 5 then 'faltan_cinco' when 4 then 'faltan_cuatro' else 'faltan_tres' end $$;

-- ---------------------------------------------------------------- escoger cartas

-- Saca cartas de un mazo: primero las que nadie de la sala ha visto, tampoco en sus otras salas.
-- Con "p_grupo" o "p_nivel" solo salen las de esa etapa.
create or replace function private.mdu_tarjetas(p_sala uuid,p_mazo text,p_cuantas integer,p_grupo text,p_nivel integer)
returns smallint[] language sql volatile set search_path='' as $$
  with vistas as (
    select c.carta,count(*) as veces from public.mdu_rondas r cross join lateral unnest(coalesce(r.cartas,array[r.carta])) as c(carta)
    where r.sala_id in (select a.sala_id from public.mdu_jugadores a
      where a.user_id in (select b.user_id from public.mdu_jugadores b where b.sala_id=p_sala and b.salio_en is null))
    group by c.carta)
  select array_agg(x.num) from (
    select t.num
    from public.mdu_salas s cross join public.mdu_tarjetas t left join vistas v on v.carta=t.num
    where s.id=p_sala and t.activa and t.mazo=p_mazo and t.modo in ('todos',s.modo) and (not t.picante or (s.picantes and t.nivel<=s.nivel))
      and (p_grupo is null or t.grupo=p_grupo) and (p_nivel is null or t.nivel=p_nivel)
    order by coalesce(v.veces,0),random()
    limit p_cuantas) x
$$;
create or replace function private.mdu_tarjetas(p_sala uuid,p_mazo text,p_cuantas integer)
returns smallint[] language sql volatile set search_path='' as $$ select private.mdu_tarjetas(p_sala,p_mazo,p_cuantas,null,null) $$;

-- La carta que toca. Más a fondo y Preguntas calientes van subiendo de tono conforme avanzan.
create or replace function private.mdu_carta_de(p_sala uuid,p_juego text,p_va integer,p_de integer)
returns smallint language sql volatile set search_path='' as $$
  select (case p_juego
    when 'fondo' then private.mdu_tarjetas(p_sala,'fondo',1,ceil(3.0*p_va/p_de)::text,null)
    when 'ardientes' then private.mdu_tarjetas(p_sala,'ardientes',1,null,(select case when s.nivel>1 and p_va*3<=p_de then s.nivel-1 else s.nivel end from public.mdu_salas s where s.id=p_sala))
    else private.mdu_tarjetas(p_sala,case p_juego when 'impostor' then 'palabra' else p_juego end,1) end)[1]
$$;

-- En Calientes, conforme se sube el nivel dejan de salir las más suaves.
create or replace function private.mdu_escoger(p_sala uuid,p_familia text)
returns smallint language sql volatile set search_path='' as $$
  select c.num
  from public.mdu_salas s cross join public.mdu_cartas c
  where s.id=p_sala and c.activa
    and c.modo in ('todos',s.modo)
    and (not c.picante or (s.picantes and c.nivel<=s.nivel))
    and (s.duracion<>'noche' or c.noche)
    and (c.mazo='turno')=(s.tipo is not distinct from 'verdad')
    and (s.tipo is distinct from 'turbo' or c.mazo='rapida')
    and (s.tipo is distinct from 'caliente' or (c.picante and c.nivel>=s.nivel-1) or c.familia='verde')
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

-- Un favor de los rápidos para quien quedó debiendo, sin repetir los que ya salieron.
create or replace function private.mdu_prenda(p_sala uuid,p_ya smallint[])
returns smallint language sql volatile set search_path='' as $$
  select c.num from public.mdu_salas s cross join public.mdu_cartas c
  where s.id=p_sala and c.activa and c.mazo='rapida' and c.noche and c.familia in ('favor','mando','reto','carino') and c.modo in ('todos',s.modo) and (not c.picante or (s.picantes and c.nivel<=s.nivel))
  order by coalesce(array_position(p_ya,c.num),0)>0,random() limit 1
$$;

-- ---------------------------------------------------------------- palabras escritas

-- Para comparar lo que escribieron: sin mayúsculas, acentos, artículos ni la "s" del final.
create or replace function private.mdu_norma(p_texto text)
returns text language sql immutable set search_path='' as $$
  select regexp_replace(replace(regexp_replace(btrim(regexp_replace(translate(lower(coalesce(p_texto,'')),'áéíóúüàèìòùâêîôû','aeiouuaeiouaeiou'),'[^a-z0-9ñ]+',' ','g')),
    '^(el|la|los|las|un|una|unos|unas|mi|mis) +',''),' ',''),'(...)s$','\1')
$$;
create or replace function private.mdu_json(p_texto text)
returns jsonb language plpgsql immutable set search_path='' as $$
begin
  return p_texto::jsonb;
exception when others then return null;
end;
$$;

-- ---------------------------------------------------------------- rondas

-- Teléfono dibujado y El lobo repiten fases: lo que contesta cada quien se guarda con su número.
create or replace function private.mdu_clave(r public.mdu_rondas)
returns text language sql immutable set search_path='' as $$ select r.fase||case when r.juego in ('dibujado','lobo') then coalesce(r.dato,0)::text else '' end $$;

-- ¡Basta!: las letras que salen (sin las más difíciles).
create or replace function private.mdu_letra(p_dato integer)
returns text language sql immutable set search_path='' as $$ select substr('ABCDEFGHIJLMNOPRSTUV',p_dato+1,1) $$;

-- Teléfono dibujado: cuántas vueltas da un cuaderno. Siempre non, para que acabe en palabras.
create or replace function private.mdu_pasos(p_n integer)
returns integer language sql immutable set search_path='' as $$ select least(7,p_n-(p_n+1)%2) $$;

-- El lobo: un lobo por cada cuatro personas, vidente siempre y bruja desde seis.
create or replace function private.mdu_papeles(p_van uuid[])
returns jsonb language plpgsql volatile set search_path='' as $$
declare
  v uuid[];
  n integer:=cardinality(p_van);
  l integer:=greatest(1,cardinality(p_van)/4);
begin
  select array_agg(x order by random()) into v from unnest(p_van) x;
  return (select jsonb_object_agg(v[i],case when i<=l then 'lobo' when i=l+1 then 'vidente' when i=l+2 and n>=6 then 'bruja' else 'pueblo' end) from generate_series(1,n) i);
end;
$$;

create or replace function private.mdu_nueva_ronda(p_sala uuid,p_va integer,p_de integer default null)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_van uuid[];
  v_n integer;
  v_quien uuid;
  v_jugador uuid;
  v_cartas smallint[];
  v_de integer;
  v_dato smallint;
  v_secreto jsonb:='{}';
begin
  select * into s from public.mdu_salas where id=p_sala;
  select array_agg(id order by unido_en) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null and not ausente;
  if coalesce(cardinality(v_van),0)<private.mdu_minimo(s.tipo) then
    select array_agg(id order by unido_en) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  end if;
  v_van:=v_van[1:private.mdu_maximo(s.tipo)];
  v_n:=coalesce(cardinality(v_van),0);
  if v_n<private.mdu_minimo(s.tipo) then perform private.mdu_terminar(p_sala); return; end if;

  if s.tipo='impostor' then
    v_quien:=v_van[1+floor(random()*v_n)::integer];
  elsif s.tipo in ('conoces','cuento','sintonia','prohibida','mimica','bomba','paranoia','tres') then
    -- Le toca a quien sigue de la última vez, en el orden en que entraron.
    select j.id into v_quien from public.mdu_jugadores j where j.id=any(v_van)
    order by j.unido_en<=coalesce((select u.unido_en from public.mdu_rondas r join public.mdu_jugadores u on u.id=r.quien
      where r.sala_id=p_sala and r.juego=s.tipo order by r.num desc limit 1),'-infinity'),j.unido_en
    limit 1;
  elsif s.tipo='frase' then
    -- Cada quien completa su mano de 5, sin cartas repetidas en la sala.
    foreach v_jugador in array v_van loop
      insert into public.mdu_remates(jugador_id,carta)
      select v_jugador,t.num from public.mdu_tarjetas t
      where t.mazo='remate' and t.activa
        and not exists(select 1 from public.mdu_remates m join public.mdu_jugadores j on j.id=m.jugador_id where j.sala_id=p_sala and m.carta=t.num)
      order by (select count(*) from public.mdu_respuestas a join public.mdu_rondas r on r.id=a.ronda_id
        where r.sala_id=p_sala and r.juego='frase' and a.fase='responder' and a.valor=t.num::text),random()
      limit greatest(0,5-(select count(*) from public.mdu_remates where jugador_id=v_jugador));
    end loop;
  end if;

  v_de:=coalesce(p_de,case s.tipo when 'impostor' then 5 when 'frase' then 8 when 'probable' then 12 when 'nunca' then 15 when 'conoces' then ceil(10.0/v_n)*v_n
    when 'basta' then 5 when 'telepatia' then 10 when 'piensen' then 8 when 'dibujado' then 2 when 'lobo' then 1 when 'fondo' then 12 when 'ardientes' then 12 when 'antojos' then 15
    when 'sintonia' then ceil(8.0/v_n)*v_n when 'bomba' then ceil(8.0/v_n)*v_n when 'paranoia' then ceil(8.0/v_n)*v_n when 'tres' then ceil(8.0/v_n)*v_n else ceil(6.0/v_n)*v_n end);
  v_dato:=private.mdu_dato(s.tipo);
  if s.tipo='lobo' then
    v_dato:=0;
    v_secreto:=jsonb_build_object('papeles',private.mdu_papeles(v_van),'vivos',to_jsonb(v_van),'murio','[]'::jsonb,'muertos','[]'::jsonb,'cura',true,'veneno',true);
  elsif s.tipo='basta' then
    -- Una letra que no haya salido en las últimas quince.
    select x into v_dato from generate_series(0,19) x where not x=any(array(select dato from public.mdu_rondas where sala_id=p_sala and juego='basta' order by num desc limit 15)) order by random() limit 1;
  end if;
  if s.tipo in ('dibujado','prohibida','mimica') then
    if s.tipo='dibujado' then v_dato:=0; end if;
    v_cartas:=private.mdu_tarjetas(p_sala,s.tipo,case s.tipo when 'dibujado' then v_n else 30 end);
  elsif s.tipo<>'lobo' then v_cartas:=array[private.mdu_carta_de(p_sala,s.tipo,p_va,v_de)]; end if;
  insert into public.mdu_rondas(sala_id,num,va,de,juego,carta,cartas,dato,van,quien,empieza,secreto,fase)
  values(p_sala,(select coalesce(max(num),0)+1 from public.mdu_rondas where sala_id=p_sala),p_va,
    v_de,s.tipo,case when s.tipo<>'dibujado' then v_cartas[1] end,case when s.tipo in ('prohibida','mimica','dibujado') then v_cartas end,v_dato,v_van,v_quien,
    case when s.tipo='impostor' then v_van[1+floor(random()*v_n)::integer] end,v_secreto,
    case when s.tipo='impostor' then 'ver' when s.tipo='dibujado' then 'escribir' when s.tipo='lobo' then 'papel' when s.tipo in ('cuento','sintonia','prohibida','mimica','bomba','paranoia','tres') then 'preparar' else 'responder' end);
end;
$$;

create or replace function private.mdu_espera(r public.mdu_rondas)
returns timestamptz language sql stable set search_path='' as $$
  select case when r.fase in ('ver','resultado','album','atardecer') then null else r.desde+case
    when r.juego='basta' then case r.fase when 'responder' then interval '3 minutes' when 'entregar' then interval '7 seconds' else interval '60 seconds' end
    when r.juego='dibujado' then case r.fase when 'dibujar' then interval '2 minutes' else interval '75 seconds' end
    when r.juego='tres' then case r.fase when 'jugar' then interval '12 seconds' when 'votar' then interval '20 seconds' else interval '45 seconds' end
    when r.juego='lobo' then case r.fase when 'dia' then interval '4 minutes' when 'noche' then interval '60 seconds' else interval '45 seconds' end
    when r.juego in ('fondo','ardientes','antojos') then interval '3 minutes'
    when r.fase='jugar' or (r.juego='sintonia' and r.fase='preparar') then interval '90 seconds'
    when r.juego='cuento' and r.fase='responder' then interval '2 minutes'
    when r.juego='frase' or r.fase='adivinar' then interval '60 seconds' else interval '45 seconds' end end
$$;

create or replace function private.mdu_faltan(r public.mdu_rondas)
returns setof uuid language sql stable set search_path='' as $$
  select j.id from public.mdu_jugadores j
  where j.id=any(case
      when r.fase in ('album','atardecer') or (r.juego='basta' and r.fase='responder') or (r.juego in ('telepatia','piensen') and r.fase='revisar') then '{}'::uuid[]
      when r.juego='lobo' then array(select x::uuid from jsonb_array_elements_text(r.secreto->'vivos') x where r.fase<>'bruja' or r.secreto->'papeles'->>x='bruja')
      when r.juego='paranoia' and r.fase='adivinar' then array(select a.valor::uuid from public.mdu_respuestas a where a.ronda_id=r.id and a.fase='preparar')
      when r.juego='tres' and r.fase='votar' then array_remove(r.van,r.quien)
      when r.fase in ('adivinar','preparar','jugar') then array[r.quien]
      when r.juego in ('cuento','sintonia') then array_remove(r.van,r.quien) else r.van end)
    and j.salio_en is null
    and not exists(select 1 from public.mdu_respuestas a where a.ronda_id=r.id and a.fase=private.mdu_clave(r) and a.jugador_id=j.id)
$$;

-- ¡Basta!: lo que vale cada palabra. 10 si nadie más la puso, 5 si se repite, 0 si no empieza con la letra o la mayoría la tachó.
create or replace function private.mdu_basta_vale(r public.mdu_rondas)
returns table(jugador uuid,i integer,palabra text,vale integer) language sql stable set search_path='' as $$
  with p as (
    select a.jugador_id as jugador,x.o::integer as i,x.t as palabra,private.mdu_norma(x.t) as n
    from public.mdu_respuestas a cross join lateral jsonb_array_elements_text(a.valor::jsonb) with ordinality x(t,o)
    where a.ronda_id=r.id and a.fase='entregar'),
  t as (select c.t,count(*) as n from public.mdu_respuestas a cross join lateral unnest(string_to_array(a.valor,',')) c(t) where a.ronda_id=r.id and a.fase='tachas' and c.t<>'' group by c.t),
  v as (select p.*,p.n<>'' and left(translate(lower(p.palabra),'áéíóúü','aeiouu'),1)=lower(private.mdu_letra(r.dato))
      and coalesce((select t.n from t where t.t=p.jugador||':'||p.i),0)*2<=(select count(*)-1 from public.mdu_respuestas where ronda_id=r.id and fase='entregar') as sirve from p)
  select v.jugador,v.i,v.palabra,case when not v.sirve then 0 when exists(select 1 from v o where o.i=v.i and o.jugador<>v.jugador and o.sirve and o.n=v.n) then 5 else 10 end from v
$$;

-- El lobo: quién va ganando. null mientras siga el juego.
create or replace function private.mdu_lobo_gana(p_secreto jsonb)
returns text language sql immutable set search_path='' as $$
  select case when l=0 then 'pueblo' when l>=n-l then 'lobo' end
  from (select count(*) as n,count(*) filter (where p_secreto->'papeles'->>x='lobo') as l from jsonb_array_elements_text(p_secreto->'vivos') x) y
$$;
-- Alguien deja el pueblo: de noche, por votos o porque se salió. Si con eso se decide el juego, se acaba.
create or replace function private.mdu_lobo_mueren(p_ronda uuid,p_quienes uuid[],p_como text,p_fase text)
returns void language plpgsql volatile set search_path='' as $$
declare
  r public.mdu_rondas%rowtype;
  v_gana text;
  v_puntos jsonb:='{}';
begin
  select * into r from public.mdu_rondas where id=p_ronda;
  p_quienes:=array(select x from unnest(p_quienes) x where r.secreto->'vivos' ? x::text);
  r.secreto:=r.secreto||jsonb_build_object('murio',to_jsonb(p_quienes),
    'vivos',coalesce((select jsonb_agg(x) from jsonb_array_elements_text(r.secreto->'vivos') x where not x::uuid=any(p_quienes)),'[]'),
    'muertos',(r.secreto->'muertos')||coalesce((select jsonb_agg(jsonb_build_object('id',x,'como',p_como,'n',r.dato)) from unnest(p_quienes) x),'[]'));
  v_gana:=private.mdu_lobo_gana(r.secreto);
  if v_gana is not null then
    r.secreto:=r.secreto||jsonb_build_object('gana',v_gana);
    select coalesce(jsonb_object_agg(k,3),'{}') into v_puntos from jsonb_each_text(r.secreto->'papeles') p(k,v)
      where (v='lobo')=(v_gana='lobo') and exists(select 1 from public.mdu_jugadores j where j.id::text=k and j.salio_en is null);
    update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(v_puntos) x where j.id::text=x.key;
  end if;
  update public.mdu_rondas set secreto=r.secreto,puntos=v_puntos,fase=case when v_gana is null then p_fase else 'resultado' end,desde=now() where id=r.id;
end;
$$;

-- Lo que sigue en los modos nuevos, cuando ya contestaron todos o cuando se forza.
create or replace function private.mdu_avanzar_mas(r public.mdu_rondas,p_forzar boolean)
returns void language plpgsql volatile set search_path='' as $$
declare
  v_clave text:=private.mdu_clave(r);
  v_n integer:=cardinality(r.van);
  v_hay integer;
  v_puntos jsonb:='{}';
  v_uno text;
  v_id uuid;
  v_grupos integer;
begin
  if r.juego='basta' and r.fase='responder' and p_forzar then update public.mdu_rondas set fase='entregar',desde=now() where id=r.id; return; end if;
  if r.fase in ('resultado','album','atardecer') or (r.juego='basta' and r.fase='responder') or (r.juego in ('telepatia','piensen') and r.fase='revisar' and not p_forzar)
    or (not p_forzar and exists(select 1 from private.mdu_faltan(r))) then return; end if;
  select count(*),min(valor) into v_hay,v_uno from public.mdu_respuestas where ronda_id=r.id and fase=v_clave;

  if r.juego='lobo' then
    if r.fase='papel' then update public.mdu_rondas set fase='noche',dato=1,desde=now() where id=r.id;
    elsif r.fase='noche' then
      -- Si los lobos no se pusieron de acuerdo, decide la mayoría o la suerte.
      select a.valor into v_uno from public.mdu_respuestas a where a.ronda_id=r.id and a.fase=v_clave and r.secreto->'papeles'->>a.jugador_id::text='lobo' and r.secreto->'vivos' ? a.jugador_id::text and r.secreto->'vivos' ? a.valor
        group by a.valor order by count(*) desc,random() limit 1;
      r.secreto:=r.secreto||jsonb_build_object('victima',v_uno);
      if ((r.secreto->>'cura')::boolean or (r.secreto->>'veneno')::boolean) and exists(select 1 from jsonb_array_elements_text(r.secreto->'vivos') x where r.secreto->'papeles'->>x='bruja') then
        update public.mdu_rondas set secreto=r.secreto,fase='bruja',desde=now() where id=r.id;
      else
        update public.mdu_rondas set secreto=r.secreto where id=r.id;
        perform private.mdu_lobo_mueren(r.id,array_remove(array[v_uno::uuid],null),'noche','dia');
      end if;
    elsif r.fase='bruja' then
      v_id:=(r.secreto->>'victima')::uuid;
      if v_uno='salvar' then v_id:=null; r.secreto:=r.secreto||'{"cura":false}'; elsif v_uno is not null and v_uno<>'nada' then r.secreto:=r.secreto||'{"veneno":false}'; end if;
      update public.mdu_rondas set secreto=r.secreto where id=r.id;
      perform private.mdu_lobo_mueren(r.id,array(select distinct x from unnest(array[v_id,private.mdu_uuid(v_uno)]) x where x is not null),'noche','dia');
    else
      -- De día sale quien tenga más votos. Si empatan, no sale nadie.
      with v as (select valor,count(*) as n from public.mdu_respuestas where ronda_id=r.id and fase=v_clave group by valor)
      select case when (select count(*) from v where n=(select max(n) from v))=1 then (select private.mdu_uuid(valor) from v order by n desc limit 1) end into v_id;
      perform private.mdu_lobo_mueren(r.id,array_remove(array[v_id],null),'dia','atardecer');
    end if;
    return;
  end if;

  if r.juego='dibujado' then
    if v_hay=0 and r.dato=0 then perform private.mdu_nueva_ronda(r.sala_id,r.va,r.de); return; end if;
    -- Quien no alcanzó deja la hoja en blanco; si era la primera, va con la idea que le tocó.
    insert into public.mdu_respuestas(ronda_id,jugador_id,fase,valor)
      select r.id,x.id,v_clave,case when r.dato=0 then coalesce((select nombre from public.mdu_tarjetas where num=r.cartas[x.o]),'Sorpresa') else '' end
      from unnest(r.van) with ordinality x(id,o) where exists(select 1 from public.mdu_jugadores where id=x.id) on conflict do nothing;
    if r.dato+1>=private.mdu_pasos(v_n) then update public.mdu_rondas set fase='album',dato=0,desde=now() where id=r.id;
    else update public.mdu_rondas set fase=case when r.dato%2=0 then 'dibujar' else 'describir' end,dato=dato+1,desde=now() where id=r.id; end if;
    return;
  end if;

  if r.fase='entregar' then
    if v_hay=0 then perform private.mdu_nueva_ronda(r.sala_id,r.va,r.de); else update public.mdu_rondas set fase='revisar',desde=now() where id=r.id; end if;
    return;
  end if;
  if r.juego='basta' then
    with t as (select jugador,sum(vale) as n from private.mdu_basta_vale(r) group by jugador),
      o as (select jugador,n,dense_rank() over (order by n desc) as l,min(n) over () as peor from t)
    select coalesce(jsonb_object_agg(jugador,case l when 1 then 3 else 1 end) filter (where n>0 and (l=1 or (l=2 and n>peor))),'{}') into v_puntos from o;
  elsif v_hay=0 and r.fase<>'revisar' and not (r.juego='paranoia' and r.fase='adivinar') then
    perform private.mdu_nueva_ronda(r.sala_id,r.va,r.de);
    return;
  elsif r.juego='paranoia' then
    if r.fase='preparar' then update public.mdu_rondas set fase='adivinar',desde=now() where id=r.id; return; end if;
    -- Si le atina a la moneda, todos ven la pregunta. Si no, se queda en secreto para siempre.
    r.secreto:=jsonb_build_object('moneda',case when random()<0.5 then 'aguila' else 'sol' end);
    r.dato:=case when v_uno=r.secreto->>'moneda' then 1 else 0 end;
    select valor::uuid into v_id from public.mdu_respuestas where ronda_id=r.id and fase='preparar';
    v_puntos:=case when v_hay=0 then '{}' when r.dato=1 then jsonb_build_object(v_id,1) else jsonb_build_object(r.quien,1) end;
  elsif r.juego='tres' then
    if r.fase in ('preparar','jugar') then update public.mdu_rondas set fase=case r.fase when 'preparar' then 'jugar' else 'votar' end,desde=now() where id=r.id; return; end if;
    r.dato:=case when (select count(*) filter (where valor='si')>=count(*) filter (where valor='no') from public.mdu_respuestas where ronda_id=r.id and fase='votar') then 1 else 0 end;
    if r.dato=1 then v_puntos:=jsonb_build_object(r.quien,1); end if;
  elsif r.juego in ('telepatia','piensen') then
    select count(distinct private.mdu_norma(valor)) into v_grupos from public.mdu_respuestas where ronda_id=r.id and fase='responder';
    if r.fase='responder' and v_grupos>1 then update public.mdu_rondas set fase='revisar',desde=now() where id=r.id; return; end if;
    with g as (select private.mdu_norma(valor) as k,count(*) as n from public.mdu_respuestas where ronda_id=r.id and fase='responder' group by 1),
      x as (select max(n) as mas,(select count(*) from g where n=(select max(n) from g)) as empatan,count(*) filter (where n=1) as solos,count(*) as todos from g)
    select coalesce(jsonb_object_agg(a.jugador_id,case when g.n=x.mas then 1 else -1 end) filter (where (g.n=x.mas and x.mas>1 and x.empatan=1)
        -- Una sola persona pensó distinto a todos: pierde un punto, si tiene.
        or (r.juego='piensen' and g.n=1 and x.solos=1 and x.todos>1 and (select puntos from public.mdu_jugadores where id=a.jugador_id)>0)),'{}') into v_puntos
      from public.mdu_respuestas a join g on g.k=private.mdu_norma(a.valor) cross join x where a.ronda_id=r.id and a.fase='responder';
    r.dato:=case when v_grupos=1 and (select count(*) from public.mdu_respuestas where ronda_id=r.id and fase='responder')>1 then 1 else 0 end;
  elsif r.juego='antojos' then
    -- Solo se sabe si los dos quieren. Un "no" nunca se enseña, y aquí no hay puntos: nadie contesta que sí por ganar.
    r.dato:=case when v_hay=2 and not exists(select 1 from public.mdu_respuestas where ronda_id=r.id and valor='no') then case when exists(select 1 from public.mdu_respuestas where ronda_id=r.id and valor='talvez') then 1 else 2 end else 0 end;
    -- Si no coinciden sigue otra carta y ya, sin decirlo. La última siempre se enseña, para ver la lista.
    if r.dato=0 and r.va<r.de then perform private.mdu_nueva_ronda(r.sala_id,r.va+1,r.de); return; end if;
  else
    -- Más a fondo y Preguntas calientes: contestar vale 1, pasar no cuesta, y sigue otra.
    update public.mdu_jugadores set puntos=puntos+1 where id in (select jugador_id from public.mdu_respuestas where ronda_id=r.id and fase='responder' and valor='si');
    if r.va>=r.de then perform private.mdu_terminar(r.sala_id); else perform private.mdu_nueva_ronda(r.sala_id,r.va+1,r.de); end if;
    return;
  end if;
  update public.mdu_rondas set fase='resultado',desde=now(),puntos=v_puntos,dato=r.dato,secreto=r.secreto where id=r.id;
  update public.mdu_jugadores j set puntos=greatest(0,j.puntos+x.value::integer) from jsonb_each_text(v_puntos) x where j.id::text=x.key;
end;
$$;

create or replace function private.mdu_avanzar(p_ronda uuid,p_forzar boolean default false)
returns void language plpgsql volatile set search_path='' as $$
declare
  r public.mdu_rondas%rowtype;
  v_hay integer;
  v_puntos jsonb;
  v_voto text;
  v_lista text[];
begin
  select * into r from public.mdu_rondas where id=p_ronda;
  if private.mdu_ronda_nueva(r.juego) then perform private.mdu_avanzar_mas(r,p_forzar); return; end if;
  if r.fase in ('ver','resultado') or (not p_forzar and exists(select 1 from private.mdu_faltan(r))) then return; end if;
  select count(*) into v_hay from public.mdu_respuestas where ronda_id=r.id and fase=r.fase;
  if r.juego='conoces' then select valor into v_voto from public.mdu_respuestas where ronda_id=r.id and jugador_id=r.quien; end if;

  -- Sin nada que comparar, sale otra carta en lugar de esta.
  if (r.fase in ('preparar','jugar','responder','votar') and v_hay=0) or (r.juego='frase' and r.fase='responder' and v_hay<2) or (r.juego='conoces' and v_voto is null) then
    if r.juego='frase' then
      insert into public.mdu_remates(jugador_id,carta) select a.jugador_id,a.valor::smallint from public.mdu_respuestas a join public.mdu_jugadores j on j.id=a.jugador_id
        where a.ronda_id=r.id and j.salio_en is null on conflict do nothing;
      delete from public.mdu_respuestas where ronda_id=r.id;
    end if;
    perform private.mdu_nueva_ronda(r.sala_id,r.va,r.de);
    return;
  end if;

  if r.juego='frase' and r.fase='responder' then
    update public.mdu_rondas set fase='elegir',desde=now() where id=r.id;
    return;
  end if;

  if r.fase='preparar' then
    update public.mdu_rondas set fase=case when r.juego in ('cuento','sintonia') then 'responder' else 'jugar' end,desde=now() where id=r.id;
    return;
  end if;

  if r.fase='jugar' then select valor into v_voto from public.mdu_respuestas where ronda_id=r.id and fase='jugar'; end if;

  if r.juego in ('prohibida','mimica') then
    -- Una palabra adivinada vale 1 para quien la adivinó y 1 para quien la explicó. Quedan solo las que se vieron.
    v_lista:=case when v_voto='' then array[''] else string_to_array(v_voto,',') end;
    update public.mdu_rondas set cartas=cartas[1:cardinality(v_lista)] where id=r.id;
    select jsonb_object_agg(x.quien,x.n) into v_puntos from (
      select y.quien,count(*) as n from unnest(v_lista) l cross join lateral (values(l),(r.quien::text)) y(quien) where l<>'' group by y.quien) x;
  elsif r.juego='bomba' then
    select jsonb_object_agg(x,1) into v_puntos from unnest(r.van) x where x::text<>v_voto;
  elsif r.juego='cuento' then
    -- Quien le atina gana 1. Quien contó gana 1 por cada persona que engañó.
    select valor into v_voto from public.mdu_respuestas where ronda_id=r.id and fase='preparar';
    select jsonb_object_agg(x.quien,x.n) into v_puntos from (
      select case when valor=v_voto then jugador_id else r.quien end as quien,count(*) as n from public.mdu_respuestas where ronda_id=r.id and fase='responder' group by 1) x;
  elsif r.juego='sintonia' then
    -- Entre más cerca, más puntos. Quien dio la pista gana lo mismo que la persona que quedó más cerca.
    with cerca as (
      select jugador_id,case when d<=5 then 3 when d<=12 then 2 when d<=20 then 1 else 0 end as n
      from (select jugador_id,abs(valor::integer-r.dato) as d from public.mdu_respuestas where ronda_id=r.id and fase='responder') x)
    select jsonb_object_agg(x.quien,x.n) into v_puntos from (select jugador_id as quien,n from cerca union all select r.quien,max(n) from cerca) x where x.n>0;
  elsif r.juego='nunca' then
    select jsonb_object_agg(jugador_id,1) into v_puntos from public.mdu_respuestas where ronda_id=r.id and valor='si';
  elsif r.juego='probable' then
    -- Gana quien coincide con la mayoría. Si cada quien votó por alguien distinto, no hay mayoría.
    with votos as (select valor,count(*) as n from public.mdu_respuestas where ronda_id=r.id group by valor)
    select jsonb_object_agg(a.jugador_id,1) into v_puntos from public.mdu_respuestas a join votos v on v.valor=a.valor
    where a.ronda_id=r.id and v.n>=2 and v.n=(select max(n) from votos);
  elsif r.juego='conoces' then
    select jsonb_object_agg(jugador_id,1) into v_puntos from public.mdu_respuestas where ronda_id=r.id and jugador_id<>r.quien and valor=v_voto;
  elsif r.juego='frase' then
    select jsonb_object_agg(x.jugador_id,x.n) into v_puntos from (
      select a.jugador_id,count(*) as n from public.mdu_respuestas a join public.mdu_respuestas v on v.ronda_id=a.ronda_id and v.fase='elegir' and v.valor=a.valor
      where a.ronda_id=r.id and a.fase='responder' group by a.jugador_id) x;
  elsif r.fase='votar' then
    select jsonb_object_agg(jugador_id,1) into v_puntos from public.mdu_respuestas where ronda_id=r.id and fase='votar' and valor=r.quien::text;
    -- Lo atrapan si tiene más votos que cualquier otra persona. Con empate se escapa.
    if (select count(*) from public.mdu_respuestas where ronda_id=r.id and fase='votar' and valor=r.quien::text)
      >coalesce((select max(n) from (select count(*) as n from public.mdu_respuestas where ronda_id=r.id and fase='votar' and valor<>r.quien::text group by valor) x),0) then
      update public.mdu_rondas set fase='adivinar',desde=now(),puntos=v_puntos where id=r.id;
      return;
    end if;
    v_puntos:=coalesce(v_puntos,'{}')||jsonb_build_object(r.quien,3);
  else
    if exists(select 1 from public.mdu_respuestas where ronda_id=r.id and fase='adivinar' and valor=r.carta::text) then
      v_puntos:=r.puntos||jsonb_build_object(r.quien,2);
    else
      select jsonb_object_agg(x,coalesce((r.puntos->>x::text)::integer,0)+1) into v_puntos from unnest(r.van) x where x<>r.quien;
    end if;
  end if;

  update public.mdu_rondas set fase='resultado',desde=now(),puntos=coalesce(v_puntos,'{}') where id=r.id;
  update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(coalesce(v_puntos,'{}')) x where j.id::text=x.key;
end;
$$;

create or replace function private.mdu_sin_alguien(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare r public.mdu_rondas%rowtype;
begin
  r:=private.mdu_ultima_ronda(p_sala);
  if r.fase='resultado' then return; end if;
  if r.juego='lobo' then
    if r.secreto->'vivos' ? p_jugador::text then
      perform private.mdu_lobo_mueren(r.id,array[p_jugador],'salio',r.fase);
      select * into r from public.mdu_rondas where id=r.id;
      perform private.mdu_avanzar(r.id);
    end if;
  elsif r.quien=p_jugador and r.fase<>'adivinar' then perform private.mdu_nueva_ronda(p_sala,r.va,r.de);
  else perform private.mdu_avanzar(r.id,coalesce(r.quien=p_jugador,false)); end if;
end;
$$;

-- Lo que se escribe se guarda limpio: en una línea y sin pasarse de largo.
create or replace function private.mdu_limpio(r public.mdu_rondas,p_accion text,p_valor text)
returns text language plpgsql immutable set search_path='' as $$
declare v jsonb;
begin
  if p_accion='basta' or (p_accion='responder' and r.juego='basta' and r.fase='entregar') then
    v:=private.mdu_json(p_valor);
    if jsonb_typeof(v) is distinct from 'array' then return null; end if;
    return (select jsonb_agg(private.mdu_texto(x,30)) from jsonb_array_elements_text(v) x)::text;
  end if;
  return case when p_accion='responder' and r.fase in ('escribir','describir') then private.mdu_texto(p_valor,60) when p_accion='responder' and r.juego in ('telepatia','piensen') then private.mdu_texto(p_valor,30) else p_valor end;
end;
$$;

-- ¿Se vale esta respuesta en los modos nuevos?
create or replace function private.mdu_vale_respuesta(r public.mdu_rondas,p_yo uuid,p_valor text)
returns boolean language plpgsql stable set search_path='' as $$
declare
  v jsonb;
  v_papel text;
  v_vive boolean:=r.secreto->'vivos' ? p_valor;
begin
  if p_valor is null then return false; end if;
  case r.juego
    when 'basta' then
      if r.fase='revisar' then return p_valor='ya'; end if;
      v:=private.mdu_json(p_valor);
      return r.fase='entregar' and jsonb_typeof(v)='array' and jsonb_array_length(v)=5 and not exists(select 1 from jsonb_array_elements(v) x where jsonb_typeof(x)<>'string' or length(x#>>'{}')>30);
    when 'paranoia' then
      if r.fase='preparar' then return p_yo=r.quien and p_valor<>p_yo::text and private.mdu_uuid(p_valor)=any(r.van); end if;
      return p_valor in ('aguila','sol') and exists(select 1 from private.mdu_faltan(r) x where x=p_yo);
    when 'telepatia','piensen' then return r.fase='responder' and private.mdu_norma(p_valor)<>'' and length(p_valor)<=30;
    when 'tres' then return case when r.fase='votar' then p_yo<>r.quien and p_valor in ('si','no') else p_yo=r.quien and p_valor='ya' end;
    when 'fondo','ardientes' then return p_valor in ('si','paso');
    when 'antojos' then return p_valor in ('si','talvez','no');
    when 'dibujado' then
      if r.fase='dibujar' then return length(p_valor)<=16000 and p_valor ~ '^([0-9]{1,3}(,[0-9]{1,3}){3,})(;[0-9]{1,3}(,[0-9]{1,3}){3,})*$'; end if;
      return length(p_valor) between 2 and 60;
    else
      if not r.secreto->'vivos' ? p_yo::text then return false; end if;
      v_papel:=r.secreto->'papeles'->>p_yo::text;
      return case r.fase when 'papel' then p_valor='ya'
        -- La vidente ve a una sola persona por noche: ya que escogió, no puede cambiarla.
        when 'noche' then v_vive and p_valor<>p_yo::text and (v_papel<>'lobo' or r.secreto->'papeles'->>p_valor<>'lobo')
          and (v_papel<>'vidente' or not exists(select 1 from public.mdu_respuestas where ronda_id=r.id and jugador_id=p_yo and fase=private.mdu_clave(r) and valor<>p_valor))
        when 'bruja' then v_papel='bruja' and (p_valor='nada' or (p_valor='salvar' and (r.secreto->>'cura')::boolean and r.secreto->>'victima' is not null)
          or (v_vive and p_valor<>p_yo::text and (r.secreto->>'veneno')::boolean))
        when 'dia' then p_valor='nadie' or (v_vive and p_valor<>p_yo::text) else false end;
  end case;
end;
$$;

-- Lo demás que se puede hacer en los modos nuevos. Regresa el código del error, o null.
create or replace function private.mdu_ronda_mas(r public.mdu_rondas,p_yo uuid,p_accion text,p_valor text)
returns text language plpgsql volatile set search_path='' as $$
declare
  v_tachas text[];
  v_de text;
  v_a text;
  v_n integer:=cardinality(r.van);
begin
  if p_accion='basta' then
    if r.juego<>'basta' or r.fase<>'responder' then return 'datos_invalidos'; end if;
    r.fase:='entregar';
    if not private.mdu_vale_respuesta(r,p_yo,p_valor) then return 'datos_invalidos'; end if;
    if private.mdu_espera((select x from public.mdu_rondas x where x.id=r.id))>now() and exists(select 1 from jsonb_array_elements_text(p_valor::jsonb) x where btrim(x)='') then return 'falta_llenar'; end if;
    insert into public.mdu_respuestas(ronda_id,jugador_id,fase,valor) values(r.id,p_yo,'entregar',p_valor);
    update public.mdu_rondas set fase='entregar',desde=now(),empieza=p_yo where id=r.id;
  elsif p_accion='tachar' then
    -- "jugador:lugar". Tocarla otra vez la destacha. Nadie tacha lo suyo.
    if r.juego<>'basta' or r.fase<>'revisar' or p_valor not like '%:%' or split_part(p_valor,':',1)=p_yo::text or not exists(select 1 from private.mdu_basta_vale(r) b where b.jugador||':'||b.i=p_valor) then return 'datos_invalidos'; end if;
    select string_to_array(valor,',') into v_tachas from public.mdu_respuestas where ronda_id=r.id and jugador_id=p_yo and fase='tachas';
    v_tachas:=case when p_valor=any(coalesce(v_tachas,'{}')) then array_remove(v_tachas,p_valor) else coalesce(v_tachas,'{}')||p_valor end;
    insert into public.mdu_respuestas(ronda_id,jugador_id,fase,valor) values(r.id,p_yo,'tachas',array_to_string(v_tachas,',')) on conflict (ronda_id,fase,jugador_id) do update set valor=excluded.valor;
  elsif p_accion in ('juntar','contar') then
    if r.juego not in ('telepatia','piensen') or r.fase<>'revisar' then return 'datos_invalidos'; end if;
    if p_accion='juntar' then
      -- "Refri" y "refrigerador" son lo mismo: dos ids de quien las escribió, separados por ":".
      select valor into v_de from public.mdu_respuestas where ronda_id=r.id and fase='responder' and jugador_id=private.mdu_uuid(split_part(p_valor,':',1));
      select valor into v_a from public.mdu_respuestas where ronda_id=r.id and fase='responder' and jugador_id=private.mdu_uuid(split_part(p_valor,':',2));
      if v_de is null or v_a is null then return 'datos_invalidos'; end if;
      update public.mdu_respuestas set valor=v_a where ronda_id=r.id and fase='responder' and private.mdu_norma(valor)=private.mdu_norma(v_de);
      if (select count(distinct private.mdu_norma(valor)) from public.mdu_respuestas where ronda_id=r.id and fase='responder')>1 then return null; end if;
    end if;
    perform private.mdu_avanzar(r.id,true);
  elsif p_accion='estrella' then
    -- Una estrella por cuaderno, para la hoja que más gustó. No para las propias.
    if r.fase<>'album' or p_valor !~ '^[0-6]$' or p_valor::integer>=private.mdu_pasos(v_n) or r.van[1+(r.dato+p_valor::integer)%v_n]=p_yo then return 'datos_invalidos'; end if;
    insert into public.mdu_respuestas(ronda_id,jugador_id,fase,valor) values(r.id,p_yo,private.mdu_clave(r),p_valor) on conflict (ronda_id,fase,jugador_id) do update set valor=excluded.valor;
  elsif p_accion='pagina' then
    if r.fase<>'album' then return 'datos_invalidos'; end if;
    if r.dato+1<v_n then update public.mdu_rondas set dato=dato+1,desde=now() where id=r.id; return null; end if;
    select coalesce(jsonb_object_agg(x.id,x.n),'{}') into r.puntos from (
      select r.van[1+(substr(a.fase,6)::integer+a.valor::integer)%v_n] as id,count(*) as n from public.mdu_respuestas a where a.ronda_id=r.id and a.fase like 'album%' group by 1) x;
    update public.mdu_rondas set fase='resultado',desde=now(),puntos=r.puntos where id=r.id;
    update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(r.puntos) x where j.id::text=x.key;
  else return 'datos_invalidos'; end if;
  return null;
end;
$$;

create or replace function private.mdu_ronda(p_sala uuid,p_ronda integer,p_fase text,p_accion text,p_valor text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  r public.mdu_rondas%rowtype;
  v_error text;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  if coalesce(p_accion,'') not in ('responder','votar','seguir','siguiente','otra','basta','tachar','juntar','contar','estrella','pagina') then return private.mdu_error('datos_invalidos'); end if;
  r:=private.mdu_ultima_ronda(p_sala);
  if not private.mdu_por_rondas(s.tipo) or r.num is distinct from p_ronda or private.mdu_clave(r) is distinct from p_fase then
    return case when p_accion='responder' then private.mdu_error('ronda_cerrada') else jsonb_build_object('ok',true) end;
  end if;

  if p_accion='siguiente' and r.fase='atardecer' then update public.mdu_rondas set fase='noche',dato=dato+1,desde=now() where id=r.id;
  elsif p_accion='siguiente' then
    if r.fase<>'resultado' then return private.mdu_error('datos_invalidos'); end if;
    if r.va>=r.de then perform private.mdu_terminar(p_sala); else perform private.mdu_nueva_ronda(p_sala,r.va+1,r.de); end if;
  elsif p_accion='seguir' then
    if coalesce(private.mdu_espera(r)>now(),true) then return private.mdu_error('aun_no'); end if;
    update public.mdu_jugadores set ausente=true where id in (select private.mdu_faltan(r));
    perform private.mdu_avanzar(r.id,true);
  elsif not yo.id=any(r.van) then return private.mdu_error('entras_luego');
  elsif p_accion='otra' and r.juego in ('fondo','ardientes','antojos') and r.fase='responder' then
    -- Cambiar de pregunta siempre es gratis.
    delete from public.mdu_respuestas where ronda_id=r.id;
    update public.mdu_rondas set carta=private.mdu_carta_de(p_sala,r.juego,r.va,r.de),desde=now() where id=r.id;
  elsif p_accion in ('basta','tachar','juntar','contar','estrella','pagina') then
    v_error:=private.mdu_ronda_mas(r,yo.id,p_accion,private.mdu_limpio(r,p_accion,p_valor));
    if v_error is not null then return private.mdu_error(v_error); end if;
  elsif p_accion='otra' then
    -- A quien le tocó un tema que no le dice nada, le sale otro.
    if r.fase<>'preparar' or r.quien<>yo.id or r.cartas is not null or r.juego='tres' then return private.mdu_error('datos_invalidos'); end if;
    update public.mdu_rondas set carta=private.mdu_tarjeta(p_sala,r.juego),dato=private.mdu_dato(r.juego) where id=r.id;
  elsif p_accion='votar' then
    if r.fase<>'ver' then return private.mdu_error('datos_invalidos'); end if;
    update public.mdu_rondas set fase='votar',desde=now() where id=r.id;
  else
    if r.fase in ('ver','resultado') then return private.mdu_error('datos_invalidos'); end if;
    if r.juego='sintonia' and r.fase='preparar' then p_valor:=nullif(private.mdu_texto(p_valor,40),''); end if;
    if private.mdu_ronda_nueva(r.juego) then
      p_valor:=private.mdu_limpio(r,p_accion,p_valor);
      if not coalesce(private.mdu_vale_respuesta(r,yo.id,p_valor),false) then return private.mdu_error('datos_invalidos'); end if;
    elsif r.juego='frase' and r.fase='responder' then
      if exists(select 1 from public.mdu_respuestas where ronda_id=r.id and jugador_id=yo.id) then return private.mdu_error('ya_jugaste'); end if;
      delete from public.mdu_remates where jugador_id=yo.id and carta::text=p_valor;
      if not found then return private.mdu_error('carta_no_es_tuya'); end if;
    elsif not coalesce(case
      when r.fase in ('preparar','jugar') and yo.id<>r.quien then false
      when r.fase='preparar' then case r.juego when 'cuento' then p_valor in ('si','no') when 'sintonia' then p_valor is not null else p_valor='ya' end
      when r.juego='bomba' then exists(select 1 from unnest(r.van) x where x::text=p_valor)
      when r.fase='jugar' then cardinality(string_to_array(p_valor,','))<=cardinality(r.cartas)
        and not exists(select 1 from unnest(string_to_array(p_valor,',')) l where l<>'' and (l=r.quien::text or not exists(select 1 from unnest(r.van) x where x::text=l)))
      when r.juego='cuento' then yo.id<>r.quien and p_valor in ('si','no')
      when r.juego='sintonia' then yo.id<>r.quien and p_valor ~ '^([0-9]|[1-9][0-9]|100)$'
      when r.juego='nunca' then p_valor in ('si','no')
      when r.juego='conoces' then p_valor in ('0','1','2','3')
      when r.juego='probable' then exists(select 1 from unnest(r.van) x where x::text=p_valor)
      when r.fase='votar' then p_valor<>yo.id::text and exists(select 1 from unnest(r.van) x where x::text=p_valor)
      when r.fase='adivinar' then yo.id=r.quien and exists(select 1 from public.mdu_tarjetas t join public.mdu_tarjetas c on c.grupo=t.grupo
        where c.num=r.carta and t.mazo='palabra' and t.num::text=p_valor)
      when r.fase='elegir' then exists(select 1 from public.mdu_respuestas where ronda_id=r.id and fase='responder' and valor=p_valor and jugador_id<>yo.id)
      end,false) then return private.mdu_error('datos_invalidos');
    end if;
    insert into public.mdu_respuestas(ronda_id,jugador_id,fase,valor) values(r.id,yo.id,private.mdu_clave(r),p_valor)
    on conflict (ronda_id,fase,jugador_id) do update set valor=excluded.valor;
    perform private.mdu_avanzar(r.id);
  end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Lo propio de cada modo nuevo, como lo puede ver cada quien.
create or replace function private.mdu_ver_mas(r public.mdu_rondas,p_yo uuid)
returns jsonb language plpgsql stable set search_path='' as $$
declare
  v_n integer:=cardinality(r.van);
  v_i integer:=array_position(r.van,p_yo);
  v_papel text;
  x jsonb;
begin
  case r.juego
    when 'basta' then
      return jsonb_build_object('letra',private.mdu_letra(r.dato),
        'hojas',case when r.fase in ('revisar','resultado') then (select jsonb_agg(jsonb_build_object('jugador',h.jugador,'palabras',h.p) order by j.unido_en) from (
          select b.jugador,jsonb_agg(jsonb_build_object('t',b.palabra,'vale',b.vale) order by b.i) as p from private.mdu_basta_vale(r) b group by b.jugador) h join public.mdu_jugadores j on j.id=h.jugador) else '[]'::jsonb end,
        'tachas',case when r.fase in ('revisar','resultado') then coalesce((select jsonb_object_agg(c.t,c.n) from (select c.t,count(*) as n from public.mdu_respuestas a cross join lateral unnest(string_to_array(a.valor,',')) c(t)
          where a.ronda_id=r.id and a.fase='tachas' and c.t<>'' group by c.t) c),'{}'::jsonb) else '{}'::jsonb end,
        'mias',coalesce((select to_jsonb(string_to_array(valor,',')) from public.mdu_respuestas where ronda_id=r.id and jugador_id=p_yo and fase='tachas'),'[]'::jsonb));
    when 'paranoia' then
      return jsonb_build_object('nombro',(select valor from public.mdu_respuestas where ronda_id=r.id and fase='preparar'),'moneda',case when r.fase='resultado' then r.secreto->>'moneda' end,'salio',r.fase='resultado' and r.dato=1);
    when 'telepatia','piensen' then
      return jsonb_build_object('grupos',case when r.fase in ('revisar','resultado') then (select jsonb_agg(jsonb_build_object('t',g.t,'de',g.de) order by g.n desc,g.t) from (
        select min(valor) as t,jsonb_agg(jugador_id) as de,count(*) as n from public.mdu_respuestas where ronda_id=r.id and fase='responder' group by private.mdu_norma(valor)) g) else '[]'::jsonb end,'iguales',r.fase='resultado' and r.dato=1);
    when 'fondo' then return jsonb_build_object('etapa',ceil(3.0*r.va/r.de));
    when 'antojos' then
      -- La lista son solo los que quisieron los dos: 2 si los dos dijeron que sí, 1 si alguien dijo tal vez (sin decir quién).
      return jsonb_build_object('coinciden',case when r.fase='resultado' then r.dato else 0 end,
        'lista',coalesce((select jsonb_agg(jsonb_build_object('carta',x.carta,'como',x.como) order by x.como desc,x.carta) from (select a.carta,max(a.dato) as como from public.mdu_rondas a join public.mdu_tarjetas t on t.num=a.carta
          join public.mdu_salas s on s.id=a.sala_id where a.sala_id=r.sala_id and a.juego='antojos' and a.fase='resultado' and a.dato>0 and t.nivel<=s.nivel group by a.carta) x),'[]'::jsonb));
    when 'dibujado' then
      x:=jsonb_build_object('pasos',private.mdu_pasos(v_n),'idea',case when r.fase='escribir' and v_i is not null then r.cartas[v_i] end);
      -- Lo que me llegó: lo que hizo la persona de antes en ese cuaderno.
      if r.fase in ('dibujar','describir') and v_i is not null then
        x:=x||jsonb_build_object('llego',(select valor from public.mdu_respuestas where ronda_id=r.id and jugador_id=r.van[1+(v_i-2+v_n)%v_n] and fase=case when r.dato=1 then 'escribir0' when r.dato%2=1 then 'describir' else 'dibujar' end||case when r.dato=1 then '' else (r.dato-1)::text end));
      elsif r.fase='album' then
        x:=x||jsonb_build_object('hojas',(select jsonb_agg(jsonb_build_object('de',r.van[1+(r.dato+p)%v_n],'valor',(select valor from public.mdu_respuestas where ronda_id=r.id and jugador_id=r.van[1+(r.dato+p)%v_n]
          and fase=case when p=0 then 'escribir' when p%2=1 then 'dibujar' else 'describir' end||p),
          'n',(select count(*) from public.mdu_respuestas where ronda_id=r.id and fase='album'||r.dato and valor=p::text)) order by p) from generate_series(0,private.mdu_pasos(v_n)-1) p));
      end if;
      return x;
    when 'lobo' then
      v_papel:=r.secreto->'papeles'->>p_yo::text;
      return jsonb_build_object('papel',v_papel,'vivos',r.secreto->'vivos','murio',r.secreto->'murio','gana',r.secreto->'gana','noche',r.dato,
        'cuantos',(select count(*) from jsonb_each_text(r.secreto->'papeles') p where p.value='lobo'),'bruja',exists(select 1 from jsonb_each_text(r.secreto->'papeles') p where p.value='bruja'),
        'muertos',coalesce((select jsonb_agg(m||jsonb_build_object('papel',r.secreto->'papeles'->>(m->>'id'))) from jsonb_array_elements(r.secreto->'muertos') m),'[]'::jsonb),
        'papeles',case when r.fase='resultado' then r.secreto->'papeles' end,
        'manada',case when v_papel='lobo' then (select jsonb_agg(k) from jsonb_each_text(r.secreto->'papeles') p(k,v) where v='lobo' and k<>p_yo::text) end,
        'eligen',case when v_papel='lobo' and r.fase='noche' then (select jsonb_object_agg(jugador_id,valor) from public.mdu_respuestas where ronda_id=r.id and fase=private.mdu_clave(r) and r.secreto->'papeles'->>jugador_id::text='lobo') end,
        'vistos',case when v_papel='vidente' then (select jsonb_object_agg(valor,r.secreto->'papeles'->>valor='lobo') from public.mdu_respuestas where ronda_id=r.id and jugador_id=p_yo and fase like 'noche%') end,
        'victima',case when v_papel='bruja' and r.fase='bruja' and (r.secreto->>'cura')::boolean then r.secreto->'victima' end,
        'cura',v_papel='bruja' and (r.secreto->>'cura')::boolean,'veneno',v_papel='bruja' and (r.secreto->>'veneno')::boolean,
        'votos',case when r.fase in ('atardecer','resultado') then (select jsonb_object_agg(jugador_id,valor) from public.mdu_respuestas where ronda_id=r.id and fase='dia'||r.dato) end);
    else return null;
  end case;
end;
$$;

create or replace function private.mdu_ver_ronda(p_sala uuid,p_yo uuid)
returns jsonb language plpgsql stable set search_path='' as $$
declare
  r public.mdu_rondas%rowtype;
  v_voy boolean;
begin
  r:=private.mdu_ultima_ronda(p_sala);
  if r.id is null then return null; end if;
  v_voy:=p_yo=any(r.van);
  return jsonb_build_object(
    'num',r.num,'va',r.va,'de',r.de,'juego',r.juego,'fase',r.fase,'clave',private.mdu_clave(r),'van',to_jsonb(r.van),'voy',v_voy,'empieza',r.empieza,'saltar',private.mdu_espera(r),
    'carta',case when (r.juego='paranoia' and r.quien<>p_yo and (r.fase<>'resultado' or r.dato=0)) or (r.juego='tres' and r.fase='preparar') then null when r.fase='resultado' or r.juego not in ('impostor','prohibida','mimica') or (r.juego='impostor' and v_voy and r.quien<>p_yo) then r.carta end,
    'cartas',case when r.cartas is not null and r.juego<>'dibujado' and ((r.quien=p_yo and r.fase='jugar') or r.fase='resultado') then to_jsonb(r.cartas) end,
    'dato',case when not private.mdu_ronda_nueva(r.juego) and (r.quien=p_yo or r.fase='resultado') then r.dato end,
    'pista',case when r.juego='sintonia' or (r.juego='cuento' and (r.quien=p_yo or r.fase='resultado')) then (select valor from public.mdu_respuestas where ronda_id=r.id and fase='preparar') end,
    'desde',r.desde,
    'grupo',case when r.juego not in ('prohibida','mimica') and not private.mdu_ronda_nueva(r.juego) and (v_voy or r.fase='resultado') then (select grupo from public.mdu_tarjetas where num=r.carta) end,
    'soyImpostor',r.juego='impostor' and r.quien=p_yo,
    'quien',case when r.juego<>'impostor' or r.fase in ('adivinar','resultado') then r.quien end,
    'faltan',case when r.fase in ('ver','resultado','bruja') then '[]'::jsonb else coalesce((select jsonb_agg(x) from private.mdu_faltan(r) x),'[]'::jsonb) end,
    'mia',(select valor from public.mdu_respuestas where ronda_id=r.id and jugador_id=p_yo and fase=private.mdu_clave(r)),
    'jugue',(select valor::integer from public.mdu_respuestas where r.juego='frase' and ronda_id=r.id and jugador_id=p_yo and fase='responder'),
    'mano',case when r.juego='frase' then coalesce((select jsonb_agg(carta order by carta) from public.mdu_remates where jugador_id=p_yo),'[]'::jsonb) end,
    'opciones',case when r.juego='frase' and r.fase in ('elegir','resultado') then
      (select jsonb_agg(valor::integer order by md5(r.id::text||valor)) from public.mdu_respuestas where ronda_id=r.id and fase='responder') end,
    'respuestas',case when r.fase in ('adivinar','resultado') and (r.juego in ('paranoia','tres') or not private.mdu_ronda_nueva(r.juego)) then coalesce((select jsonb_agg(jsonb_build_object('jugador',a.jugador_id,'fase',a.fase,'valor',a.valor) order by j.unido_en)
      from public.mdu_respuestas a join public.mdu_jugadores j on j.id=a.jugador_id where a.ronda_id=r.id),'[]'::jsonb) else '[]'::jsonb end,
    'puntos',case when r.fase='resultado' then r.puntos else '{}'::jsonb end,
    'mas',private.mdu_ver_mas(r,p_yo));
end;
$$;

-- ---------------------------------------------------------------- mesas nuevas

-- En La pirámide, El autobús y Memorama, "ronda" es lo de esta mano y "fiado" lo de toda la partida.
-- Quien juntó menos castigos gana 3, los que siguen 1. Si todos juntaron lo mismo, nadie gana.
create or replace function private.mdu_menos(p_sala uuid)
returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_object_agg(jugador_id,case l when 1 then 3 else 1 end) filter (where l<=2 and ronda<peor),'{}')
  from (select jugador_id,ronda,dense_rank() over (order by ronda) as l,max(ronda) over () as peor from private.mdu_en_mesa(p_sala)) x
$$;
create or replace function private.mdu_castiga(p_jugador uuid,p_cuantos integer)
returns void language sql volatile set search_path='' as $$ update public.mdu_asientos set ronda=ronda+p_cuantos,fiado=fiado+p_cuantos where jugador_id=p_jugador $$;
-- Cierra la mano con los castigos: quien juntó más le debe a quien juntó menos.
create or replace function private.mdu_cierra_castigos(p_sala uuid,p_debe uuid default null)
returns void language plpgsql volatile set search_path='' as $$
declare
  v_gano uuid;
  v_debe uuid;
begin
  select jugador_id into v_gano from private.mdu_en_mesa(p_sala) where p_debe is null or jugador_id<>p_debe order by ronda,random() limit 1;
  select e.jugador_id into v_debe from private.mdu_en_mesa(p_sala) e where e.jugador_id=p_debe or (p_debe is null and e.ronda>(select min(ronda) from private.mdu_en_mesa(p_sala))) order by e.ronda desc,random() limit 1;
  perform private.mdu_cerrar_mesa(p_sala,private.mdu_menos(p_sala),case when v_debe is not null then v_gano end,v_debe);
end;
$$;

-- La pirámide: 15 cartas en filas de 5, 4, 3, 2 y 1. La fila dice cuántos castigos vale.
create or replace function private.mdu_fila(p_i integer)
returns integer language sql immutable set search_path='' as $$ select case when p_i<=5 then 1 when p_i<=9 then 2 when p_i<=12 then 3 when p_i<=14 then 4 else 5 end $$;

-- Presidente: el 3 es la más baja y el 2 la más alta.
create or replace function private.mdu_rango(p_carta integer)
returns integer language sql immutable set search_path='' as $$ select (p_carta%13+12)%13 $$;

-- Conquián: tres o más del mismo número, o tres o más seguidas del mismo palo (del 7 se pasa a la sota).
create or replace function private.mdu_juego_valido(p_cartas smallint[])
returns boolean language sql immutable set search_path='' as $$
  select count(*)>=3 and count(distinct c)=count(*) and (count(distinct c%10)=1 or (count(distinct c/10)=1 and max(c%10)-min(c%10)=count(*)-1)) from unnest(p_cartas) c
$$;

create or replace function private.mdu_dados(p_cuantos integer)
returns smallint[] language sql volatile set search_path='' as $$ select coalesce(array_agg((1+floor(random()*6))::smallint),'{}') from generate_series(1,p_cuantos) $$;

-- Conquián: sale una carta del montón para "p_de", que decide primero. Si ya no hay, la mano queda en tablas.
create or replace function private.mdu_conquian_sale(p_sala uuid,p_de uuid)
returns void language plpgsql volatile set search_path='' as $$
declare v smallint[];
begin
  v:=private.mdu_saca(p_sala,1);
  if coalesce(cardinality(v),0)=0 then
    update public.mdu_mesas set dato=dato||'{"carta":null}' where sala_id=p_sala;
    perform private.mdu_cerrar_mesa(p_sala);
    return;
  end if;
  update public.mdu_mesas set turno=p_de,desde=now(),dato=dato||jsonb_build_object('carta',v[1],'de',p_de,'origen','monton','quedan',(select count(*) from private.mdu_en_mesa(p_sala)),'tirar',false) where sala_id=p_sala;
end;
$$;

-- Papelitos: a qué equipo le toca y quién de ese equipo.
create or replace function private.mdu_papelitos_turno(p_sala uuid,p_equipo integer)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_e jsonb;
  v_k integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  v_e:=m.dato->'equipos'->p_equipo;
  v_k:=(m.dato->'k'->>p_equipo)::integer;
  update public.mdu_mesas set turno=(v_e->>(v_k%jsonb_array_length(v_e)))::uuid,desde=now(),
    dato=jsonb_set(dato||jsonb_build_object('que','turno','toca',p_equipo),array['k',p_equipo::text],to_jsonb(v_k+1)) where sala_id=p_sala;
end;
$$;

-- Reparte la mano de los juegos nuevos. Los lugares ya están puestos.
create or replace function private.mdu_reparte(p_sala uuid,p_juego text,p_mano integer,p_orden uuid[])
returns void language plpgsql volatile set search_path='' as $$
declare
  a public.mdu_mesas%rowtype;
  v_n integer:=cardinality(p_orden);
  v_b smallint[]:='{}';
  v_mesa smallint[]:='{}';
  v_dato jsonb:='{}';
  v_secreto jsonb:='{}';
  v_turno uuid:=p_orden[1+(p_mano-1)%cardinality(p_orden)];
  v_cada integer:=0;
  v_puestos uuid[];
  v_x smallint[];
  v_y smallint[];
  v_ef uuid[];
  v_eg uuid[];
  k integer;
begin
  select * into a from public.mdu_mesas where sala_id=p_sala and juego=p_juego;
  v_b:=case when p_juego in ('piramide','autobus','presidente') then private.mdu_barajar(52) when p_juego='conquian' then private.mdu_barajar(40) else '{}' end;
  v_cada:=case p_juego when 'piramide' then case when v_n<=9 then 4 else 3 end when 'presidente' then least(13,52/v_n) when 'conquian' then 8 else 0 end;
  if v_cada>0 then
    update public.mdu_asientos set cartas=v_b[lugar*v_cada-v_cada+1:lugar*v_cada] where sala_id=p_sala and lugar is not null;
    v_b:=v_b[v_n*v_cada+1:];
  end if;

  if p_juego='piramide' then
    v_mesa:=v_b[1:15]; v_b:='{}'; v_turno:=null;
    v_dato:='{"va":0,"memoria":true,"tiros":[]}';
  elsif p_juego='autobus' then
    v_turno:=null; v_dato:='{"va":1,"que":"adivinar","ult":{},"bus":null}';
  elsif p_juego='pirinola' then
    update public.mdu_asientos set fichas=9 where sala_id=p_sala and lugar is not null;
    v_dato:=jsonb_build_object('centro',v_n,'giro',null,'va',0,'tope',least(40,v_n*8));
  elsif p_juego='presidente' then
    v_puestos:=array(select x::uuid from jsonb_array_elements_text(a.dato->'salieron') with ordinality y(x,o) where x::uuid=any(p_orden) order by o);
    v_dato:=jsonb_build_object('n',0,'num',null,'quien',null,'pila','[]'::jsonb,'salieron','[]'::jsonb,'puestos',to_jsonb(v_puestos),'cambio','[]'::jsonb);
    if p_mano>1 and cardinality(v_puestos)>=2 then
      -- Quien quedó al último le da sus mejores cartas al Presidente y recibe las peores. Desde cuatro, también los de en medio.
      for k in 1..case when cardinality(v_puestos)>=4 then 2 else 1 end loop
        v_ef:=v_ef||v_puestos[k]; v_eg:=v_eg||v_puestos[cardinality(v_puestos)+1-k];
        select array_agg(c) into v_x from (select c from public.mdu_asientos s cross join lateral unnest(s.cartas) c where s.jugador_id=v_eg[k] order by private.mdu_rango(c) desc,c limit case when cardinality(v_puestos)>=4 then 3-k else 1 end) z;
        select array_agg(c) into v_y from (select c from public.mdu_asientos s cross join lateral unnest(s.cartas) c where s.jugador_id=v_ef[k] order by private.mdu_rango(c),c limit cardinality(v_x)) z;
        update public.mdu_asientos set cartas=array(select c from unnest(cartas) c where not c=any(v_y))||v_x,jugada=array_to_string(v_x,',')||'|'||array_to_string(v_y,',') where jugador_id=v_ef[k];
        update public.mdu_asientos set cartas=array(select c from unnest(cartas) c where not c=any(v_x))||v_y,jugada=array_to_string(v_y,',')||'|'||array_to_string(v_x,',') where jugador_id=v_eg[k];
        v_dato:=jsonb_set(v_dato,'{cambio}',(v_dato->'cambio')||jsonb_build_object('de',v_eg[k],'a',v_ef[k],'n',cardinality(v_x)));
      end loop;
      v_turno:=v_puestos[cardinality(v_puestos)];
    else
      -- La primera mano la abre quien tenga la carta más baja.
      select s.jugador_id into v_turno from public.mdu_asientos s cross join lateral unnest(s.cartas) c where s.sala_id=p_sala and s.lugar is not null order by private.mdu_rango(c),abs(c/13-2),c limit 1;
    end if;
    v_b:='{}';
  elsif p_juego='dudo' then
    k:=case when v_n<=4 then 5 when v_n<=6 then 4 else 3 end;
    update public.mdu_asientos set cartas=private.mdu_dados(k) where sala_id=p_sala and lugar is not null;
    v_turno:=p_orden[1+floor(random()*v_n)::integer];
    v_dato:='{"n":null,"cara":null,"quien":null,"abierto":null,"vuelta":1,"salieron":[]}';
  elsif p_juego='conquian' then
    v_dato:='{"bajadas":{},"carta":null}';
  elsif p_juego='memorama' then
    -- Diez favores, dos veces cada uno. Con las calientes prendidas, salen primero esas.
    select array_agg(num) into v_x from (
      select c.num from public.mdu_salas s cross join public.mdu_cartas c
      where s.id=p_sala and c.activa and c.mazo='rapida' and c.noche and c.familia in ('favor','mando','carino') and c.modo in ('todos',s.modo) and (not c.picante or (s.picantes and c.nivel<=s.nivel))
        and not coalesce(a.dato->'pares' @> jsonb_build_array(jsonb_build_object('carta',c.num)),false)
      order by c.picante and random()<0.8 desc,random() limit 10) z;
    select array_agg(x order by random()) into v_b from unnest(v_x||v_x) x;
    v_mesa:=array_fill((-1)::smallint,array[cardinality(v_b)]);
    v_dato:='{"abiertas":[],"pares":[]}';
  else
    -- Papelitos: los equipos, los puntos y los papeles siguen en las tres vueltas.
    if p_mano>1 and a.sala_id is not null then
      v_ef:=array(select x::uuid from jsonb_array_elements_text(a.dato->'equipos'->0) x where x::uuid=any(p_orden));
      v_eg:=array(select x::uuid from jsonb_array_elements_text(a.dato->'equipos'->1) x where x::uuid=any(p_orden));
    end if;
    for v_turno in select x from unnest(p_orden) x where not x=any(coalesce(v_ef,'{}')||coalesce(v_eg,'{}')) order by random() loop
      if coalesce(cardinality(v_ef),0)<=coalesce(cardinality(v_eg),0) then v_ef:=v_ef||v_turno; else v_eg:=v_eg||v_turno; end if;
    end loop;
    v_turno:=null;
    v_dato:=jsonb_build_object('que',case when p_mano=1 then 'escribir' else 'turno' end,'equipos',jsonb_build_array(to_jsonb(v_ef),to_jsonb(v_eg)),'puntos',case when p_mano=1 then '[0,0]'::jsonb else a.dato->'puntos' end,
      'k',case when p_mano=1 then '[0,0]'::jsonb else a.dato->'k' end,'toca',case when p_mano=1 then 1 else (a.dato->>'toca')::integer end,'cada',case when v_n>=8 then 2 else 3 end,'seg',case when p_mano=3 then 30 else 45 end);
    if p_mano>1 then
      v_secreto:=jsonb_build_object('todos',a.secreto->'todos','quedan',(select jsonb_agg(g) from generate_series(0,jsonb_array_length(a.secreto->'todos')-1) g));
      v_dato:=v_dato||jsonb_build_object('quedan',jsonb_array_length(a.secreto->'todos'));
    end if;
  end if;

  insert into public.mdu_mesas(sala_id,juego,mano,de,fase,turno,monton,mesa,dato,secreto)
  values(p_sala,p_juego,p_mano,case p_juego when 'pirinola' then 1 when 'dudo' then 1 when 'presidente' then 3 when 'papelitos' then 3 else 2 end,'jugar',v_turno,v_b,v_mesa,v_dato,v_secreto)
  on conflict (sala_id) do update set juego=excluded.juego,mano=excluded.mano,de=excluded.de,fase=excluded.fase,turno=excluded.turno,monton=excluded.monton,mesa=excluded.mesa,dato=excluded.dato,secreto=excluded.secreto,
    desde=now(),paso=mdu_mesas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,puntos='{}';
  if p_juego='conquian' then perform private.mdu_conquian_sale(p_sala,v_turno);
  elsif p_juego='papelitos' and p_mano>1 then perform private.mdu_papelitos_turno(p_sala,1-(v_dato->>'toca')::integer); end if;
end;
$$;

-- ---------------------------------------------------------------- La pirámide

-- Cada quien ve sus cartas una vez y se las aprende. Al voltear una de la pirámide, quien diga que tiene una igual le
-- da castigos a alguien. Esa persona le cree, o duda: entonces hay que enseñar la carta, y el doble es para quien quede mal.
create or replace function private.mdu_juega_piramide(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_i integer;
  v_t jsonb;
  v_carta smallint;
  v_va integer;
  v_a uuid;
  v_era boolean;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  v_va:=(m.dato->>'va')::integer;
  if (m.dato->>'memoria')::boolean then
    if p_accion not in ('listo','auto') then return 'aun_no'; end if;
    update public.mdu_asientos set listo=true where jugador_id=p_yo;
    return null;
  end if;
  if p_accion='voltear' then
    if exists(select 1 from jsonb_array_elements(m.dato->'tiros') t where t->>'e' in ('dice','duda')) or (v_va>0 and m.desde+interval '5 seconds'>now()) then return 'aun_no'; end if;
    if v_va>=15 then perform private.mdu_cierra_castigos(p_sala); return null; end if;
    update public.mdu_mesas set dato=dato||jsonb_build_object('va',v_va+1,'tiros','[]'::jsonb),desde=now(),ultimo=jsonb_build_object('quien',p_yo,'que','volteo','naipe',m.mesa[v_va+1]) where sala_id=p_sala;
    return null;
  end if;
  if p_accion='dar' then
    v_a:=private.mdu_uuid(p_valor->>'a');
    if v_va=0 or exists(select 1 from jsonb_array_elements(m.dato->'tiros') t where t->>'de'=p_yo::text) then return 'ya_jugaste'; end if;
    if v_a is null or v_a=p_yo or not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=v_a) then return 'persona_invalida'; end if;
    update public.mdu_mesas set dato=jsonb_set(dato,'{tiros}',(dato->'tiros')||jsonb_build_object('de',p_yo,'a',v_a,'e','dice')),desde=now(),ultimo=jsonb_build_object('quien',p_yo,'que','dio','a',v_a,'n',private.mdu_fila(v_va)) where sala_id=p_sala;
    return null;
  end if;
  -- Contestar un tiro: a quién le toca depende de cómo va.
  select (o-1)::integer,t into v_i,v_t from jsonb_array_elements(m.dato->'tiros') with ordinality x(t,o)
    where (t->>'e'='dice' and t->>'a'=p_yo::text and p_accion in ('acepto','dudo','auto') and (p_accion='auto' or t->>'de'=p_valor->>'de')) or (t->>'e'='duda' and t->>'de'=p_yo::text and p_accion in ('pruebo','auto')) order by o limit 1;
  if v_t is null then return 'ya_respondida'; end if;
  if v_t->>'e'='dice' and p_accion='dudo' then v_t:=v_t||'{"e":"duda"}';
  elsif v_t->>'e'='dice' then
    v_t:=v_t||'{"e":"si"}'; perform private.mdu_castiga(p_yo,private.mdu_fila(v_va));
  else
    v_i:=v_i; v_carta:=(select cartas[coalesce(private.mdu_num(p_valor,'k'),1)] from public.mdu_asientos where jugador_id=p_yo);
    if v_carta is null then return 'datos_invalidos'; end if;
    v_era:=v_carta%13=m.mesa[v_va]%13;
    v_t:=v_t||jsonb_build_object('e',case when v_era then 'verdad' else 'mentira' end,'naipe',v_carta);
    perform private.mdu_castiga(case when v_era then (v_t->>'a')::uuid else p_yo end,2*private.mdu_fila(v_va));
  end if;
  update public.mdu_mesas set dato=jsonb_set(dato,array['tiros',v_i::text],v_t),desde=now(),
    ultimo=jsonb_build_object('quien',v_t->>'de','que',v_t->>'e','a',v_t->>'a','naipe',v_t->'naipe','n',private.mdu_fila(v_va)*case when v_t->>'e'='si' then 1 else 2 end) where sala_id=p_sala;
  return null;
end;
$$;
create or replace function private.mdu_avanza_piramide(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
begin
  if (select (dato->>'memoria')::boolean from public.mdu_mesas where sala_id=p_sala) and not exists(select 1 from private.mdu_en_mesa(p_sala) where not listo) then
    update public.mdu_asientos set listo=false where sala_id=p_sala;
    update public.mdu_mesas set dato=dato||'{"memoria":false}',desde=now() where sala_id=p_sala;
  end if;
end;
$$;

-- ---------------------------------------------------------------- El autobús

-- Cuatro cartas por persona, y antes de cada una se adivina: color, mayor o menor, dentro o fuera, y palo. Fallar vale 1, 2, 3 y 4.
-- Quien junta más se sube al autobús: tiene que atinarle a 5 seguidas, y si falla empieza otra vez. A la sexta falla, se baja.
create or replace function private.mdu_juega_autobus(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_va integer;
  v_que text:=p_valor->>'que';
  v_bus jsonb;
  v_c smallint;
  v_antes integer;
  v_bien boolean;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  v_va:=(m.dato->>'va')::integer;
  if p_accion not in ('digo','auto') then return 'datos_invalidos'; end if;
  if m.dato->>'que'='adivinar' then
    if p_accion='digo' and not coalesce(v_que=any((array['{rojo,negro}','{mayor,menor}','{dentro,fuera}','{0,1,2,3}'])[v_va]::text[]),false) then return 'datos_invalidos'; end if;
    update public.mdu_asientos set jugada=case when p_accion='digo' then v_que else 'nada' end,listo=true where jugador_id=p_yo;
    return null;
  end if;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  if p_accion='auto' then v_que:=case when random()<0.5 then 'mayor' else 'menor' end; elsif coalesce(v_que,'') not in ('mayor','menor') then return 'datos_invalidos'; end if;
  v_bus:=m.dato->'bus';
  if cardinality(m.monton)=0 then update public.mdu_mesas set monton=private.mdu_barajar(52) where sala_id=p_sala; end if;
  v_c:=(private.mdu_saca(p_sala,1))[1];
  v_antes:=(v_bus->'fila'->>-1)::integer;
  v_bien:=case v_que when 'mayor' then v_c%13>=v_antes%13 else v_c%13<=v_antes%13 end;
  if v_bien then v_bus:=jsonb_set(v_bus,'{fila}',(v_bus->'fila')||to_jsonb(v_c));
  else
    v_bus:=v_bus||jsonb_build_object('fila',jsonb_build_array(v_c),'vez',(v_bus->>'vez')::integer+1,'cayo',v_bus->'fila');
    perform private.mdu_castiga(p_yo,1);
  end if;
  update public.mdu_mesas set dato=dato||jsonb_build_object('va',v_va+1,'bus',v_bus),desde=now(),ultimo=jsonb_build_object('quien',p_yo,'que','bus','dijo_',v_que,'naipe',v_c,'era',v_bien) where sala_id=p_sala;
  if jsonb_array_length(v_bus->'fila')>5 or (v_bus->>'vez')::integer>5 then perform private.mdu_cierra_castigos(p_sala,p_yo); end if;
  return null;
end;
$$;
create or replace function private.mdu_avanza_autobus(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_va integer;
  v_c smallint;
  v_bien boolean;
  v_ult jsonb:='{}';
  v_quien uuid;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala))<2 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
  if m.dato->>'que'='bus' then
    if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then perform private.mdu_cierra_castigos(p_sala); end if;
    return;
  end if;
  if exists(select 1 from private.mdu_en_mesa(p_sala) where not listo) then return; end if;
  v_va:=(m.dato->>'va')::integer;
  for a in select * from private.mdu_en_mesa(p_sala) loop
    v_c:=(private.mdu_saca(p_sala,1))[1];
    -- Si sale igual a la de antes, se salva.
    v_bien:=case when a.jugada='nada' then false when v_va=1 then (a.jugada='rojo')=((v_c/13)%2=1) when v_va=2 then case a.jugada when 'mayor' then v_c%13>=a.cartas[1]%13 else v_c%13<=a.cartas[1]%13 end
      when v_va=3 then case a.jugada when 'dentro' then v_c%13 between least(a.cartas[1]%13,a.cartas[2]%13) and greatest(a.cartas[1]%13,a.cartas[2]%13)
        else not (v_c%13>least(a.cartas[1]%13,a.cartas[2]%13) and v_c%13<greatest(a.cartas[1]%13,a.cartas[2]%13)) end
      else v_c/13=a.jugada::integer end;
    v_ult:=v_ult||jsonb_build_object(a.jugador_id,jsonb_build_object('dijo',a.jugada,'bien',v_bien));
    update public.mdu_asientos set cartas=cartas||v_c,listo=false,jugada=null where jugador_id=a.jugador_id;
    if not v_bien then perform private.mdu_castiga(a.jugador_id,v_va); end if;
  end loop;
  if v_va<4 then update public.mdu_mesas set dato=dato||jsonb_build_object('va',v_va+1,'ult',v_ult),desde=now(),ultimo=jsonb_build_object('que','destapo','n',v_va) where sala_id=p_sala; return; end if;
  select jugador_id into v_quien from private.mdu_en_mesa(p_sala) order by ronda desc,random() limit 1;
  m.monton:=private.mdu_barajar(52);
  update public.mdu_mesas set turno=v_quien,monton=m.monton[2:],desde=now(),ultimo=jsonb_build_object('quien',v_quien,'que','subio'),
    dato=dato||jsonb_build_object('va',5,'que','bus','ult',v_ult,'bus',jsonb_build_object('quien',v_quien,'fila',jsonb_build_array(m.monton[1]),'vez',0)) where sala_id=p_sala;
end;
$$;

-- ---------------------------------------------------------------- La pirinola

-- Seis caras: 0 toma uno, 1 toma dos, 2 toma todo, 3 pon uno, 4 pon dos, 5 todos ponen. Quien tiene que poner y ya no tiene, sale.
create or replace function private.mdu_pirinola_pone(p_sala uuid,p_quien uuid,p_cuantas integer)
returns void language plpgsql volatile set search_path='' as $$
declare v_van integer;
begin
  update public.mdu_asientos set estado='salio' where sala_id=p_sala and lugar is not null and estado is null and fichas=0 and (p_quien is null or jugador_id=p_quien);
  select coalesce(sum(least(fichas,p_cuantas)),0) into v_van from public.mdu_asientos where sala_id=p_sala and lugar is not null and estado is null and (p_quien is null or jugador_id=p_quien);
  update public.mdu_asientos set fichas=fichas-least(fichas,p_cuantas) where sala_id=p_sala and lugar is not null and estado is null and (p_quien is null or jugador_id=p_quien);
  update public.mdu_mesas set dato=dato||jsonb_build_object('centro',(dato->>'centro')::integer+v_van) where sala_id=p_sala;
end;
$$;
create or replace function private.mdu_juega_pirinola(p_sala uuid,p_yo uuid,p_accion text)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_cara integer:=floor(random()*6);
  v_n integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  if p_accion not in ('girar','auto') then return 'datos_invalidos'; end if;
  if v_cara<=2 then
    v_n:=case v_cara when 0 then least(1,(m.dato->>'centro')::integer) when 1 then least(2,(m.dato->>'centro')::integer) else (m.dato->>'centro')::integer end;
    update public.mdu_asientos set fichas=fichas+v_n where jugador_id=p_yo;
    update public.mdu_mesas set dato=dato||jsonb_build_object('centro',(dato->>'centro')::integer-v_n) where sala_id=p_sala;
  else perform private.mdu_pirinola_pone(p_sala,case when v_cara<5 then p_yo end,case v_cara when 4 then 2 else 1 end); end if;
  update public.mdu_mesas set dato=dato||jsonb_build_object('giro',jsonb_build_object('quien',p_yo,'cara',v_cara),'va',(dato->>'va')::integer+1),ultimo=jsonb_build_object('quien',p_yo,'que','giro','carta',v_cara,'n',v_n) where sala_id=p_sala returning * into m;
  -- Con el centro vacío, todos ponen una para seguir.
  if (m.dato->>'centro')::integer=0 then perform private.mdu_pirinola_pone(p_sala,null,1); end if;
  update public.mdu_mesas set turno=private.mdu_despues(p_sala,p_yo),desde=now() where sala_id=p_sala;
  return null;
end;
$$;
create or replace function private.mdu_avanza_pirinola(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_vivos integer;
  v_puntos jsonb;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala))<2 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
  select count(*) into v_vivos from private.mdu_en_mesa(p_sala) where estado is null;
  if v_vivos>1 and (m.dato->>'va')::integer<(m.dato->>'tope')::integer then
    if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno and estado is null) then update public.mdu_mesas set turno=private.mdu_despues(p_sala,m.turno),desde=now() where sala_id=p_sala; end if;
    return;
  end if;
  -- Si queda una sola persona, se lleva el centro.
  if v_vivos=1 then
    update public.mdu_asientos set fichas=fichas+(m.dato->>'centro')::integer where sala_id=p_sala and lugar is not null and estado is null;
    update public.mdu_mesas set dato=dato||'{"centro":0}' where sala_id=p_sala;
  end if;
  select coalesce(jsonb_object_agg(jugador_id,case l when 1 then 5 when 2 then 3 else 1 end) filter (where l=1 or (l<=3 and fichas>peor)),'{}') into v_puntos
    from (select jugador_id,fichas,rank() over (order by fichas desc) as l,min(fichas) over () as peor from private.mdu_en_mesa(p_sala)) x;
  perform private.mdu_cerrar_mesa(p_sala,v_puntos,(select jugador_id from private.mdu_en_mesa(p_sala) order by fichas desc,random() limit 1),
    (select e.jugador_id from private.mdu_en_mesa(p_sala) e where e.fichas<(select max(fichas) from private.mdu_en_mesa(p_sala)) order by e.fichas,random() limit 1));
end;
$$;

-- ---------------------------------------------------------------- Presidente

-- Se ponen de una a cuatro iguales, y quien sigue pone la misma cantidad más alta, o pasa. Quien pasa espera a que se limpie la mesa.
create or replace function private.mdu_juega_presidente(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v smallint[];
  v_n integer;
  v_r integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  v_n:=(m.dato->>'n')::integer;
  if p_accion='auto' then
    if v_n>0 then p_accion:='paso'; else p_accion:='tirar'; p_valor:=jsonb_build_object('cartas',(select jsonb_build_array(c) from unnest(a.cartas) c order by private.mdu_rango(c) limit 1)); end if;
  end if;
  if p_accion='paso' then
    if v_n=0 then return 'abre_tu'; end if;
    update public.mdu_asientos set listo=true where jugador_id=p_yo;
    update public.mdu_mesas set ultimo=jsonb_build_object('quien',p_yo,'que','pasar') where sala_id=p_sala;
    return null;
  end if;
  if p_accion<>'tirar' or jsonb_typeof(p_valor->'cartas') is distinct from 'array' then return 'datos_invalidos'; end if;
  select array_agg(distinct x::smallint) into v from jsonb_array_elements_text(p_valor->'cartas') x where x ~ '^[0-9]{1,2}$';
  if coalesce(cardinality(v),0) not between 1 and 4 or cardinality(v)<>jsonb_array_length(p_valor->'cartas') or not v<@a.cartas then return 'carta_no_es_tuya'; end if;
  v_r:=private.mdu_rango(v[1]);
  if exists(select 1 from unnest(v) c where private.mdu_rango(c)<>v_r) then return 'todas_iguales'; end if;
  if v_n>0 and cardinality(v)<>v_n then return 'misma_cantidad'; end if;
  if v_n>0 and v_r<=(m.dato->>'num')::integer then return 'mas_alta'; end if;
  update public.mdu_asientos set cartas=array(select c from unnest(cartas) c where not c=any(v)),estado=case when cardinality(cartas)=cardinality(v) then 'salio' end where jugador_id=p_yo returning * into a;
  update public.mdu_mesas set mesa=mesa||v,dato=dato||jsonb_build_object('n',cardinality(v),'num',v_r,'quien',p_yo,'pila',to_jsonb(v),'salieron',(dato->'salieron')||case when a.estado='salio' then jsonb_build_array(p_yo) else '[]'::jsonb end),
    ultimo=jsonb_build_object('quien',p_yo,'que','tiro','cartas',to_jsonb(v),'salio',a.estado is not distinct from 'salio') where sala_id=p_sala;
  return null;
end;
$$;
create or replace function private.mdu_avanza_presidente(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_quien uuid;
  v_sigue uuid;
  v_s jsonb;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  v_s:=m.dato->'salieron';
  if (select count(*) from private.mdu_en_mesa(p_sala) where estado is null)<=1 then
    if jsonb_array_length(v_s)=0 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
    v_s:=v_s||coalesce((select jsonb_agg(jugador_id) from private.mdu_en_mesa(p_sala) where estado is null),'[]'::jsonb);
    update public.mdu_mesas set dato=dato||jsonb_build_object('salieron',v_s) where sala_id=p_sala;
    perform private.mdu_cerrar_mesa(p_sala,jsonb_build_object(v_s->>0,3)||case when jsonb_array_length(v_s)>=4 then jsonb_build_object(v_s->>1,1) else '{}'::jsonb end,(v_s->>0)::uuid,
      case when jsonb_array_length(v_s)>1 then (v_s->>-1)::uuid end);
    return;
  end if;
  v_quien:=(m.dato->>'quien')::uuid;
  if (m.dato->>'n')::integer>0 then
    -- Un 2 no se le gana: la mesa se limpia sola.
    if (m.dato->>'num')::integer<12 then
      select e.jugador_id into v_sigue from private.mdu_en_mesa(p_sala) e where e.estado is null and not e.listo and e.jugador_id is distinct from v_quien
        order by e.jugador_id<>m.turno or m.turno is not distinct from v_quien,e.lugar<=coalesce((select lugar from public.mdu_asientos where jugador_id=m.turno),0),e.lugar limit 1;
    end if;
    if v_sigue is null then
      update public.mdu_asientos set listo=false where sala_id=p_sala;
      select case when exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=v_quien and estado is null) then v_quien else private.mdu_despues(p_sala,v_quien) end into v_sigue;
      update public.mdu_mesas set dato=dato||jsonb_build_object('n',0,'num',null,'quien',null,'limpio',v_sigue) where sala_id=p_sala;
    end if;
  else v_sigue:=case when exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno and estado is null) then m.turno else private.mdu_despues(p_sala,m.turno) end; end if;
  update public.mdu_mesas set turno=v_sigue,desde=now() where sala_id=p_sala and (turno is distinct from v_sigue or (m.dato->>'n')::integer>0);
end;
$$;

-- ---------------------------------------------------------------- Dudo

-- Cada quien ve solo sus dados. Por turnos se dice cuántos hay de una cara entre todos, siempre subiendo, y los unos valen por
-- cualquiera. Si alguien duda se destapan: quien quede mal pierde un dado.
create or replace function private.mdu_juega_dudo(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_n integer;
  v_cara integer;
  v_hubo integer;
  v_quien uuid;
  v_pierde uuid;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  v_n:=(m.dato->>'n')::integer; v_cara:=(m.dato->>'cara')::integer; v_quien:=(m.dato->>'quien')::uuid;
  if m.dato->'abierto'<>'null'::jsonb then
    if p_accion<>'otra' then return 'aun_no'; end if;
    v_pierde:=(m.dato->'abierto'->>'pierde')::uuid;
    update public.mdu_asientos set cartas=private.mdu_dados(cardinality(cartas)) where sala_id=p_sala and lugar is not null and estado is null;
    update public.mdu_mesas set dato=dato||jsonb_build_object('n',null,'cara',null,'quien',null,'abierto',null,'vuelta',(dato->>'vuelta')::integer+1),desde=now(),ultimo=null,
      turno=case when exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=v_pierde and estado is null) then v_pierde else private.mdu_despues(p_sala,v_pierde) end where sala_id=p_sala;
    return null;
  end if;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  if p_accion='auto' then
    p_accion:=case when v_n is null then 'pujar' else 'dudar' end;
    p_valor:=jsonb_build_object('n',1,'cara',2+floor(random()*5)::integer);
  end if;
  if p_accion='pujar' then
    if coalesce(private.mdu_num(p_valor,'cara'),0) not between 2 and 6 or coalesce(private.mdu_num(p_valor,'n'),0) not between 1 and (select sum(cardinality(cartas)) from private.mdu_en_mesa(p_sala)) then return 'datos_invalidos'; end if;
    if v_n is not null and not (private.mdu_num(p_valor,'n')>v_n or (private.mdu_num(p_valor,'n')=v_n and private.mdu_num(p_valor,'cara')>v_cara)) then return 'sube_mas'; end if;
    update public.mdu_mesas set turno=private.mdu_despues(p_sala,p_yo),desde=now(),dato=dato||jsonb_build_object('n',private.mdu_num(p_valor,'n'),'cara',private.mdu_num(p_valor,'cara'),'quien',p_yo),
      ultimo=jsonb_build_object('quien',p_yo,'que','pujo','n',private.mdu_num(p_valor,'n'),'carta',private.mdu_num(p_valor,'cara')) where sala_id=p_sala;
    return null;
  end if;
  if p_accion<>'dudar' or v_n is null then return 'datos_invalidos'; end if;
  select count(*) into v_hubo from private.mdu_en_mesa(p_sala) e cross join lateral unnest(e.cartas) d where d in (1,v_cara);
  v_pierde:=case when v_hubo>=v_n then p_yo else v_quien end;
  update public.mdu_mesas set desde=now(),ultimo=jsonb_build_object('quien',p_yo,'que','dudo','a',v_quien,'n',v_hubo),dato=dato||jsonb_build_object('abierto',jsonb_build_object('n',v_n,'cara',v_cara,'quien',v_quien,'dudo',p_yo,'hubo',v_hubo,'pierde',v_pierde,
    'dados',(select jsonb_object_agg(jugador_id,to_jsonb(cartas)) from private.mdu_en_mesa(p_sala) where cardinality(cartas)>0))) where sala_id=p_sala;
  update public.mdu_asientos set cartas=cartas[2:],estado=case when cardinality(cartas)<=1 then 'salio' end where jugador_id=v_pierde;
  if exists(select 1 from public.mdu_asientos where jugador_id=v_pierde and estado='salio') then update public.mdu_mesas set dato=jsonb_set(dato,'{salieron}',(dato->'salieron')||to_jsonb(v_pierde)) where sala_id=p_sala; end if;
  return null;
end;
$$;
create or replace function private.mdu_avanza_dudo(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_orden uuid[];
  v_n integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala) where estado is null)>1 then
    if m.dato->'abierto'='null'::jsonb and not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno and estado is null) then
      update public.mdu_mesas set turno=private.mdu_despues(p_sala,m.turno),desde=now() where sala_id=p_sala;
    end if;
    return;
  end if;
  if jsonb_array_length(m.dato->'salieron')=0 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
  -- De quien quedó a quien salió primero: 5, 3 y 1, menos la última persona.
  v_orden:=array(select jugador_id from private.mdu_en_mesa(p_sala) where estado is null)||array(select x::uuid from jsonb_array_elements_text(m.dato->'salieron') with ordinality y(x,o) order by o desc);
  v_n:=cardinality(v_orden);
  perform private.mdu_cerrar_mesa(p_sala,(select jsonb_object_agg(v_orden[g],(array[5,3,1])[g]) from generate_series(1,greatest(1,least(3,v_n-1))) g),v_orden[1],case when v_n>1 then v_orden[v_n] end);
end;
$$;

-- ---------------------------------------------------------------- Conquián

-- Ocho cartas a cada quien; gana quien baje nueve. La carta que sale no entra a la mano: se usa para bajar un juego, o se deja pasar.
create or replace function private.mdu_juega_conquian(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v smallint[];
  v_carta smallint;
  v_mias jsonb;
  v_a integer:=private.mdu_num(p_valor,'a');
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  v_carta:=(m.dato->>'carta')::smallint;
  if p_accion='auto' then p_accion:=case when (m.dato->>'tirar')::boolean then 'tirar' else 'paso' end; p_valor:=jsonb_build_object('n',a.cartas[1]); end if;
  if (m.dato->>'tirar')::boolean then
    if p_accion<>'tirar' then return 'falta_tirar'; end if;
    v_carta:=private.mdu_num(p_valor,'n');
    if v_carta is null or not v_carta=any(a.cartas) then return 'carta_no_es_tuya'; end if;
    update public.mdu_asientos set cartas=array_remove(cartas,v_carta) where jugador_id=p_yo;
    update public.mdu_mesas set turno=private.mdu_despues(p_sala,p_yo),desde=now(),dato=dato||jsonb_build_object('carta',v_carta,'de',p_yo,'origen','tiro','quedan',(select count(*)-1 from private.mdu_en_mesa(p_sala)),'tirar',false),
      ultimo=jsonb_build_object('quien',p_yo,'que','tiro','naipe',v_carta) where sala_id=p_sala;
    return null;
  end if;
  if p_accion='paso' then
    if (m.dato->>'quedan')::integer>1 then
      update public.mdu_mesas set turno=private.mdu_despues(p_sala,p_yo),desde=now(),dato=dato||jsonb_build_object('quedan',(dato->>'quedan')::integer-1),ultimo=jsonb_build_object('quien',p_yo,'que','pasar') where sala_id=p_sala;
    else
      -- Nadie la quiso: se queda en la mesa y sale otra para quien sigue.
      update public.mdu_mesas set mesa=mesa||v_carta,ultimo=jsonb_build_object('quien',p_yo,'que','muerta','naipe',v_carta) where sala_id=p_sala;
      perform private.mdu_conquian_sale(p_sala,private.mdu_despues(p_sala,(m.dato->>'de')::uuid));
    end if;
    return null;
  end if;
  if p_accion<>'usar' or jsonb_typeof(p_valor->'cartas') is distinct from 'array' then return 'datos_invalidos'; end if;
  select coalesce(array_agg(distinct x::smallint),'{}') into v from jsonb_array_elements_text(p_valor->'cartas') x where x ~ '^[0-9]{1,2}$';
  if cardinality(v)<>jsonb_array_length(p_valor->'cartas') or not v<@a.cartas then return 'carta_no_es_tuya'; end if;
  v_mias:=coalesce(m.dato->'bajadas'->(p_yo::text),'[]'::jsonb);
  if v_a is not null then
    if v_a>=jsonb_array_length(v_mias) then return 'datos_invalidos'; end if;
    v:=v||array(select x::smallint from jsonb_array_elements_text(v_mias->v_a) x);
  end if;
  v:=array(select c from unnest(v||v_carta) c order by c);
  if not private.mdu_juego_valido(v) then return 'no_es_juego'; end if;
  v_mias:=case when v_a is null then v_mias||jsonb_build_array(to_jsonb(v)) else jsonb_set(v_mias,array[v_a::text],to_jsonb(v)) end;
  update public.mdu_asientos set cartas=array(select c from unnest(cartas) c where not c=any(v)),ronda=(select sum(jsonb_array_length(j)) from jsonb_array_elements(v_mias) j) where jugador_id=p_yo returning * into a;
  update public.mdu_mesas set desde=now(),dato=jsonb_set(dato,array['bajadas',p_yo::text],v_mias)||'{"tirar":true,"carta":null}',ultimo=jsonb_build_object('quien',p_yo,'que','bajo','naipe',v_carta,'cartas',to_jsonb(v)) where sala_id=p_sala;
  if cardinality(a.cartas)=0 then
    perform private.mdu_cerrar_mesa(p_sala,jsonb_build_object(p_yo,3),p_yo,(select jugador_id from private.mdu_en_mesa(p_sala) where jugador_id<>p_yo order by ronda,random() limit 1));
  end if;
  return null;
end;
$$;
create or replace function private.mdu_avanza_conquian(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare m public.mdu_mesas%rowtype;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala))<2 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
  -- Se fue quien tenía el turno: sale otra para quien sigue.
  if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then perform private.mdu_conquian_sale(p_sala,private.mdu_despues(p_sala,m.turno)); end if;
end;
$$;

-- ---------------------------------------------------------------- Memorama con premio

-- "monton" es qué hay debajo de cada lugar y nunca sale. Cada par es un favor que le deben a quien lo encontró: en pareja, la
-- otra persona; en grupo, quien seguía en el turno.
create or replace function private.mdu_juega_memorama(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_i integer:=private.mdu_num(p_valor,'i');
  v_a integer[];
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  if p_accion not in ('voltear','auto') then return 'datos_invalidos'; end if;
  loop
    v_a:=array(select x::integer from jsonb_array_elements_text(m.dato->'abiertas') x);
    -- Las dos de antes, que no eran iguales, se voltean al tocar otra.
    if cardinality(v_a)=2 then m.mesa[v_a[1]]:=-1; m.mesa[v_a[2]]:=-1; v_a:='{}'; end if;
    if p_accion='auto' then select g into v_i from generate_subscripts(m.mesa,1) g where m.mesa[g]=-1 order by random() limit 1; end if;
    if v_i is null or v_i not between 1 and cardinality(m.mesa) or m.mesa[v_i]<>-1 then return 'ya_volteada'; end if;
    m.mesa[v_i]:=m.monton[v_i]; v_a:=v_a||v_i;
    m.ultimo:=jsonb_build_object('quien',p_yo,'que','volteo','naipe',m.monton[v_i]);
    if cardinality(v_a)=2 then
      if m.monton[v_a[1]]=m.monton[v_a[2]] then
        update public.mdu_asientos set ronda=ronda+1 where jugador_id=p_yo;
        m.dato:=jsonb_set(m.dato,'{pares}',(m.dato->'pares')||jsonb_build_object('carta',m.monton[v_i],'de',p_yo,'debe',private.mdu_despues(p_sala,p_yo)));
        m.ultimo:=jsonb_build_object('quien',p_yo,'que','par','naipe',m.monton[v_i],'a',private.mdu_despues(p_sala,p_yo)); v_a:='{}';
      else m.turno:=private.mdu_despues(p_sala,p_yo); m.ultimo:=m.ultimo||'{"que":"fallo"}'; end if;
    end if;
    m.dato:=m.dato||jsonb_build_object('abiertas',to_jsonb(v_a));
    exit when p_accion<>'auto' or m.turno<>p_yo or not -1=any(m.mesa);
  end loop;
  update public.mdu_mesas set mesa=m.mesa,dato=m.dato,turno=m.turno,ultimo=m.ultimo,desde=now() where sala_id=p_sala;
  return null;
end;
$$;
create or replace function private.mdu_avanza_memorama(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_puntos jsonb;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala))<2 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
  if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then update public.mdu_mesas set turno=private.mdu_despues(p_sala,m.turno),desde=now() where sala_id=p_sala; end if;
  if -1=any(m.mesa) then return; end if;
  -- Un punto por par, y 2 más para quien encontró más.
  select jsonb_object_agg(jugador_id,ronda+case when ronda=mas and empatan=1 then 2 else 0 end) filter (where ronda>0) into v_puntos
    from (select jugador_id,ronda,max(ronda) over () as mas,(select count(*) from private.mdu_en_mesa(p_sala) where ronda=(select max(ronda) from private.mdu_en_mesa(p_sala))) as empatan from private.mdu_en_mesa(p_sala)) x;
  perform private.mdu_cerrar_mesa(p_sala,coalesce(v_puntos,'{}'),(select jugador_id from private.mdu_en_mesa(p_sala) e where (select count(*) from private.mdu_en_mesa(p_sala) where ronda>=e.ronda)=1));
end;
$$;

-- ---------------------------------------------------------------- Papelitos

-- Cada quien escribe los suyos. Las mismas palabras salen en tres vueltas: con explicación, con mímica y con una sola palabra.
create or replace function private.mdu_juega_papelitos(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v text[];
  v_si integer[];
  v_e integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.dato->>'que'='escribir' then
    if p_accion='auto' then v:='{}';
    elsif p_accion<>'escribir' or jsonb_typeof(p_valor->'papeles') is distinct from 'array' then return 'datos_invalidos';
    else
      v:=array(select private.mdu_texto(x,40) from jsonb_array_elements_text(p_valor->'papeles') x);
      if cardinality(v)<>(m.dato->>'cada')::integer or exists(select 1 from unnest(v) t where length(t)<2) then return 'falta_llenar'; end if;
    end if;
    update public.mdu_mesas set secreto=secreto||jsonb_build_object('de',coalesce(secreto->'de','{}'::jsonb)||jsonb_build_object(p_yo,to_jsonb(v))) where sala_id=p_sala;
    update public.mdu_asientos set listo=true where jugador_id=p_yo;
    return null;
  end if;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  v_e:=(m.dato->>'toca')::integer;
  if m.dato->>'que'='turno' then
    if p_accion='auto' then
      update public.mdu_mesas set ultimo=jsonb_build_object('quien',p_yo,'que','salto') where sala_id=p_sala;
      perform private.mdu_papelitos_turno(p_sala,1-v_e);
      return null;
    end if;
    if p_accion<>'empezar' then return 'datos_invalidos'; end if;
    update public.mdu_mesas set desde=now(),dato=dato||'{"que":"corre"}',secreto=secreto||jsonb_build_object('orden',(select jsonb_agg(x order by random()) from jsonb_array_elements(secreto->'quedan') x)) where sala_id=p_sala;
    return null;
  end if;
  if p_accion='auto' then v_si:='{}';
  elsif p_accion<>'acabe' or jsonb_typeof(p_valor->'si') is distinct from 'array' then return 'datos_invalidos';
  else v_si:=array(select distinct x::integer from jsonb_array_elements_text(p_valor->'si') x where x ~ '^[0-9]{1,2}$' and m.secreto->'orden' @> x::jsonb); end if;
  update public.mdu_mesas set secreto=secreto||jsonb_build_object('orden',null,'quedan',coalesce((select jsonb_agg(x) from jsonb_array_elements_text(m.secreto->'quedan') y cross join lateral (select y::integer) z(x) where not x=any(v_si)),'[]'::jsonb)),
    dato=jsonb_set(dato,array['puntos',v_e::text],to_jsonb((dato->'puntos'->>v_e)::integer+cardinality(v_si)))||jsonb_build_object('quedan',(dato->>'quedan')::integer-cardinality(v_si)),
    ultimo=jsonb_build_object('quien',p_yo,'que','leyo','n',cardinality(v_si),'papeles',(select coalesce(jsonb_agg(m.secreto->'todos'->x),'[]'::jsonb) from unnest(v_si) x)) where sala_id=p_sala returning * into m;
  if (m.dato->>'quedan')::integer>0 then perform private.mdu_papelitos_turno(p_sala,1-v_e); return null; end if;
  if m.mano<3 then perform private.mdu_cerrar_mesa(p_sala); return null; end if;
  -- Al final: 5 para cada quien del equipo que ganó y 1 para los demás. Con empate, 3 y 3.
  perform private.mdu_cerrar_mesa(p_sala,(select jsonb_object_agg(x,case when m.dato->'puntos'->0=m.dato->'puntos'->1 then 3 when (m.dato->'puntos'->>e)::integer>(m.dato->'puntos'->>(1-e))::integer then 5 else 1 end)
    from generate_series(0,1) e cross join lateral jsonb_array_elements_text(m.dato->'equipos'->e) x));
  return null;
end;
$$;
create or replace function private.mdu_avanza_papelitos(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_todos jsonb;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if m.dato->>'que'='escribir' then
    if exists(select 1 from private.mdu_en_mesa(p_sala) where not listo) then return; end if;
    select jsonb_agg(t order by random()) into v_todos from jsonb_each(m.secreto->'de') d cross join lateral jsonb_array_elements(d.value) t;
    if v_todos is null then perform private.mdu_mesa_mano(p_sala,1); return; end if;
    update public.mdu_asientos set listo=false where sala_id=p_sala;
    update public.mdu_mesas set secreto=jsonb_build_object('todos',v_todos,'quedan',(select jsonb_agg(g) from generate_series(0,jsonb_array_length(v_todos)-1) g)),dato=dato||jsonb_build_object('quedan',jsonb_array_length(v_todos)) where sala_id=p_sala;
    perform private.mdu_papelitos_turno(p_sala,0);
  elsif not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then perform private.mdu_papelitos_turno(p_sala,(m.dato->>'toca')::integer); end if;
end;
$$;

-- ---------------------------------------------------------------- todos los juegos de mesa

create or replace function private.mdu_juega(p_sala uuid,p_juego text,p_yo uuid,p_accion text,p_valor jsonb default null)
returns text language plpgsql volatile set search_path='' as $$
begin
  return case p_juego
    when 'veintiuna' then private.mdu_juega_casa(p_sala,p_yo,p_accion,p_valor) when 'siete' then private.mdu_juega_casa(p_sala,p_yo,p_accion,p_valor)
    when 'poker' then private.mdu_juega_poker(p_sala,p_yo,p_accion,p_valor) when 'mayor' then private.mdu_juega_mayor(p_sala,p_yo,p_accion,p_valor)
    when 'caballos' then private.mdu_juega_caballos(p_sala,p_yo,p_accion,p_valor) when 'mentirosa' then private.mdu_juega_mentirosa(p_sala,p_yo,p_accion,p_valor)
    when 'burro' then private.mdu_juega_burro(p_sala,p_yo,p_accion,p_valor) when 'loteria' then private.mdu_juega_loteria(p_sala,p_yo,p_accion)
    when 'piramide' then private.mdu_juega_piramide(p_sala,p_yo,p_accion,p_valor)
    when 'autobus' then private.mdu_juega_autobus(p_sala,p_yo,p_accion,p_valor)
    when 'pirinola' then private.mdu_juega_pirinola(p_sala,p_yo,p_accion)
    when 'presidente' then private.mdu_juega_presidente(p_sala,p_yo,p_accion,p_valor)
    when 'dudo' then private.mdu_juega_dudo(p_sala,p_yo,p_accion,p_valor)
    when 'conquian' then private.mdu_juega_conquian(p_sala,p_yo,p_accion,p_valor)
    when 'memorama' then private.mdu_juega_memorama(p_sala,p_yo,p_accion,p_valor)
    when 'papelitos' then private.mdu_juega_papelitos(p_sala,p_yo,p_accion,p_valor)
    else private.mdu_juega_rey(p_sala,p_yo,p_accion,p_valor) end;
end;
$$;

create or replace function private.mdu_avanza(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare m public.mdu_mesas%rowtype;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if not found or m.fase not in ('apostar','jugar') then return; end if;
  case m.juego
    when 'veintiuna' then perform private.mdu_avanza_casa(p_sala);
    when 'siete' then perform private.mdu_avanza_casa(p_sala);
    when 'poker' then perform private.mdu_avanza_poker(p_sala);
    when 'mayor' then perform private.mdu_avanza_mayor(p_sala);
    when 'caballos' then perform private.mdu_avanza_caballos(p_sala);
    when 'mentirosa' then perform private.mdu_avanza_mentirosa(p_sala);
    when 'burro' then perform private.mdu_avanza_burro(p_sala);
    when 'piramide' then perform private.mdu_avanza_piramide(p_sala);
    when 'autobus' then perform private.mdu_avanza_autobus(p_sala);
    when 'pirinola' then perform private.mdu_avanza_pirinola(p_sala);
    when 'presidente' then perform private.mdu_avanza_presidente(p_sala);
    when 'dudo' then perform private.mdu_avanza_dudo(p_sala);
    when 'conquian' then perform private.mdu_avanza_conquian(p_sala);
    when 'memorama' then perform private.mdu_avanza_memorama(p_sala);
    when 'papelitos' then perform private.mdu_avanza_papelitos(p_sala);
    when 'rey' then if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then
        if m.mano>=m.de then perform private.mdu_cerrar_mesa(p_sala); else perform private.mdu_rey_sigue(p_sala); end if;
      end if;
    else null;
  end case;
end;
$$;

create or replace function private.mdu_mesa_faltan(m public.mdu_mesas)
returns setof uuid language sql stable set search_path='' as $$
  select e.jugador_id from private.mdu_en_mesa(m.sala_id) e where m.fase in ('apostar','jugar') and case
    when m.juego='piramide' then case when (m.dato->>'memoria')::boolean then not e.listo else exists(select 1 from jsonb_array_elements(m.dato->'tiros') t where (t->>'e'='dice' and t->>'a'=e.jugador_id::text) or (t->>'e'='duda' and t->>'de'=e.jugador_id::text)) end
    when m.juego='autobus' and m.dato->>'que'='adivinar' then not e.listo
    when m.juego='papelitos' and m.dato->>'que'='escribir' then not e.listo
    when m.juego='dudo' and m.dato->'abierto'<>'null'::jsonb then false
    when m.juego='mentirosa' and exists(select 1 from private.mdu_en_mesa(m.sala_id) where cardinality(cartas)=0) then not e.listo and cardinality(e.cartas)>0
    when m.juego in ('veintiuna','siete','mayor','caballos') then not e.listo
    when m.juego='loteria' then private.mdu_cantadas(m)>=cardinality(m.mesa)
    else e.jugador_id=m.turno end
$$;

create or replace function private.mdu_mesa_espera(m public.mdu_mesas)
returns timestamptz language sql stable set search_path='' as $$
  select m.desde+case
    when m.fase='correr' then make_interval(secs=>(m.dato->>'antes')::numeric::double precision+jsonb_array_length(m.dato->'pasos')*(m.dato->>'cada')::numeric::double precision)
    when m.juego='loteria' then make_interval(secs=>(m.dato->>'antes')::numeric::double precision+(cardinality(m.mesa)+3)*(m.dato->>'cada')::numeric::double precision)
    when m.juego='mentirosa' and exists(select 1 from private.mdu_en_mesa(m.sala_id) where cardinality(cartas)=0) then interval '10 seconds'
    when m.juego='papelitos' and m.dato->>'que'='corre' then make_interval(secs=>(m.dato->>'seg')::integer+8)
    when (select bool_and(j.ausente) from public.mdu_jugadores j where j.id in (select private.mdu_mesa_faltan(m))) then interval '10 seconds'
    when m.juego='papelitos' and m.dato->>'que'='escribir' then interval '2 minutes'
    when m.juego='piramide' and not (m.dato->>'memoria')::boolean then interval '20 seconds'
    when m.juego='rey' then interval '90 seconds'
    when m.juego in ('conquian','presidente') then interval '60 seconds'
    else interval '45 seconds' end
$$;

create or replace function private.mdu_mesa_sin(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_e jsonb;
  k integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_jugador;
  if m.fase not in ('apostar','jugar') or a.lugar is null or a.estado='fuera' then return; end if;
  if m.juego='mentirosa' and m.dato->>'quien'=p_jugador::text then m.dato:=m.dato||jsonb_build_object('n',0,'quien',null,'dijo',null); end if;
  if m.juego in ('burro','presidente','dudo') then
    m.dato:=m.dato||jsonb_build_object('salieron',coalesce((select jsonb_agg(x) from jsonb_array_elements(m.dato->'salieron') x where x<>to_jsonb(p_jugador)),'[]'));
  end if;
  if m.juego='piramide' then
    m.dato:=m.dato||jsonb_build_object('tiros',coalesce((select jsonb_agg(t) from jsonb_array_elements(m.dato->'tiros') t where t->>'e' not in ('dice','duda') or p_jugador::text not in (t->>'de',t->>'a')),'[]'));
  elsif m.juego='dudo' and m.dato->>'quien'=p_jugador::text and m.dato->'abierto'='null'::jsonb then m.dato:=m.dato||'{"n":null,"cara":null,"quien":null}';
  elsif m.juego='conquian' then m.dato:=m.dato||jsonb_build_object('bajadas',(m.dato->'bajadas')-p_jugador::text,'quedan',least((m.dato->>'quedan')::integer,(select count(*)-1 from private.mdu_en_mesa(p_sala))));
  elsif m.juego='papelitos' then
    -- Si a un equipo le queda una sola persona, se le pasa alguien del otro.
    for k in 0..1 loop m.dato:=jsonb_set(m.dato,array['equipos',k::text],coalesce((select jsonb_agg(x) from jsonb_array_elements(m.dato->'equipos'->k) x where x<>to_jsonb(p_jugador)),'[]')); end loop;
    for k in 0..1 loop
      v_e:=m.dato->'equipos'->(1-k);
      if jsonb_array_length(m.dato->'equipos'->k)<2 and jsonb_array_length(v_e)>2 then
        m.dato:=jsonb_set(jsonb_set(m.dato,array['equipos',k::text],(m.dato->'equipos'->k)||jsonb_build_array(v_e->-1)),array['equipos',(1-k)::text],v_e-(-1));
      end if;
    end loop;
  end if;
  update public.mdu_mesas set dato=m.dato,mesa=case when juego='burro' then mesa||a.cartas else mesa end,paso=paso+1,ultimo=null where sala_id=p_sala;
  update public.mdu_asientos set estado='fuera',listo=true,cartas='{}' where jugador_id=p_jugador;
  perform private.mdu_avanza(p_sala);
end;
$$;

create or replace function private.mdu_mesa_mano(p_sala uuid,p_mano integer)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  m public.mdu_mesas%rowtype;
  v_orden uuid[];
  v_n integer;
  v_baraja smallint[];
  v_mesa smallint[]:='{}';
  v_dato jsonb:='{}';
  v_turno uuid;
  v_boton uuid;
  v_ciega integer;
  v_cada integer:=0;
begin
  select * into s from public.mdu_salas where id=p_sala;
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null and not ausente;
  if coalesce(cardinality(v_orden),0)<private.mdu_minimo(s.tipo) then
    select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  end if;
  v_orden:=v_orden[1:private.mdu_maximo(s.tipo)];
  v_n:=coalesce(cardinality(v_orden),0);
  if v_n<private.mdu_minimo(s.tipo) then perform private.mdu_terminar(p_sala); return; end if;

  delete from public.mdu_asientos a using public.mdu_jugadores j where a.sala_id=p_sala and j.id=a.jugador_id and j.salio_en is not null;
  insert into public.mdu_asientos(jugador_id,sala_id,fichas) select x,p_sala,case when private.mdu_con_fichas(s.tipo) then 100 else 0 end from unnest(v_orden) x on conflict do nothing;
  update public.mdu_asientos set lugar=array_position(v_orden,jugador_id),apuesta=0,ronda=0,cartas='{}',listo=false,estado=null,jugada=null,gana=null where sala_id=p_sala;
  if private.mdu_mesa_nueva(s.tipo) then perform private.mdu_reparte(p_sala,s.tipo,p_mano,v_orden); return; end if;
  if private.mdu_con_fichas(s.tipo) then
    -- Nadie se queda sin jugar: la casa fía, y al final se descuenta.
    update public.mdu_asientos set fichas=fichas+case s.tipo when 'poker' then 100 else 50 end,fiado=fiado+case s.tipo when 'poker' then 100 else 50 end
      where sala_id=p_sala and lugar is not null and fichas<case s.tipo when 'poker' then 1 else 5 end;
  end if;

  v_turno:=v_orden[1+(p_mano-1)%v_n];
  v_baraja:=case s.tipo when 'veintiuna' then private.mdu_barajar(208) when 'siete' then private.mdu_barajar(80) when 'poker' then private.mdu_barajar(52) when 'mayor' then private.mdu_barajar(52)
    when 'rey' then coalesce(m.monton,private.mdu_barajar(40)) when 'mentirosa' then private.mdu_barajar(case when v_n>5 then 80 else 40 end) when 'burro' then private.mdu_barajar(40)
    -- En la carrera los cuatro caballos no están en el montón: corren.
    when 'caballos' then (select array_agg(x::smallint order by random()) from generate_series(0,39) x where x%10<>8)
    else (select array_agg(x order by random()) from unnest(private.mdu_loteria()) x) end;
  if s.tipo='rey' and cardinality(v_baraja)=0 then v_baraja:=private.mdu_barajar(40); end if;

  if s.tipo in ('mentirosa','burro') then v_cada:=case s.tipo when 'burro' then least(5,32/v_n) else 7 end; elsif s.tipo='poker' then v_cada:=2; end if;
  if v_cada>0 then
    update public.mdu_asientos set cartas=v_baraja[lugar*v_cada-v_cada+1:lugar*v_cada] where sala_id=p_sala and lugar is not null;
    v_baraja:=v_baraja[v_n*v_cada+1:];
  elsif s.tipo='loteria' then
    -- Cada tabla son 16 de las 54. Lo que se canta va en "mesa", y cada celular la va enseñando con su reloj.
    update public.mdu_asientos set cartas=(select array_agg(y.x) from (select x from unnest(private.mdu_loteria()) x where lugar is not null order by random() limit 16) y) where sala_id=p_sala and lugar is not null;
    v_mesa:=v_baraja; v_baraja:='{}'; v_turno:=null;
    v_dato:=jsonb_build_object('cada',4.5,'antes',5);
  end if;
  if s.tipo in ('veintiuna','siete','mayor','caballos') then v_turno:=null; end if;
  if s.tipo='mentirosa' then v_dato:=jsonb_build_object('toca',floor(random()*10)::integer,'n',0,'quien',null,'dijo',null);
  elsif s.tipo='burro' then v_dato:=jsonb_build_object('palo',null,'baza','[]'::jsonb,'llevo',null,'salieron','[]'::jsonb);
  elsif s.tipo='rey' then v_dato:=jsonb_build_object('regla',m.dato->'regla','abierta',false);
  elsif s.tipo='poker' then
    -- El botón se recorre. Entre dos, quien lo tiene pone la ciega chica.
    v_boton:=coalesce(private.mdu_despues(p_sala,(m.dato->>'boton')::uuid),v_orden[1+floor(random()*v_n)::integer]);
    if m.sala_id is null then v_boton:=v_orden[1+floor(random()*v_n)::integer]; end if;
    v_ciega:=(array[1,1,2,2,3,3,5,5])[least(p_mano,8)];
    v_dato:=jsonb_build_object('boton',v_boton,'ciega',v_ciega*2,'va',v_ciega*2,'sube',v_ciega*2);
  end if;

  insert into public.mdu_mesas(sala_id,juego,mano,de,fase,turno,monton,mesa,dato)
  values(p_sala,s.tipo,p_mano,
    case s.tipo when 'veintiuna' then 6 when 'siete' then 6 when 'poker' then 8 when 'mayor' then 5 when 'caballos' then 4 when 'mentirosa' then 2 when 'burro' then 3 when 'loteria' then 4
      else coalesce(m.de,v_n*ceil(15.0/v_n)::integer) end,
    case when s.tipo in ('veintiuna','siete','mayor','caballos') then 'apostar' else 'jugar' end,v_turno,v_baraja,v_mesa,v_dato)
  on conflict (sala_id) do update set juego=excluded.juego,mano=excluded.mano,de=excluded.de,fase=excluded.fase,turno=excluded.turno,monton=excluded.monton,mesa=excluded.mesa,dato=excluded.dato,
    desde=now(),paso=mdu_mesas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,puntos='{}';

  if s.tipo='poker' then
    v_turno:=case when v_n=2 then v_boton else private.mdu_despues(p_sala,v_boton) end;
    perform private.mdu_poker_pone(v_turno,v_ciega);
    v_turno:=private.mdu_despues(p_sala,v_turno);
    -- Si la ciega chica se quedó sin fichas, sigue contando para saber quién va.
    perform private.mdu_poker_pone(v_turno,v_ciega*2);
    update public.mdu_mesas set turno=coalesce(private.mdu_despues(p_sala,v_turno),v_turno) where sala_id=p_sala;
    perform private.mdu_avanza(p_sala);
  end if;
end;
$$;

create or replace function private.mdu_mesa(p_sala uuid,p_paso integer,p_accion text,p_valor jsonb default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  m public.mdu_mesas%rowtype;
  v_faltan uuid[];
  v_uno uuid;
  v_error text;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.sala_id is null or not private.mdu_de_mesa(s.tipo) or coalesce(p_accion,'auto')='auto' then return private.mdu_error('datos_invalidos'); end if;
  -- Si la mesa cambió mientras tocaba, el toque solo cuenta cuando sigue hablando de lo mismo: dos personas que
  -- contestan a la vez cuentan las dos, pero nadie le reclama a otra jugada ni escoge para otra carta.
  if m.paso is distinct from p_paso and (case p_accion
      when 'siguiente' then true when 'seguir' then true when 'otra' then true
      when 'dar' then (p_valor->>'va') is distinct from (m.dato->>'va') when 'digo' then (p_valor->>'va') is distinct from (m.dato->>'va')
      when 'mentira' then (p_valor->>'quien') is distinct from (m.dato->>'quien') or (p_valor->>'van') is distinct from cardinality(m.mesa)::text
      when 'creer' then (p_valor->>'quien') is distinct from (m.dato->>'quien') or (p_valor->>'van') is distinct from cardinality(m.mesa)::text
      when 'rompio' then m.ultimo->>'que'='rompio' and (m.ultimo->>'a') is not distinct from (p_valor->>'quien')
      when 'voltear' then m.turno is distinct from yo.id or coalesce((m.dato->>'abierta')::boolean,false)
      when 'perdio' then m.turno is distinct from yo.id or not coalesce((m.dato->>'abierta')::boolean,false)
      when 'paso' then private.mdu_mesa_nueva(m.juego) and (m.turno is distinct from yo.id or (p_valor->>'carta') is distinct from (m.dato->>'carta'))
      when 'usar' then m.turno is distinct from yo.id or (p_valor->>'carta') is distinct from (m.dato->>'carta')
      else private.mdu_mesa_nueva(m.juego) and p_accion in ('girar','pujar','dudar','tirar','empezar','acabe') and m.turno is distinct from yo.id end) then return jsonb_build_object('ok',true); end if;
  if p_accion in ('mayor','menor','planto') and (p_valor->>'va')<>(m.dato->>'va') then return jsonb_build_object('ok',true); end if;

  if p_accion='siguiente' then
    if m.fase not in ('correr','resultado') then return private.mdu_error('datos_invalidos'); end if;
    if m.fase='correr' and private.mdu_mesa_espera(m)>now() then return private.mdu_error('aun_no'); end if;
    if m.mano>=m.de then perform private.mdu_terminar(p_sala); else perform private.mdu_mesa_mano(p_sala,m.mano+1); end if;
    perform private.mdu_tocar(p_sala);
    return jsonb_build_object('ok',true);
  end if;
  if m.fase not in ('apostar','jugar') then return private.mdu_error('mano_cerrada'); end if;

  if p_accion='seguir' then
    select array_agg(x) into v_faltan from private.mdu_mesa_faltan(m) x;
    if v_faltan is null or v_faltan=array[yo.id] or private.mdu_mesa_espera(m)>now() then return private.mdu_error('aun_no'); end if;
    if m.juego='loteria' then perform private.mdu_cerrar_mesa(p_sala);
    elsif m.juego='mentirosa' and exists(select 1 from private.mdu_en_mesa(p_sala) where cardinality(cartas)=0) then update public.mdu_asientos set listo=true where jugador_id=any(v_faltan);
    else
      update public.mdu_jugadores set ausente=true where id=any(v_faltan) and id<>yo.id;
      foreach v_uno in array array_remove(v_faltan,yo.id) loop perform private.mdu_juega(p_sala,m.juego,v_uno,'auto'); end loop;
    end if;
  else
    if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=yo.id) then return private.mdu_error('entras_luego'); end if;
    v_error:=private.mdu_juega(p_sala,m.juego,yo.id,p_accion,p_valor);
    if v_error is not null then return private.mdu_error(v_error); end if;
  end if;
  perform private.mdu_avanza(p_sala);
  update public.mdu_mesas set paso=paso+1 where sala_id=p_sala;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_ver_mesa(p_sala uuid,p_yo uuid)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'juego',m.juego,'mano',m.mano,'de',m.de,'fase',m.fase,'paso',m.paso,'turno',m.turno,'desde',m.desde,'saltar',private.mdu_mesa_espera(m),'dato',m.dato,'ultimo',m.ultimo,
    'faltan',coalesce((select jsonb_agg(x) from private.mdu_mesa_faltan(m) x),'[]'::jsonb),'monton',cardinality(m.monton),
    'mesa',case when m.juego='piramide' then to_jsonb(m.mesa[1:(m.dato->>'va')::integer]||array_fill((-1)::smallint,array[15-(m.dato->>'va')::integer]))
      when m.juego in ('mentirosa','burro') then to_jsonb(array_fill(-1,array[cardinality(m.mesa)]))
      when m.juego='veintiuna' and m.fase='jugar' then to_jsonb(array[m.mesa[1],-1])
      when m.juego='siete' and m.fase='jugar' then '[-1]'::jsonb else to_jsonb(m.mesa) end,
    'gano',m.gano,'debe',m.debe,'prenda',m.prenda,'puntos',m.puntos,
    'tengo',case when m.juego='poker' then (select to_jsonb(private.mdu_poker_vale(y.cartas||m.mesa)) from public.mdu_asientos y where y.jugador_id=p_yo and cardinality(y.cartas)>0) end,
    'papeles',case when m.juego='papelitos' and m.turno=p_yo and m.dato->>'que'='corre' then (select jsonb_agg(jsonb_build_object('i',o.v::integer,'t',m.secreto->'todos'->o.v::integer) order by o.n) from jsonb_array_elements_text(m.secreto->'orden') with ordinality o(v,n)) end,
    'asientos',(select jsonb_agg(jsonb_build_object(
        'id',a.jugador_id,'juega',a.lugar is not null and a.estado is distinct from 'fuera','fichas',a.fichas,'fiado',a.fiado,'apuesta',a.apuesta,'ronda',a.ronda,'n',cardinality(a.cartas),'listo',a.listo,'estado',a.estado,'gana',a.gana,
        'jugada',case when private.mdu_mesa_nueva(m.juego) and a.jugador_id<>p_yo then null when m.juego='mayor' and m.fase='jugar' and a.estado is null and a.jugador_id<>p_yo then null else a.jugada end,
        'cartas',case
          -- En La pirámide las propias se ven una vez, y luego hay que acordarse.
          when m.juego='piramide' and a.jugador_id=p_yo and m.fase='jugar' and not (m.dato->>'memoria')::boolean then to_jsonb(array_fill((-1)::smallint,array[cardinality(a.cartas)]))
          when a.jugador_id=p_yo or m.juego in ('veintiuna','autobus') then to_jsonb(a.cartas)
          when m.juego='siete' then case when m.fase='resultado' or a.estado='paso' or cardinality(a.cartas)=0 then to_jsonb(a.cartas) else to_jsonb((-1)::smallint||a.cartas[2:]) end
          when m.juego='poker' and m.fase='resultado' and (m.dato->>'muestra')::boolean and a.estado is distinct from 'fuera' then to_jsonb(a.cartas)
          when m.juego='loteria' and m.gano=a.jugador_id then to_jsonb(a.cartas)
          else '[]'::jsonb end
      ) order by a.lugar nulls last) from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id where a.sala_id=m.sala_id and (j.salio_en is null or a.apuesta>0)))
  from public.mdu_mesas m where m.sala_id=p_sala
$$;

-- ---------------------------------------------------------------- acciones de la sala

create or replace function private.mdu_crear_sala(p_nombre text,p_modo text,p_duracion text,p_tipo text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_nombre text:=private.mdu_nombre(p_nombre);
  v_duracion text:=case p_tipo when 'turbo' then 'turbo' when 'infinito' then 'infinito' else case when private.mdu_juntos(p_tipo) then 'noche' else p_duracion end end;
  v_sala uuid;
  v_codigo text;
  v_jugador uuid;
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if v_nombre is null then return private.mdu_error('nombre_invalido'); end if;
  if coalesce(p_modo,'') not in ('pareja','amigos') or (p_tipo not in ('clasico','turbo','infinito','caliente') and not private.mdu_juntos(p_tipo))
    or (coalesce(p_tipo,'clasico') in ('clasico','caliente') and coalesce(p_duracion,'') not in ('noche','semana','mes')) then
    return private.mdu_error('datos_invalidos');
  end if;
  if private.mdu_es_caliente(p_tipo) and p_modo<>'pareja' then return private.mdu_error('solo_pareja'); end if;
  if p_modo='pareja' and private.mdu_minimo(p_tipo)>2 then return private.mdu_error('solo_amigos'); end if;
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
  if private.mdu_activos(s.id)>=(case when s.modo='pareja' then 2 when s.estado='jugando' then private.mdu_maximo(s.tipo) else 10 end) then return private.mdu_error('sala_llena'); end if;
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
  if private.mdu_activos(p_sala)<private.mdu_minimo(s.tipo) then return private.mdu_error('faltan_jugadores'); end if;
  if private.mdu_activos(p_sala)>private.mdu_maximo(s.tipo) then return private.mdu_error('sobran'); end if;
  v_picantes:=s.modo='pareja' and (select bool_and(acepta_picantes) from public.mdu_jugadores where sala_id=p_sala and salio_en is null);
  if private.mdu_es_caliente(s.tipo) and not v_picantes then return private.mdu_error('falta_aceptar'); end if;
  update public.mdu_salas set
    estado='jugando',empezada_en=now(),picantes=v_picantes,tragos=tragos and not v_picantes,
    nivel=(select min(nivel_picante) from public.mdu_jugadores where sala_id=p_sala and salio_en is null),
    termina_en=case when duracion='infinito' then 'infinity'::timestamptz else now()+private.mdu_plazo(duracion,'partida') end,
    turno_id=case when tipo='verdad' then (select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() limit 1) end,
    turno_desde=now(),rev=rev+1
  where id=p_sala;
  for v_jugador in select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() loop
    perform private.mdu_repartir(p_sala,v_jugador);
  end loop;
  if private.mdu_por_rondas(s.tipo) then perform private.mdu_nueva_ronda(p_sala,1); elsif private.mdu_de_naipes(s.tipo) then perform private.mdu_nueva_mano(p_sala,1); elsif private.mdu_de_mesa(s.tipo) then perform private.mdu_mesa_mano(p_sala,1); end if;
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_cambiar(p_sala uuid,p_tipo text,p_estado text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if not private.mdu_juntos(p_tipo) or not private.mdu_juntos(s.tipo) then return private.mdu_error('datos_invalidos'); end if;
  if s.estado is distinct from p_estado or (s.tipo=p_tipo and s.estado<>'terminada') then return jsonb_build_object('ok',true); end if;
  if s.modo='pareja' and private.mdu_minimo(p_tipo)>2 then return private.mdu_error('solo_amigos'); end if;
  if private.mdu_es_caliente(p_tipo) and s.modo<>'pareja' then return private.mdu_error('solo_pareja'); end if;

  if s.estado='espera' then
    update public.mdu_salas set tipo=p_tipo,rev=rev+1 where id=p_sala;
    return jsonb_build_object('ok',true);
  end if;
  if private.mdu_activos(p_sala)<private.mdu_minimo(p_tipo) then return private.mdu_error(private.mdu_falta_gente(p_tipo)); end if;
  if private.mdu_activos(p_sala)>private.mdu_maximo(p_tipo) then return private.mdu_error('sobran'); end if;
  if private.mdu_es_caliente(p_tipo) and not s.picantes then return private.mdu_error('falta_aceptar'); end if;

  -- Las fichas que se llevaban se vuelven puntos antes de cambiar.
  perform private.mdu_levantar(p_sala);
  if s.estado='terminada' then
    update public.mdu_jugadores set puntos=0,cumplidas=0,ausente=false where sala_id=p_sala;
    update public.mdu_salas set estado='jugando',empezada_en=now() where id=p_sala;
  end if;
  update public.mdu_jugadas set estado='terminada',cerrada_en=clock_timestamp() where sala_id=p_sala and estado in ('lanzada','aceptada','por_confirmar');
  delete from public.mdu_remates where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  delete from public.mdu_naipes where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  update public.mdu_salas set tipo=p_tipo,termina_en=now()+private.mdu_plazo(duracion,'partida'),turno_desde=now(),
    turno_id=case when p_tipo='verdad' then (select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() limit 1) end
  where id=p_sala;
  if private.mdu_por_rondas(p_tipo) then perform private.mdu_nueva_ronda(p_sala,1); elsif private.mdu_de_naipes(p_tipo) then perform private.mdu_nueva_mano(p_sala,1); elsif private.mdu_de_mesa(p_tipo) then perform private.mdu_mesa_mano(p_sala,1); end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Hasta dónde quiere llegar cada quien con las calientes: 0 nada, 1 coqueto, 2 caliente, 3 sin censura. La sala juega con el más
-- bajo de los dos. Se puede cambiar a media partida, y bajarle vale en ese momento: se van las cartas que ya no quedan.
create or replace function private.mdu_nivel(p_sala uuid,p_nivel integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  r public.mdu_rondas%rowtype;
  v_si boolean;
  v_nivel smallint;
  v_mano record;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.modo<>'pareja' then return private.mdu_error('solo_pareja'); end if;
  if p_nivel is null or p_nivel not between 0 and 3 then return private.mdu_error('datos_invalidos'); end if;
  if p_nivel=0 and s.estado='jugando' and private.mdu_es_caliente(s.tipo) then return private.mdu_error('cambia_de_juego'); end if;
  update public.mdu_jugadores set acepta_picantes=p_nivel>0,nivel_picante=greatest(1,p_nivel) where id=yo.id;
  select bool_and(acepta_picantes),min(nivel_picante) into v_si,v_nivel from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  if s.estado<>'espera' then update public.mdu_salas set picantes=v_si,nivel=v_nivel,tragos=tragos and not v_si where id=p_sala; end if;
  if s.estado='jugando' then
    for v_mano in select m.id,m.jugador_id,c.familia from public.mdu_manos m join public.mdu_cartas c on c.num=m.carta where m.sala_id=p_sala and c.picante and (not v_si or c.nivel>v_nivel) loop
      delete from public.mdu_manos where id=v_mano.id;
      perform private.mdu_robar(p_sala,v_mano.jugador_id,case when s.tipo='caliente' and v_mano.familia<>'verde' then 'accion' else v_mano.familia end);
    end loop;
    if private.mdu_por_rondas(s.tipo) then
      r:=private.mdu_ultima_ronda(p_sala);
      if r.fase<>'resultado' and exists(select 1 from public.mdu_tarjetas where num=r.carta and picante and (not v_si or nivel>v_nivel)) then perform private.mdu_nueva_ronda(p_sala,r.va,r.de); end if;
    elsif s.tipo='memorama' and exists(select 1 from public.mdu_mesas m join public.mdu_cartas c on c.num=any(m.monton) where m.sala_id=p_sala and m.fase='jugar' and c.picante and (not v_si or c.nivel>v_nivel)) then
      perform private.mdu_mesa_mano(p_sala,(select mano from public.mdu_mesas where sala_id=p_sala));
    end if;
    update public.mdu_mesas m set prenda=private.mdu_prenda(p_sala,m.prendas) from public.mdu_cartas c where m.sala_id=p_sala and c.num=m.prenda and c.picante and (not v_si or c.nivel>v_nivel);
  end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Modo tragos: lo prende o apaga cualquiera de la sala. Con las calientes no va: ahí todos tienen que estar en sus cinco sentidos.
create or replace function private.mdu_tragos(p_sala uuid,p_si boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if p_si and (private.mdu_es_caliente(s.tipo) or (s.estado<>'espera' and s.picantes)) then return private.mdu_error('tragos_no'); end if;
  update public.mdu_salas set tragos=coalesce(p_si,false) where id=p_sala;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;
-- Quien no toma juega igual: en vez de tomar, cumple un reto.
create or replace function private.mdu_sin_alcohol(p_sala uuid,p_si boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  update public.mdu_jugadores set sin_alcohol=coalesce(p_si,false) where id=yo.id;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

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
  -- Quien se quedó fuera de una ronda por no contestar regresa solo, en cuanto su celular vuelve a preguntar.
  if yo.ausente then update public.mdu_jugadores set ausente=false where id=yo.id; end if;
  select * into s from public.mdu_salas where id=p_sala;
  if not found then return private.mdu_error('sala_borrada'); end if;
  if p_rev=s.rev then return jsonb_build_object('ok',true,'sinCambios',true,'rev',s.rev,'ahora',now()); end if;

  return jsonb_build_object(
    'ok',true,'rev',s.rev,'ahora',now(),
    'sala',jsonb_build_object(
      'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'tipo',coalesce(s.tipo,'clasico'),'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,'tragos',s.tragos,
      'nivel',case when s.estado='espera' then (select min(x.nivel_picante) from public.mdu_jugadores x where x.sala_id=s.id and x.salio_en is null) else s.nivel end,
      'empezada',s.empezada_en,'termina',case when isfinite(s.termina_en) then s.termina_en end,'meta',private.mdu_meta(s.duracion),
      'turno',s.turno_id,'saltar',case when s.turno_id is not null then private.mdu_saltar(s) end,'soyCreador',s.creador_id=yo.id,
      'revancha',(select r.codigo from public.mdu_salas r where r.id=s.revancha_id)),
    'yo',jsonb_build_object(
      'id',yo.id,'nombre',yo.nombre,'puntos',yo.puntos,'aceptaPicantes',yo.acepta_picantes,'nivel',yo.nivel_picante,'sinAlcohol',yo.sin_alcohol,
      'escudoHasta',case when yo.escudo_hasta>now() then yo.escudo_hasta end,
      'proximaCarta',case when s.estado='jugando' then yo.robo_desde+private.mdu_plazo(s.duracion,'robo') end),
    'jugadores',(select jsonb_agg(jsonb_build_object(
        'id',j.id,'nombre',j.nombre,'puntos',j.puntos,'cumplidas',j.cumplidas,
        'cartas',(select count(*) from public.mdu_manos m where m.jugador_id=j.id),
        'pendientes',private.mdu_pendientes(j.id),
        'escudo',coalesce(j.escudo_hasta>now(),false),
        'creador',j.id=s.creador_id,'activo',j.salio_en is null,'aceptaPicantes',j.acepta_picantes,'sinAlcohol',j.sin_alcohol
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
      ) g),'[]'::jsonb),
    'ronda',case when s.estado='jugando' and private.mdu_por_rondas(s.tipo) then private.mdu_ver_ronda(p_sala,yo.id) end,
    'ultima',case when s.estado='jugando' and private.mdu_de_naipes(s.tipo) then private.mdu_ver_ultima(p_sala,yo.id) end,
    'mesa',case when s.estado='jugando' and private.mdu_de_mesa(s.tipo) then private.mdu_ver_mesa(p_sala,yo.id) end
  );
end;
$$;

-- ---------------------------------------------------------------- avisos al celular

create or replace function private.mdu_al_cambiar_ronda()
returns trigger language plpgsql volatile set search_path='' as $$
declare
  v_quien text;
  v_uno uuid;
begin
  if new.fase='preparar' and new.quien is not null then
    perform private.mdu_avisar(new.quien,'Te toca',case new.juego when 'cuento' then 'Cuenta algo, sea verdad o puro cuento.' when 'sintonia' then 'Da una pista de tu marca secreta.'
      when 'prohibida' then 'Te toca explicar sin decir las prohibidas.' when 'mimica' then 'Te toca actuar.' when 'paranoia' then 'Te llegó una pregunta secreta.' when 'tres' then 'Di 3 cosas en 5 segundos.'
      else 'La bomba empieza en tu celular.' end,jsonb_build_object('dura',900));
  elsif new.juego='lobo' and new.fase in ('noche','dia') then
    for v_uno in select x::uuid from jsonb_array_elements_text(new.secreto->'vivos') x loop
      perform private.mdu_avisar(v_uno,case new.fase when 'noche' then 'Cae la noche' else 'Amaneció' end,case new.fase when 'noche' then 'Entra y haz lo tuyo en secreto.' else 'Entra a ver quién falta y vota.' end,jsonb_build_object('dura',900));
    end loop;
  elsif tg_op='UPDATE' and old.fase='preparar' and new.fase='responder' then
    select nombre into v_quien from public.mdu_jugadores where id=new.quien;
    for v_uno in select x from unnest(new.van) x where x<>new.quien loop
      perform private.mdu_avisar(v_uno,case new.juego when 'cuento' then v_quien||' ya tiene su historia' else v_quien||' ya dio su pista' end,
        case new.juego when 'cuento' then '¿Verdad o puro cuento?' else 'Entra y busca su marca.' end,jsonb_build_object('dura',900));
    end loop;
  end if;
  return null;
exception when others then
  raise warning 'mdu_al_cambiar_ronda: %',sqlerrm;
  return null;
end;
$$;

create or replace function private.mdu_al_cambiar_turno()
returns trigger language plpgsql volatile set search_path='' as $$
begin
  if new.fase='jugar' and new.turno is not null then perform private.mdu_avisar(new.turno,'Te toca','Es tu turno en '||case new.juego when 'piedad' then 'Sin piedad' when 'poker' then 'Póker' when 'mentirosa' then 'Mentirosa' when 'burro' then 'Burro castigado'
    when 'rey' then 'El Rey manda' when 'autobus' then 'El autobús' when 'pirinola' then 'La pirinola' when 'presidente' then 'Presidente' when 'dudo' then 'Dudo' when 'conquian' then 'Conquián' when 'memorama' then 'Memorama con premio'
    when 'papelitos' then 'Papelitos' else 'Última carta' end||'.',jsonb_build_object('dura',900)); end if;
  return null;
exception when others then
  raise warning 'mdu_al_cambiar_turno: %',sqlerrm;
  return null;
end;
$$;

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_nivel(p_sala uuid,p_nivel integer)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_nivel(p_sala,p_nivel) $$;
create or replace function public.mdu_tragos(p_sala uuid,p_si boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_tragos(p_sala,p_si) $$;
create or replace function public.mdu_sin_alcohol(p_sala uuid,p_si boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_sin_alcohol(p_sala,p_si) $$;

-- Permisos: todo cerrado, y abierto solo lo que tiene puerta pública, solo con sesión.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as firma from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname in ('public','private') and (p.proname like 'mdu\_%' or p.proname like 'cartero\_mdu\_%')
  loop
    execute format('revoke all on function %s from public,anon,authenticated',f.firma);
  end loop;
  for f in select p.oid::regprocedure as firma from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname in ('public','private') and p.proname in (
      select q.proname from pg_catalog.pg_proc q join pg_catalog.pg_namespace m on m.oid=q.pronamespace where m.nspname='public' and q.proname like 'mdu\_%')
  loop
    execute format('grant execute on function %s to authenticated',f.firma);
  end loop;
  for f in select p.oid::regprocedure as firma from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname like 'cartero\_mdu\_%'
  loop
    execute format('grant execute on function %s to service_role',f.firma);
  end loop;
end $$;

commit;
