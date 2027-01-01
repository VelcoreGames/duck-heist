-- Zafo 2.1: la noche de juegos (tabla que suma, lista de juegos y campeón), las caras, las reacciones y las preguntas del grupo.
-- Va después de 20270107_me_debes_una_sin_fichas.sql. Se puede aplicar cuantas veces haga falta: no toca salas ni partidas.
begin;

-- ---------------------------------------------------------------- lo que se guarda

-- La noche de la sala: cuál va, si ya se dijo quién ganó, los juegos que siguen y si se detuvo el paso solo al siguiente.
alter table public.mdu_salas add column if not exists noche integer not null default 1;
alter table public.mdu_salas add column if not exists noche_fin timestamptz;
alter table public.mdu_salas add column if not exists lista text[] not null default '{}';
alter table public.mdu_salas add column if not exists pausa boolean not null default false;

-- Un renglón por cada juego que llegó al podio, con lo que se llevó cada quien para la noche.
create table if not exists public.mdu_noches (
  sala_id uuid not null references public.mdu_salas(id) on delete cascade,
  noche integer not null,
  num integer not null,
  tipo text not null,
  puntos jsonb not null default '{}',
  jugado_en timestamptz not null default now(),
  primary key (sala_id,noche,num)
);

-- La cara de cada quien y lo último con lo que reaccionó.
alter table public.mdu_jugadores add column if not exists cara smallint check (cara between 0 and 19);
alter table public.mdu_jugadores add column if not exists gesto smallint check (gesto between 1 and 6);
alter table public.mdu_jugadores add column if not exists gesto_en timestamptz;

-- Las preguntas que escribe la gente. Son de quien las escribió: salen en las salas donde está esa persona, y solo en las del mismo
-- modo, para que lo escrito con amistades no le salga con su pareja. "vista_por" es quién ya la vio.
create table if not exists public.mdu_propias (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  modo text not null check (modo in ('pareja','amigos')),
  mazo text not null check (mazo in ('nunca','probable','paranoia','fondo','pregunta','reto')),
  texto text not null check (char_length(texto) between 8 and 140),
  vista_por uuid[] not null default '{}',
  creada_en timestamptz not null default now()
);
create index if not exists mdu_propias_de_quien_idx on public.mdu_propias(user_id,modo,mazo);
-- El texto se copia a la ronda: si luego la borran, la que ya está en la mesa no cambia.
alter table public.mdu_rondas add column if not exists propia text;
alter table public.mdu_jugadas add column if not exists propia text;

do $$
declare v text;
begin
  foreach v in array array['mdu_noches','mdu_propias'] loop
    execute format('alter table public.%I enable row level security',v);
    execute format('revoke all on public.%I from public,anon,authenticated',v);
    execute format('drop policy if exists "sin acceso directo" on public.%I',v);
    execute format('create policy "sin acceso directo" on public.%I for all to anon,authenticated using (false) with check (false)',v);
  end loop;
end $$;

-- ---------------------------------------------------------------- la noche

