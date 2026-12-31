-- Me Debes Una: seis modos más. Puro cuento, Sintonía, Palabra prohibida, Mímica y La bomba van por rondas;
-- Última carta es un juego de cartas con baraja propia, turnos y mano secreta.
-- Va después de 20270102_me_debes_una_avisos.sql. Se puede aplicar más de una vez.
begin;

-- ---------------------------------------------------------------- tablas

-- "preparar": quien tiene la carta hace lo suyo (escoge, da la pista o arranca). "jugar": corre el reloj en su celular.
-- "dato" es el número secreto de Sintonía o los segundos que dura la bomba. "cartas" son las palabras de un turno.
alter table public.mdu_rondas add column if not exists dato smallint, add column if not exists cartas smallint[];
alter table public.mdu_rondas drop constraint if exists mdu_rondas_juego_check, add constraint mdu_rondas_juego_check
  check (juego in ('impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba'));
alter table public.mdu_rondas drop constraint if exists mdu_rondas_fase_check, add constraint mdu_rondas_fase_check
  check (fase in ('preparar','jugar','ver','responder','votar','adivinar','elegir','resultado'));
alter table public.mdu_salas drop constraint if exists mdu_salas_tipo_check, add constraint mdu_salas_tipo_check
  check (tipo in ('clasico','turbo','infinito','caliente','verdad','impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba','ultima'));

-- La mano que se está jugando de Última carta. El monton y las manos de otros nunca salen de la base.
create table if not exists public.mdu_ultimas (
  sala_id uuid primary key references public.mdu_salas(id) on delete cascade,
  mano smallint not null,
  de smallint not null,
  fase text not null check (fase in ('jugar','resultado')),
  monton smallint[] not null,
  mesa smallint[] not null,
  color smallint not null check (color between 0 and 3),
  orden uuid[] not null,
  turno uuid references public.mdu_jugadores(id) on delete set null,
  sentido smallint not null default 1 check (sentido in (1,-1)),
  -- La que acaba de tomar quien tiene el turno: la puede jugar o pasar.
  robada smallint,
  -- Quien se quedó con una carta y no lo ha cantado.
  callado uuid,
  desde timestamptz not null default now(),
  paso integer not null default 0,
  ultimo jsonb,
  gano uuid,
  debe uuid,
  prenda smallint references public.mdu_cartas(num),
  prendas smallint[] not null default '{}',
  quedan jsonb not null default '{}',
  puntos jsonb not null default '{}'
);
create index if not exists mdu_ultimas_turno_idx on public.mdu_ultimas(turno);
create index if not exists mdu_ultimas_prenda_idx on public.mdu_ultimas(prenda);
create table if not exists public.mdu_naipes (
  jugador_id uuid primary key references public.mdu_jugadores(id) on delete cascade,
  cartas smallint[] not null
);

