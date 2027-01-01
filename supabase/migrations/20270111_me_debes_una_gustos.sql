-- Zafo 2.4: escoger cuánto dura cada juego, cuentas sin nombres de qué juegos gustan y el buzón de opiniones.
-- Va después de 20270110_me_debes_una_familia.sql. Se puede repetir.
begin;

-- ---------------------------------------------------------------- lo que se guarda

-- "largo": -1 corta, 0 normal, 1 larga. "juego_desde": desde cuándo va el juego de ahora, para contarlo una sola vez; null si ya se contó o no se cuenta.
alter table public.mdu_salas add column if not exists largo smallint not null default 0 check (largo between -1 and 1);
alter table public.mdu_salas add column if not exists juego_desde timestamptz;

-- Cuántas veces se juega cada cosa. Son puras sumas por día: no dicen quién, en qué sala ni a qué hora. Los de cama no se cuentan.
create table if not exists public.mdu_uso (
  dia date not null,
  tipo text not null,
  donde text not null check (donde in ('sala','celular')),
  largo smallint not null default 0,
  empezadas integer not null default 0,
  acabadas integer not null default 0,
  dejadas integer not null default 0,
  -- Suma de cuántas personas eran al empezar, y de en qué porcentaje iban las que se dejaron a medias.
  gente integer not null default 0,
  avance integer not null default 0,
  primary key (dia,tipo,donde,largo)
);
-- Lo que nos escriben. No se guarda de quién es, y solo el día.
create table if not exists public.mdu_opiniones (
  id bigint generated always as identity primary key,
  dia date not null default (now() at time zone 'America/Mexico_City')::date,
  cara smallint check (cara between 1 and 3),
  texto text not null default '' check (char_length(texto)<=500),
  tipo text,
  version text,
  check (cara is not null or texto<>'')
);
-- Topes por persona y por día, para que nadie llene el buzón ni infle las cuentas. Se borran solos al otro día.
create table if not exists public.mdu_topes (
  user_id uuid not null references auth.users(id) on delete cascade,
  que text not null,
  dia date not null,
  n integer not null default 0,
  primary key (user_id,que,dia)
);
-- Quién puede ver las cuentas y las opiniones. Se apunta a mano, nunca desde el juego.
create table if not exists private.mdu_duenos (user_id uuid primary key references auth.users(id) on delete cascade);
do $$
declare t text;
begin
  foreach t in array array['mdu_uso','mdu_opiniones','mdu_topes'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    if not exists(select 1 from pg_catalog.pg_policies where schemaname='public' and tablename=t) then
      execute format('create policy "sin acceso directo" on public.%I for all to anon,authenticated using (false) with check (false)',t);
    end if;
  end loop;
  alter table private.mdu_duenos enable row level security;
  revoke all on private.mdu_duenos from public,anon,authenticated;
end $$;

-- ---------------------------------------------------------------- cuánto dura

-- Cuántas cartas, rondas, manos o turnos son. null: ese juego no se alarga (El lobo y Dudo son una partida completa; los de favores tienen su plazo).
-- En los de turnos a todos les toca las mismas veces. "p_equipo": de cuántos es el equipo más grande, si van por equipos en Mímica o Palabra prohibida.
create or replace function private.mdu_cuantas(p_tipo text,p_largo integer,p_n integer,p_equipo integer default null)
returns integer language sql immutable set search_path='' as $$
  select case
    when p_equipo is not null then 2*case p_largo when -1 then greatest(2,p_equipo) when 1 then greatest(6,2*p_equipo) else greatest(3,p_equipo) end
    -- La pirinola cuenta giros, y Papelitos, cuántos escribe cada quien.
    when p_tipo='pirinola' then least((array[24,40,72])[2+p_largo],greatest(2,p_n)*(array[5,8,14])[2+p_largo])
    when p_tipo='papelitos' then 3+p_largo-case when p_n>=8 then 1 else 0 end
    when p_tipo in ('conoces','sintonia','bomba','paranoia','tres','cuento','prohibida','mimica','rey') then (ceil(b::numeric/greatest(1,p_n))*greatest(1,p_n))::integer
    else b end
  from (select (case p_tipo
    when 'impostor' then array[3,5,8] when 'frase' then array[5,8,12] when 'probable' then array[7,12,20] when 'nunca' then array[8,15,25] when 'conoces' then array[5,10,20]
    when 'sintonia' then array[4,8,15] when 'bomba' then array[4,8,15] when 'paranoia' then array[4,8,15] when 'tres' then array[4,8,15] when 'cuento' then array[3,6,12] when 'prohibida' then array[3,6,12] when 'mimica' then array[3,6,12]
    when 'basta' then array[3,5,8] when 'telepatia' then array[5,10,16] when 'piensen' then array[5,8,13] when 'dibujado' then array[1,2,3] when 'fondo' then array[6,12,18] when 'ardientes' then array[6,12,18] when 'antojos' then array[8,15,25]
    when 'ultima' then array[1,3,5] when 'piedad' then array[1,2,4]
    when 'veintiuna' then array[3,6,10] when 'siete' then array[3,6,10] when 'poker' then array[4,8,14] when 'mayor' then array[3,5,8] when 'caballos' then array[2,4,7] when 'mentirosa' then array[1,2,4] when 'burro' then array[2,3,5] when 'loteria' then array[2,4,7] when 'rey' then array[8,15,26]
    when 'presidente' then array[2,3,5] when 'piramide' then array[1,2,3] when 'autobus' then array[1,2,3] when 'conquian' then array[1,2,4] when 'memorama' then array[1,2,3] end)[2+p_largo] as b) x
$$;

-- Lo puede mover cualquiera, también a media partida: se acorta o se alarga la que va. Nunca corta una ronda a la mitad ni deja a alguien sin su turno.
create or replace function private.mdu_largo(p_sala uuid,p_largo integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  r public.mdu_rondas%rowtype;
  v_n integer;
  v_eq integer;
  v_cada integer:=1;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  if p_largo is null or p_largo not between -1 and 1 then return private.mdu_error('datos_invalidos'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.largo=p_largo then return jsonb_build_object('ok',true); end if;
  update public.mdu_salas set largo=p_largo where id=p_sala;
  if s.estado='jugando' and private.mdu_cuantas(s.tipo,p_largo,2) is not null then
    if private.mdu_por_rondas(s.tipo) then
      r:=private.mdu_ultima_ronda(p_sala); v_n:=greatest(1,cardinality(r.van));
      if r.equipos is not null and s.tipo<>'basta' then v_eq:=greatest(jsonb_array_length(r.equipos->'de'->0),jsonb_array_length(r.equipos->'de'->1)); v_cada:=2;
      elsif s.tipo in ('conoces','sintonia','bomba','paranoia','tres','cuento','prohibida','mimica') then v_cada:=v_n; end if;
      update public.mdu_rondas set de=greatest(ceil(va::numeric/v_cada)*v_cada,private.mdu_cuantas(s.tipo,p_largo,v_n,v_eq)) where id=r.id;
    elsif private.mdu_de_naipes(s.tipo) then
      update public.mdu_ultimas set de=greatest(mano,private.mdu_cuantas(s.tipo,p_largo,2)) where sala_id=p_sala;
    elsif s.tipo not in ('pirinola','papelitos') then
      -- Con la última mano ya contada no se mueve: los puntos del final ya se dieron. Y con una mano contada que no era la última, falta al menos otra.
      v_n:=greatest(1,(select count(*) from public.mdu_asientos where sala_id=p_sala and lugar is not null));
      if s.tipo='rey' then v_cada:=v_n; end if;
      update public.mdu_mesas set de=greatest(ceil(mano::numeric/v_cada)*v_cada+case when fase in ('correr','resultado') then 1 else 0 end,private.mdu_cuantas(s.tipo,p_largo,v_n))
        where sala_id=p_sala and not (fase in ('correr','resultado') and mano>=de);
    end if;
  end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- qué juegos gustan: las cuentas

create or replace function private.mdu_suma_uso(p_tipo text,p_donde text,p_largo integer,p_empezadas integer,p_acabadas integer,p_dejadas integer,p_gente integer,p_avance integer)
returns void language sql volatile set search_path='' as $$
  insert into public.mdu_uso as u(dia,tipo,donde,largo,empezadas,acabadas,dejadas,gente,avance)
  values((now() at time zone 'America/Mexico_City')::date,p_tipo,p_donde,p_largo,p_empezadas,p_acabadas,p_dejadas,p_gente,p_avance)
  on conflict (dia,tipo,donde,largo) do update set empezadas=u.empezadas+excluded.empezadas,acabadas=u.acabadas+excluded.acabadas,dejadas=u.dejadas+excluded.dejadas,gente=u.gente+excluded.gente,avance=u.avance+excluded.avance
$$;
-- 'empezo', 'acabo' (se terminó, lo cambiaron o lo cerraron: aquí se ve si iba completo) o 'borro' (se está borrando la sala).
create or replace function private.mdu_contar(p_sala uuid,p_que text)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_tipo text;
  v_va numeric:=0;
  v_de numeric:=1;
begin
  select * into s from public.mdu_salas where id=p_sala;
  v_tipo:=coalesce(s.tipo,'clasico');
  if p_que='empezo' then
    update public.mdu_salas set juego_desde=case when private.mdu_es_caliente(v_tipo) then null else now() end where id=p_sala;
    if not private.mdu_es_caliente(v_tipo) then perform private.mdu_suma_uso(v_tipo,'sala',s.largo,1,0,0,private.mdu_activos(p_sala),0); end if;
    return;
  end if;
  if s.juego_desde is null or s.estado<>'jugando' then return; end if;
  if p_que<>'borro' then update public.mdu_salas set juego_desde=null where id=p_sala; end if;
  if private.mdu_por_rondas(v_tipo) then
    select r.va-case when r.fase='resultado' then 0 else 1 end,r.de into v_va,v_de from public.mdu_rondas r where r.sala_id=p_sala and r.juego=v_tipo order by r.num desc limit 1;
  elsif private.mdu_de_naipes(v_tipo) then
    select u.mano-case when u.fase='resultado' then 0 else 1 end,u.de into v_va,v_de from public.mdu_ultimas u where u.sala_id=p_sala;
  elsif private.mdu_de_mesa(v_tipo) then
    select case when m.fase in ('correr','resultado') and m.dato ? 'sin' then m.de when m.fase in ('correr','resultado') then m.mano else m.mano-1 end,m.de into v_va,v_de from public.mdu_mesas m where m.sala_id=p_sala;
  elsif v_tipo='verdad' then
    -- No tiene final: se da por jugado cuando a todos les tocó dos veces.
    v_va:=(select count(*) from public.mdu_jugadas g where g.sala_id=p_sala and g.creada_en>=s.juego_desde); v_de:=2*greatest(2,private.mdu_activos(p_sala));
  elsif v_tipo='infinito' then
    v_va:=extract(epoch from now()-s.juego_desde)/86400; v_de:=7;
  elsif s.termina_en<=now() or exists(select 1 from public.mdu_jugadores j where j.sala_id=p_sala and j.puntos>=private.mdu_meta(s.duracion)) then v_va:=1;
  else
    v_va:=extract(epoch from now()-s.juego_desde); v_de:=extract(epoch from s.termina_en-s.juego_desde);
  end if;
  v_va:=least(100,greatest(0,floor(100*coalesce(v_va,0)/greatest(1,coalesce(v_de,1)))));
  perform private.mdu_suma_uso(v_tipo,'sala',s.largo,0,case when v_va>=100 then 1 else 0 end,case when v_va>=100 then 0 else 1 end,0,case when v_va>=100 then 0 else v_va::integer end);
end;
$$;
create or replace function private.mdu_contar_borrada()
returns trigger language plpgsql volatile security definer set search_path='' as $$
begin
  perform private.mdu_contar(old.id,'borro');
  return old;
end;
$$;
drop trigger if exists mdu_contar_borrada on public.mdu_salas;
create trigger mdu_contar_borrada before delete on public.mdu_salas for each row when (old.juego_desde is not null) execute function private.mdu_contar_borrada();

-- Cuántas lleva hoy esa persona de algo, con las de ahora.
create or replace function private.mdu_tope(p_que text,p_n integer)
returns integer language plpgsql volatile set search_path='' as $$
declare v integer;
begin
  delete from public.mdu_topes where dia<current_date;
  insert into public.mdu_topes as t(user_id,que,dia,n) values(auth.uid(),p_que,current_date,p_n) on conflict (user_id,que,dia) do update set n=t.n+excluded.n returning n into v;
  return v;
end;
$$;
-- Los juegos de un solo celular se juegan sin internet: su celular los apunta y los manda cuando hay. t: juego, l: largo, q: qué pasó, g: cuántos eran, p: en qué porcentaje iban.
create or replace function private.mdu_contar_cel(p_lista jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare x record;
begin
  if auth.uid() is null then return private.mdu_error('sin_sesion'); end if;
  if jsonb_typeof(p_lista) is distinct from 'array' or jsonb_array_length(p_lista) not between 1 and 60 then return private.mdu_error('datos_invalidos'); end if;
  if private.mdu_tope('cel',jsonb_array_length(p_lista))>300 then return jsonb_build_object('ok',true); end if;
  for x in select e->>'t' as t,e->>'l' as l,e->>'q' as q,e->>'g' as g,e->>'p' as p from jsonb_array_elements(p_lista) e loop
    continue when not coalesce(x.t in ('nunca','mimica','impostor','verdad','prohibida','bomba','probable','tres','cuento','conoces','sintonia','piensen','fondo')
      and x.l in ('-1','0','1') and x.q in ('empezo','acabo','dejo') and x.g ~ '^([2-9]|10)$' and x.p ~ '^[0-9]{1,2}$',false);
    perform private.mdu_suma_uso(x.t,'celular',x.l::integer,(x.q='empezo')::integer,(x.q='acabo')::integer,(x.q='dejo')::integer,case when x.q='empezo' then x.g::integer else 0 end,case when x.q='dejo' then x.p::integer else 0 end);
  end loop;
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- el buzón

create or replace function private.mdu_opinar(p_cara integer,p_texto text,p_tipo text,p_version text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_texto text:=private.mdu_texto(p_texto,500);
begin
  if auth.uid() is null then return private.mdu_error('sin_sesion'); end if;
  if (p_cara is null and v_texto='') or p_cara not between 1 and 3 then return private.mdu_error('opinion_vacia'); end if;
  if private.mdu_tope('opinion',1)>6 then return private.mdu_error('muchas_opiniones'); end if;
  insert into public.mdu_opiniones(cara,texto,tipo,version)
  values(p_cara,v_texto,case when (private.mdu_juntos(p_tipo) or p_tipo in ('clasico','turbo','infinito')) and not private.mdu_es_caliente(p_tipo) then p_tipo end,case when p_version ~ '^[0-9]{1,3}(\.[0-9]{1,3}){1,2}$' then p_version end);
  return jsonb_build_object('ok',true);
end;
$$;
-- Lo que ve quien hizo el juego. A cualquier otra persona le dice que no.
create or replace function private.mdu_como_va(p_dias integer default 30)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_desde date:=(now() at time zone 'America/Mexico_City')::date-least(365,greatest(1,coalesce(p_dias,30)))+1;
begin
  if not exists(select 1 from private.mdu_duenos where user_id=auth.uid()) then return private.mdu_error('solo_dueno'); end if;
  return jsonb_build_object('ok',true,
    'juegos',coalesce((select jsonb_agg(to_jsonb(x) order by x.empezadas desc,x.tipo) from (
      select tipo,sum(empezadas)::integer as empezadas,sum(acabadas)::integer as acabadas,sum(dejadas)::integer as dejadas,coalesce(sum(empezadas) filter (where donde='celular'),0)::integer as celular,
        round(sum(gente)::numeric/nullif(sum(empezadas),0),1) as gente,round(sum(avance)::numeric/nullif(sum(dejadas),0))::integer as avance
      from public.mdu_uso where dia>=v_desde group by tipo) x),'[]'::jsonb),
    'largos',(select jsonb_build_array(coalesce(sum(empezadas) filter (where largo=-1),0),coalesce(sum(empezadas) filter (where largo=0),0),coalesce(sum(empezadas) filter (where largo=1),0)) from public.mdu_uso where dia>=v_desde),
    'caras',(select jsonb_build_array(count(*) filter (where cara=1),count(*) filter (where cara=2),count(*) filter (where cara=3)) from public.mdu_opiniones where dia>=v_desde),
    'opiniones',coalesce((select jsonb_agg(to_jsonb(x) order by x.id desc) from (select id,dia,cara,texto,tipo,version from public.mdu_opiniones where dia>=v_desde and (texto<>'' or tipo is not null) order by id desc limit 100) x),'[]'::jsonb),
    'malas',coalesce((select jsonb_agg(to_jsonb(x) order by x.veces desc,x.num) from (select de,num,count(*)::integer as veces from public.mdu_no_gusta group by de,num order by count(*) desc,num limit 20) x),'[]'::jsonb));
end;
$$;

-- ---------------------------------------------------------------- cuánto dura: donde se decide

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
  v_propia text;
  v_e jsonb;
  v_equipos jsonb;
begin
  select * into s from public.mdu_salas where id=p_sala;
  select array_agg(id order by unido_en) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null and not ausente;
  if coalesce(cardinality(v_van),0)<private.mdu_minimo(s.tipo) then
    select array_agg(id order by unido_en) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  end if;
  v_van:=v_van[1:private.mdu_maximo(s.tipo)];
  v_n:=coalesce(cardinality(v_van),0);
  if v_n<private.mdu_minimo(s.tipo) then perform private.mdu_terminar(p_sala); return; end if;
  if s.equipos and private.mdu_en_equipos(s.tipo) then
    v_e:=private.mdu_bandos(p_sala);
    -- Mímica y Palabra prohibida son de viva voz: también juega quien dejó su celular por ahí.
    if s.tipo<>'basta' then v_van:=array(select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by unido_en); v_n:=cardinality(v_van); end if;
    if least(jsonb_array_length(v_e->0),jsonb_array_length(v_e->1))>=2 then
      select jsonb_build_object('de',v_e,'lleva',case when p_va>1 and r.juego=s.tipo and r.equipos is not null then private.mdu_llevan(r.equipos) else '[0,0]'::jsonb end) into v_equipos
      from (select 1) x left join public.mdu_rondas r on r.id=(private.mdu_ultima_ronda(p_sala)).id;
    end if;
  end if;

  if s.tipo='impostor' then
    v_quien:=v_van[1+floor(random()*v_n)::integer];
  elsif v_equipos is not null and s.tipo<>'basta' then
    -- Un turno cada equipo, y en el equipo le toca a quien lleve más tiempo sin pasar.
    select j.id into v_quien from public.mdu_jugadores j where v_e->((p_va+1)%2) ? j.id::text
    order by j.ausente,(select max(r.num) from public.mdu_rondas r where r.sala_id=p_sala and r.juego=s.tipo and r.quien=j.id) nulls first,j.unido_en limit 1;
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
      where t.mazo='remate' and t.activa and not (s.familiar and t.grandes)
        and not exists(select 1 from public.mdu_remates m join public.mdu_jugadores j on j.id=m.jugador_id where j.sala_id=p_sala and m.carta=t.num)
      order by (select count(*) from public.mdu_respuestas a join public.mdu_rondas r on r.id=a.ronda_id
        where r.sala_id=p_sala and r.juego='frase' and a.fase='responder' and a.valor=t.num::text),random()
      limit greatest(0,5-(select count(*) from public.mdu_remates where jugador_id=v_jugador));
    end loop;
  end if;

  v_de:=coalesce(p_de,private.mdu_cuantas(s.tipo,s.largo,v_n,case when v_quien is not null and v_equipos is not null then greatest(jsonb_array_length(v_e->0),jsonb_array_length(v_e->1)) end),1);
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
  elsif s.tipo<>'lobo' then
    v_propia:=private.mdu_propia_de(p_sala,s.tipo,v_de-p_va+1);
    if v_propia is null then v_cartas:=array[private.mdu_carta_de(p_sala,s.tipo,p_va,v_de)]; end if;
  end if;
  insert into public.mdu_rondas(sala_id,num,va,de,juego,carta,cartas,dato,van,quien,empieza,secreto,propia,noche,equipos,fase)
  values(p_sala,(select coalesce(max(num),0)+1 from public.mdu_rondas where sala_id=p_sala),p_va,
    v_de,s.tipo,case when s.tipo<>'dibujado' then v_cartas[1] end,case when s.tipo in ('prohibida','mimica','dibujado') then v_cartas end,v_dato,v_van,v_quien,
    case when s.tipo='impostor' then v_van[1+floor(random()*v_n)::integer] end,v_secreto,v_propia,s.noche,v_equipos,
    case when s.tipo='impostor' then 'ver' when s.tipo='dibujado' then 'escribir' when s.tipo='lobo' then 'papel' when s.tipo in ('cuento','sintonia','prohibida','mimica','bomba','paranoia','tres') then 'preparar' else 'responder' end);
end;
$$;
create or replace function private.mdu_nueva_mano(p_sala uuid,p_mano integer,p_empieza uuid default null)
returns void language plpgsql volatile set search_path='' as $$
declare
  v_tipo text;
  v_orden uuid[];
  v_n integer;
  v_primera smallint;
  v_baraja smallint[];
begin
  select tipo into v_tipo from public.mdu_salas where id=p_sala;
  select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null and not ausente;
  if coalesce(cardinality(v_orden),0)<2 then
    select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  end if;
  v_n:=coalesce(cardinality(v_orden),0);
  if v_n<2 then perform private.mdu_terminar(p_sala); return; end if;

  select x into v_primera from generate_series(0,95) x where private.mdu_naipe_valor(x)<=9 order by random() limit 1;
  select array_agg(x order by random()) into v_baraja from generate_series(0,143) x where x<>v_primera and case when v_tipo='piedad' then x not between 100 and 103 else x<104 end;
  delete from public.mdu_naipes where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  insert into public.mdu_naipes(jugador_id,cartas) select v_orden[i],v_baraja[i*7-6:i*7] from generate_series(1,v_n) i;
  insert into public.mdu_ultimas(sala_id,juego,mano,de,fase,monton,mesa,color,orden,turno,paso)
  values(p_sala,v_tipo,p_mano,greatest(p_mano,private.mdu_cuantas(v_tipo,(select largo from public.mdu_salas where id=p_sala),v_n)),'jugar',v_baraja[v_n*7+1:],array[v_primera],private.mdu_naipe_color(v_primera),v_orden,
    case when p_empieza=any(v_orden) then p_empieza else v_orden[1+floor(random()*v_n)::integer] end,1)
  on conflict (sala_id) do update set juego=excluded.juego,mano=excluded.mano,de=excluded.de,fase=excluded.fase,monton=excluded.monton,mesa=excluded.mesa,color=excluded.color,orden=excluded.orden,
    turno=excluded.turno,sentido=1,robada=null,callado=null,pila=0,fuera='{}',desde=now(),paso=mdu_ultimas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,quedan='{}',puntos='{}';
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
  if private.mdu_con_fichas(m.juego) and coalesce(m.dato ? 'sin',false) then perform private.mdu_terminar(p_sala); return; end if;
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
    greatest(p_mano,coalesce(case when s.tipo='rey' then m.de end,private.mdu_cuantas(s.tipo,s.largo,v_n),1)),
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
  v_largo integer:=(select largo from public.mdu_salas where id=p_sala);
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
    v_dato:=jsonb_build_object('centro',v_n,'giro',null,'va',0,'tope',private.mdu_cuantas('pirinola',v_largo,v_n));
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
      where s.id=p_sala and c.activa and c.mazo='rapida' and c.noche and c.familia in ('favor','mando','carino') and c.modo in ('todos',s.modo) and (not c.picante or (s.picantes and c.nivel<=s.nivel)) and not (s.familiar and c.grandes)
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
    elsif (select equipos from public.mdu_salas where id=p_sala) then
      -- Los equipos que ya armaron en la sala.
      v_dato:=private.mdu_bandos(p_sala);
      v_ef:=array(select x::uuid from jsonb_array_elements_text(v_dato->0) x where x::uuid=any(p_orden));
      v_eg:=array(select x::uuid from jsonb_array_elements_text(v_dato->1) x where x::uuid=any(p_orden));
      if least(cardinality(v_ef),cardinality(v_eg))<2 then v_ef:=null; v_eg:=null; end if;
    end if;
    for v_turno in select x from unnest(p_orden) x where not x=any(coalesce(v_ef,'{}')||coalesce(v_eg,'{}')) order by random() loop
      if coalesce(cardinality(v_ef),0)<=coalesce(cardinality(v_eg),0) then v_ef:=v_ef||v_turno; else v_eg:=v_eg||v_turno; end if;
    end loop;
    v_turno:=null;
    v_dato:=jsonb_build_object('que',case when p_mano=1 then 'escribir' else 'turno' end,'equipos',jsonb_build_array(to_jsonb(v_ef),to_jsonb(v_eg)),'puntos',case when p_mano=1 then '[0,0]'::jsonb else a.dato->'puntos' end,
      'k',case when p_mano=1 then '[0,0]'::jsonb else a.dato->'k' end,'toca',case when p_mano=1 then 1 else (a.dato->>'toca')::integer end,'cada',private.mdu_cuantas('papelitos',v_largo,v_n),'seg',case when p_mano=3 then 30 else 45 end);
    if p_mano>1 then
      v_secreto:=jsonb_build_object('todos',a.secreto->'todos','quedan',(select jsonb_agg(g) from generate_series(0,jsonb_array_length(a.secreto->'todos')-1) g));
      v_dato:=v_dato||jsonb_build_object('quedan',jsonb_array_length(a.secreto->'todos'));
    end if;
  end if;

  insert into public.mdu_mesas(sala_id,juego,mano,de,fase,turno,monton,mesa,dato,secreto)
  values(p_sala,p_juego,p_mano,case p_juego when 'pirinola' then 1 when 'papelitos' then 3 else greatest(p_mano,coalesce(private.mdu_cuantas(p_juego,v_largo,v_n),1)) end,'jugar',v_turno,v_b,v_mesa,v_dato,v_secreto)
  on conflict (sala_id) do update set juego=excluded.juego,mano=excluded.mano,de=excluded.de,fase=excluded.fase,turno=excluded.turno,monton=excluded.monton,mesa=excluded.mesa,dato=excluded.dato,secreto=excluded.secreto,
    desde=now(),paso=mdu_mesas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,puntos='{}';
  if p_juego='conquian' then perform private.mdu_conquian_sale(p_sala,v_turno);
  elsif p_juego='papelitos' and p_mano>1 then perform private.mdu_papelitos_turno(p_sala,1-(v_dato->>'toca')::integer); end if;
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
    update public.mdu_salas set titulo=s.titulo,familiar=s.familiar,equipos=s.equipos,largo=s.largo where id=(r->>'sala')::uuid;
  end if;
  return r;
end;
$$;
-- ---------------------------------------------------------------- qué juegos gustan: cuándo se cuenta

create or replace function private.mdu_terminar(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare g public.mdu_jugadas%rowtype;
begin
  perform private.mdu_contar(p_sala,'acabo');
  for g in select * from public.mdu_jugadas where sala_id=p_sala and estado='por_confirmar' loop
    perform private.mdu_cumplida(g);
  end loop;
  update public.mdu_jugadas set estado='terminada',cerrada_en=clock_timestamp() where sala_id=p_sala and estado in ('lanzada','aceptada');
  perform private.mdu_levantar(p_sala);
  perform private.mdu_anotar(p_sala);
  update public.mdu_salas set estado='terminada',termina_en=least(termina_en,now()),rev=rev+1 where id=p_sala;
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
  perform private.mdu_contar(p_sala,'empezo');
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
  if s.familiar and private.mdu_de_grandes(p_tipo) then return private.mdu_error('familia_no'); end if;

  if s.estado='espera' then
    update public.mdu_salas set tipo=p_tipo,lista=array_remove(lista,p_tipo),rev=rev+1 where id=p_sala;
    return jsonb_build_object('ok',true);
  end if;
  if private.mdu_activos(p_sala)<private.mdu_minimo(p_tipo) then return private.mdu_error(private.mdu_falta_gente(p_tipo)); end if;
  if private.mdu_activos(p_sala)>private.mdu_maximo(p_tipo) then return private.mdu_error('sobran'); end if;
  if private.mdu_es_caliente(p_tipo) and not s.picantes then return private.mdu_error('falta_aceptar'); end if;

  -- Las fichas que se llevaban se vuelven puntos antes de cambiar.
  if s.estado='jugando' then perform private.mdu_contar(p_sala,'acabo'); end if;
  perform private.mdu_levantar(p_sala);
  if s.estado='terminada' then
    update public.mdu_jugadores set puntos=0,cumplidas=0,ausente=false where sala_id=p_sala;
    -- Con campeón ya dicho, o si lo último fue hace medio día, empieza otra noche.
    update public.mdu_salas set estado='jugando',empezada_en=now(),noche_fin=null,
      noche=noche+case when noche_fin is not null or (select max(n.jugado_en) from public.mdu_noches n where n.sala_id=p_sala and n.noche=s.noche)<now()-interval '12 hours' then 1 else 0 end
    where id=p_sala;
  end if;
  update public.mdu_jugadas set estado='terminada',cerrada_en=clock_timestamp() where sala_id=p_sala and estado in ('lanzada','aceptada','por_confirmar');
  delete from public.mdu_remates where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  delete from public.mdu_naipes where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  update public.mdu_salas set tipo=p_tipo,lista=array_remove(lista,p_tipo),pausa=false,termina_en=now()+private.mdu_plazo(duracion,'partida'),turno_desde=now(),
    turno_id=case when p_tipo='verdad' then (select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() limit 1) end
  where id=p_sala;
  perform private.mdu_contar(p_sala,'empezo');
  if private.mdu_por_rondas(p_tipo) then perform private.mdu_nueva_ronda(p_sala,1); elsif private.mdu_de_naipes(p_tipo) then perform private.mdu_nueva_mano(p_sala,1); elsif private.mdu_de_mesa(p_tipo) then perform private.mdu_mesa_mano(p_sala,1); end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;
-- ---------------------------------------------------------------- lo que ve cada celular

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
      'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'tipo',coalesce(s.tipo,'clasico'),'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,'tragos',s.tragos,'familiar',s.familiar,'equipos',s.equipos,'largo',s.largo,
      -- Cuántas serían en corta, normal y larga con los que están. null: ese juego no se alarga.
      'cuantas',(select case when private.mdu_cuantas(s.tipo,0,2) is not null then jsonb_agg(private.mdu_cuantas(s.tipo,l,least(private.mdu_maximo(s.tipo),greatest(private.mdu_minimo(s.tipo),x.n)),case when s.equipos and s.tipo in ('mimica','prohibida') and least(x.sol,x.luna)>=2 then greatest(x.sol,x.luna) end) order by l) end
        from generate_series(-1,1) l cross join (select count(*)::integer as n,(count(*) filter (where bando=0))::integer as sol,(count(*) filter (where bando=1))::integer as luna from public.mdu_jugadores where sala_id=s.id and salio_en is null) x),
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
        'creador',j.id=s.creador_id,'activo',j.salio_en is null,'cara',j.cara,
        'gesto',case when j.gesto_en>now()-interval '12 seconds' then jsonb_build_object('n',j.gesto,'en',j.gesto_en) end,'aceptaPicantes',j.acepta_picantes,'sinAlcohol',j.sin_alcohol,'bando',case when s.equipos then j.bando end
      ) order by j.unido_en) from public.mdu_jugadores j where j.sala_id=s.id and (j.salio_en is null or s.estado<>'espera')),
    'noche',jsonb_build_object('num',s.noche,'fin',s.noche_fin is not null,'hazanas',case when s.noche_fin is not null then private.mdu_hazanas(s.id,s.noche) end,'pausa',s.pausa,'lista',to_jsonb(s.lista),
      'juegos',coalesce((select jsonb_agg(jsonb_build_object('tipo',n.tipo,'puntos',n.puntos,'equipos',n.equipos) order by n.num) from public.mdu_noches n where n.sala_id=s.id and n.noche=s.noche),'[]'::jsonb)),
    'invitados',case when s.estado='espera' then coalesce((select jsonb_agg(jsonb_build_object('nombre',i.nombre,'cara',i.cara,'no',i.respuesta is not null) order by i.creada_en,i.id)
      from public.mdu_invitaciones i where i.sala_id=s.id and i.respuesta is distinct from 'si' and not exists(select 1 from public.mdu_jugadores j where j.sala_id=s.id and j.user_id=i.para)),'[]'::jsonb) else '[]'::jsonb end,
    'mano',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'carta',m.carta,'soloPara',m.solo_para) order by m.recibida_en,m.id)
      from public.mdu_manos m where m.jugador_id=yo.id),'[]'::jsonb),
    'jugadas',coalesce((select jsonb_agg(jsonb_build_object(
        'id',g.id,'carta',g.carta,'de',g.de,'para',g.para,'nota',g.nota,'estado',g.estado,'respuesta',g.respuesta,
        'sinVerde',g.sin_verde,'trato',g.trato,'volado',g.volado,'rechazos',g.rechazos,
        'creada',g.creada_en,'vence',g.vence_en,'cerrada',g.cerrada_en,'propia',g.propia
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

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_largo(p_sala uuid,p_largo integer)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_largo(p_sala,p_largo) $$;
create or replace function public.mdu_contar_cel(p_lista jsonb)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_contar_cel(p_lista) $$;
create or replace function public.mdu_opinar(p_cara integer,p_texto text,p_tipo text,p_version text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_opinar(p_cara,p_texto,p_tipo,p_version) $$;
create or replace function public.mdu_como_va(p_dias integer default 30)
returns jsonb language sql stable security invoker set search_path='' as $$ select private.mdu_como_va(p_dias) $$;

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