-- Anota el juego que se acaba. Tres puntos al primer lugar, dos al segundo y uno al tercero; los empatados se llevan lo mismo.
-- En los de platicar nadie gana, y un juego sin puntos no cuenta.
create or replace function private.mdu_anotar(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_puntos jsonb;
begin
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' or not private.mdu_juntos(s.tipo) or s.tipo in ('fondo','ardientes','antojos') or private.mdu_activos(p_sala)<2 then return; end if;
  select jsonb_object_agg(x.id,4-x.lugar) filter (where x.lugar<=3 and x.puntos>0) into v_puntos
  from (select id,puntos,rank() over (order by puntos desc,cumplidas desc) as lugar from public.mdu_jugadores where sala_id=p_sala and salio_en is null) x;
  if v_puntos is null then return; end if;
  insert into public.mdu_noches(sala_id,noche,num,tipo,puntos)
  values(p_sala,s.noche,(select coalesce(max(num),0)+1 from public.mdu_noches where sala_id=p_sala and noche=s.noche),s.tipo,v_puntos);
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
  perform private.mdu_levantar(p_sala);
  perform private.mdu_anotar(p_sala);
  update public.mdu_salas set estado='terminada',termina_en=least(termina_en,now()),rev=rev+1 where id=p_sala;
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
    update public.mdu_salas set tipo=p_tipo,lista=array_remove(lista,p_tipo),rev=rev+1 where id=p_sala;
    return jsonb_build_object('ok',true);
  end if;
  if private.mdu_activos(p_sala)<private.mdu_minimo(p_tipo) then return private.mdu_error(private.mdu_falta_gente(p_tipo)); end if;
  if private.mdu_activos(p_sala)>private.mdu_maximo(p_tipo) then return private.mdu_error('sobran'); end if;
  if private.mdu_es_caliente(p_tipo) and not s.picantes then return private.mdu_error('falta_aceptar'); end if;

  -- Las fichas que se llevaban se vuelven puntos antes de cambiar.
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
  if private.mdu_por_rondas(p_tipo) then perform private.mdu_nueva_ronda(p_sala,1); elsif private.mdu_de_naipes(p_tipo) then perform private.mdu_nueva_mano(p_sala,1); elsif private.mdu_de_mesa(p_tipo) then perform private.mdu_mesa_mano(p_sala,1); end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Los juegos que siguen. Cada quien en la sala la puede armar; los calientes no entran, para que no empiecen solos.
create or replace function private.mdu_lista(p_sala uuid,p_tipos text[])
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  p_tipos:=coalesce(p_tipos,'{}');
  if not coalesce(private.mdu_juntos(s.tipo),false) or cardinality(p_tipos)>12 or cardinality(p_tipos)<>(select count(distinct x) from unnest(p_tipos) x)
    or exists(select 1 from unnest(p_tipos) x where not coalesce(private.mdu_juntos(x),false) or private.mdu_es_caliente(x)) then return private.mdu_error('datos_invalidos'); end if;
  if s.modo='pareja' and exists(select 1 from unnest(p_tipos) x where private.mdu_minimo(x)>2) then return private.mdu_error('solo_amigos'); end if;
  update public.mdu_salas set lista=p_tipos where id=p_sala;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- 'campeon' cierra la noche, 'seguir' la vuelve a abrir y 'pausa' detiene el paso solo al juego que sigue.
create or replace function private.mdu_noche(p_sala uuid,p_accion text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if coalesce(p_accion,'') not in ('campeon','seguir','pausa') then return private.mdu_error('datos_invalidos'); end if;
  -- Si alguien ya empezó otro juego, lo que se tocó en el podio ya no aplica.
  if s.estado<>'terminada' then return jsonb_build_object('ok',true); end if;
  if p_accion='campeon' then
    if not exists(select 1 from public.mdu_noches where sala_id=p_sala and noche=s.noche) then return private.mdu_error('datos_invalidos'); end if;
    update public.mdu_salas set noche_fin=coalesce(noche_fin,now()),lista='{}' where id=p_sala;
  elsif p_accion='seguir' then update public.mdu_salas set noche_fin=null where id=p_sala;
  else update public.mdu_salas set pausa=true where id=p_sala; end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- caras y reacciones

-- Al entrar le toca una cara que nadie más traiga.
create or replace function private.mdu_poner_cara()
returns trigger language plpgsql volatile set search_path='' as $$
begin
  if new.cara is null then
    select x into new.cara from generate_series(0,19) x where not exists(select 1 from public.mdu_jugadores j where j.sala_id=new.sala_id and j.salio_en is null and j.cara=x) order by random() limit 1;
  end if;
  return new;
end;
$$;
drop trigger if exists mdu_poner_cara on public.mdu_jugadores;
create trigger mdu_poner_cara before insert on public.mdu_jugadores for each row execute function private.mdu_poner_cara();

create or replace function private.mdu_cara(p_sala uuid,p_cara integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  if p_cara is null or p_cara not between 0 and 19 then return private.mdu_error('datos_invalidos'); end if;
  if exists(select 1 from public.mdu_jugadores where sala_id=p_sala and salio_en is null and id<>yo.id and cara=p_cara) then return private.mdu_error('cara_ocupada'); end if;
  update public.mdu_jugadores set cara=p_cara where id=yo.id;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- Las que llegan demasiado seguidas no se cuentan, para no llenar de avisos los demás celulares.
create or replace function private.mdu_reaccion(p_sala uuid,p_n integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  if p_n is null or p_n not between 1 and 6 then return private.mdu_error('datos_invalidos'); end if;
  if yo.gesto_en>clock_timestamp()-interval '700 milliseconds' then return jsonb_build_object('ok',true); end if;
  update public.mdu_jugadores set gesto=p_n,gesto_en=clock_timestamp() where id=yo.id;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- las preguntas del grupo

-- Las mías, y cuántas lleva el grupo de cada juego (sin decir cuáles ni de quién).
create or replace function private.mdu_propias(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  v_modo text;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select modo into v_modo from public.mdu_salas where id=p_sala;
  return jsonb_build_object('ok',true,
    'mias',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'mazo',p.mazo,'texto',p.texto) order by p.id desc) from public.mdu_propias p where p.user_id=yo.user_id and p.modo=v_modo),'[]'::jsonb),
    'grupo',(select count(*) from public.mdu_propias p join public.mdu_jugadores j on j.user_id=p.user_id where j.sala_id=p_sala and j.salio_en is null and p.modo=v_modo));
end;
$$;

create or replace function private.mdu_propia(p_sala uuid,p_mazo text,p_texto text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  v_modo text;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select modo into v_modo from public.mdu_salas where id=p_sala;
  p_texto:=private.mdu_texto(p_texto,140);
  if coalesce(p_mazo,'') not in ('nunca','probable','paranoia','fondo','pregunta','reto') or (v_modo='pareja' and p_mazo in ('probable','paranoia')) then return private.mdu_error('datos_invalidos'); end if;
  if char_length(p_texto)<8 or p_texto !~ '[[:alpha:]]' then return private.mdu_error('pregunta_corta'); end if;
  if exists(select 1 from public.mdu_propias where user_id=yo.user_id and modo=v_modo and mazo=p_mazo and lower(texto)=lower(p_texto)) then return private.mdu_error('pregunta_repetida'); end if;
  if (select count(*) from public.mdu_propias where user_id=yo.user_id)>=80 then return private.mdu_error('muchas_preguntas'); end if;
  insert into public.mdu_propias(user_id,modo,mazo,texto) values(yo.user_id,v_modo,p_mazo,p_texto);
  return private.mdu_propias(p_sala);
end;
$$;

create or replace function private.mdu_propia_borrar(p_sala uuid,p_id bigint)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  delete from public.mdu_propias where id=p_id and user_id=yo.user_id;
  return private.mdu_propias(p_sala);
end;
$$;

-- Una del grupo que nadie de aquí haya visto (quien la escribió no cuenta), o null para que salga una carta de las de siempre.
-- "p_faltan" es cuántas preguntas quedan en el juego: se reparten entre ellas para que salgan todas, cargadas al principio
-- porque muchas partidas se dejan a la mitad, pero sin pasar de una sí y una no mientras alcance.
create or replace function private.mdu_propia_de(p_sala uuid,p_mazo text,p_faltan integer)
returns text language plpgsql volatile set search_path='' as $$
declare
  v_ids bigint[];
  v_cual bigint;
  v_van uuid[];
  v_toca double precision;
  v_texto text;
begin
  if p_mazo not in ('nunca','probable','paranoia','fondo','pregunta','reto') then return null; end if;
  select array_agg(user_id) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  select array_agg(p.id) into v_ids from public.mdu_propias p
  where p.user_id=any(v_van) and p.mazo=p_mazo and p.modo=(select modo from public.mdu_salas where id=p_sala) and not p.vista_por && array_remove(v_van,p.user_id);
  if v_ids is null then return null; end if;
  v_toca:=cardinality(v_ids)::float/greatest(p_faltan,1);
  if random()>=greatest(v_toca,least(v_toca*2,0.5)) then return null; end if;
  v_cual:=v_ids[1+floor(random()*cardinality(v_ids))::integer];
  update public.mdu_propias set vista_por=(select array_agg(distinct x) from unnest(vista_por||v_van) x) where id=v_cual returning texto into v_texto;
  return v_texto;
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
  v_propia text;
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
  elsif s.tipo<>'lobo' then
    v_propia:=private.mdu_propia_de(p_sala,s.tipo,v_de-p_va+1);
    if v_propia is null then v_cartas:=array[private.mdu_carta_de(p_sala,s.tipo,p_va,v_de)]; end if;
  end if;
  insert into public.mdu_rondas(sala_id,num,va,de,juego,carta,cartas,dato,van,quien,empieza,secreto,propia,fase)
  values(p_sala,(select coalesce(max(num),0)+1 from public.mdu_rondas where sala_id=p_sala),p_va,
    v_de,s.tipo,case when s.tipo<>'dibujado' then v_cartas[1] end,case when s.tipo in ('prohibida','mimica','dibujado') then v_cartas end,v_dato,v_van,v_quien,
    case when s.tipo='impostor' then v_van[1+floor(random()*v_n)::integer] end,v_secreto,v_propia,
    case when s.tipo='impostor' then 'ver' when s.tipo='dibujado' then 'escribir' when s.tipo='lobo' then 'papel' when s.tipo in ('cuento','sintonia','prohibida','mimica','bomba','paranoia','tres') then 'preparar' else 'responder' end);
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
    update public.mdu_rondas set carta=private.mdu_carta_de(p_sala,r.juego,r.va,r.de),propia=null,desde=now() where id=r.id;
  elsif p_accion in ('basta','tachar','juntar','contar','estrella','pagina') then
    v_error:=private.mdu_ronda_mas(r,yo.id,p_accion,private.mdu_limpio(r,p_accion,p_valor));
    if v_error is not null then return private.mdu_error(v_error); end if;
  elsif p_accion='otra' then
    -- A quien le tocó un tema que no le dice nada, le sale otro.
    if r.fase<>'preparar' or r.quien<>yo.id or r.cartas is not null or r.juego='tres' then return private.mdu_error('datos_invalidos'); end if;
    update public.mdu_rondas set carta=private.mdu_tarjeta(p_sala,r.juego),propia=null,dato=private.mdu_dato(r.juego) where id=r.id;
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
    'propia',case when not ((r.juego='paranoia' and r.quien<>p_yo and (r.fase<>'resultado' or r.dato=0)) or (r.juego='tres' and r.fase='preparar')) then r.propia end,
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
    -- La carta dice si es pregunta o reto y cuánto vale; si le toca una del grupo, lo que se lee es esa.
    insert into public.mdu_jugadas(sala_id,carta,de,para,estado,vence_en,propia) values(p_sala,private.mdu_escoger(p_sala,p_accion),yo.id,yo.id,'aceptada',s.termina_en,private.mdu_propia_de(p_sala,p_accion,6));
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

-- Al llevarse las salas a otra cuenta, se van también sus preguntas.
create or replace function private.mdu_pase_usar(p_pase text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_viejo uuid;
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if (select count(*) from public.mdu_intentos where user_id=v_user and en>now()-interval '10 minutes')>=10 then return private.mdu_error('demasiados_intentos'); end if;
  delete from public.mdu_pases where pase=translate(regexp_replace(upper(left(coalesce(p_pase,''),40)),'[^A-Z0-9]','','g'),'0','O') and vence_en>now() returning user_id into v_viejo;
  if v_viejo is null then
    insert into public.mdu_intentos(user_id) values(v_user);
    return private.mdu_error('pase_invalido');
  end if;
  update public.mdu_jugadores j set user_id=v_user where j.user_id=v_viejo
    and not exists(select 1 from public.mdu_jugadores x where x.sala_id=j.sala_id and x.user_id=v_user);
  update public.mdu_propias set user_id=v_user where user_id=v_viejo;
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
        'creador',j.id=s.creador_id,'activo',j.salio_en is null,'cara',j.cara,
        'gesto',case when j.gesto_en>now()-interval '12 seconds' then jsonb_build_object('n',j.gesto,'en',j.gesto_en) end,'aceptaPicantes',j.acepta_picantes,'sinAlcohol',j.sin_alcohol
      ) order by j.unido_en) from public.mdu_jugadores j where j.sala_id=s.id and (j.salio_en is null or s.estado<>'espera')),
    'noche',jsonb_build_object('num',s.noche,'fin',s.noche_fin is not null,'pausa',s.pausa,'lista',to_jsonb(s.lista),
      'juegos',coalesce((select jsonb_agg(jsonb_build_object('tipo',n.tipo,'puntos',n.puntos) order by n.num) from public.mdu_noches n where n.sala_id=s.id and n.noche=s.noche),'[]'::jsonb)),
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

create or replace function public.mdu_lista(p_sala uuid,p_tipos text[])
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_lista(p_sala,p_tipos) $$;
create or replace function public.mdu_noche(p_sala uuid,p_accion text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_noche(p_sala,p_accion) $$;
create or replace function public.mdu_cara(p_sala uuid,p_cara integer)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_cara(p_sala,p_cara) $$;
create or replace function public.mdu_reaccion(p_sala uuid,p_n integer)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_reaccion(p_sala,p_n) $$;
create or replace function public.mdu_propias(p_sala uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_propias(p_sala) $$;
create or replace function public.mdu_propia(p_sala uuid,p_mazo text,p_texto text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_propia(p_sala,p_mazo,p_texto) $$;
create or replace function public.mdu_propia_borrar(p_sala uuid,p_id bigint)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_propia_borrar(p_sala,p_id) $$;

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
