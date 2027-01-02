-- Zafo 0.2.5: Conquián se destapa a mano, «Con ayuda» es un ajuste de la sala y empieza apagado, y entra Rummy 500.
-- Va después de 20270111_me_debes_una_gustos.sql. Se puede repetir.
begin;

-- ---------------------------------------------------------------- lo que se guarda

alter table public.mdu_salas drop constraint if exists mdu_salas_tipo_check, add constraint mdu_salas_tipo_check
  check (tipo in ('clasico','turbo','infinito','caliente','verdad','impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba','ultima',
    'piedad','veintiuna','siete','poker','mayor','caballos','mentirosa','burro','loteria','rey',
    'basta','paranoia','telepatia','piensen','dibujado','tres','lobo','fondo','ardientes','antojos',
    'piramide','autobus','pirinola','presidente','dudo','conquian','memorama','papelitos','rummy'));

-- "ayuda": con ella el juego prende las cartas que se pueden tirar. Es de toda la sala y empieza apagada.
alter table public.mdu_salas add column if not exists ayuda boolean not null default false;

-- ---------------------------------------------------------------- qué es Rummy

create or replace function private.mdu_mesa_nueva(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo in ('piramide','autobus','pirinola','presidente','dudo','conquian','memorama','papelitos','rummy'),false)
$$;

create or replace function private.mdu_maximo(p_tipo text)
returns integer language sql immutable set search_path='' as $$ select case p_tipo when 'telepatia' then 2 when 'conquian' then 3 when 'memorama' then 4 when 'rummy' then 8 else 10 end $$;

-- En Rummy no son manos: son los puntos a los que hay que llegar.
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
    when 'presidente' then array[2,3,5] when 'piramide' then array[1,2,3] when 'autobus' then array[1,2,3] when 'conquian' then array[1,2,4] when 'memorama' then array[1,2,3] when 'rummy' then array[200,350,500] end)[2+p_largo] as b) x
$$;

-- ---------------------------------------------------------------- con ayuda

