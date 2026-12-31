-- Me Debes Una: juegos por rondas para jugar todos juntos. El Impostor, ¿Quién es más probable?, Yo nunca,
-- ¿Me conoces? y La mejor respuesta. También deja cambiar de juego sin salir de la sala.
-- Va después de 20261228_me_debes_una_modos.sql. Se puede aplicar más de una vez.
begin;

-- ---------------------------------------------------------------- tablas

-- Las cartas de estos juegos. Las llena 20270101_me_debes_una_cartas.sql.
create table if not exists public.mdu_tarjetas (
  num smallint primary key,
  mazo text not null check (mazo in ('nunca','probable','conoces','palabra','frase','remate')),
  modo text not null default 'todos' check (modo in ('todos','pareja','amigos')),
  picante boolean not null default false,
  grupo text,
  nombre text not null,
  activa boolean not null default true
);

-- Una ronda es una carta que contestan todos los que "van". "quien" es el impostor o la persona de la que se trata.
create table if not exists public.mdu_rondas (
  id uuid primary key default gen_random_uuid(),
  sala_id uuid not null references public.mdu_salas(id) on delete cascade,
  num integer not null,
  va smallint not null,
  de smallint not null,
  juego text not null check (juego in ('impostor','probable','nunca','conoces','frase')),
  carta smallint not null references public.mdu_tarjetas(num),
  van uuid[] not null,
  quien uuid references public.mdu_jugadores(id) on delete cascade,
  empieza uuid references public.mdu_jugadores(id) on delete cascade,
  fase text not null check (fase in ('ver','responder','votar','adivinar','elegir','resultado')),
  desde timestamptz not null default now(),
  puntos jsonb not null default '{}',
  unique (sala_id,num)
);
create index if not exists mdu_rondas_carta_idx on public.mdu_rondas(carta);
create index if not exists mdu_rondas_quien_idx on public.mdu_rondas(quien);
create index if not exists mdu_rondas_empieza_idx on public.mdu_rondas(empieza);

create table if not exists public.mdu_respuestas (
  ronda_id uuid not null references public.mdu_rondas(id) on delete cascade,
  jugador_id uuid not null references public.mdu_jugadores(id) on delete cascade,
  fase text not null,
  valor text not null,
  primary key (ronda_id,fase,jugador_id)
);
create index if not exists mdu_respuestas_jugador_idx on public.mdu_respuestas(jugador_id);

-- La mano de La mejor respuesta.
create table if not exists public.mdu_remates (
  jugador_id uuid not null references public.mdu_jugadores(id) on delete cascade,
  carta smallint not null references public.mdu_tarjetas(num),
  primary key (jugador_id,carta)
);
create index if not exists mdu_remates_carta_idx on public.mdu_remates(carta);

