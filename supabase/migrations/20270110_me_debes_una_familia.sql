-- Zafo 2.3: modo familiar, jugar por equipos, premios al final de la noche y "Esta no me gustó".
-- Va después de 20270109_me_debes_una_gente.sql y de 20270101_me_debes_una_cartas.sql (que dice cuáles cartas son solo para grandes). Se puede repetir.
begin;

-- ---------------------------------------------------------------- lo que se guarda

alter table public.mdu_cartas add column if not exists grandes boolean not null default false;
alter table public.mdu_tarjetas add column if not exists grandes boolean not null default false;

-- "familiar": para jugar con niños o abuelos. "equipos": Mímica, Palabra prohibida, ¡Basta! y Papelitos se juegan por equipos.
alter table public.mdu_salas add column if not exists familiar boolean not null default false;
alter table public.mdu_salas add column if not exists equipos boolean not null default false;
-- En qué equipo va cada quien: 0 Sol, 1 Luna.
alter table public.mdu_jugadores add column if not exists bando smallint check (bando in (0,1));
-- De qué noche es la ronda, para los premios. "equipos": {"de":[[ids],[ids]],"lleva":[n,n],"gano":[n,n]}; los de esa ronda ya no se mueven.
alter table public.mdu_rondas add column if not exists noche integer;
alter table public.mdu_rondas add column if not exists equipos jsonb;
-- Cómo acabaron los equipos en ese juego: {"de":[[ids],[ids]],"total":[n,n]}.
alter table public.mdu_noches add column if not exists equipos jsonb;

-- Las preguntas que a alguien no le gustaron. No salen en ninguna sala donde esté esa persona, y nos dice cuáles están malas.
create table if not exists public.mdu_no_gusta (
  user_id uuid not null references auth.users(id) on delete cascade,
  de text not null check (de in ('tarjeta','carta')),
  num smallint not null,
  en timestamptz not null default now(),
  primary key (user_id,de,num)
);
do $$
begin
  alter table public.mdu_no_gusta enable row level security;
  revoke all on public.mdu_no_gusta from public,anon,authenticated;
  if not exists(select 1 from pg_catalog.pg_policies where schemaname='public' and tablename='mdu_no_gusta') then
    create policy "sin acceso directo" on public.mdu_no_gusta for all to anon,authenticated using (false) with check (false);
  end if;
end $$;

-- ---------------------------------------------------------------- qué cartas salen

-- Las que no le gustaron a alguien de la sala.
create or replace function private.mdu_malas(p_sala uuid,p_de text)
returns setof smallint language sql stable set search_path='' as $$
  select d.num from public.mdu_no_gusta d join public.mdu_jugadores j on j.user_id=d.user_id where j.sala_id=p_sala and j.salio_en is null and d.de=p_de