create or replace function private.mdu_ayuda(p_sala uuid,p_si boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  update public.mdu_salas set ayuda=coalesce(p_si,false) where id=p_sala;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;
create or replace function public.mdu_ayuda(p_sala uuid,p_si boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_ayuda(p_sala,p_si) $$;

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
    update public.mdu_salas set titulo=s.titulo,familiar=s.familiar,equipos=s.equipos,largo=s.largo,ayuda=s.ayuda where id=(r->>'sala')::uuid;
  end if;
  return r;
end;
$$;

-- Lotería. Sin ayuda el botón siempre está: quien canta sin que se le haya hecho queda a la vista de todos, y espera tres cartas para volver a cantar.
create or replace function private.mdu_juega_loteria(p_sala uuid,p_yo uuid,p_accion text)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_linea integer[];
  v_van integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if p_accion='auto' then return null; end if;
  if p_accion<>'loteria' then return 'datos_invalidos'; end if;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  v_van:=private.mdu_cantadas(m);
  if v_van<a.ronda then return 'loteria_espera'; end if;
  v_linea:=private.mdu_linea(a.cartas,m.mesa[1:v_van]);
  if v_linea is null then
    -- Un celular puede ir hasta un segundo adelante: la carta que ya enseñó cuenta.
    m.desde:=m.desde-interval '1 second'; v_van:=private.mdu_cantadas(m);
    v_linea:=private.mdu_linea(a.cartas,m.mesa[1:v_van]);
  end if;
  if v_linea is null then
    if (select ayuda from public.mdu_salas where id=p_sala) then return 'sin_loteria'; end if;
    update public.mdu_asientos set ronda=least(cardinality(m.mesa),v_van+3) where jugador_id=p_yo;
    update public.mdu_mesas set ultimo=jsonb_build_object('quien',p_yo,'que','falsa') where sala_id=p_sala;
    return null;
  end if;
  update public.mdu_mesas set ultimo=null,dato=dato||jsonb_build_object('linea',to_jsonb(v_linea),'van',v_van) where sala_id=p_sala;
  perform private.mdu_cerrar_mesa(p_sala,jsonb_build_object(p_yo,3),p_yo);
  return null;
end;
$$;

-- ---------------------------------------------------------------- Conquián: la carta la destapa quien tiene el turno

create or replace function private.mdu_conquian_sale(p_sala uuid,p_de uuid)
returns void language plpgsql volatile set search_path='' as $$
begin
  if (select cardinality(monton) from public.mdu_mesas where sala_id=p_sala)=0 then
    update public.mdu_mesas set dato=dato||'{"carta":null,"tapada":false}' where sala_id=p_sala;
    perform private.mdu_cerrar_mesa(p_sala);
    return;
  end if;
  update public.mdu_mesas set turno=p_de,desde=now(),dato=dato||jsonb_build_object('carta',null,'tapada',true,'de',p_de,'origen','monton','quedan',(select count(*) from private.mdu_en_mesa(p_sala)),'tirar',false) where sala_id=p_sala;
end;
$$;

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
  -- Está tapada: primero se destapa. Por quien no contesta se destapa y se deja pasar.
  if coalesce((m.dato->>'tapada')::boolean,false) then
    if p_accion not in ('destapar','auto') then return 'falta_destapar'; end if;
    v:=private.mdu_saca(p_sala,1);
    m.dato:=m.dato||jsonb_build_object('carta',v[1],'tapada',false);
    update public.mdu_mesas set desde=now(),dato=m.dato,ultimo=jsonb_build_object('quien',p_yo,'que','destapo','naipe',v[1]) where sala_id=p_sala;
    if p_accion='destapar' then return null; end if;
  end if;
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

-- ---------------------------------------------------------------- Rummy 500

-- Las cartas van como en Presidente: primero el palo, y luego del 2 (0) al as (12). Con más de cuatro personas son dos barajas: la 52 es otra vez la 0.
-- En mdu_mesas: "monton" es el mazo, "mesa" el pozo (la última, hasta arriba) y "dato" lleva los juegos bajados con de quién es cada carta,
-- "debe" (la que se tomó de en medio del pozo y hay que usar antes que nada) y "meta". En mdu_asientos: "ronda" es lo bajado en esta mano y "fichas" lo que se lleva.

create or replace function private.mdu_rummy_puntos(p_cartas smallint[])
returns integer language sql immutable set search_path='' as $$
  select coalesce(sum(case when c%13=12 then 15 when c%13>=8 then 10 else 5 end),0)::integer from unnest(p_cartas) c
$$;

-- Las cartas en orden si hacen juego: tres o cuatro del mismo número, o tres o más seguidas del mismo palo. El as va antes del 2 o después del rey.
create or replace function private.mdu_rummy_junta(p_cartas smallint[])
returns smallint[] language sql immutable set search_path='' as $$
  select case
    when n<3 then null
    when numeros=1 then case when n<=4 then (select array_agg(c order by c%52,c) from unnest(p_cartas) c) end
    when palos>1 or numeros<n then null
    when alta-baja=n-1 then (select array_agg(c order by c%13) from unnest(p_cartas) c)
    when alta1-baja1=n-1 then (select array_agg(c order by (c%13+1)%13) from unnest(p_cartas) c) end
  from (select count(*) as n,count(distinct c%13) as numeros,count(distinct c%52/13) as palos,max(c%13) as alta,min(c%13) as baja,max((c%13+1)%13) as alta1,min((c%13+1)%13) as baja1 from unnest(p_cartas) c) x
$$;

-- Una manera de usar esta carta con las de la mano: pegarla en un juego de la mesa (con las que hagan falta para llegar a la punta) o bajar uno nuevo. null: no hay.
create or replace function private.mdu_rummy_usa(p_juegos jsonb,p_mano smallint[],p_carta smallint)
returns jsonb language plpgsql immutable set search_path='' as $$
declare
  v_mano smallint[]:=array_remove(p_mano,p_carta);
  v_van smallint[];
  v_otra smallint;
  i integer;
  k integer;
  v_paso integer;
  v_num integer:=p_carta%13;
  v_palo integer:=p_carta%52/13;
  g smallint[];
begin
  for i in 0..jsonb_array_length(p_juegos)-1 loop
    g:=array(select x::smallint from jsonb_array_elements_text(p_juegos->i->'c') x);
    foreach v_paso in array array[1,-1] loop
      v_van:=array[p_carta];
      for k in 1..12 loop
        if private.mdu_rummy_junta(g||v_van) is not null then return jsonb_build_object('a',i,'cartas',to_jsonb(v_van)); end if;
        select c into v_otra from unnest(v_mano) c where c%52/13=v_palo and c%13=(v_num+k*v_paso+13)%13 limit 1;
        exit when not found;
        v_van:=v_van||v_otra;
      end loop;
    end loop;
  end loop;
  v_van:=array(select c from unnest(v_mano) c where c%13=v_num limit 2);
  if cardinality(v_van)=2 then return jsonb_build_object('cartas',to_jsonb(v_van||p_carta)); end if;
  for k in -2..0 loop
    v_van:=array(select (select c from unnest(v_mano) c where c%52/13=v_palo and c%13=(v_num+k+y+13)%13 limit 1) from generate_series(0,2) y where k+y<>0);
    if array_position(v_van,null) is null and private.mdu_rummy_junta(v_van||p_carta) is not null then return jsonb_build_object('cartas',to_jsonb(v_van||p_carta)); end if;
  end loop;
  return null;
end;
$$;

-- Se acabó la mano: a cada quien se le suma lo que bajó y se le resta lo que le quedó. Gana la partida quien llega a la meta sin empatar arriba.
create or replace function private.mdu_rummy_cierra(p_sala uuid,p_cerro uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_puntos jsonb;
  v_gano uuid;
  v_debe uuid;
  v_fin boolean;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  -- Los puntos de la sala son los de la partida, pero nunca bajan de cero.
  select jsonb_object_agg(e.jugador_id,greatest(0,e.fichas+x.v)-greatest(0,e.fichas)) into v_puntos
    from private.mdu_en_mesa(p_sala) e cross join lateral (select e.ronda-private.mdu_rummy_puntos(e.cartas) as v) x;
  update public.mdu_asientos a set gana=a.ronda-private.mdu_rummy_puntos(a.cartas),fichas=a.fichas+a.ronda-private.mdu_rummy_puntos(a.cartas)
    where a.jugador_id in (select jugador_id from private.mdu_en_mesa(p_sala));
  select max(fichas)>=(m.dato->>'meta')::integer and count(*) filter (where fichas=alta)=1 into v_fin from (select fichas,max(fichas) over () as alta from private.mdu_en_mesa(p_sala)) x;
  select case when count(*)=1 then min(jugador_id::text)::uuid end into v_gano from (select jugador_id,rank() over (order by case when v_fin then fichas else gana end desc) as r from private.mdu_en_mesa(p_sala)) x where r=1;
  if v_fin then select jugador_id into v_debe from private.mdu_en_mesa(p_sala) where jugador_id<>v_gano order by fichas,random() limit 1; end if;
  update public.mdu_mesas set de=mano+case when v_fin then 0 else 1 end,dato=dato||jsonb_build_object('cerro',p_cerro) where sala_id=p_sala;
  perform private.mdu_cerrar_mesa(p_sala,v_puntos,v_gano,v_debe);
end;
$$;

create or replace function private.mdu_juega_rummy(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v smallint[];
  v_todas smallint[];
  v_juego jsonb;
  v_debe smallint;
  v_a integer:=private.mdu_num(p_valor,'a');
  v_i integer:=private.mdu_num(p_valor,'i');
  v_n integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  if p_accion='auto' then
    -- Por quien no contesta: toma del mazo si no había tomado, usa la que debe y tira la que más vale.
    if m.dato->>'que'='tomar' then perform private.mdu_juega_rummy(p_sala,p_yo,'robar',null);
    elsif m.dato->>'debe' is not null then
      v_juego:=private.mdu_rummy_usa(m.dato->'juegos',a.cartas,(m.dato->>'debe')::smallint);
      perform private.mdu_juega_rummy(p_sala,p_yo,case when v_juego ? 'a' then 'pegar' else 'bajar' end,v_juego);
    end if;
    if (select fase from public.mdu_mesas where sala_id=p_sala)<>'jugar' then return null; end if;
    select c into v_n from public.mdu_asientos s cross join lateral unnest(s.cartas) c where s.jugador_id=p_yo order by private.mdu_rummy_puntos(array[c]) desc,c limit 1;
    return private.mdu_juega_rummy(p_sala,p_yo,'tirar',jsonb_build_object('n',v_n));
  end if;

  if p_accion in ('robar','levantar') then
    if m.dato->>'que'<>'tomar' then return 'ya_tomaste'; end if;
    if p_accion='robar' then
      v:=private.mdu_saca(p_sala,1);
      m.ultimo:=jsonb_build_object('quien',p_yo,'que','robo');
    else
      -- La de arriba del pozo se toma sin más. De más abajo te llevas todas las de encima, y esa se tiene que usar en este turno.
      if v_i is null or v_i>=cardinality(m.mesa) then return 'datos_invalidos'; end if;
      v:=m.mesa[v_i+1:];
      if cardinality(v)>1 then
        v_debe:=v[1];
        if private.mdu_rummy_usa(m.dato->'juegos',a.cartas||v,v_debe) is null then return 'no_te_sirve'; end if;
      end if;
      update public.mdu_mesas set mesa=mesa[1:v_i] where sala_id=p_sala;
      m.ultimo:=jsonb_build_object('quien',p_yo,'que','levanto','cartas',to_jsonb(v),'n',cardinality(v));
    end if;
    update public.mdu_asientos set cartas=cartas||v,jugada=array_to_string(v,',') where jugador_id=p_yo;
    update public.mdu_mesas set desde=now(),dato=dato||jsonb_build_object('que','jugar','debe',v_debe),ultimo=m.ultimo where sala_id=p_sala;
    return null;
  end if;

  if p_accion not in ('bajar','pegar','tirar') then return 'datos_invalidos'; end if;
  if m.dato->>'que'<>'jugar' then return 'toma_primero'; end if;
  v_debe:=(m.dato->>'debe')::smallint;

  if p_accion='tirar' then
    v_n:=private.mdu_num(p_valor,'n');
    if v_debe is not null then return 'usa_la_del_pozo'; end if;
    if v_n is null or not v_n=any(a.cartas) then return 'carta_no_es_tuya'; end if;
    update public.mdu_asientos set cartas=array_remove(cartas,v_n::smallint),jugada=null where jugador_id=p_yo returning * into a;
    update public.mdu_mesas set mesa=mesa||v_n::smallint,ultimo=jsonb_build_object('quien',p_yo,'que','tiro','naipe',v_n) where sala_id=p_sala;
    if cardinality(a.cartas)=0 then perform private.mdu_rummy_cierra(p_sala,p_yo);
    elsif cardinality(m.monton)=0 then perform private.mdu_rummy_cierra(p_sala,null);
    else update public.mdu_mesas set turno=private.mdu_despues(p_sala,p_yo),desde=now(),dato=dato||'{"que":"tomar"}' where sala_id=p_sala; end if;
    return null;
  end if;

  if jsonb_typeof(p_valor->'cartas') is distinct from 'array' then return 'datos_invalidos'; end if;
  select coalesce(array_agg(distinct x::smallint),'{}') into v from jsonb_array_elements_text(p_valor->'cartas') x where x ~ '^[0-9]{1,3}$';
  if cardinality(v)=0 or cardinality(v)<>jsonb_array_length(p_valor->'cartas') or not v<@a.cartas then return 'carta_no_es_tuya'; end if;
  if v_debe is not null and not v_debe=any(v) then return 'usa_la_del_pozo'; end if;
  if p_accion='bajar' then
    v_todas:=private.mdu_rummy_junta(v);
    if v_todas is null then return 'no_es_juego'; end if;
    v_a:=jsonb_array_length(m.dato->'juegos');
    v_juego:=jsonb_build_object('c',to_jsonb(v_todas),'de',to_jsonb(array_fill(p_yo::text,array[cardinality(v)])));
  else
    v_juego:=m.dato->'juegos'->v_a;
    if v_juego is null then return 'datos_invalidos'; end if;
    v_todas:=private.mdu_rummy_junta(v||array(select x::smallint from jsonb_array_elements_text(v_juego->'c') x));
    if v_todas is null then return 'ahi_no_queda'; end if;
    -- De quién es cada una: los puntos son de quien la puso.
    v_juego:=jsonb_build_object('c',to_jsonb(v_todas),'de',(select jsonb_agg(coalesce(o.de,p_yo::text) order by t.o) from unnest(v_todas) with ordinality t(c,o)
      left join (select c.x::smallint as c,d.x as de from jsonb_array_elements_text(v_juego->'c') with ordinality c(x,o) join jsonb_array_elements_text(v_juego->'de') with ordinality d(x,o) using (o)) o on o.c=t.c));
  end if;
  v_n:=private.mdu_rummy_puntos(v);
  update public.mdu_asientos set cartas=array(select c from unnest(cartas) with ordinality y(c,o) where not c=any(v) order by o),ronda=ronda+v_n where jugador_id=p_yo returning * into a;
  update public.mdu_mesas set desde=now(),dato=dato||jsonb_build_object('debe',null,'juegos',case when p_accion='bajar' then (dato->'juegos')||jsonb_build_array(v_juego) else jsonb_set(dato->'juegos',array[v_a::text],v_juego) end),
    ultimo=jsonb_build_object('quien',p_yo,'que',case when p_accion='bajar' then 'bajo' else 'pego' end,'cartas',to_jsonb(v),'n',v_n,'carta',v_a) where sala_id=p_sala;
  if cardinality(a.cartas)=0 then perform private.mdu_rummy_cierra(p_sala,p_yo); end if;
  return null;
end;
$$;

create or replace function private.mdu_avanza_rummy(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare m public.mdu_mesas%rowtype;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala))<2 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
  -- Se fue quien tenía el turno: toma quien sigue.
  if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then
    update public.mdu_mesas set turno=private.mdu_despues(p_sala,m.turno),desde=now(),dato=dato||'{"que":"tomar","debe":null}' where sala_id=p_sala;
  end if;
end;
$$;

-- ---------------------------------------------------------------- Rummy en la mesa de siempre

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
    when 'rummy' then private.mdu_juega_rummy(p_sala,p_yo,p_accion,p_valor)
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
    when 'rummy' then perform private.mdu_avanza_rummy(p_sala);
    when 'memorama' then perform private.mdu_avanza_memorama(p_sala);
    when 'papelitos' then perform private.mdu_avanza_papelitos(p_sala);
    when 'rey' then if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then
        if m.mano>=m.de then perform private.mdu_cerrar_mesa(p_sala); else perform private.mdu_rey_sigue(p_sala); end if;
      end if;
    else null;
  end case;
end;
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
    when m.juego in ('rey','rummy') then interval '90 seconds'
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
  update public.mdu_mesas set dato=m.dato,mesa=case when juego='burro' then mesa||a.cartas else mesa end,monton=case when juego='rummy' then monton||a.cartas else monton end,paso=paso+1,ultimo=null where sala_id=p_sala;
  update public.mdu_asientos set estado='fuera',listo=true,cartas='{}' where jugador_id=p_jugador;
  perform private.mdu_avanza(p_sala);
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
      when 'destapar' then m.turno is distinct from yo.id or not coalesce((m.dato->>'tapada')::boolean,false)
      when 'robar' then m.turno is distinct from yo.id or m.dato->>'que'<>'tomar' when 'levantar' then m.turno is distinct from yo.id or m.dato->>'que'<>'tomar'
      else private.mdu_mesa_nueva(m.juego) and p_accion in ('girar','pujar','dudar','tirar','empezar','acabe','bajar','pegar') and m.turno is distinct from yo.id end) then return jsonb_build_object('ok',true); end if;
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
          when m.juego='rummy' and m.fase='resultado' and a.estado is distinct from 'fuera' then to_jsonb(a.cartas)
          else '[]'::jsonb end
      ) order by a.lugar nulls last) from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id where a.sala_id=m.sala_id and (j.salio_en is null or a.apuesta>0)))
  from public.mdu_mesas m where m.sala_id=p_sala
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
  v_b:=case when p_juego in ('piramide','autobus','presidente') then private.mdu_barajar(52) when p_juego='conquian' then private.mdu_barajar(40) when p_juego='rummy' then private.mdu_barajar(case when v_n>4 then 104 else 52 end) else '{}' end;
  v_cada:=case p_juego when 'piramide' then case when v_n<=9 then 4 else 3 end when 'presidente' then least(13,52/v_n) when 'conquian' then 8 when 'rummy' then case when v_n=2 then 13 else 7 end else 0 end;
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
  elsif p_juego='rummy' then
    v_mesa:=v_b[1:1]; v_b:=v_b[2:];
    v_dato:=jsonb_build_object('que','tomar','juegos','[]'::jsonb,'debe',null,'meta',private.mdu_cuantas('rummy',v_largo,v_n));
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
  values(p_sala,p_juego,p_mano,case p_juego when 'pirinola' then 1 when 'papelitos' then 3 when 'rummy' then p_mano+1 else greatest(p_mano,coalesce(private.mdu_cuantas(p_juego,v_largo,v_n),1)) end,'jugar',v_turno,v_b,v_mesa,v_dato,v_secreto)
  on conflict (sala_id) do update set juego=excluded.juego,mano=excluded.mano,de=excluded.de,fase=excluded.fase,turno=excluded.turno,monton=excluded.monton,mesa=excluded.mesa,dato=excluded.dato,secreto=excluded.secreto,
    desde=now(),paso=mdu_mesas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,puntos='{}';
  if p_juego='conquian' then perform private.mdu_conquian_sale(p_sala,v_turno);
  elsif p_juego='papelitos' and p_mano>1 then perform private.mdu_papelitos_turno(p_sala,1-(v_dato->>'toca')::integer); end if;