do $$
declare t text;
begin
  foreach t in array array['mdu_ultimas','mdu_naipes'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('drop policy if exists "sin acceso directo" on public.%I',t);
    execute format('create policy "sin acceso directo" on public.%I as restrictive for all to anon,authenticated using (false) with check (false)',t);
  end loop;
end $$;

-- ---------------------------------------------------------------- rondas

create or replace function private.mdu_por_rondas(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo in ('impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba'),false)
$$;

-- Los que se juegan todos juntos, sin repartir mano de favores. Entre ellos se puede cambiar a media partida.
create or replace function private.mdu_juntos(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(p_tipo in ('verdad','ultima'),false) or private.mdu_por_rondas(p_tipo) $$;

-- Saca cartas de un mazo: primero las que nadie de la sala ha visto, tampoco en sus otras salas.
create or replace function private.mdu_tarjetas(p_sala uuid,p_mazo text,p_cuantas integer)
returns smallint[] language sql volatile set search_path='' as $$
  with vistas as (
    select c.carta,count(*) as veces from public.mdu_rondas r cross join lateral unnest(coalesce(r.cartas,array[r.carta])) as c(carta)
    where r.sala_id in (select a.sala_id from public.mdu_jugadores a
      where a.user_id in (select b.user_id from public.mdu_jugadores b where b.sala_id=p_sala and b.salio_en is null))
    group by c.carta)
  select array_agg(x.num) from (
    select t.num
    from public.mdu_salas s cross join public.mdu_tarjetas t left join vistas v on v.carta=t.num
    where s.id=p_sala and t.activa and t.mazo=p_mazo and t.modo in ('todos',s.modo) and (not t.picante or s.picantes)
    order by coalesce(v.veces,0),random()
    limit p_cuantas) x
$$;
create or replace function private.mdu_tarjeta(p_sala uuid,p_mazo text)
returns smallint language sql volatile set search_path='' as $$ select (private.mdu_tarjetas(p_sala,p_mazo,1))[1] $$;

-- El número secreto de Sintonía, o los segundos que tarda en explotar la bomba.
create or replace function private.mdu_dato(p_juego text)
returns smallint language sql volatile set search_path='' as $$
  select case p_juego when 'sintonia' then 4+floor(random()*93) when 'bomba' then 20+floor(random()*31) end::smallint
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
  v_cartas smallint[];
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
  elsif s.tipo in ('conoces','cuento','sintonia','prohibida','mimica','bomba') then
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

  v_cartas:=private.mdu_tarjetas(p_sala,case s.tipo when 'impostor' then 'palabra' else s.tipo end,case when s.tipo in ('prohibida','mimica') then 30 else 1 end);
  insert into public.mdu_rondas(sala_id,num,va,de,juego,carta,cartas,dato,van,quien,empieza,fase)
  values(p_sala,(select coalesce(max(num),0)+1 from public.mdu_rondas where sala_id=p_sala),p_va,
    coalesce(p_de,case s.tipo when 'impostor' then 5 when 'frase' then 8 when 'probable' then 12 when 'nunca' then 15 when 'conoces' then ceil(10.0/v_n)*v_n
      when 'sintonia' then ceil(8.0/v_n)*v_n when 'bomba' then ceil(8.0/v_n)*v_n else ceil(6.0/v_n)*v_n end),
    s.tipo,v_cartas[1],case when s.tipo in ('prohibida','mimica') then v_cartas end,private.mdu_dato(s.tipo),v_van,v_quien,
    case when s.tipo='impostor' then v_van[1+floor(random()*v_n)::integer] end,
    case when s.tipo='impostor' then 'ver' when s.tipo in ('cuento','sintonia','prohibida','mimica','bomba') then 'preparar' else 'responder' end);
end;
$$;

-- Desde cuándo los demás pueden seguir sin quien no ha contestado. Al contar un cuento se le da más tiempo.
create or replace function private.mdu_espera(r public.mdu_rondas)
returns timestamptz language sql stable set search_path='' as $$
  select case when r.fase in ('ver','resultado') then null else r.desde+case
    when r.fase='jugar' or (r.juego='sintonia' and r.fase='preparar') then interval '90 seconds'
    when r.juego='cuento' and r.fase='responder' then interval '2 minutes'
    when r.juego='frase' or r.fase='adivinar' then interval '60 seconds' else interval '45 seconds' end end
$$;

-- A quiénes les toca contestar en este momento y no lo han hecho.
create or replace function private.mdu_faltan(r public.mdu_rondas)
returns setof uuid language sql stable set search_path='' as $$
  select j.id from public.mdu_jugadores j
  where j.id=any(case when r.fase in ('adivinar','preparar','jugar') then array[r.quien] when r.juego in ('cuento','sintonia') then array_remove(r.van,r.quien) else r.van end)
    and j.salio_en is null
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
  v_lista text[];
begin
  select * into r from public.mdu_rondas where id=p_ronda;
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
    'carta',case when r.fase='resultado' or r.juego not in ('impostor','prohibida','mimica') or (r.juego='impostor' and v_voy and r.quien<>p_yo) then r.carta end,
    'cartas',case when r.cartas is not null and ((r.quien=p_yo and r.fase='jugar') or r.fase='resultado') then to_jsonb(r.cartas) end,
    'dato',case when r.quien=p_yo or r.fase='resultado' then r.dato end,
    'pista',case when r.juego='sintonia' or (r.juego='cuento' and (r.quien=p_yo or r.fase='resultado')) then (select valor from public.mdu_respuestas where ronda_id=r.id and fase='preparar') end,
    'desde',r.desde,
    'grupo',case when r.juego not in ('prohibida','mimica') and (v_voy or r.fase='resultado') then (select grupo from public.mdu_tarjetas where num=r.carta) end,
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

-- ---------------------------------------------------------------- Última carta

-- La baraja son 104 naipes, del 0 al 103. Del 0 al 95: cuatro colores de 24, dos de cada valor. Valores: del 1 al 9
-- son números, 10 salta, 11 reversa, 12 toma dos. Los demás no tienen color: 13 cambia el color y 14 me debes una.
create or replace function private.mdu_naipe_color(p_naipe integer)
returns integer language sql immutable set search_path='' as $$ select case when p_naipe<96 then p_naipe/24 end $$;
create or replace function private.mdu_naipe_valor(p_naipe integer)
returns integer language sql immutable set search_path='' as $$ select case when p_naipe<96 then p_naipe%24/2+1 when p_naipe<100 then 13 else 14 end $$;

create or replace function private.mdu_se_puede(u public.mdu_ultimas,p_naipe integer)
returns boolean language sql immutable set search_path='' as $$
  select p_naipe>=96 or private.mdu_naipe_color(p_naipe)=u.color or private.mdu_naipe_valor(p_naipe)=private.mdu_naipe_valor(u.mesa[cardinality(u.mesa)])
$$;

-- A quién le toca, tantos lugares después de alguien.
create or replace function private.mdu_sigue(u public.mdu_ultimas,p_de uuid,p_lugares integer)
returns uuid language sql immutable set search_path='' as $$
  select u.orden[1+((array_position(u.orden,p_de)-1+u.sentido*p_lugares)%n+n)%n] from (select cardinality(u.orden) as n) x
$$;

-- Alguien toma cartas del montón. Si no alcanza, se baraja lo que ya se jugó, menos la de arriba.
create or replace function private.mdu_tomar(p_sala uuid,p_jugador uuid,p_cuantas integer)
returns smallint[] language plpgsql volatile set search_path='' as $$
declare
  u public.mdu_ultimas%rowtype;
  v smallint[];
begin
  select * into u from public.mdu_ultimas where sala_id=p_sala;
  if cardinality(u.monton)<p_cuantas then
    u.monton:=u.monton||coalesce((select array_agg(x order by random()) from unnest(u.mesa[1:cardinality(u.mesa)-1]) x),'{}');
    u.mesa:=u.mesa[cardinality(u.mesa):cardinality(u.mesa)];
  end if;
  v:=u.monton[1:p_cuantas];
  update public.mdu_ultimas set monton=u.monton[p_cuantas+1:],mesa=u.mesa where sala_id=p_sala;
  update public.mdu_naipes set cartas=cartas||v where jugador_id=p_jugador;
  return v;
end;
$$;

-- Reparte siete a cada quien y voltea un número.
create or replace function private.mdu_nueva_mano(p_sala uuid,p_mano integer,p_empieza uuid default null)
returns void language plpgsql volatile set search_path='' as $$
declare
  v_orden uuid[];
  v_n integer;
  v_primera smallint;
  v_baraja smallint[];
begin
  select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null and not ausente;
  if coalesce(cardinality(v_orden),0)<2 then
    select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  end if;
  v_n:=coalesce(cardinality(v_orden),0);
  if v_n<2 then perform private.mdu_terminar(p_sala); return; end if;

  select x into v_primera from generate_series(0,95) x where private.mdu_naipe_valor(x)<=9 order by random() limit 1;
  select array_agg(x order by random()) into v_baraja from generate_series(0,103) x where x<>v_primera;
  delete from public.mdu_naipes where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  insert into public.mdu_naipes(jugador_id,cartas) select v_orden[i],v_baraja[i*7-6:i*7] from generate_series(1,v_n) i;
  insert into public.mdu_ultimas(sala_id,mano,de,fase,monton,mesa,color,orden,turno,paso)
  values(p_sala,p_mano,3,'jugar',v_baraja[v_n*7+1:],array[v_primera],private.mdu_naipe_color(v_primera),v_orden,
    case when p_empieza=any(v_orden) then p_empieza else v_orden[1+floor(random()*v_n)::integer] end,1)
  on conflict (sala_id) do update set mano=excluded.mano,fase=excluded.fase,monton=excluded.monton,mesa=excluded.mesa,color=excluded.color,orden=excluded.orden,
    turno=excluded.turno,sentido=1,robada=null,callado=null,desde=now(),paso=mdu_ultimas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,quedan='{}',puntos='{}';
end;
$$;

-- Alguien se quedó sin cartas: 3 puntos. De tres en adelante, 1 para quien se quedó con menos. Quien se quedó con
-- más le debe a quien ganó un favor de los rápidos, sin repetir los que ya salieron en la sala.
create or replace function private.mdu_cerrar_mano(p_sala uuid,p_gano uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  u public.mdu_ultimas%rowtype;
  v_debe uuid;
  v_prenda smallint;
  v_puntos jsonb:=jsonb_build_object(p_gano,3);
begin
  select * into u from public.mdu_ultimas where sala_id=p_sala;
  select jugador_id into v_debe from public.mdu_naipes where jugador_id=any(u.orden) and jugador_id<>p_gano order by cardinality(cartas) desc,random() limit 1;
  select c.num into v_prenda from public.mdu_salas s cross join public.mdu_cartas c
    where s.id=p_sala and c.activa and c.mazo='rapida' and c.noche and c.familia in ('favor','mando','reto','carino') and c.modo in ('todos',s.modo) and (not c.picante or s.picantes)
    order by coalesce(array_position(u.prendas,c.num),0)>0,random() limit 1;
  if cardinality(u.orden)>2 then
    select v_puntos||jsonb_object_agg(jugador_id,1) into v_puntos from public.mdu_naipes
      where jugador_id=any(u.orden) and jugador_id<>p_gano and cardinality(cartas)=(select min(cardinality(cartas)) from public.mdu_naipes where jugador_id=any(u.orden) and jugador_id<>p_gano);
  end if;
  update public.mdu_ultimas set fase='resultado',turno=null,robada=null,callado=null,desde=now(),gano=p_gano,debe=v_debe,prenda=v_prenda,prendas=prendas||v_prenda,puntos=v_puntos,
    quedan=(select jsonb_object_agg(jugador_id,cardinality(cartas)) from public.mdu_naipes where jugador_id=any(u.orden))
  where sala_id=p_sala;
  update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(v_puntos) x where j.id::text=x.key;
end;
$$;

-- Desde cuándo los demás pueden seguir sin quien tiene el turno. A quien ya se le saltó se le espera menos.
create or replace function private.mdu_ultima_espera(u public.mdu_ultimas)
returns timestamptz language sql stable set search_path='' as $$
  select u.desde+case when j.ausente then interval '10 seconds' else interval '45 seconds' end from public.mdu_jugadores j where j.id=u.turno
$$;

create or replace function private.mdu_ver_ultima(p_sala uuid,p_yo uuid)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'mano',u.mano,'de',u.de,'fase',u.fase,'paso',u.paso,'turno',u.turno,'sentido',u.sentido,'color',u.color,
    'mesa',to_jsonb(u.mesa[greatest(1,cardinality(u.mesa)-2):]),'monton',cardinality(u.monton),
    'orden',to_jsonb(u.orden),'voy',p_yo=any(u.orden),
    'cuantas',(select jsonb_object_agg(n.jugador_id,cardinality(n.cartas)) from public.mdu_naipes n where n.jugador_id=any(u.orden)),
    'mias',coalesce((select to_jsonb(n.cartas) from public.mdu_naipes n where n.jugador_id=p_yo),'[]'::jsonb),
    'robada',case when u.turno=p_yo then u.robada end,'tomo',u.robada is not null,
    'callado',u.callado,'cachar',u.desde+interval '3 seconds','saltar',private.mdu_ultima_espera(u),'ultimo',u.ultimo,
    'gano',u.gano,'debe',u.debe,'prenda',u.prenda,'quedan',u.quedan,'puntos',u.puntos)
  from public.mdu_ultimas u where u.sala_id=p_sala
$$;

-- Alguien se fue a media mano: sus cartas regresan al montón y el turno sigue.
create or replace function private.mdu_ultima_sin(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  u public.mdu_ultimas%rowtype;
  v_sigue uuid;
begin
  select * into u from public.mdu_ultimas where sala_id=p_sala;
  if u.fase is distinct from 'jugar' or not p_jugador=any(u.orden) then return; end if;
  if cardinality(u.orden)<=2 then perform private.mdu_nueva_mano(p_sala,u.mano); return; end if;
  v_sigue:=case when u.turno=p_jugador then private.mdu_sigue(u,p_jugador,1) else u.turno end;
  update public.mdu_ultimas set monton=monton||coalesce((select cartas from public.mdu_naipes where jugador_id=p_jugador),'{}'),
    orden=array_remove(orden,p_jugador),callado=nullif(callado,p_jugador),
    robada=case when u.turno<>p_jugador then robada end,desde=case when u.turno=p_jugador then now() else desde end,turno=v_sigue,paso=paso+1,ultimo=null
  where sala_id=p_sala;
  delete from public.mdu_naipes where jugador_id=p_jugador;
end;
$$;

-- Todo lo que se hace en Última carta. "p_paso" es lo último que vio la persona: si la mesa ya cambió, lo que
-- hacen los demás (saltar, cachar, siguiente) no se repite.
create or replace function private.mdu_ultima(p_sala uuid,p_paso integer,p_accion text,p_naipe integer default null,p_color integer default null,p_para uuid default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  u public.mdu_ultimas%rowtype;
  v_mias smallint[];
  v_lugar integer;
  v_valor integer;
  v_n integer;
  v_lugares integer:=1;
  v_a uuid;
  v_toma integer:=0;
  v_tomadas smallint[];
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  if s.tipo is distinct from 'ultima' or coalesce(p_accion,'') not in ('jugar','tomar','pasar','cantar','cachar','saltar','siguiente') then return private.mdu_error('datos_invalidos'); end if;
  select * into u from public.mdu_ultimas where sala_id=p_sala;
  if p_accion in ('saltar','cachar','siguiente') and u.paso is distinct from p_paso then return jsonb_build_object('ok',true); end if;

  if p_accion='siguiente' then
    if u.fase<>'resultado' then return private.mdu_error('datos_invalidos'); end if;
    if u.mano>=u.de then perform private.mdu_terminar(p_sala); else perform private.mdu_nueva_mano(p_sala,u.mano+1,u.debe); end if;
    perform private.mdu_tocar(p_sala);
    return jsonb_build_object('ok',true);
  end if;
  if u.fase<>'jugar' then return private.mdu_error('mano_cerrada'); end if;

  if p_accion='saltar' then
    if u.turno=yo.id or private.mdu_ultima_espera(u)>now() then return private.mdu_error('aun_no'); end if;
    update public.mdu_jugadores set ausente=true where id=u.turno;
    if u.robada is null then v_toma:=cardinality(private.mdu_tomar(p_sala,u.turno,1)); end if;
    update public.mdu_ultimas set turno=private.mdu_sigue(u,u.turno,1),robada=null,callado=null,desde=now(),ultimo=jsonb_build_object('quien',u.turno,'que','salto','n',v_toma) where sala_id=p_sala;
  elsif not yo.id=any(u.orden) then return private.mdu_error('entras_luego');
  elsif p_accion='cantar' then
    if u.callado is distinct from yo.id then return jsonb_build_object('ok',true); end if;
    update public.mdu_ultimas set callado=null,ultimo=jsonb_build_object('quien',yo.id,'que','canto') where sala_id=p_sala;
  elsif p_accion='cachar' then
    if u.callado is null or u.callado=yo.id then return jsonb_build_object('ok',true); end if;
    if u.desde+interval '3 seconds'>now() then return private.mdu_error('aun_no'); end if;
    v_toma:=cardinality(private.mdu_tomar(p_sala,u.callado,2));
    update public.mdu_ultimas set callado=null,ultimo=jsonb_build_object('quien',yo.id,'que','cacho','a',u.callado,'n',v_toma) where sala_id=p_sala;
  elsif u.turno is distinct from yo.id then return private.mdu_error('no_es_tu_turno');
  elsif p_accion='tomar' then
    if u.robada is not null then return private.mdu_error('ya_tomaste'); end if;
    v_tomadas:=private.mdu_tomar(p_sala,yo.id,1);
    -- Si la que salió se puede jugar, se decide. Si no, pasa solo.
    if cardinality(v_tomadas)=1 and private.mdu_se_puede(u,v_tomadas[1]) then
      update public.mdu_ultimas set robada=v_tomadas[1],callado=null,desde=now(),ultimo=jsonb_build_object('quien',yo.id,'que','tomo','n',1) where sala_id=p_sala;
    else
      update public.mdu_ultimas set turno=private.mdu_sigue(u,yo.id,1),callado=null,desde=now(),ultimo=jsonb_build_object('quien',yo.id,'que','paso','n',cardinality(v_tomadas)) where sala_id=p_sala;
    end if;
  elsif p_accion='pasar' then
    if u.robada is null then return private.mdu_error('toma_primero'); end if;
    update public.mdu_ultimas set turno=private.mdu_sigue(u,yo.id,1),robada=null,desde=now(),ultimo=jsonb_build_object('quien',yo.id,'que','paso','n',0) where sala_id=p_sala;
  else
    select cartas into v_mias from public.mdu_naipes where jugador_id=yo.id;
    v_lugar:=array_position(v_mias::integer[],p_naipe);
    if v_lugar is null or (u.robada is not null and u.robada<>p_naipe) then return private.mdu_error('carta_no_es_tuya'); end if;
    if not private.mdu_se_puede(u,p_naipe) then return private.mdu_error('no_se_puede'); end if;
    v_valor:=private.mdu_naipe_valor(p_naipe);
    if v_valor>=13 and coalesce(p_color,-1) not between 0 and 3 then return private.mdu_error('falta_color'); end if;
    if v_valor=14 and (p_para is null or p_para=yo.id or not p_para=any(u.orden)) then return private.mdu_error('persona_invalida'); end if;

    v_mias:=v_mias[1:v_lugar-1]||v_mias[v_lugar+1:];
    v_n:=cardinality(v_mias);
    update public.mdu_naipes set cartas=v_mias where jugador_id=yo.id;
    if v_valor=11 then
      u.sentido:=-u.sentido;
      if cardinality(u.orden)=2 then v_lugares:=2; end if;
    end if;
    update public.mdu_ultimas set mesa=mesa||p_naipe::smallint,color=coalesce(private.mdu_naipe_color(p_naipe),p_color),sentido=u.sentido where sala_id=p_sala;
    if v_valor=10 then v_a:=private.mdu_sigue(u,yo.id,1); v_lugares:=2;
    elsif v_valor=12 then v_a:=private.mdu_sigue(u,yo.id,1); v_toma:=2; v_lugares:=2;
    elsif v_valor=14 then v_a:=p_para; v_toma:=3; end if;
    if v_toma>0 then v_toma:=cardinality(private.mdu_tomar(p_sala,v_a,v_toma)); end if;
    update public.mdu_ultimas set turno=private.mdu_sigue(u,yo.id,v_lugares),robada=null,callado=case when v_n=1 then yo.id end,desde=now(),
      ultimo=jsonb_build_object('quien',yo.id,'que','jugo','naipe',p_naipe,'color',color,'a',v_a,'n',v_toma) where sala_id=p_sala;
    if v_n=0 then perform private.mdu_cerrar_mano(p_sala,yo.id); end if;
  end if;
  update public.mdu_ultimas set paso=paso+1 where sala_id=p_sala;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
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
  if private.mdu_por_rondas(s.tipo) then perform private.mdu_nueva_ronda(p_sala,1); elsif s.tipo='ultima' then perform private.mdu_nueva_mano(p_sala,1); end if;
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
  if coalesce(p_accion,'') not in ('responder','votar','seguir','siguiente','otra') then return private.mdu_error('datos_invalidos'); end if;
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
  elsif p_accion='otra' then
    -- A quien le tocó un tema que no le dice nada, le sale otro.
    if r.fase<>'preparar' or r.quien<>yo.id or r.cartas is not null then return private.mdu_error('datos_invalidos'); end if;
    update public.mdu_rondas set carta=private.mdu_tarjeta(p_sala,r.juego),dato=private.mdu_dato(r.juego) where id=r.id;
  elsif p_accion='votar' then
    if r.fase<>'ver' then return private.mdu_error('datos_invalidos'); end if;
    update public.mdu_rondas set fase='votar',desde=now() where id=r.id;
  else
    if r.fase in ('ver','resultado') then return private.mdu_error('datos_invalidos'); end if;
    if r.juego='sintonia' and r.fase='preparar' then p_valor:=nullif(private.mdu_texto(p_valor,40),''); end if;
    if r.juego='frase' and r.fase='responder' then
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
  delete from public.mdu_naipes where jugador_id in (select id from public.mdu_jugadores where sala_id=p_sala);
  update public.mdu_salas set tipo=p_tipo,termina_en=now()+private.mdu_plazo(duracion,'partida'),turno_desde=now(),
    turno_id=case when p_tipo='verdad' then (select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null order by random() limit 1) end
  where id=p_sala;
  if private.mdu_por_rondas(p_tipo) then perform private.mdu_nueva_ronda(p_sala,1); elsif p_tipo='ultima' then perform private.mdu_nueva_mano(p_sala,1); end if;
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
    elsif s.estado='jugando' and private.mdu_por_rondas(s.tipo) then perform private.mdu_sin_alguien(p_sala,yo.id);
    elsif s.estado='jugando' and s.tipo='ultima' then perform private.mdu_ultima_sin(p_sala,yo.id); end if;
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
    'ronda',case when s.estado='jugando' and private.mdu_por_rondas(s.tipo) then private.mdu_ver_ronda(p_sala,yo.id) end,
    'ultima',case when s.estado='jugando' and s.tipo='ultima' then private.mdu_ver_ultima(p_sala,yo.id) end
  );
end;
$$;

-- ---------------------------------------------------------------- avisos al celular

-- A quien le toca preparar la carta, y a los demás cuando ya hay algo que contestar.
create or replace function private.mdu_al_cambiar_ronda()
returns trigger language plpgsql volatile set search_path='' as $$
declare
  v_quien text;
  v_uno uuid;
begin
  if new.fase='preparar' then
    perform private.mdu_avisar(new.quien,'Te toca',case new.juego when 'cuento' then 'Cuenta algo, sea verdad o puro cuento.' when 'sintonia' then 'Da una pista de tu marca secreta.'
      when 'prohibida' then 'Te toca explicar sin decir las prohibidas.' when 'mimica' then 'Te toca actuar.' else 'La bomba empieza en tu celular.' end,jsonb_build_object('dura',900));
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
drop trigger if exists mdu_avisa_ronda on public.mdu_rondas;
create trigger mdu_avisa_ronda after insert or update of fase on public.mdu_rondas for each row execute function private.mdu_al_cambiar_ronda();

create or replace function private.mdu_al_cambiar_turno()
returns trigger language plpgsql volatile set search_path='' as $$
begin
  if new.fase='jugar' and new.turno is not null then perform private.mdu_avisar(new.turno,'Te toca','Es tu turno en Última carta.',jsonb_build_object('dura',900)); end if;
  return null;
exception when others then
  raise warning 'mdu_al_cambiar_turno: %',sqlerrm;
  return null;
end;
$$;
drop trigger if exists mdu_avisa_turno on public.mdu_ultimas;
create trigger mdu_avisa_turno after update of turno on public.mdu_ultimas for each row when (new.turno is distinct from old.turno) execute function private.mdu_al_cambiar_turno();

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_ultima(p_sala uuid,p_paso integer,p_accion text,p_naipe integer default null,p_color integer default null,p_para uuid default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_ultima(p_sala,p_paso,p_accion,p_naipe,p_color,p_para) $$;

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