$$;
-- Los que no van en modo familiar: los de cama y Paranoia.
create or replace function private.mdu_de_grandes(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(private.mdu_es_caliente(p_tipo) or p_tipo='paranoia',false) $$;

-- Una que no le gustó a alguien se va hasta el final: solo sale si ya no queda ninguna otra.
create or replace function private.mdu_tarjetas(p_sala uuid,p_mazo text,p_cuantas integer,p_grupo text,p_nivel integer)
returns smallint[] language sql volatile set search_path='' as $$
  with vistas as (
    select c.carta,count(*) as veces from public.mdu_rondas r cross join lateral unnest(coalesce(r.cartas,array[r.carta])) as c(carta)
    where r.sala_id in (select a.sala_id from public.mdu_jugadores a
      where a.user_id in (select b.user_id from public.mdu_jugadores b where b.sala_id=p_sala and b.salio_en is null))
    group by c.carta), peso as (select 2.3*count(*) filter (where temporada is not null)/greatest(1,count(*) filter (where temporada is null)) as w from public.mdu_tarjetas where mazo=p_mazo and activa)
  select array_agg(x.num) from (
    select t.num
    from public.mdu_salas s cross join public.mdu_tarjetas t left join vistas v on v.carta=t.num
    where s.id=p_sala and t.activa and t.mazo=p_mazo and t.modo in ('todos',s.modo) and (not t.picante or (s.picantes and t.nivel<=s.nivel)) and not (s.familiar and t.grandes)
      and (p_grupo is null or t.grupo=p_grupo) and (p_nivel is null or t.nivel=p_nivel)
    order by t.num in (select private.mdu_malas(p_sala,'tarjeta')),coalesce(v.veces,0),random()*case when t.temporada is null then 1 else (select w from peso) end
    limit p_cuantas) x
$$;
create or replace function private.mdu_escoger(p_sala uuid,p_familia text)
returns smallint language sql volatile set search_path='' as $$
  select c.num
  from public.mdu_salas s cross join public.mdu_cartas c
  where s.id=p_sala and c.activa
    and c.modo in ('todos',s.modo)
    and (not c.picante or (s.picantes and c.nivel<=s.nivel))
    and not (s.familiar and c.grandes)
    and (s.duracion<>'noche' or c.noche)
    and (c.mazo='turno')=(s.tipo is not distinct from 'verdad')
    and (s.tipo is distinct from 'turbo' or c.mazo='rapida')
    and (s.tipo is distinct from 'caliente' or (c.picante and c.nivel>=s.nivel-1) or c.familia='verde')
    and (s.tipo is not null or c.num<=150)
    and (c.num<>145 or private.mdu_activos(p_sala)>=3)
    and case when p_familia='accion' then c.familia<>'verde' else c.familia=p_familia end
  order by
    c.num in (select private.mdu_malas(p_sala,'carta')),
    (select count(*) from public.mdu_manos m where m.sala_id=p_sala and m.carta=c.num)
      +(select count(*) from public.mdu_jugadas g where g.sala_id=p_sala and g.carta=c.num and g.estado in ('lanzada','aceptada','por_confirmar')),
    (select count(*) from public.mdu_jugadas g where g.sala_id=p_sala and (g.carta=c.num or g.respuesta=c.num)),
    random()*case when c.temporada is null then 1 else 0.07 end
  limit 1
$$;
create or replace function private.mdu_prenda(p_sala uuid,p_ya smallint[])
returns smallint language sql volatile set search_path='' as $$
  select c.num from public.mdu_salas s cross join public.mdu_cartas c
  where s.id=p_sala and c.activa and c.mazo='rapida' and c.noche and c.familia in ('favor','mando','reto','carino') and c.modo in ('todos',s.modo) and (not c.picante or (s.picantes and c.nivel<=s.nivel)) and not (s.familiar and c.grandes)
  order by coalesce(array_position(p_ya,c.num),0)>0,random() limit 1
$$;
-- Las que escribió el grupo no salen en modo familiar: nadie las revisó.
create or replace function private.mdu_propia_de(p_sala uuid,p_mazo text,p_faltan integer)
returns text language plpgsql volatile set search_path='' as $$
declare
  v_ids bigint[];
  v_cual bigint;
  v_van uuid[];
  v_toca double precision;
  v_texto text;
begin
  if p_mazo not in ('nunca','probable','paranoia','fondo','pregunta','reto') or (select familiar from public.mdu_salas where id=p_sala) then return null; end if;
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
-- ---------------------------------------------------------------- equipos

-- Quién va en cada equipo: a quien no tiene le toca el que lleve menos gente, y ninguno se queda con una sola persona.
create or replace function private.mdu_bandos(p_sala uuid)
returns jsonb language plpgsql volatile set search_path='' as $$
declare
  v_id uuid;
  v_a integer;
  v_b integer;
begin
  for v_id in select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null and bando is null order by random() loop
    select count(*) filter (where bando=0),count(*) filter (where bando=1) into v_a,v_b from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
    update public.mdu_jugadores set bando=case when v_a<v_b or (v_a=v_b and random()<0.5) then 0 else 1 end where id=v_id;
  end loop;
  loop
    select count(*) filter (where bando=0),count(*) filter (where bando=1) into v_a,v_b from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
    exit when v_a+v_b<4 or least(v_a,v_b)>=2;
    update public.mdu_jugadores set bando=1-bando where id=(select id from public.mdu_jugadores where sala_id=p_sala and salio_en is null and bando=case when v_a<2 then 1 else 0 end order by unido_en desc limit 1);
  end loop;
  return jsonb_build_array(
    coalesce((select jsonb_agg(id order by unido_en) from public.mdu_jugadores where sala_id=p_sala and salio_en is null and bando=0),'[]'::jsonb),
    coalesce((select jsonb_agg(id order by unido_en) from public.mdu_jugadores where sala_id=p_sala and salio_en is null and bando=1),'[]'::jsonb));
end;
$$;
create or replace function private.mdu_en_equipos(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(p_tipo in ('prohibida','mimica','basta'),false) $$;
-- Cuánto lleva cada equipo, contando esta ronda.
create or replace function private.mdu_llevan(p_equipos jsonb)
returns jsonb language sql immutable set search_path='' as $$
  select jsonb_build_array((p_equipos->'lleva'->>0)::integer+coalesce((p_equipos->'gano'->>0)::integer,0),(p_equipos->'lleva'->>1)::integer+coalesce((p_equipos->'gano'->>1)::integer,0))
$$;

-- Los equipos de la sala: prenderlos, apagarlos, revolverlos o pasarse al otro. Lo que cambie a media partida cuenta desde la siguiente ronda.
create or replace function private.mdu_equipos(p_sala uuid,p_que text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  if coalesce(p_que,'') not in ('si','no','revolver','cambiarme') then return private.mdu_error('datos_invalidos'); end if;
  if (select modo from public.mdu_salas where id=p_sala)<>'amigos' then return private.mdu_error('solo_amigos'); end if;
  if p_que in ('si','no') then update public.mdu_salas set equipos=p_que='si' where id=p_sala; end if;
  if p_que='revolver' then
    update public.mdu_jugadores j set bando=x.b from (select id,(row_number() over (order by random())+floor(random()*2)::integer)%2 as b from public.mdu_jugadores where sala_id=p_sala and salio_en is null) x where j.id=x.id;
  elsif p_que='cambiarme' then update public.mdu_jugadores set bando=1-coalesce(bando,0) where id=yo.id; end if;
  if p_que='si' then perform private.mdu_bandos(p_sala); end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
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
  if s.equipos then perform private.mdu_bandos(s.id); end if;
  perform private.mdu_tocar(s.id);
  return jsonb_build_object('ok',true,'sala',s.id,'codigo',s.codigo);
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
-- ---------------------------------------------------------------- las rondas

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

  v_de:=coalesce(p_de,case when v_quien is not null and v_equipos is not null then 2*greatest(3,jsonb_array_length(v_e->0),jsonb_array_length(v_e->1)) end,case s.tipo when 'impostor' then 5 when 'frase' then 8 when 'probable' then 12 when 'nunca' then 15 when 'conoces' then ceil(10.0/v_n)*v_n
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
  insert into public.mdu_rondas(sala_id,num,va,de,juego,carta,cartas,dato,van,quien,empieza,secreto,propia,noche,equipos,fase)
  values(p_sala,(select coalesce(max(num),0)+1 from public.mdu_rondas where sala_id=p_sala),p_va,
    v_de,s.tipo,case when s.tipo<>'dibujado' then v_cartas[1] end,case when s.tipo in ('prohibida','mimica','dibujado') then v_cartas end,v_dato,v_van,v_quien,
    case when s.tipo='impostor' then v_van[1+floor(random()*v_n)::integer] end,v_secreto,v_propia,s.noche,v_equipos,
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
        and not exists(select 1 from unnest(string_to_array(p_valor,',')) l where l<>'' and not (l='si' and r.equipos is not null) and (l=r.quien::text or not exists(select 1 from unnest(r.van) x where x::text=l)))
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
    if r.equipos is not null then
      -- Por equipos, cada palabra es un punto para todo el equipo.
      v_hay:=cardinality(array_remove(v_lista,''));
      update public.mdu_rondas set equipos=equipos||jsonb_build_object('gano',case when r.equipos->'de'->0 ? r.quien::text then jsonb_build_array(v_hay,0) else jsonb_build_array(0,v_hay) end) where id=r.id;
      select jsonb_object_agg(x,v_hay) into v_puntos from jsonb_array_elements_text(r.equipos->'de'->case when r.equipos->'de'->0 ? r.quien::text then 0 else 1 end) x where v_hay>0;
    else select jsonb_object_agg(x.quien,x.n) into v_puntos from (
      select y.quien,count(*) as n from unnest(v_lista) l cross join lateral (values(l),(r.quien::text)) y(quien) where l<>'' group by y.quien) x; end if;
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
-- En ¡Basta! por equipos, lo que se repite dentro del mismo equipo no baja de valor, y para tachar se cuenta a los del otro.
create or replace function private.mdu_basta_vale(r public.mdu_rondas)
returns table(jugador uuid,i integer,palabra text,vale integer) language sql stable set search_path='' as $$
  with p as (
    select a.jugador_id as jugador,x.o::integer as i,x.t as palabra,private.mdu_norma(x.t) as n
    from public.mdu_respuestas a cross join lateral jsonb_array_elements_text(a.valor::jsonb) with ordinality x(t,o)
    where a.ronda_id=r.id and a.fase='entregar'),
  t as (select c.t,count(*) as n from public.mdu_respuestas a cross join lateral unnest(string_to_array(a.valor,',')) c(t) where a.ronda_id=r.id and a.fase='tachas' and c.t<>'' group by c.t),
  v as (select p.*,p.n<>'' and left(translate(lower(p.palabra),'áéíóúü','aeiouu'),1)=lower(private.mdu_letra(r.dato))
      and coalesce((select t.n from t where t.t=p.jugador||':'||p.i),0)*2<=(select case when r.equipos is null then count(*)-1 else count(*) filter (where (r.equipos->'de'->0 ? h.jugador_id::text)<>(r.equipos->'de'->0 ? p.jugador::text)) end from public.mdu_respuestas h where h.ronda_id=r.id and h.fase='entregar') as sirve from p)
  select v.jugador,v.i,v.palabra,case when not v.sirve then 0 when exists(select 1 from v o where o.i=v.i and o.jugador<>v.jugador and o.sirve and o.n=v.n and (r.equipos is null or (r.equipos->'de'->0 ? o.jugador::text)<>(r.equipos->'de'->0 ? v.jugador::text))) then 5 else 10 end from v
$$;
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
  v_hojas integer[];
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
  if r.juego='basta' and r.equipos is not null then
    -- La hoja del equipo es lo mejor que puso en cada columna. Gana la que junte más; si quedan iguales, ganan los dos.
    select array_agg(coalesce(n,0) order by e) into v_hojas from generate_series(0,1) e left join (
      select b,sum(vale) as n from (select case when r.equipos->'de'->0 ? jugador::text then 0 else 1 end as b,i,max(vale) as vale from private.mdu_basta_vale(r) group by 1,2) c group by b) h on h.b=e;
    update public.mdu_rondas set equipos=equipos||jsonb_build_object('hojas',to_jsonb(v_hojas),'gano',jsonb_build_array(case when v_hojas[1]>0 and v_hojas[1]>=v_hojas[2] then 3 else 0 end,case when v_hojas[2]>0 and v_hojas[2]>=v_hojas[1] then 3 else 0 end)) where id=r.id;
    select coalesce(jsonb_object_agg(x,3),'{}') into v_puntos from generate_series(0,1) e cross join lateral jsonb_array_elements_text(r.equipos->'de'->e) x where v_hojas[e+1]>0 and v_hojas[e+1]>=v_hojas[2-e];
  elsif r.juego='basta' then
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
    'desde',r.desde,'equipos',r.equipos,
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
-- ---------------------------------------------------------------- la sala

-- Modo familiar: lo prende o apaga cualquiera. Quita el alcohol, el ligue, las preguntas incómodas y las que escribió el grupo, también las que ya estaban en la mesa.
create or replace function private.mdu_familiar(p_sala uuid,p_si boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  r public.mdu_rondas%rowtype;
  v record;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  p_si:=coalesce(p_si,false);
  if p_si and s.modo<>'amigos' then return private.mdu_error('solo_amigos'); end if;
  if p_si and s.estado<>'terminada' and private.mdu_de_grandes(s.tipo) then return private.mdu_error('familia_no'); end if;
  update public.mdu_salas set familiar=p_si,tragos=tragos and not p_si,lista=case when p_si then array(select x from unnest(lista) with ordinality y(x,o) where not private.mdu_de_grandes(x) order by o) else lista end where id=p_sala;
  if p_si and s.estado='jugando' then
    for v in select m.id,m.jugador_id,c.familia from public.mdu_manos m join public.mdu_cartas c on c.num=m.carta where m.sala_id=p_sala and c.grandes loop
      delete from public.mdu_manos where id=v.id;
      perform private.mdu_robar(p_sala,v.jugador_id,v.familia);
    end loop;
    delete from public.mdu_remates m using public.mdu_jugadores j,public.mdu_tarjetas t where j.id=m.jugador_id and j.sala_id=p_sala and t.num=m.carta and t.grandes;
    if s.tipo='verdad' then
      update public.mdu_jugadas g set estado='terminada',cerrada_en=clock_timestamp() from public.mdu_cartas c where g.sala_id=p_sala and g.estado='aceptada' and c.num=g.carta and (c.grandes or g.propia is not null);
    elsif private.mdu_por_rondas(s.tipo) then
      r:=private.mdu_ultima_ronda(p_sala);
      if r.fase<>'resultado' and (r.propia is not null or exists(select 1 from public.mdu_tarjetas t where t.grandes and (t.num=r.carta or t.num=any(coalesce(r.cartas,'{}'))))
        or (r.juego='frase' and exists(select 1 from unnest(r.van) x where (select count(*) from public.mdu_remates where jugador_id=x)<5))) then perform private.mdu_nueva_ronda(p_sala,r.va,r.de); end if;
    elsif s.tipo='memorama' and exists(select 1 from public.mdu_mesas m join public.mdu_cartas c on c.num=any(m.monton) where m.sala_id=p_sala and m.fase='jugar' and c.grandes) then
      perform private.mdu_mesa_mano(p_sala,(select mano from public.mdu_mesas where sala_id=p_sala));
    end if;
    update public.mdu_mesas m set prenda=private.mdu_prenda(p_sala,m.prendas) from public.mdu_cartas c where m.sala_id=p_sala and c.num=m.prenda and c.grandes;
  end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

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
  if p_si and s.familiar then return private.mdu_error('familia_tragos'); end if;
  update public.mdu_salas set tragos=coalesce(p_si,false) where id=p_sala;
  perform private.mdu_tocar(p_sala);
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
  if s.familiar and exists(select 1 from unnest(p_tipos) x where private.mdu_de_grandes(x)) then return private.mdu_error('familia_no'); end if;
  update public.mdu_salas set lista=p_tipos where id=p_sala;
  perform private.mdu_tocar(p_sala);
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
  r:=private.mdu_crear_sala(yo.nombre,s.modo,s.duracion,s.tipo);
  if (r->>'ok')::boolean then
    update public.mdu_salas set revancha_id=(r->>'sala')::uuid,rev=rev+1 where id=p_sala;
    update public.mdu_salas set titulo=s.titulo,familiar=s.familiar,equipos=s.equipos where id=(r->>'sala')::uuid;
  end if;
  return r;
end;
$$;
-- "Esta no me gustó" (o siempre sí). Se guarda en la cuenta de quien la tocó. Las de cama no se apuntan nunca.
create or replace function private.mdu_no_me_gusta(p_tarjetas smallint[],p_cartas smallint[],p_si boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  p_tarjetas:=coalesce(p_tarjetas,'{}'); p_cartas:=coalesce(p_cartas,'{}');
  if cardinality(p_tarjetas)+cardinality(p_cartas) not between 1 and 300 then return private.mdu_error('datos_invalidos'); end if;
  if p_si is not false then
    insert into public.mdu_no_gusta(user_id,de,num)
      select v_user,'tarjeta',num from public.mdu_tarjetas where num=any(p_tarjetas) and not picante union all select v_user,'carta',num from public.mdu_cartas where num=any(p_cartas) and not picante
      on conflict do nothing;
  else delete from public.mdu_no_gusta where user_id=v_user and ((de='tarjeta' and num=any(p_tarjetas)) or (de='carta' and num=any(p_cartas))); end if;
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- la noche

create or replace function private.mdu_anotar(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  v_puntos jsonb;
  v_e jsonb;
  v_t integer[];
begin
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' or not private.mdu_juntos(s.tipo) or s.tipo in ('fondo','ardientes','antojos') or private.mdu_activos(p_sala)<2 then return; end if;
  select r.equipos into v_e from public.mdu_rondas r where r.id=(private.mdu_ultima_ronda(p_sala)).id and r.juego=s.tipo and r.equipos is not null;
  if v_e is not null then
    -- Por equipos todos acaban con lo que juntó su equipo: 3 puntos de la noche a los que ganaron y 1 a los otros.
    v_t:=array(select x::integer from jsonb_array_elements_text(private.mdu_llevan(v_e)) with ordinality y(x,o) order by o);
    update public.mdu_jugadores j set puntos=v_t[case when v_e->'de'->0 ? j.id::text then 1 else 2 end] where j.sala_id=p_sala and j.salio_en is null and v_e->'de' @> jsonb_build_array(jsonb_build_array(j.id));
    select jsonb_object_agg(x,case when v_t[e+1]=greatest(v_t[1],v_t[2]) then 3 else 1 end) into v_puntos
      from generate_series(0,1) e cross join lateral jsonb_array_elements_text(v_e->'de'->e) x where v_t[e+1]>0 and exists(select 1 from public.mdu_jugadores where id::text=x and salio_en is null);
    v_e:=jsonb_build_object('de',v_e->'de','total',to_jsonb(v_t));
  else select jsonb_object_agg(x.id,4-x.lugar) filter (where x.lugar<=3 and x.puntos>0) into v_puntos
  from (select id,puntos,rank() over (order by puntos desc,cumplidas desc) as lugar from public.mdu_jugadores where sala_id=p_sala and salio_en is null) x; end if;
  if v_puntos is null then return; end if;
  insert into public.mdu_noches(sala_id,noche,num,tipo,puntos,equipos)
  values(p_sala,s.noche,(select coalesce(max(num),0)+1 from public.mdu_noches where sala_id=p_sala and noche=s.noche),s.tipo,v_puntos,v_e);
end;
$$;
-- Lo que hizo cada quien en la noche, en números: {"id":{"confeso":5,...}}. El celular le pone a cada quien su premio (src/premios.ts).
-- Nada de los juegos de cama entra aquí.
create or replace function private.mdu_hazanas(p_sala uuid,p_noche integer)
returns jsonb language sql stable set search_path='' as $$
  with r as (select * from public.mdu_rondas where sala_id=p_sala and noche=p_noche and fase='resultado' and not private.mdu_es_caliente(juego)),
  a as (select r.juego,r.quien,r.equipos,a.ronda_id,a.jugador_id,a.fase,a.valor from r join public.mdu_respuestas a on a.ronda_id=r.id),
  p as (select r.juego,r.quien,private.mdu_uuid(x.key) as jugador,x.value::integer as n from r cross join lateral jsonb_each_text(r.puntos) x where r.juego in ('impostor','sintonia','frase','basta','piensen','dibujado')),
  -- Cada palabra de Mímica y Palabra prohibida, con quién la adivinó.
  w as (select a.juego,a.quien,l from a cross join lateral unnest(string_to_array(a.valor,',')) l where a.juego in ('prohibida','mimica') and a.fase='jugar' and l<>''),
  v as (select a.ronda_id,a.valor from a where (a.juego='cuento' and a.fase='preparar') or (a.juego='conoces' and a.jugador_id=a.quien)),
  g as (select j.para,j.estado,c.familia from public.mdu_jugadas j join public.mdu_cartas c on c.num=j.carta
    where j.sala_id=p_sala and c.familia in ('pregunta','reto') and j.creada_en>coalesce((select max(jugado_en) from public.mdu_noches where sala_id=p_sala and noche<p_noche),'-infinity')),
  h(jugador,que,n) as (
    select jugador_id,case valor when 'si' then 'confeso' else 'santo' end,count(*) from a where juego='nunca' group by 1,2
    union all select private.mdu_uuid(valor),'votado',count(*) from a where juego='probable' group by 1
    union all select private.mdu_uuid(valor),'nombrado',count(*) from a where juego='paranoia' and fase='preparar' group by 1
    union all select case when a.valor=v.valor then a.jugador_id else a.quien end,case when a.valor=v.valor then 'olfato' else 'engano' end,count(*) from a join v using (ronda_id) where a.juego='cuento' and a.fase='responder' group by 1,2
    union all select jugador_id,'olfato',count(*) from a where juego='impostor' and fase='votar' and valor=quien::text group by 1
    union all select jugador,'engano',count(*) from p where juego='impostor' and jugador=quien and n=3 group by 1
    union all select case when a.valor=v.valor then a.jugador_id else a.quien end,case when a.valor=v.valor then 'conoce' else 'misterio' end,count(*) from a join v using (ronda_id) where a.juego='conoces' and a.jugador_id<>a.quien group by 1,2
    union all select quien,case juego when 'mimica' then 'actua' else 'explica' end,count(*) from w group by 1,2
    union all select private.mdu_uuid(l),'adivina',count(*) from w where l<>'si' group by 1
    union all select private.mdu_uuid(valor),'bomba',count(*) from a where juego='bomba' and fase='jugar' group by 1
    union all select quien,case dato when 1 then 'rapidez' else 'lento' end,count(*) from r where juego='tres' group by 1,2
    union all select jugador,case juego when 'sintonia' then 'sintonia' when 'frase' then 'chiste' when 'dibujado' then 'estrellas' when 'basta' then 'letras' when 'piensen' then case when n<0 then 'oveja' else 'rebano' end end,
      sum(case when juego='basta' then 1 else abs(n) end) from p where juego<>'impostor' group by 1,2
    union all select para,case when estado='pasada' then 'paso' when familia='reto' then 'valiente' else 'sincero' end,count(*) from g where estado in ('pasada','cumplida') group by 1,2
    union all select private.mdu_uuid(x.key),case x.value when '3' then 'gano' when '2' then 'segundo' else 'tercero' end,count(*) from public.mdu_noches n cross join lateral jsonb_each_text(n.puntos) x where n.sala_id=p_sala and n.noche=p_noche group by 1,2)
  select coalesce(jsonb_object_agg(y.jugador,y.de),'{}'::jsonb) from (
    select jugador,jsonb_object_agg(que,n) as de from (select jugador,que,sum(n) as n from h where jugador is not null and que is not null group by jugador,que) z group by jugador) y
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
      'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'tipo',coalesce(s.tipo,'clasico'),'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,'tragos',s.tragos,'familiar',s.familiar,'equipos',s.equipos,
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

create or replace function public.mdu_familiar(p_sala uuid,p_si boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_familiar(p_sala,p_si) $$;
create or replace function public.mdu_equipos(p_sala uuid,p_que text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_equipos(p_sala,p_que) $$;
create or replace function public.mdu_no_me_gusta(p_tarjetas smallint[],p_cartas smallint[],p_si boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_no_me_gusta(p_tarjetas,p_cartas,p_si) $$;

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