end;
$$;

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
    elsif s.tipo='rummy' then
      update public.mdu_mesas set dato=dato||jsonb_build_object('meta',private.mdu_cuantas(s.tipo,p_largo,2)) where sala_id=p_sala and not (fase='resultado' and mano>=de);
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
  elsif v_tipo='rummy' then
    -- Cuánto le falta a quien va arriba para llegar a la meta.
    select case when m.fase='resultado' and m.mano>=m.de then 1 else least(0.99,(select max(a.fichas) from public.mdu_asientos a where a.sala_id=p_sala)/greatest(1,(m.dato->>'meta')::numeric)) end into v_va from public.mdu_mesas m where m.sala_id=p_sala;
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

create or replace function private.mdu_al_cambiar_turno()
returns trigger language plpgsql volatile set search_path='' as $$
begin
  if new.fase='jugar' and new.turno is not null then perform private.mdu_avisar(new.turno,'Te toca','Es tu turno en '||case new.juego when 'piedad' then 'Sin piedad' when 'poker' then 'Póker' when 'mentirosa' then 'Mentirosa' when 'burro' then 'Burro castigado'
    when 'rey' then 'El Rey manda' when 'autobus' then 'El autobús' when 'pirinola' then 'La pirinola' when 'presidente' then 'Presidente' when 'dudo' then 'Dudo' when 'conquian' then 'Conquián' when 'rummy' then 'Rummy 500' when 'memorama' then 'Memorama con premio'
    when 'papelitos' then 'Papelitos' else 'Última carta' end||'.',jsonb_build_object('dura',900)); end if;
  return null;
exception when others then
  raise warning 'mdu_al_cambiar_turno: %',sqlerrm;
  return null;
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
      'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'tipo',coalesce(s.tipo,'clasico'),'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,'tragos',s.tragos,'familiar',s.familiar,'equipos',s.equipos,'largo',s.largo,'ayuda',s.ayuda,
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