do $$
declare t text;
begin
  foreach t in array array['mdu_tarjetas','mdu_rondas','mdu_respuestas','mdu_remates'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('drop policy if exists "sin acceso directo" on public.%I',t);
    execute format('create policy "sin acceso directo" on public.%I as restrictive for all to anon,authenticated using (false) with check (false)',t);
  end loop;
end $$;

-- "ausente": no contestó y los demás siguieron. No se le espera hasta que su celular vuelva a preguntar.
alter table public.mdu_jugadores add column if not exists ausente boolean not null default false;
alter table public.mdu_salas drop constraint if exists mdu_salas_tipo_check, add constraint mdu_salas_tipo_check
  check (tipo in ('clasico','turbo','infinito','caliente','verdad','impostor','probable','nunca','conoces','frase'));

-- ---------------------------------------------------------------- piezas internas

create or replace function private.mdu_por_rondas(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(p_tipo in ('impostor','probable','nunca','conoces','frase'),false) $$;

-- Los que se juegan todos juntos, sin repartir mano de favores. Entre ellos se puede cambiar a media partida.
create or replace function private.mdu_juntos(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(p_tipo='verdad',false) or private.mdu_por_rondas(p_tipo) $$;

create or replace function private.mdu_minimo(p_tipo text)
returns integer language sql immutable set search_path='' as $$ select case when p_tipo in ('impostor','probable','frase') then 3 else 2 end $$;

-- Saca una carta: primero las que nadie de la sala ha visto, tampoco en sus otras salas.
create or replace function private.mdu_tarjeta(p_sala uuid,p_mazo text)
returns smallint language sql volatile set search_path='' as $$
  with vistas as (
    select r.carta,count(*) as veces from public.mdu_rondas r
    where r.sala_id in (select a.sala_id from public.mdu_jugadores a
      where a.user_id in (select b.user_id from public.mdu_jugadores b where b.sala_id=p_sala and b.salio_en is null))
    group by r.carta)
  select t.num
  from public.mdu_salas s cross join public.mdu_tarjetas t left join vistas v on v.carta=t.num
  where s.id=p_sala and t.activa and t.mazo=p_mazo and t.modo in ('todos',s.modo) and (not t.picante or s.picantes)
  order by coalesce(v.veces,0),random()
  limit 1
$$;

-- Empieza la carta "p_va" de "p_de". Si ya no alcanza la gente, se acaba la partida.
create or replace function private.mdu_nueva_ronda(p_sala uuid,p_va integer,p_de integer default null)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_van uuid[];
  v_n integer;
  v_quien uuid;
  v_jugador uuid;
begin
  select * into s from public.mdu_salas where id=p_sala;
  select array_agg(id order by unido_en) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null and not ausente;
  if coalesce(cardinality(v_van),0)<private.mdu_minimo(s.tipo) then
    select array_agg(id order by unido_en) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  end if;
  v_n:=coalesce(cardinality(v_van),0);
  if v_n<private.mdu_minimo(s.tipo) then perform private.mdu_terminar(p_sala); return; end if;

  if s.tipo='impostor' then
    v_quien:=v_van[1+floor(random()*v_n)::integer];
  elsif s.tipo='conoces' then
    -- Le toca a quien sigue de la última vez, en el orden en que entraron.
    select j.id into v_quien from public.mdu_jugadores j where j.id=any(v_van)
    order by j.unido_en<=coalesce((select u.unido_en from public.mdu_rondas r join public.mdu_jugadores u on u.id=r.quien
      where r.sala_id=p_sala and r.juego='conoces' order by r.num desc limit 1),'-infinity'),j.unido_en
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

  insert into public.mdu_rondas(sala_id,num,va,de,juego,carta,van,quien,empieza,fase)
  values(p_sala,(select coalesce(max(num),0)+1 from public.mdu_rondas where sala_id=p_sala),p_va,
    coalesce(p_de,case s.tipo when 'impostor' then 5 when 'frase' then 8 when 'probable' then 12 when 'nunca' then 15 else ceil(10.0/v_n)*v_n end),
    s.tipo,private.mdu_tarjeta(p_sala,case s.tipo when 'impostor' then 'palabra' else s.tipo end),v_van,v_quien,
    case when s.tipo='impostor' then v_van[1+floor(random()*v_n)::integer] end,
    case when s.tipo='impostor' then 'ver' else 'responder' end);
end;
$$;

-- Desde cuándo los demás pueden seguir sin quien no ha contestado.
create or replace function private.mdu_espera(r public.mdu_rondas)
returns timestamptz language sql stable set search_path='' as $$
  select case when r.fase in ('ver','resultado') then null else r.desde+case when r.juego='frase' or r.fase='adivinar' then interval '60 seconds' else interval '45 seconds' end end
$$;

-- A quiénes les toca contestar en este momento y no lo han hecho.
create or replace function private.mdu_faltan(r public.mdu_rondas)
returns setof uuid language sql stable set search_path='' as $$
  select j.id from public.mdu_jugadores j
  where j.id=any(case when r.fase='adivinar' then array[r.quien] else r.van end) and j.salio_en is null
    and not exists(select 1 from public.mdu_respuestas a where a.ronda_id=r.id and a.fase=r.fase and a.jugador_id=j.id)
$$;

-- Si ya contestaron todos (o si se forza), pasa a lo que sigue y reparte los puntos.
create or replace function private.mdu_avanzar(p_ronda uuid,p_forzar boolean default false)
returns void language plpgsql volatile set search_path='' as $$
declare
  r public.mdu_rondas%rowtype;
  v_hay integer;
  v_puntos jsonb;
  v_voto text;
begin
  select * into r from public.mdu_rondas where id=p_ronda;
  if r.fase in ('ver','resultado') or (not p_forzar and exists(select 1 from private.mdu_faltan(r))) then return; end if;
  select count(*) into v_hay from public.mdu_respuestas where ronda_id=r.id and fase=r.fase;
  if r.juego='conoces' then select valor into v_voto from public.mdu_respuestas where ronda_id=r.id and jugador_id=r.quien; end if;

  -- Sin nada que comparar, sale otra carta en lugar de esta.
  if (r.fase in ('responder','votar') and v_hay=0) or (r.juego='frase' and r.fase='responder' and v_hay<2) or (r.juego='conoces' and v_voto is null) then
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

  if r.juego='nunca' then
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

create or replace function private.mdu_ultima_ronda(p_sala uuid)
returns public.mdu_rondas language sql stable set search_path='' as $$
  select r from public.mdu_rondas r where r.sala_id=p_sala order by r.num desc limit 1
$$;

-- Alguien salió a media ronda. Si era el impostor o la persona de la que se trataba, sale otra carta.
create or replace function private.mdu_sin_alguien(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare r public.mdu_rondas%rowtype;
begin
  r:=private.mdu_ultima_ronda(p_sala);
  if r.fase='resultado' then return; end if;
  if r.quien=p_jugador and r.fase<>'adivinar' then perform private.mdu_nueva_ronda(p_sala,r.va,r.de);
  else perform private.mdu_avanzar(r.id,coalesce(r.quien=p_jugador,false)); end if;
end;
$$;

-- La ronda como la ve cada quien. Lo secreto se manda hasta que toca: ni votos de otros, ni quién es el
-- impostor, y al impostor nunca le llega la palabra antes del final.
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
    'num',r.num,'va',r.va,'de',r.de,'juego',r.juego,'fase',r.fase,'van',to_jsonb(r.van),'voy',v_voy,'empieza',r.empieza,'saltar',private.mdu_espera(r),
    'carta',case when r.juego<>'impostor' or r.fase='resultado' or (v_voy and r.quien<>p_yo) then r.carta end,
    'grupo',case when v_voy or r.fase='resultado' then (select grupo from public.mdu_tarjetas where num=r.carta) end,
    'soyImpostor',r.juego='impostor' and r.quien=p_yo,
    'quien',case when r.juego<>'impostor' or r.fase in ('adivinar','resultado') then r.quien end,
    'faltan',case when r.fase in ('ver','resultado') then '[]'::jsonb else coalesce((select jsonb_agg(x) from private.mdu_faltan(r) x),'[]'::jsonb) end,
    'mia',(select valor from public.mdu_respuestas where ronda_id=r.id and jugador_id=p_yo and fase=r.fase),
    'jugue',(select valor::integer from public.mdu_respuestas where r.juego='frase' and ronda_id=r.id and jugador_id=p_yo and fase='responder'),
    'mano',case when r.juego='frase' then coalesce((select jsonb_agg(carta order by carta) from public.mdu_remates where jugador_id=p_yo),'[]'::jsonb) end,
    'opciones',case when r.juego='frase' and r.fase in ('elegir','resultado') then
      (select jsonb_agg(valor::integer order by md5(r.id::text||valor)) from public.mdu_respuestas where ronda_id=r.id and fase='responder') end,
    'respuestas',case when r.fase in ('adivinar','resultado') then coalesce((select jsonb_agg(jsonb_build_object('jugador',a.jugador_id,'fase',a.fase,'valor',a.valor) order by j.unido_en)
      from public.mdu_respuestas a join public.mdu_jugadores j on j.id=a.jugador_id where a.ronda_id=r.id),'[]'::jsonb) else '[]'::jsonb end,
    'puntos',case when r.fase='resultado' then r.puntos else '{}'::jsonb end);
end;
$$;

-- A los juegos de todos juntos no se les reparte mano de favores.
create or replace function private.mdu_repartir(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_familia text;
begin
  select * into s from public.mdu_salas where id=p_sala;
  if not private.mdu_juntos(s.tipo) then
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

-- ---------------------------------------------------------------- acciones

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
  if coalesce(p_modo,'') not in ('pareja','amigos') or p_tipo not in ('clasico','turbo','infinito','caliente','verdad','impostor','probable','nunca','conoces','frase')
    or (coalesce(p_tipo,'clasico') in ('clasico','caliente') and coalesce(p_duracion,'') not in ('noche','semana','mes')) then
    return private.mdu_error('datos_invalidos');
  end if;
  if p_tipo='caliente' and p_modo<>'pareja' then return private.mdu_error('solo_pareja'); end if;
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
  if private.mdu_por_rondas(s.tipo) then perform private.mdu_nueva_ronda(p_sala,1); end if;
  return jsonb_build_object('ok',true);
end;
$$;

-- Todo lo que se hace en una ronda. "p_ronda" y "p_fase" dicen qué estaba viendo la persona: si ya cambió, no pasa nada.
create or replace function private.mdu_ronda(p_sala uuid,p_ronda integer,p_fase text,p_accion text,p_valor text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  r public.mdu_rondas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  if coalesce(p_accion,'') not in ('responder','votar','seguir','siguiente') then return private.mdu_error('datos_invalidos'); end if;
  r:=private.mdu_ultima_ronda(p_sala);
  if not private.mdu_por_rondas(s.tipo) or r.num is distinct from p_ronda or r.fase is distinct from p_fase then
    return case when p_accion='responder' then private.mdu_error('ronda_cerrada') else jsonb_build_object('ok',true) end;
  end if;

  if p_accion='siguiente' then
    if r.fase<>'resultado' then return private.mdu_error('datos_invalidos'); end if;
    if r.va>=r.de then perform private.mdu_terminar(p_sala); else perform private.mdu_nueva_ronda(p_sala,r.va+1,r.de); end if;
  elsif p_accion='seguir' then
    if coalesce(private.mdu_espera(r)>now(),true) then return private.mdu_error('aun_no'); end if;
    update public.mdu_jugadores set ausente=true where id in (select private.mdu_faltan(r));
    perform private.mdu_avanzar(r.id,true);
  elsif not yo.id=any(r.van) then return private.mdu_error('entras_luego');
  elsif p_accion='votar' then
    if r.fase<>'ver' then return private.mdu_error('datos_invalidos'); end if;
    update public.mdu_rondas set fase='votar',desde=now() where id=r.id;
  else
    if r.fase in ('ver','resultado') then return private.mdu_error('datos_invalidos'); end if;
    if r.juego='frase' and r.fase='responder' then
      if exists(select 1 from public.mdu_respuestas where ronda_id=r.id and jugador_id=yo.id) then return private.mdu_error('ya_jugaste'); end if;
      delete from public.mdu_remates where jugador_id=yo.id and carta::text=p_valor;
      if not found then return private.mdu_error('carta_no_es_tuya'); end if;
    elsif not coalesce(case
      when r.juego='nunca' then p_valor in ('si','no')
      when r.juego='conoces' then p_valor in ('0','1','2','3')
      when r.juego='probable' then exists(select 1 from unnest(r.van) x where x::text=p_valor)
      when r.fase='votar' then p_valor<>yo.id::text and exists(select 1 from unnest(r.van) x where x::text=p_valor)
      when r.fase='adivinar' then yo.id=r.quien and exists(select 1 from public.mdu_tarjetas t join public.mdu_tarjetas c on c.grupo=t.grupo
        where c.num=r.carta and t.mazo='palabra' and t.num::text=p_valor)
      when r.fase='elegir' then exists(select 1 from public.mdu_respuestas where ronda_id=r.id and fase='responder' and valor=p_valor and jugador_id<>yo.id)
      end,false) then return private.mdu_error('datos_invalidos');
    end if;
    insert into public.mdu_respuestas(ronda_id,jugador_id,fase,valor) values(r.id,yo.id,r.fase,p_valor)
    on conflict (ronda_id,fase,jugador_id) do update set valor=excluded.valor;
    perform private.mdu_avanzar(r.id);
  end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Cambia de juego sin salir de la sala ni pasar otro código. A media partida los puntos siguen; si ya se había
-- acabado, empieza otra desde cero. "p_estado" es lo que veía la persona: si alguien se adelantó, no pasa nada.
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

  if s.estado='espera' then
    update public.mdu_salas set tipo=p_tipo,rev=rev+1 where id=p_sala;
    return jsonb_build_object('ok',true);
  end if;
  if private.mdu_activos(p_sala)<private.mdu_minimo(p_tipo) then return private.mdu_error('faltan_tres'); end if;

  if s.estado='terminada' then
    update public.mdu_jugadores set puntos=0,cumplidas=0,ausente=false where sala_id=p_sala;
    update public.mdu_salas set estado='jugando',empezada_en=now() where id=p_sala;
  end if;
  update public.mdu_jugadas set estado='terminada',cerrada_en=clock_timestamp() where sala_id=p_sala and estado in ('lanzada','aceptada','por_confirmar');
  delete from public.mdu_remates where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  update public.mdu_salas set tipo=p_tipo,termina_en=now()+private.mdu_plazo(duracion,'partida'),turno_desde=now(),
    turno_id=case when p_tipo='verdad' then (select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() limit 1) end
  where id=p_sala;
  if private.mdu_por_rondas(p_tipo) then perform private.mdu_nueva_ronda(p_sala,1); end if;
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
    delete from public.mdu_remates where jugador_id=yo.id;
    update public.mdu_manos set solo_para=null where sala_id=p_sala and solo_para=yo.id;
    for g in select * from public.mdu_jugadas where sala_id=p_sala and (de=yo.id or para=yo.id) and estado in ('lanzada','aceptada','por_confirmar') loop
      if g.estado='por_confirmar' then
        perform private.mdu_cumplida(g);
      else
        perform private.mdu_cerrar(g.id,'cancelada');
        if g.para=yo.id then perform private.mdu_regresar(g); end if;
      end if;
    end loop;
    if s.estado='jugando' and private.mdu_activos(p_sala)<private.mdu_minimo(s.tipo) then perform private.mdu_terminar(p_sala);
    elsif s.turno_id=yo.id then perform private.mdu_siguiente(p_sala);
    elsif s.estado='jugando' and private.mdu_por_rondas(s.tipo) then perform private.mdu_sin_alguien(p_sala,yo.id); end if;
  end if;
  perform private.mdu_heredar(p_sala);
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
      ) g),'[]'::jsonb),
    'ronda',case when s.estado='jugando' and private.mdu_por_rondas(s.tipo) then private.mdu_ver_ronda(p_sala,yo.id) end
  );
end;
$$;

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_ronda(p_sala uuid,p_ronda integer,p_fase text,p_accion text,p_valor text default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_ronda(p_sala,p_ronda,p_fase,p_accion,p_valor) $$;
create or replace function public.mdu_cambiar(p_sala uuid,p_tipo text,p_estado text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_cambiar(p_sala,p_tipo,p_estado) $$;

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
