-- Me Debes Una: diez modos más. Sin piedad usa el motor de Última carta. Veintiuna, Siete y media, Póker, Mayor o
-- menor, Carrera de caballos, Mentirosa, Burro castigado, Lotería y El Rey manda se juegan en una mesa compartida.
-- Las fichas son de mentira: solo sirven para saber quién ganó y al final se vuelven puntos.
-- Va después de 20270103_me_debes_una_mas_modos.sql. Se puede aplicar más de una vez.
begin;

-- ---------------------------------------------------------------- tablas

alter table public.mdu_salas drop constraint if exists mdu_salas_tipo_check, add constraint mdu_salas_tipo_check
  check (tipo in ('clasico','turbo','infinito','caliente','verdad','impostor','probable','nunca','conoces','frase','cuento','sintonia','prohibida','mimica','bomba','ultima',
    'piedad','veintiuna','siete','poker','mayor','caballos','mentirosa','burro','loteria','rey'));

-- Sin piedad: "pila" son las cartas que se han ido juntando para quien no pueda responder, y "fuera" quienes llegaron a 25.
alter table public.mdu_ultimas add column if not exists juego text not null default 'ultima',
  add column if not exists pila smallint not null default 0,add column if not exists fuera uuid[] not null default '{}';

-- La mesa de un juego. "monton" es lo que falta por salir y nunca sale de la base; "mesa" son las cartas del centro
-- (en Mentirosa y Burro, el montón tapado). "dato" lo ven todos.
create table if not exists public.mdu_mesas (
  sala_id uuid primary key references public.mdu_salas(id) on delete cascade,
  juego text not null,
  mano smallint not null,
  de smallint not null,
  fase text not null check (fase in ('apostar','jugar','correr','resultado')),
  turno uuid references public.mdu_jugadores(id) on delete set null,
  monton smallint[] not null default '{}',
  mesa smallint[] not null default '{}',
  dato jsonb not null default '{}',
  desde timestamptz not null default now(),
  paso integer not null default 1,
  ultimo jsonb,
  gano uuid,
  debe uuid,
  prenda smallint references public.mdu_cartas(num),
  prendas smallint[] not null default '{}',
  puntos jsonb not null default '{}'
);
create index if not exists mdu_mesas_turno_idx on public.mdu_mesas(turno);
create index if not exists mdu_mesas_prenda_idx on public.mdu_mesas(prenda);

-- El lugar de cada quien. Sin "lugar" no juega esta mano. "estado": fuera (se salió o no juega), y lo propio de cada juego.
create table if not exists public.mdu_asientos (
  jugador_id uuid primary key references public.mdu_jugadores(id) on delete cascade,
  sala_id uuid not null references public.mdu_salas(id) on delete cascade,
  lugar smallint,
  fichas integer not null default 0,
  fiado integer not null default 0,
  apuesta integer not null default 0,
  ronda integer not null default 0,
  cartas smallint[] not null default '{}',
  listo boolean not null default false,
  estado text,
  jugada text,
  gana integer
);
create index if not exists mdu_asientos_sala_idx on public.mdu_asientos(sala_id);

do $$
declare t text;
begin
  foreach t in array array['mdu_mesas','mdu_asientos'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('drop policy if exists "sin acceso directo" on public.%I',t);
    execute format('create policy "sin acceso directo" on public.%I as restrictive for all to anon,authenticated using (false) with check (false)',t);
  end loop;
end $$;

-- ---------------------------------------------------------------- qué modo es de qué

create or replace function private.mdu_de_mesa(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo in ('veintiuna','siete','poker','mayor','caballos','mentirosa','burro','loteria','rey'),false)
$$;
create or replace function private.mdu_con_fichas(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(p_tipo in ('veintiuna','siete','poker','mayor','caballos'),false) $$;
create or replace function private.mdu_de_naipes(p_tipo text)
returns boolean language sql immutable set search_path='' as $$ select coalesce(p_tipo in ('ultima','piedad'),false) $$;

create or replace function private.mdu_juntos(p_tipo text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(p_tipo='verdad',false) or private.mdu_de_naipes(p_tipo) or private.mdu_de_mesa(p_tipo) or private.mdu_por_rondas(p_tipo)
$$;
create or replace function private.mdu_minimo(p_tipo text)
returns integer language sql immutable set search_path='' as $$ select case when p_tipo in ('impostor','probable','frase','mentirosa') then 3 else 2 end $$;

-- Un favor de los rápidos para quien quedó debiendo, sin repetir los que ya salieron.
create or replace function private.mdu_prenda(p_sala uuid,p_ya smallint[])
returns smallint language sql volatile set search_path='' as $$
  select c.num from public.mdu_salas s cross join public.mdu_cartas c
  where s.id=p_sala and c.activa and c.mazo='rapida' and c.noche and c.familia in ('favor','mando','reto','carino') and c.modo in ('todos',s.modo) and (not c.picante or s.picantes)
  order by coalesce(array_position(p_ya,c.num),0)>0,random() limit 1
$$;

create or replace function private.mdu_barajar(p_cuantas integer)
returns smallint[] language sql volatile set search_path='' as $$ select array_agg(x::smallint order by random()) from generate_series(0,p_cuantas-1) x $$;

-- Un número entero de lo que mandó el celular; null si no es un número.
create or replace function private.mdu_num(p_valor jsonb,p_llave text)
returns integer language sql immutable set search_path='' as $$ select case when p_valor->>p_llave ~ '^[0-9]{1,6}$' then (p_valor->>p_llave)::integer end $$;

-- ---------------------------------------------------------------- Última carta y Sin piedad

-- Del 0 al 103 es la baraja de Última carta: cuatro colores de 24, 96 a 99 cambian el color y 100 a 103 son "Me debes una".
-- Sin piedad cambia esas últimas cuatro por 40 más. Del 104 al 135, ocho por color: dos ceros, dos "tira tu color" (15),
-- dos "salta a todos" (16) y dos de +4 (17). De 136 a 139 son +6 (18) y de 140 a 143 son +10 (19), y no tienen color.
create or replace function private.mdu_naipe_color(p_naipe integer)
returns integer language sql immutable set search_path='' as $$ select case when p_naipe<96 then p_naipe/24 when p_naipe between 104 and 135 then (p_naipe-104)/8 end $$;
create or replace function private.mdu_naipe_valor(p_naipe integer)
returns integer language sql immutable set search_path='' as $$
  select case when p_naipe<96 then p_naipe%24/2+1 when p_naipe<100 then 13 when p_naipe<104 then 14 when p_naipe<136 then (array[0,15,16,17])[(p_naipe-104)%8/2+1] when p_naipe<140 then 18 else 19 end
$$;
-- Cuántas cartas da.
create or replace function private.mdu_naipe_da(p_naipe integer)
returns integer language sql immutable set search_path='' as $$ select case private.mdu_naipe_valor(p_naipe) when 12 then 2 when 17 then 4 when 18 then 6 when 19 then 10 else 0 end $$;

-- En Sin piedad, si hay cartas juntándose solo se puede responder con una que dé lo mismo o más.
create or replace function private.mdu_se_puede(u public.mdu_ultimas,p_naipe integer)
returns boolean language sql immutable set search_path='' as $$
  select case when u.pila>0 then private.mdu_naipe_da(p_naipe)>=private.mdu_naipe_da(u.mesa[cardinality(u.mesa)])
    else private.mdu_naipe_color(p_naipe) is null or private.mdu_naipe_color(p_naipe)=u.color or private.mdu_naipe_valor(p_naipe)=private.mdu_naipe_valor(u.mesa[cardinality(u.mesa)]) end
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
  values(p_sala,v_tipo,p_mano,case v_tipo when 'piedad' then 2 else 3 end,'jugar',v_baraja[v_n*7+1:],array[v_primera],private.mdu_naipe_color(v_primera),v_orden,
    case when p_empieza=any(v_orden) then p_empieza else v_orden[1+floor(random()*v_n)::integer] end,1)
  on conflict (sala_id) do update set juego=excluded.juego,mano=excluded.mano,de=excluded.de,fase=excluded.fase,monton=excluded.monton,mesa=excluded.mesa,color=excluded.color,orden=excluded.orden,
    turno=excluded.turno,sentido=1,robada=null,callado=null,pila=0,fuera='{}',desde=now(),paso=mdu_ultimas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,quedan='{}',puntos='{}';
end;
$$;

-- Alguien se quedó sin cartas: 3 puntos. De tres en adelante, 1 para quien se quedó con menos. Quien se quedó con
-- más le debe a quien ganó. Quien llegó a 25 cuenta como 25.
create or replace function private.mdu_cerrar_mano(p_sala uuid,p_gano uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  u public.mdu_ultimas%rowtype;
  v_quedan jsonb;
  v_debe uuid;
  v_prenda smallint;
  v_puntos jsonb:=jsonb_build_object(p_gano,3);
begin
  select * into u from public.mdu_ultimas where sala_id=p_sala;
  select jsonb_object_agg(jugador_id,case when jugador_id=any(u.fuera) then 25 else cardinality(cartas) end) into v_quedan from public.mdu_naipes where jugador_id=any(u.orden||u.fuera);
  select x.key::uuid into v_debe from jsonb_each_text(v_quedan) x where x.key<>p_gano::text order by x.value::integer desc,random() limit 1;
  v_prenda:=private.mdu_prenda(p_sala,u.prendas);
  if cardinality(u.orden||u.fuera)>2 then
    select v_puntos||jsonb_object_agg(x.key,1) into v_puntos from jsonb_each_text(v_quedan) x
      where x.key<>p_gano::text and x.value::integer=(select min(y.value::integer) from jsonb_each_text(v_quedan) y where y.key<>p_gano::text);
  end if;
  update public.mdu_ultimas set fase='resultado',turno=null,robada=null,callado=null,pila=0,desde=now(),gano=p_gano,debe=v_debe,prenda=v_prenda,prendas=prendas||v_prenda,puntos=v_puntos,quedan=v_quedan
  where sala_id=p_sala;
  update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(v_puntos) x where j.id::text=x.key;
end;
$$;

create or replace function private.mdu_ver_ultima(p_sala uuid,p_yo uuid)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'mano',u.mano,'de',u.de,'fase',u.fase,'paso',u.paso,'turno',u.turno,'sentido',u.sentido,'color',u.color,
    'mesa',to_jsonb(u.mesa[greatest(1,cardinality(u.mesa)-2):]),'monton',cardinality(u.monton),
    'orden',to_jsonb(u.orden),'voy',p_yo=any(u.orden),'pila',u.pila,'fuera',to_jsonb(u.fuera),
    'cuantas',(select jsonb_object_agg(n.jugador_id,cardinality(n.cartas)) from public.mdu_naipes n where n.jugador_id=any(u.orden||u.fuera)),
    'mias',coalesce((select to_jsonb(n.cartas) from public.mdu_naipes n where n.jugador_id=p_yo),'[]'::jsonb),
    'robada',case when u.turno=p_yo then u.robada end,'tomo',u.robada is not null,
    'callado',u.callado,'cachar',u.desde+interval '3 seconds','saltar',private.mdu_ultima_espera(u),'ultimo',u.ultimo,
    'gano',u.gano,'debe',u.debe,'prenda',u.prenda,'quedan',u.quedan,'puntos',u.puntos)
  from public.mdu_ultimas u where u.sala_id=p_sala
$$;

-- Alguien ya no juega esta mano: sus cartas regresan al montón y el turno sigue. "p_fuera": llegó a 25 en Sin piedad.
drop function if exists private.mdu_ultima_sin(uuid,uuid);
create or replace function private.mdu_ultima_sin(p_sala uuid,p_jugador uuid,p_fuera boolean default false)
returns void language plpgsql volatile set search_path='' as $$
declare
  u public.mdu_ultimas%rowtype;
  v_queda uuid;
begin
  select * into u from public.mdu_ultimas where sala_id=p_sala;
  if u.fase is distinct from 'jugar' then return; end if;
  if not p_jugador=any(u.orden) then
    update public.mdu_ultimas set fuera=array_remove(fuera,p_jugador) where sala_id=p_sala and not p_fuera;
    return;
  end if;
  v_queda:=case when cardinality(u.orden)=2 then (array_remove(u.orden,p_jugador))[1] end;
  if v_queda is not null and not p_fuera and cardinality(u.fuera)=0 then perform private.mdu_nueva_mano(p_sala,u.mano); return; end if;
  update public.mdu_ultimas set monton=monton||coalesce((select cartas from public.mdu_naipes where jugador_id=p_jugador),'{}'),
    orden=array_remove(orden,p_jugador),fuera=case when p_fuera then fuera||p_jugador else fuera end,callado=nullif(callado,p_jugador),
    robada=case when u.turno<>p_jugador then robada end,desde=case when u.turno=p_jugador then now() else desde end,
    turno=case when u.turno=p_jugador then private.mdu_sigue(u,p_jugador,1) else u.turno end,paso=paso+1,ultimo=case when p_fuera then ultimo end
  where sala_id=p_sala;
  if p_fuera then update public.mdu_naipes set cartas='{}' where jugador_id=p_jugador; else delete from public.mdu_naipes where jugador_id=p_jugador; end if;
  if v_queda is not null then perform private.mdu_cerrar_mano(p_sala,v_queda); end if;
end;
$$;

-- Quien junta 25 cartas en Sin piedad queda fuera de la mano. Se avisa en "ultimo".
create or replace function private.mdu_sin_piedad(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare v_uno uuid;
begin
  for v_uno in select n.jugador_id from public.mdu_ultimas u join public.mdu_naipes n on n.jugador_id=any(u.orden) where u.sala_id=p_sala and u.juego='piedad' and u.fase='jugar' and cardinality(n.cartas)>=25 loop
    update public.mdu_ultimas set ultimo=coalesce(ultimo,'{}')||jsonb_build_object('fuera',v_uno) where sala_id=p_sala;
    perform private.mdu_ultima_sin(p_sala,v_uno,true);
  end loop;
end;
$$;

-- Todo lo que se hace en Última carta y en Sin piedad. "p_paso" es lo último que vio la persona: si la mesa ya cambió,
-- lo que hacen los demás (saltar, cachar, siguiente) no se repite.
create or replace function private.mdu_ultima(p_sala uuid,p_paso integer,p_accion text,p_naipe integer default null,p_color integer default null,p_para uuid default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  u public.mdu_ultimas%rowtype;
  v_mias smallint[];
  v_lugar integer;
  v_valor integer;
  v_color integer;
  v_n integer;
  v_lugares integer:=1;
  v_a uuid;
  v_toma integer:=0;
  v_tomadas smallint[];
  v_una smallint[];
  v_piedad boolean;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'jugando' then return private.mdu_error('no_esta_jugando'); end if;
  if not private.mdu_de_naipes(s.tipo) or coalesce(p_accion,'') not in ('jugar','tomar','pasar','cantar','cachar','saltar','siguiente') then return private.mdu_error('datos_invalidos'); end if;
  select * into u from public.mdu_ultimas where sala_id=p_sala;
  v_piedad:=u.juego='piedad';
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
    if u.robada is null then v_toma:=cardinality(private.mdu_tomar(p_sala,u.turno,greatest(1,u.pila))); end if;
    update public.mdu_ultimas set turno=private.mdu_sigue(u,u.turno,1),robada=null,callado=null,pila=0,desde=now(),ultimo=jsonb_build_object('quien',u.turno,'que','salto','n',v_toma) where sala_id=p_sala;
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
    if u.pila>0 then
      -- No pudo o no quiso responder: se lleva todas las que se juntaron.
      v_toma:=cardinality(private.mdu_tomar(p_sala,yo.id,u.pila));
      update public.mdu_ultimas set turno=private.mdu_sigue(u,yo.id,1),pila=0,callado=null,desde=now(),ultimo=jsonb_build_object('quien',yo.id,'que','pila','n',v_toma) where sala_id=p_sala;
    else
      v_tomadas:=private.mdu_tomar(p_sala,yo.id,1);
      -- En Sin piedad se toma hasta que salga una que se pueda, o hasta llegar a 25.
      while v_piedad and cardinality(v_tomadas)>0 and not private.mdu_se_puede(u,v_tomadas[cardinality(v_tomadas)])
        and (select cardinality(cartas) from public.mdu_naipes where jugador_id=yo.id)<25 loop
        v_una:=private.mdu_tomar(p_sala,yo.id,1);
        exit when cardinality(v_una)=0;
        v_tomadas:=v_tomadas||v_una;
      end loop;
      v_n:=cardinality(v_tomadas);
      -- Si la que salió se puede jugar, se decide. Si no, pasa solo.
      if v_n>0 and private.mdu_se_puede(u,v_tomadas[v_n]) then
        update public.mdu_ultimas set robada=v_tomadas[v_n],callado=null,desde=now(),ultimo=jsonb_build_object('quien',yo.id,'que','tomo','n',v_n) where sala_id=p_sala;
      else
        update public.mdu_ultimas set turno=private.mdu_sigue(u,yo.id,1),callado=null,desde=now(),ultimo=jsonb_build_object('quien',yo.id,'que','paso','n',v_n) where sala_id=p_sala;
      end if;
    end if;
  elsif p_accion='pasar' then
    if u.robada is null then return private.mdu_error('toma_primero'); end if;
    if v_piedad then return private.mdu_error('sin_pasar'); end if;
    update public.mdu_ultimas set turno=private.mdu_sigue(u,yo.id,1),robada=null,desde=now(),ultimo=jsonb_build_object('quien',yo.id,'que','paso','n',0) where sala_id=p_sala;
  else
    select cartas into v_mias from public.mdu_naipes where jugador_id=yo.id;
    v_lugar:=array_position(v_mias::integer[],p_naipe);
    if v_lugar is null or (u.robada is not null and u.robada<>p_naipe) then return private.mdu_error('carta_no_es_tuya'); end if;
    if not private.mdu_se_puede(u,p_naipe) then return private.mdu_error(case when u.pila>0 then 'no_alcanza' else 'no_se_puede' end); end if;
    v_valor:=private.mdu_naipe_valor(p_naipe);
    v_color:=coalesce(private.mdu_naipe_color(p_naipe),p_color);
    if coalesce(v_color,-1) not between 0 and 3 then return private.mdu_error('falta_color'); end if;
    v_n:=cardinality(v_mias)-1;
    if (v_valor=14 or (v_piedad and v_valor=7 and v_n>0)) and (p_para is null or p_para=yo.id or not p_para=any(u.orden)) then return private.mdu_error('persona_invalida'); end if;

    v_mias:=v_mias[1:v_lugar-1]||v_mias[v_lugar+1:];
    if v_valor=11 then
      u.sentido:=-u.sentido;
      if cardinality(u.orden)=2 then v_lugares:=2; end if;
    end if;
    if v_valor=15 then
      -- Tira tu color: todas las que tenía de ese color se van a la mesa, debajo de la que puso.
      select coalesce(array_agg(x) filter (where private.mdu_naipe_color(x)=v_color),'{}'),coalesce(array_agg(x) filter (where private.mdu_naipe_color(x) is distinct from v_color),'{}')
        into v_una,v_mias from unnest(v_mias) x;
      u.mesa:=u.mesa||v_una;
      v_toma:=cardinality(v_una);
    end if;
    update public.mdu_naipes set cartas=v_mias where jugador_id=yo.id;
    v_n:=cardinality(v_mias);
    update public.mdu_ultimas set mesa=u.mesa||p_naipe::smallint,color=v_color,sentido=u.sentido where sala_id=p_sala;
    if v_valor=10 then v_a:=private.mdu_sigue(u,yo.id,1); v_lugares:=2;
    elsif v_valor=16 then v_lugares:=0;
    elsif v_piedad and private.mdu_naipe_da(p_naipe)>0 then
      v_a:=private.mdu_sigue(u,yo.id,1); u.pila:=u.pila+private.mdu_naipe_da(p_naipe); v_toma:=u.pila;
    elsif v_valor=12 then v_a:=private.mdu_sigue(u,yo.id,1); v_toma:=2; v_lugares:=2;
    elsif v_valor=14 then v_a:=p_para; v_toma:=3;
    elsif v_piedad and v_valor=7 and v_n>0 then
      -- El 7 cambia tu mano por la de quien quieras.
      v_a:=p_para;
      update public.mdu_naipes n set cartas=(select o.cartas from public.mdu_naipes o where o.jugador_id=case n.jugador_id when yo.id then v_a else yo.id end) where n.jugador_id in (yo.id,v_a);
    elsif v_piedad and v_valor=0 and v_n>0 then
      -- El 0 le pasa su mano a quien sigue, todos a la vez.
      update public.mdu_naipes n set cartas=(select o.cartas from public.mdu_naipes o where o.jugador_id=private.mdu_sigue(u,n.jugador_id,-1)) where n.jugador_id=any(u.orden);
    end if;
    if not v_piedad and v_toma>0 then v_toma:=cardinality(private.mdu_tomar(p_sala,v_a,v_toma)); end if;
    v_n:=case when v_n=0 then 0 else (select cardinality(cartas) from public.mdu_naipes where jugador_id=yo.id) end;
    update public.mdu_ultimas set turno=private.mdu_sigue(u,yo.id,v_lugares),robada=null,pila=u.pila,callado=case when v_n=1 then yo.id end,desde=now(),
      ultimo=jsonb_build_object('quien',yo.id,'que','jugo','naipe',p_naipe,'color',color,'a',v_a,'n',v_toma) where sala_id=p_sala;
    if v_n=0 then perform private.mdu_cerrar_mano(p_sala,yo.id); end if;
  end if;
  perform private.mdu_sin_piedad(p_sala);
  update public.mdu_ultimas set paso=paso+1 where sala_id=p_sala;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- la mesa

-- Baraja española: n%40, diez por palo (0 oros, 1 copas, 2 espadas, 3 bastos); del 0 al 6 son 1 a 7, 7 sota, 8 caballo, 9 rey.
-- Baraja inglesa: n%52, trece por palo (0 picas, 1 corazones, 2 tréboles, 3 diamantes); del 0 al 12 son 2 a 10, J, Q, K y as.

-- Saca cartas del montón.
create or replace function private.mdu_saca(p_sala uuid,p_cuantas integer)
returns smallint[] language plpgsql volatile set search_path='' as $$
declare v smallint[];
begin
  select monton[1:p_cuantas] into v from public.mdu_mesas where sala_id=p_sala;
  update public.mdu_mesas set monton=monton[p_cuantas+1:] where sala_id=p_sala;
  return v;
end;
$$;

-- Los que siguen en la mano: con lugar y sin estar fuera.
create or replace function private.mdu_en_mesa(p_sala uuid)
returns setof public.mdu_asientos language sql stable set search_path='' as $$
  select * from public.mdu_asientos where sala_id=p_sala and lugar is not null and estado is distinct from 'fuera' order by lugar
$$;

-- Quién sigue después de alguien, entre los que todavía pueden hacer algo. Si solo queda esa persona, ella misma.
create or replace function private.mdu_despues(p_sala uuid,p_de uuid)
returns uuid language sql stable set search_path='' as $$
  select a.jugador_id from public.mdu_asientos a where a.sala_id=p_sala and a.lugar is not null and a.estado is null
  order by a.lugar<=coalesce((select lugar from public.mdu_asientos where jugador_id=p_de),0),a.lugar limit 1
$$;

-- Lo que valen las fichas en puntos: 5 para quien tiene más, 3 para el segundo y 1 para el tercero. El último nunca gana.
create or replace function private.mdu_premios(p_sala uuid)
returns jsonb language sql stable set search_path='' as $$
  with x as (
    select a.jugador_id,count(*) over () as n,
      rank() over (order by a.fichas-a.fiado+case when m.fase in ('apostar','jugar') then a.apuesta else 0 end desc) as r
    from public.mdu_asientos a join public.mdu_mesas m on m.sala_id=a.sala_id join public.mdu_jugadores j on j.id=a.jugador_id and j.salio_en is null
    where a.sala_id=p_sala)
  select coalesce(jsonb_object_agg(jugador_id,case r when 1 then 5 when 2 then 3 else 1 end) filter (where r=1 or (r<=3 and r<n)),'{}') from x
$$;

-- Se levanta la mesa. Si se jugó con fichas y se completó al menos una mano, se vuelven puntos.
create or replace function private.mdu_levantar(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare m public.mdu_mesas%rowtype;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if not found then return; end if;
  if private.mdu_con_fichas(m.juego) and (m.mano>1 or m.fase in ('correr','resultado')) then
    update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(private.mdu_premios(p_sala)) x where j.id::text=x.key;
  end if;
  delete from public.mdu_asientos where sala_id=p_sala;
  delete from public.mdu_mesas where sala_id=p_sala;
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
  update public.mdu_salas set estado='terminada',termina_en=least(termina_en,now()),rev=rev+1 where id=p_sala;
end;
$$;

-- Se cierra la mano. Sin fichas, "p_puntos" se suma ya. Con fichas, la última enseña cuántos puntos valieron y quién le debe a quién.
create or replace function private.mdu_cerrar_mesa(p_sala uuid,p_puntos jsonb default '{}',p_gano uuid default null,p_debe uuid default null,p_fase text default 'resultado')
returns void language plpgsql volatile set search_path='' as $$
declare m public.mdu_mesas%rowtype;
begin
  update public.mdu_mesas set fase=p_fase,turno=null,desde=now() where sala_id=p_sala returning * into m;
  if private.mdu_con_fichas(m.juego) then
    if m.mano<m.de then return; end if;
    p_puntos:=private.mdu_premios(p_sala);
    select a.jugador_id into p_gano from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id and j.salio_en is null where a.sala_id=p_sala order by a.fichas-a.fiado desc,random() limit 1;
    select a.jugador_id into p_debe from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id and j.salio_en is null
      where a.sala_id=p_sala and a.fichas-a.fiado<(select fichas-fiado from public.mdu_asientos where jugador_id=p_gano) order by a.fichas-a.fiado,random() limit 1;
    if p_debe is null then p_gano:=null; end if;
  else
    update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(p_puntos) x where j.id::text=x.key;
  end if;
  if p_debe is not null then m.prenda:=private.mdu_prenda(p_sala,m.prendas); else m.prenda:=null; end if;
  update public.mdu_mesas set puntos=p_puntos,gano=p_gano,debe=p_debe,prenda=m.prenda,prendas=case when m.prenda is null then prendas else prendas||m.prenda end where sala_id=p_sala;
end;
$$;

-- Empieza la mano "p_mano": sienta a los que están, presta fichas a quien se quedó sin nada y reparte.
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
  v_n:=coalesce(cardinality(v_orden),0);
  if v_n<private.mdu_minimo(s.tipo) then perform private.mdu_terminar(p_sala); return; end if;

  delete from public.mdu_asientos a using public.mdu_jugadores j where a.sala_id=p_sala and j.id=a.jugador_id and j.salio_en is not null;
  insert into public.mdu_asientos(jugador_id,sala_id,fichas) select x,p_sala,case when private.mdu_con_fichas(s.tipo) then 100 else 0 end from unnest(v_orden) x on conflict do nothing;
  update public.mdu_asientos set lugar=array_position(v_orden,jugador_id),apuesta=0,ronda=0,cartas='{}',listo=false,estado=null,jugada=null,gana=null where sala_id=p_sala;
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

-- Las 54 cartas de la Lotería: son cartas del propio juego, con su nombre y su dibujo.
create or replace function private.mdu_loteria()
returns smallint[] language sql immutable set search_path='' as $$
  select array[1,2,3,4,5,6,7,8,9,10,12,13,14,17,18,19,20,21,25,28,29,30,32,37,38,41,42,45,47,51,58,59,60,62,65,66,72,73,74,79,82,87,90,92,93,123,125,133,147,152,212,240,241,242]::smallint[]
$$;

-- ---------------------------------------------------------------- apostar

-- Apostar al empezar la mano. En la carrera también se escoge caballo. Se puede cambiar mientras falte alguien.
create or replace function private.mdu_apuesta(a public.mdu_asientos,p_juego text,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare v_n integer:=private.mdu_num(p_valor,'n');
begin
  if p_accion='auto' then update public.mdu_asientos set fichas=fichas+apuesta,apuesta=0,estado='fuera',listo=true where jugador_id=a.jugador_id; return null; end if;
  if p_accion<>'apostar' then return 'datos_invalidos'; end if;
  if v_n is null or v_n<5 or v_n>a.fichas+a.apuesta then return 'apuesta_invalida'; end if;
  if p_juego='caballos' and coalesce(private.mdu_num(p_valor,'palo'),9)>3 then return 'falta_caballo'; end if;
  update public.mdu_asientos set fichas=fichas+apuesta-v_n,apuesta=v_n,listo=true,jugada=case when p_juego='caballos' then p_valor->>'palo' end where jugador_id=a.jugador_id;
  return null;
end;
$$;

-- ---------------------------------------------------------------- Veintiuna y Siete y media

-- Cuánto vale una mano. En Siete y media se cuenta en medios: 15 es siete y media.
create or replace function private.mdu_vale(p_juego text,p_cartas smallint[])
returns integer language sql immutable set search_path='' as $$
  select case when p_juego='siete' then coalesce(sum(case when c%10<7 then (c%10+1)*2 else 1 end),0)::integer
    else (coalesce(sum(case when c%13=12 then 11 else least(c%13+2,10) end),0)-10*least(count(*) filter (where c%13=12),greatest(0,ceil((coalesce(sum(case when c%13=12 then 11 else least(c%13+2,10) end),0)-21)/10.0))))::integer end
  from unnest(case when p_juego='siete' then p_cartas else (select array_agg(x%52) from unnest(p_cartas) x) end) c
$$;

create or replace function private.mdu_juega_casa(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_tope integer;
  v_vale integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  if m.fase='apostar' then return private.mdu_apuesta(a,m.juego,p_accion,p_valor); end if;
  if a.listo then return 'ya_jugaste'; end if;
  if p_accion in ('plantarse','auto') then update public.mdu_asientos set listo=true where jugador_id=p_yo; return null; end if;
  if p_accion not in ('pedir','doblar') or (p_accion='doblar' and (m.juego<>'veintiuna' or cardinality(a.cartas)<>2)) then return 'datos_invalidos'; end if;
  if p_accion='doblar' then
    if a.fichas<a.apuesta then return 'apuesta_invalida'; end if;
    update public.mdu_asientos set fichas=fichas-apuesta,apuesta=apuesta*2 where jugador_id=p_yo;
  end if;
  a.cartas:=a.cartas||private.mdu_saca(p_sala,1);
  v_tope:=case m.juego when 'siete' then 15 else 21 end;
  v_vale:=private.mdu_vale(m.juego,a.cartas);
  update public.mdu_asientos set cartas=a.cartas,estado=case when v_vale>v_tope then 'paso' end,listo=v_vale>=v_tope or p_accion='doblar' where jugador_id=p_yo;
  update public.mdu_mesas set desde=now() where sala_id=p_sala;
  return null;
end;
$$;

create or replace function private.mdu_avanza_casa(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_casa smallint[];
  v_saca smallint[];
  v_c integer;
  v_tope integer;
  v_minimo integer;
  v_natural boolean;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if exists(select 1 from private.mdu_en_mesa(p_sala) where not listo) then return; end if;
  v_tope:=case m.juego when 'siete' then 15 else 21 end;
  v_minimo:=case m.juego when 'siete' then 10 else 17 end;
  if m.fase='apostar' then
    if not exists(select 1 from private.mdu_en_mesa(p_sala)) then perform private.mdu_cerrar_mesa(p_sala); return; end if;
    update public.mdu_asientos a set cartas=private.mdu_saca(p_sala,case m.juego when 'siete' then 1 else 2 end),listo=false where a.jugador_id in (select jugador_id from private.mdu_en_mesa(p_sala));
    update public.mdu_asientos set listo=true,estado='natural' where sala_id=p_sala and lugar is not null and estado is null and m.juego='veintiuna' and private.mdu_vale(m.juego,cartas)=21;
    v_casa:=private.mdu_saca(p_sala,case m.juego when 'siete' then 1 else 2 end);
    update public.mdu_mesas set mesa=v_casa,fase='jugar',desde=now() where sala_id=p_sala returning * into m;
    if exists(select 1 from private.mdu_en_mesa(p_sala) where not listo) then return; end if;
  end if;

  -- Juega la casa: solo si alguien sigue en pie. Se planta en 17, o en 5 en Siete y media.
  v_casa:=m.mesa;
  if exists(select 1 from private.mdu_en_mesa(p_sala) where estado is null) then
    while private.mdu_vale(m.juego,v_casa)<v_minimo loop
      v_saca:=private.mdu_saca(p_sala,1);
      exit when coalesce(cardinality(v_saca),0)=0;
      v_casa:=v_casa||v_saca;
    end loop;
  end if;
  v_c:=private.mdu_vale(m.juego,v_casa);
  v_natural:=m.juego='veintiuna' and v_c=21 and cardinality(v_casa)=2;
  update public.mdu_asientos a set gana=x.paga-a.apuesta,fichas=a.fichas+x.paga from (
    select e.jugador_id,case
      when e.estado='paso' then 0
      when e.estado='natural' then case when v_natural then e.apuesta else ceil(e.apuesta*2.5)::integer end
      when v_natural then 0
      when m.juego='siete' and v.n=15 and v_c<>15 then e.apuesta*3
      when v_c>v_tope or v.n>v_c then e.apuesta*2
      when v.n=v_c then e.apuesta else 0 end as paga
    from private.mdu_en_mesa(p_sala) e cross join lateral (select private.mdu_vale(m.juego,e.cartas) as n) v) x
  where a.jugador_id=x.jugador_id;
  update public.mdu_mesas set mesa=v_casa where sala_id=p_sala;
  perform private.mdu_cerrar_mesa(p_sala);
end;
$$;

-- ---------------------------------------------------------------- Mayor o menor

-- Lo que paga cada escalón, en medios: 1.5, 2, 3, 5 y 8 veces lo apostado.
create or replace function private.mdu_escalon(p_va integer)
returns integer language sql immutable set search_path='' as $$ select (array[3,4,6,10,16])[p_va] $$;

create or replace function private.mdu_juega_mayor(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_va integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  if m.fase='apostar' then return private.mdu_apuesta(a,m.juego,p_accion,p_valor); end if;
  if a.estado is not null then return 'ya_jugaste'; end if;
  v_va:=(m.dato->>'va')::integer;
  if p_accion='auto' then p_accion:=case when v_va>0 then 'planto' when m.mesa[cardinality(m.mesa)]%13<6 then 'mayor' else 'menor' end; end if;
  if p_accion not in ('mayor','menor','planto') or (p_accion='planto' and v_va=0) then return 'datos_invalidos'; end if;
  update public.mdu_asientos set jugada=p_accion,listo=true where jugador_id=p_yo;
  return null;
end;
$$;

create or replace function private.mdu_avanza_mayor(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_va integer;
  v_era integer;
  v_sale smallint[];
  v_es integer;
  v_dijo jsonb;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if exists(select 1 from private.mdu_en_mesa(p_sala) where not listo) then return; end if;
  if m.fase='apostar' then
    if not exists(select 1 from private.mdu_en_mesa(p_sala)) then perform private.mdu_cerrar_mesa(p_sala); return; end if;
    update public.mdu_asientos set listo=false where sala_id=p_sala and lugar is not null and estado is null;
    v_sale:=private.mdu_saca(p_sala,1);
    update public.mdu_mesas set mesa=v_sale,dato='{"va":0}',fase='jugar',desde=now() where sala_id=p_sala;
    return;
  end if;
  v_va:=(m.dato->>'va')::integer;
  -- Quien se planta cobra lo que llevaba.
  update public.mdu_asientos set estado='planto',fichas=fichas+ceil(apuesta*private.mdu_escalon(v_va)/2.0)::integer,gana=ceil(apuesta*private.mdu_escalon(v_va)/2.0)::integer-apuesta
    where sala_id=p_sala and lugar is not null and estado is null and jugada='planto';
  if exists(select 1 from private.mdu_en_mesa(p_sala) where estado is null) then
    v_era:=m.mesa[cardinality(m.mesa)]%13;
    v_sale:=private.mdu_saca(p_sala,1);
    v_es:=v_sale[1]%13;
    v_va:=v_va+1;
    select jsonb_object_agg(jugador_id,jugada) into v_dijo from private.mdu_en_mesa(p_sala) where estado is null;
    -- Si sale igual se salvan todos.
    update public.mdu_asientos set estado='perdio',gana=-apuesta where sala_id=p_sala and lugar is not null and estado is null and ((jugada='mayor' and v_es<v_era) or (jugada='menor' and v_es>v_era));
    if v_va=5 then
      update public.mdu_asientos set estado='planto',fichas=fichas+apuesta*8,gana=apuesta*7 where sala_id=p_sala and lugar is not null and estado is null;
    end if;
    update public.mdu_mesas set mesa=mesa||v_sale,dato=jsonb_build_object('va',v_va),desde=now(),ultimo=jsonb_build_object('que','volteo','dijeron',v_dijo) where sala_id=p_sala;
  end if;
  if exists(select 1 from private.mdu_en_mesa(p_sala) where estado is null) then
    update public.mdu_asientos set listo=false,jugada=null where sala_id=p_sala and lugar is not null and estado is null;
  else perform private.mdu_cerrar_mesa(p_sala); end if;
end;
$$;

-- ---------------------------------------------------------------- Carrera de caballos

create or replace function private.mdu_juega_caballos(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'apostar' then return 'mano_cerrada'; end if;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  return private.mdu_apuesta(a,m.juego,p_accion,p_valor);
end;
$$;

-- La carrera se decide de una vez y cada celular la va enseñando con el mismo reloj. "pasos" son [carta, 1 o -1].
-- Hay cinco cartas a un lado de la pista: cuando los cuatro caballos pasan una, se voltea y ese palo se regresa un paso.
create or replace function private.mdu_avanza_caballos(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_lados smallint[];
  v_monton smallint[];
  v_pos integer[]:=array[0,0,0,0];
  v_pasos jsonb:='[]';
  v_i integer:=0;
  v_lado integer:=1;
  c smallint;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'apostar' or exists(select 1 from private.mdu_en_mesa(p_sala) where not listo) then return; end if;
  if not exists(select 1 from private.mdu_en_mesa(p_sala)) then perform private.mdu_cerrar_mesa(p_sala); return; end if;
  v_lados:=m.monton[1:5]; v_monton:=m.monton[6:];
  loop
    v_i:=v_i+1;
    if v_i>cardinality(v_monton) then v_i:=1; end if;
    c:=v_monton[v_i];
    v_pos[c/10+1]:=v_pos[c/10+1]+1;
    v_pasos:=v_pasos||jsonb_build_array(jsonb_build_array(c,1));
    exit when v_pos[c/10+1]=6;
    if v_lado<=5 and (select min(x) from unnest(v_pos) x)>=v_lado then
      v_pos[v_lados[v_lado]/10+1]:=v_pos[v_lados[v_lado]/10+1]-1;
      v_pasos:=v_pasos||jsonb_build_array(jsonb_build_array(v_lados[v_lado],-1));
      v_lado:=v_lado+1;
    end if;
  end loop;
  update public.mdu_asientos set gana=case when jugada=(c/10)::text then apuesta*3 else -apuesta end,fichas=fichas+case when jugada=(c/10)::text then apuesta*4 else 0 end
    where sala_id=p_sala and lugar is not null and estado is null;
  update public.mdu_mesas set mesa=v_lados,monton='{}',dato=jsonb_build_object('pasos',v_pasos,'primero',c/10,'cada',0.9,'antes',2) where sala_id=p_sala;
  perform private.mdu_cerrar_mesa(p_sala,'{}',null,null,'correr');
end;
$$;

-- ---------------------------------------------------------------- Póker (Texas)

-- Qué tan buena es una mano de 2 a 7 cartas. Se comparan como listas: primero el juego y luego los desempates.
-- 8 escalera de color, 7 póker, 6 full, 5 color, 4 escalera, 3 tercia, 2 dos pares, 1 par, 0 carta alta.
create or replace function private.mdu_poker_vale(p_cartas smallint[])
returns integer[] language plpgsql immutable set search_path='' as $$
declare
  v_palo integer;
  v_color integer[];
  v_todas integer[];
  v_sc integer;
  v_escalera integer;
  g integer[];
  v_resto integer[];
begin
  select array_agg(r order by r desc) into v_todas from (select distinct c%13+2 as r from unnest(p_cartas) c) x;
  select c/13 into v_palo from unnest(p_cartas) c group by c/13 having count(*)>=5;
  if v_palo is not null then
    select array_agg(c%13+2 order by c%13 desc) into v_color from unnest(p_cartas) c where c/13=v_palo;
    -- El as también sirve de 1 para la escalera chica.
    select max(h) into v_sc from generate_series(5,14) h where (select bool_and(case when x=1 then 14 else x end=any(v_color)) from generate_series(h-4,h) x);
    if v_sc is not null then return array[8,v_sc]; end if;
  end if;
  -- "g" son los números con sus repeticiones: cuántas, cuál, cuántas, cuál…
  select array_agg(y order by n desc,r desc,o) into g from (select c%13+2 as r,count(*)::integer as n from unnest(p_cartas) c group by c%13) x cross join lateral (values (1,x.n),(2,x.r)) z(o,y);
  select array_agg(r order by r desc) into v_resto from unnest(v_todas) r where r<>g[2];
  if g[1]=4 then return array[7,g[2]]||v_resto[1:1]; end if;
  if g[1]=3 and coalesce(g[3],0)>=2 then return array[6,g[2],g[4]]; end if;
  if v_color is not null then return 5||v_color[1:5]; end if;
  select max(h) into v_escalera from generate_series(5,14) h where (select bool_and(case when x=1 then 14 else x end=any(v_todas)) from generate_series(h-4,h) x);
  if v_escalera is not null then return array[4,v_escalera]; end if;
  if g[1]=3 then return array[3,g[2]]||v_resto[1:2]; end if;
  if g[1]=2 and coalesce(g[3],0)=2 then return array[2,g[2],g[4]]||array(select r from unnest(v_resto) r where r<>g[4] order by r desc limit 1); end if;
  if g[1]=2 then return array[1,g[2]]||v_resto[1:3]; end if;
  return 0||v_todas[1:5];
end;
$$;

-- Alguien pone fichas en el centro. Si se le acaban, va con todo.
create or replace function private.mdu_poker_pone(p_jugador uuid,p_cuanto integer)
returns void language sql volatile set search_path='' as $$
  update public.mdu_asientos set estado=case when fichas<=p_cuanto then 'todo' else estado end,fichas=fichas-least(fichas,p_cuanto),ronda=ronda+least(fichas,p_cuanto),apuesta=apuesta+least(fichas,p_cuanto)
  where jugador_id=p_jugador
$$;

create or replace function private.mdu_juega_poker(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_va integer;
  v_sube integer;
  v_n integer:=private.mdu_num(p_valor,'n');
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  v_va:=(m.dato->>'va')::integer; v_sube:=(m.dato->>'sube')::integer;
  if p_accion='auto' then p_accion:=case when a.ronda>=v_va then 'pasar' else 'retirarse' end; end if;
  if p_accion='pasar' then
    if a.ronda<v_va then return 'hay_que_igualar'; end if;
  elsif p_accion='igualar' then
    if a.ronda>=v_va then p_accion:='pasar'; else perform private.mdu_poker_pone(p_yo,v_va-a.ronda); end if;
    v_n:=least(a.fichas,v_va-a.ronda);
  elsif p_accion='subir' then
    -- "n" es hasta cuánto sube en esta vuelta. Menos del mínimo solo se vale yendo con todo.
    if v_n is null or v_n<=v_va or v_n>a.ronda+a.fichas or (v_n-v_va<v_sube and v_n<a.ronda+a.fichas) then return 'subida_invalida'; end if;
    perform private.mdu_poker_pone(p_yo,v_n-a.ronda);
    update public.mdu_asientos set listo=false where sala_id=p_sala and jugador_id<>p_yo;
    update public.mdu_mesas set dato=dato||jsonb_build_object('va',v_n,'sube',greatest(v_sube,v_n-v_va)) where sala_id=p_sala;
  elsif p_accion='retirarse' then update public.mdu_asientos set estado='fuera' where jugador_id=p_yo;
  else return 'datos_invalidos'; end if;
  update public.mdu_asientos set listo=true,jugada=p_accion where jugador_id=p_yo returning * into a;
  update public.mdu_mesas set ultimo=jsonb_build_object('quien',p_yo,'que',p_accion,'n',case when p_accion in ('igualar','subir') then v_n end,'todo',a.estado is not distinct from 'todo') where sala_id=p_sala;
  return null;
end;
$$;

-- Reparte el centro. Quien fue con todo con menos fichas solo compite por lo que alcanzó a cubrir.
create or replace function private.mdu_poker_paga(p_sala uuid,p_muestra boolean)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_nivel integer;
  v_antes integer:=0;
  v_tope integer;
  v_bote integer;
  v_ganan uuid[];
  v_n integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  update public.mdu_asientos set gana=-apuesta where sala_id=p_sala and lugar is not null;
  select max(apuesta) into v_tope from private.mdu_en_mesa(p_sala);
  for v_nivel in select distinct apuesta from private.mdu_en_mesa(p_sala) order by 1 loop
    -- En el último nivel entra también lo que haya puesto de más alguien que ya se retiró.
    select sum(least(apuesta,case when v_nivel=v_tope then 1000000 else v_nivel end)-least(apuesta,v_antes)) into v_bote from public.mdu_asientos where sala_id=p_sala and lugar is not null;
    if p_muestra then
      select array_agg(x.jugador_id order by x.lugar<=coalesce((select lugar from public.mdu_asientos where jugador_id=(m.dato->>'boton')::uuid),0),x.lugar) into v_ganan from (
        select e.jugador_id,e.lugar,rank() over (order by private.mdu_poker_vale(e.cartas||m.mesa) desc) as r from private.mdu_en_mesa(p_sala) e where e.apuesta>=v_nivel) x where x.r=1;
    else select array_agg(e.jugador_id) into v_ganan from private.mdu_en_mesa(p_sala) e; end if;
    v_n:=cardinality(v_ganan);
    -- Las fichas que no se pueden partir son para quienes siguen después del botón.
    update public.mdu_asientos a set fichas=a.fichas+x.p,gana=a.gana+x.p from (select v_ganan[i] as id,v_bote/v_n+case when i<=v_bote%v_n then 1 else 0 end as p from generate_series(1,v_n) i) x where a.jugador_id=x.id;
    v_antes:=v_nivel;
  end loop;
  if p_muestra then
    update public.mdu_asientos set jugada=array_to_string(private.mdu_poker_vale(cartas||m.mesa),',') where jugador_id in (select jugador_id from private.mdu_en_mesa(p_sala));
  end if;
  update public.mdu_mesas set dato=dato||jsonb_build_object('muestra',p_muestra) where sala_id=p_sala;
  perform private.mdu_cerrar_mesa(p_sala);
end;
$$;

-- A quién le toca. Si ya hablaron todos, sale lo que sigue de la mesa; al final se enseñan las cartas.
create or replace function private.mdu_avanza_poker(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_pueden integer;
  v_sigue uuid;
  v_nuevas smallint[];
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala))<=1 then perform private.mdu_poker_paga(p_sala,false); return; end if;
  select count(*) into v_pueden from private.mdu_en_mesa(p_sala) where estado is null;
  -- Primero quien ya tenía el turno, si todavía le falta; luego en orden.
  select e.jugador_id into v_sigue from private.mdu_en_mesa(p_sala) e
    -- Si ya nadie más puede apostar, solo falta quien deba igualar lo que otro puso.
    where e.estado is null and case when v_pueden>1 then e.ronda<(m.dato->>'va')::integer or not e.listo else e.ronda<(select max(o.ronda) from private.mdu_en_mesa(p_sala) o) end
    order by e.jugador_id<>coalesce(m.turno,e.jugador_id),e.lugar<=coalesce((select lugar from public.mdu_asientos where jugador_id=m.turno),0),e.lugar limit 1;
  if v_sigue is not null then
    if v_sigue is distinct from m.turno then update public.mdu_mesas set turno=v_sigue,desde=now() where sala_id=p_sala; end if;
    return;
  end if;
  loop
    if cardinality(m.mesa)>=5 then perform private.mdu_poker_paga(p_sala,true); return; end if;
    v_nuevas:=private.mdu_saca(p_sala,case when cardinality(m.mesa)=0 then 3 else 1 end);
    update public.mdu_asientos set ronda=0,listo=false,jugada=null where sala_id=p_sala and lugar is not null and estado is distinct from 'fuera';
    update public.mdu_mesas set mesa=mesa||v_nuevas,dato=dato||jsonb_build_object('va',0,'sube',(dato->>'ciega')::integer),turno=private.mdu_despues(p_sala,(dato->>'boton')::uuid),desde=now() where sala_id=p_sala returning * into m;
    exit when v_pueden>1;
  end loop;
end;
$$;

-- ---------------------------------------------------------------- Mentirosa

-- Por turnos se ponen de 1 a 4 cartas tapadas diciendo que son del número que toca. Cualquiera puede gritar ¡Mentirosa!
-- mientras no ponga quien sigue, que espera 4 segundos. "listo" es quien ya dijo que le cree a la última carta de alguien.
create or replace function private.mdu_juega_mentirosa(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_pone smallint[];
  v_n integer;
  v_quien uuid;
  v_era boolean;
  v_pierde uuid;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  v_n:=(m.dato->>'n')::integer; v_quien:=(m.dato->>'quien')::uuid;
  if p_accion='mentira' then
    if v_n=0 or v_quien=p_yo then return 'datos_invalidos'; end if;
    v_pone:=m.mesa[cardinality(m.mesa)-v_n+1:];
    select bool_and(c%10=(m.dato->>'dijo')::integer) into v_era from unnest(v_pone) c;
    v_pierde:=case when v_era then p_yo else v_quien end;
    update public.mdu_asientos set cartas=cartas||m.mesa where jugador_id=v_pierde;
    update public.mdu_asientos set listo=false where sala_id=p_sala;
    update public.mdu_mesas set mesa='{}',dato=dato||jsonb_build_object('n',0,'quien',null,'dijo',null),desde=now(),
      ultimo=jsonb_build_object('quien',p_yo,'que','mentira','a',v_quien,'cartas',to_jsonb(v_pone),'era',v_era,'dijo',m.dato->'dijo','n',cardinality(m.mesa)) where sala_id=p_sala;
    return null;
  end if;
  if p_accion='creer' then
    if v_n=0 or v_quien=p_yo or exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=v_quien and cardinality(cartas)>0) then return 'datos_invalidos'; end if;
    update public.mdu_asientos set listo=true where jugador_id=p_yo;
    return null;
  end if;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  if p_accion='auto' then
    -- Se le pasa el turno. El número que toca se queda igual.
    update public.mdu_mesas set turno=private.mdu_despues(p_sala,p_yo),desde=now(),ultimo=jsonb_build_object('quien',p_yo,'que','salto') where sala_id=p_sala;
    return null;
  end if;
  if p_accion<>'poner' or jsonb_typeof(p_valor->'cartas') is distinct from 'array' then return 'datos_invalidos'; end if;
  if v_n>0 and (m.desde+interval '4 seconds'>now() or not exists(select 1 from public.mdu_asientos where jugador_id=v_quien and cardinality(cartas)>0)) then return 'aun_no'; end if;
  select array_agg(distinct x::smallint) into v_pone from jsonb_array_elements_text(p_valor->'cartas') x where x ~ '^[0-9]{1,2}$';
  if coalesce(cardinality(v_pone),0) not between 1 and 4 or cardinality(v_pone)<>jsonb_array_length(p_valor->'cartas') or not v_pone<@a.cartas then return 'carta_no_es_tuya'; end if;
  update public.mdu_asientos set cartas=array(select c from unnest(cartas) c where not c=any(v_pone)) where jugador_id=p_yo;
  update public.mdu_asientos set listo=false where sala_id=p_sala;
  update public.mdu_mesas set mesa=mesa||v_pone,turno=private.mdu_despues(p_sala,p_yo),desde=now(),
    dato=dato||jsonb_build_object('n',cardinality(v_pone),'quien',p_yo,'dijo',dato->'toca','toca',((dato->>'toca')::integer+1)%10),
    ultimo=jsonb_build_object('quien',p_yo,'que','puso','n',cardinality(v_pone),'dijo',m.dato->'toca') where sala_id=p_sala;
  return null;
end;
$$;

-- Gana quien se queda sin cartas y nadie le reclama la última, o le reclaman y era verdad.
create or replace function private.mdu_avanza_mentirosa(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_gano uuid;
  v_debe uuid;
  v_puntos jsonb;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  if (select count(*) from private.mdu_en_mesa(p_sala))<2 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
  select jugador_id into v_gano from private.mdu_en_mesa(p_sala) where cardinality(cartas)=0;
  if v_gano is null then
    if exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then return; end if;
    update public.mdu_mesas set turno=private.mdu_despues(p_sala,m.turno),desde=now() where sala_id=p_sala;
    return;
  end if;
  if (m.dato->>'n')::integer>0 and exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id<>v_gano and not listo) then return; end if;
  v_puntos:=jsonb_build_object(v_gano,3);
  select v_puntos||jsonb_object_agg(jugador_id,1) into v_puntos from private.mdu_en_mesa(p_sala)
    where jugador_id<>v_gano and cardinality(cartas)=(select min(cardinality(cartas)) from private.mdu_en_mesa(p_sala) where jugador_id<>v_gano) having (select count(*) from private.mdu_en_mesa(p_sala))>2;
  select jugador_id into v_debe from private.mdu_en_mesa(p_sala) where jugador_id<>v_gano order by cardinality(cartas) desc,random() limit 1;
  perform private.mdu_cerrar_mesa(p_sala,coalesce(v_puntos,jsonb_build_object(v_gano,3)),v_gano,v_debe);
end;
$$;

-- ---------------------------------------------------------------- Burro castigado

-- Quien abre pone la que quiera y los demás siguen el palo. Quien no tiene toma hasta que le salga. La más alta abre la siguiente.
create or replace function private.mdu_juega_burro(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
  v_palo integer;
  v_carta integer:=private.mdu_num(p_valor,'n');
  v_auto boolean:=p_accion='auto';
  v_toma smallint[];
  v_van integer:=0;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_yo;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  v_palo:=(m.dato->>'palo')::integer;
  if v_auto then
    select c into v_carta from unnest(a.cartas) c where v_palo is null or c%40/10=v_palo order by c%10 limit 1;
    p_accion:=case when v_carta is null then 'tomar' else 'tirar' end;
  end if;
  if p_accion='tomar' then
    if v_palo is null or exists(select 1 from unnest(a.cartas) c where c%40/10=v_palo) then return 'si_tienes'; end if;
    loop
      -- Lo que ya se jugó no regresa: si se acabó el montón pasa, y así la mano siempre termina.
      v_toma:=private.mdu_saca(p_sala,1);
      exit when coalesce(cardinality(v_toma),0)=0;
      v_van:=v_van+1;
      a.cartas:=a.cartas||v_toma;
      exit when not v_auto or v_toma[1]%40/10=v_palo;
    end loop;
    update public.mdu_asientos set cartas=a.cartas,ronda=ronda+v_van,listo=coalesce(cardinality(v_toma),0)=0 where jugador_id=p_yo returning * into a;
    update public.mdu_mesas set desde=now(),ultimo=jsonb_build_object('quien',p_yo,'que',case when a.listo then 'paso' else 'tomo' end,'n',a.ronda) where sala_id=p_sala;
    if not v_auto or a.listo then return null; end if;
    v_carta:=v_toma[1];
  elsif p_accion<>'tirar' then return 'datos_invalidos'; end if;
  if v_carta is null or not v_carta=any(a.cartas) then return 'carta_no_es_tuya'; end if;
  if v_palo is not null and v_carta%40/10<>v_palo then return 'sigue_el_palo'; end if;
  update public.mdu_asientos set cartas=array_remove(cartas,v_carta::smallint),listo=true,ronda=0,estado=case when cardinality(cartas)=1 then 'salio' end where jugador_id=p_yo returning * into a;
  update public.mdu_mesas set dato=dato||jsonb_build_object('palo',v_carta%40/10,'baza',(dato->'baza')||jsonb_build_array(jsonb_build_array(p_yo,v_carta)),
    'salieron',(dato->'salieron')||case when a.estado='salio' then jsonb_build_array(p_yo) else '[]'::jsonb end,'llevo',null),
    ultimo=jsonb_build_object('quien',p_yo,'que','tiro','naipe',v_carta,'salio',a.estado is not distinct from 'salio') where sala_id=p_sala;
  return null;
end;
$$;

create or replace function private.mdu_avanza_burro(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_quedan integer;
  v_sigue uuid;
  v_gano uuid;
  v_puntos jsonb;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if m.fase<>'jugar' then return; end if;
  select count(*) into v_quedan from private.mdu_en_mesa(p_sala) where estado is null;
  if v_quedan<=1 then
    -- Nadie había salido todavía y se fueron los demás: se reparte otra vez.
    if jsonb_array_length(m.dato->'salieron')=0 then perform private.mdu_mesa_mano(p_sala,m.mano); return; end if;
    v_puntos:=jsonb_build_object(m.dato->'salieron'->>0,3);
    if jsonb_array_length(m.dato->'salieron')>1 then v_puntos:=v_puntos||jsonb_build_object(m.dato->'salieron'->>1,1); end if;
    perform private.mdu_cerrar_mesa(p_sala,v_puntos,(m.dato->'salieron'->>0)::uuid,(select jugador_id from private.mdu_en_mesa(p_sala) where estado is null));
    return;
  end if;
  select e.jugador_id into v_sigue from private.mdu_en_mesa(p_sala) e where e.estado is null and not e.listo
    order by e.jugador_id<>m.turno,e.lugar<=coalesce((select lugar from public.mdu_asientos where jugador_id=m.turno),0),e.lugar limit 1;
  if v_sigue is null then
    -- Ya tiraron todos: se la lleva la más alta del palo que se abrió.
    select (b->>0)::uuid into v_gano from jsonb_array_elements(m.dato->'baza') with ordinality x(b,o) order by (b->>1)::integer%10 desc,o limit 1;
    select case when estado is null then jugador_id else private.mdu_despues(p_sala,v_gano) end into v_sigue from public.mdu_asientos where jugador_id=v_gano;
    update public.mdu_asientos set listo=false,ronda=0 where sala_id=p_sala and estado is null;
    update public.mdu_mesas set mesa=mesa||array(select (b->>1)::smallint from jsonb_array_elements(dato->'baza') b),
      dato=dato||jsonb_build_object('palo',null,'baza','[]'::jsonb,'llevo',jsonb_build_object('gano',v_gano,'baza',dato->'baza')) where sala_id=p_sala;
  end if;
  if v_sigue is distinct from m.turno or not exists(select 1 from public.mdu_asientos where jugador_id=v_sigue and ronda>0) then
    update public.mdu_mesas set turno=v_sigue,desde=now() where sala_id=p_sala;
  end if;
end;
$$;

-- ---------------------------------------------------------------- Lotería

-- Cuántas cartas se han cantado.
create or replace function private.mdu_cantadas(m public.mdu_mesas)
returns integer language sql stable set search_path='' as $$
  select greatest(0,least(cardinality(m.mesa),floor((extract(epoch from now()-m.desde)-(m.dato->>'antes')::numeric)/(m.dato->>'cada')::numeric)::integer+1))
$$;

-- Con qué se gana: una fila, una columna, una diagonal, las cuatro esquinas o el cuadro del centro.
create or replace function private.mdu_linea(p_tabla smallint[],p_salieron smallint[])
returns integer[] language sql immutable set search_path='' as $$
  select l from (values (1,array[1,2,3,4]),(2,array[5,6,7,8]),(3,array[9,10,11,12]),(4,array[13,14,15,16]),(5,array[1,5,9,13]),(6,array[2,6,10,14]),(7,array[3,7,11,15]),(8,array[4,8,12,16]),
    (9,array[1,6,11,16]),(10,array[4,7,10,13]),(11,array[1,4,13,16]),(12,array[6,7,10,11])) x(i,l)
  where (select bool_and(p_tabla[k]=any(p_salieron)) from unnest(l) k) order by i limit 1
$$;

create or replace function private.mdu_juega_loteria(p_sala uuid,p_yo uuid,p_accion text)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_linea integer[];
  v_van integer;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if p_accion='auto' then return null; end if;
  if p_accion<>'loteria' then return 'datos_invalidos'; end if;
  v_van:=private.mdu_cantadas(m);
  select private.mdu_linea(cartas,m.mesa[1:v_van]) into v_linea from public.mdu_asientos where jugador_id=p_yo;
  if v_linea is null then return 'sin_loteria'; end if;
  update public.mdu_mesas set dato=dato||jsonb_build_object('linea',to_jsonb(v_linea),'van',v_van) where sala_id=p_sala;
  perform private.mdu_cerrar_mesa(p_sala,jsonb_build_object(p_yo,3),p_yo);
  return null;
end;
$$;

-- ---------------------------------------------------------------- El Rey manda

-- Por turnos se voltea una carta y cada número es un reto para todos. Quien voltea dice quién perdió; los demás ganan 1 punto.
-- "fiado" es cuántas veces ha perdido cada quien. El Rey pone una regla que dura hasta que salga otro.
create or replace function private.mdu_juega_rey(p_sala uuid,p_yo uuid,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_abierta boolean;
  v_carta integer;
  v_quien uuid:=private.mdu_uuid(p_valor->>'quien');
  v_regla text;
  v_puntos jsonb:='{}';
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  v_abierta:=(m.dato->>'abierta')::boolean;
  if p_accion='rompio' then
    if m.dato->>'regla' is null or not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=v_quien) then return 'datos_invalidos'; end if;
    update public.mdu_jugadores set puntos=greatest(0,puntos-1) where id=v_quien;
    update public.mdu_asientos set fiado=fiado+1 where jugador_id=v_quien;
    update public.mdu_mesas set ultimo=jsonb_build_object('quien',p_yo,'que','rompio','a',v_quien) where sala_id=p_sala;
    return null;
  end if;
  if m.turno is distinct from p_yo then return 'no_es_tu_turno'; end if;
  if p_accion='voltear' then
    if v_abierta then return 'ya_tomaste'; end if;
    v_carta:=(private.mdu_saca(p_sala,1))[1];
    update public.mdu_mesas set mesa=array[v_carta]::smallint[],dato=dato||'{"abierta":true}',desde=now(),ultimo=jsonb_build_object('quien',p_yo,'que','volteo','naipe',v_carta) where sala_id=p_sala;
    return null;
  end if;
  if p_accion not in ('perdio','auto') or (p_accion='perdio' and not v_abierta) then return 'datos_invalidos'; end if;
  v_carta:=m.mesa[1]%10;
  if p_accion='auto' then v_quien:=null;
  elsif v_carta=9 then
    v_regla:=nullif(private.mdu_texto(p_valor->>'regla',60),'');
    if v_regla is null then return 'falta_regla'; end if;
    v_quien:=null;
  -- El 3 es de quien lo voltea.
  elsif v_carta=2 then v_quien:=p_yo;
  elsif v_quien is not null and not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=v_quien) then return 'persona_invalida';
  elsif v_carta=1 and (v_quien is null or v_quien=p_yo) then return 'persona_invalida'; end if;
  if v_quien is not null then
    update public.mdu_asientos set fiado=fiado+1 where jugador_id=v_quien;
    select jsonb_object_agg(jugador_id,1) into v_puntos from private.mdu_en_mesa(p_sala) where jugador_id<>v_quien;
    update public.mdu_jugadores set puntos=puntos+1 where id in (select jugador_id from private.mdu_en_mesa(p_sala) where jugador_id<>v_quien);
  end if;
  if v_regla is not null then update public.mdu_mesas set dato=dato||jsonb_build_object('regla',jsonb_build_object('quien',p_yo,'t',v_regla)) where sala_id=p_sala returning * into m; end if;
  if m.mano>=m.de then
    perform private.mdu_cerrar_mesa(p_sala,'{}',(select jugador_id from private.mdu_en_mesa(p_sala) order by fiado,random() limit 1),
      (select jugador_id from private.mdu_en_mesa(p_sala) e where e.fiado>(select min(fiado) from private.mdu_en_mesa(p_sala)) order by fiado desc,random() limit 1));
    update public.mdu_mesas set gano=null where sala_id=p_sala and debe is null;
  else
    perform private.mdu_rey_sigue(p_sala);
  end if;
  update public.mdu_mesas set ultimo=jsonb_build_object('quien',p_yo,'que',case when p_accion='auto' then 'salto' else 'perdio' end,'a',v_quien,'carta',v_carta,'puntos',v_puntos) where sala_id=p_sala;
  return null;
end;
$$;

-- Pasa el turno en El Rey manda. Quien acaba de entrar a la sala se sienta de una vez.
create or replace function private.mdu_rey_sigue(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare m public.mdu_mesas%rowtype;
begin
  insert into public.mdu_asientos(jugador_id,sala_id,lugar) select j.id,p_sala,(select coalesce(max(lugar),0) from public.mdu_asientos where sala_id=p_sala)+row_number() over (order by j.unido_en)
    from public.mdu_jugadores j where j.sala_id=p_sala and j.salio_en is null and not exists(select 1 from public.mdu_asientos where jugador_id=j.id);
  select * into m from public.mdu_mesas where sala_id=p_sala;
  update public.mdu_mesas set mano=mano+1,turno=private.mdu_despues(p_sala,m.turno),mesa='{}',monton=case when cardinality(monton)=0 then private.mdu_barajar(40) else monton end,
    dato=dato||'{"abierta":false}',desde=now() where sala_id=p_sala;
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
    else private.mdu_juega_rey(p_sala,p_yo,p_accion,p_valor) end;
end;
$$;

-- Si ya se puede, pasa a lo que sigue. Llamarla de más no hace nada.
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
    when 'rey' then if not exists(select 1 from private.mdu_en_mesa(p_sala) where jugador_id=m.turno) then
        if m.mano>=m.de then perform private.mdu_cerrar_mesa(p_sala); else perform private.mdu_rey_sigue(p_sala); end if;
      end if;
    else null;
  end case;
end;
$$;

-- A quiénes les toca hacer algo y no lo han hecho.
create or replace function private.mdu_mesa_faltan(m public.mdu_mesas)
returns setof uuid language sql stable set search_path='' as $$
  select e.jugador_id from private.mdu_en_mesa(m.sala_id) e where m.fase in ('apostar','jugar') and case
    when m.juego='mentirosa' and exists(select 1 from private.mdu_en_mesa(m.sala_id) where cardinality(cartas)=0) then not e.listo and cardinality(e.cartas)>0
    when m.juego in ('veintiuna','siete','mayor','caballos') then not e.listo
    when m.juego='loteria' then private.mdu_cantadas(m)>=cardinality(m.mesa)
    else e.jugador_id=m.turno end
$$;

-- Desde cuándo los demás pueden seguir sin ellos.
create or replace function private.mdu_mesa_espera(m public.mdu_mesas)
returns timestamptz language sql stable set search_path='' as $$
  select m.desde+case
    when m.fase='correr' then make_interval(secs=>(m.dato->>'antes')::numeric::double precision+jsonb_array_length(m.dato->'pasos')*(m.dato->>'cada')::numeric::double precision)
    when m.juego='loteria' then make_interval(secs=>(m.dato->>'antes')::numeric::double precision+(cardinality(m.mesa)+3)*(m.dato->>'cada')::numeric::double precision)
    when m.juego='mentirosa' and exists(select 1 from private.mdu_en_mesa(m.sala_id) where cardinality(cartas)=0) then interval '10 seconds'
    when (select bool_and(j.ausente) from public.mdu_jugadores j where j.id in (select private.mdu_mesa_faltan(m))) then interval '10 seconds'
    when m.juego='rey' then interval '90 seconds'
    else interval '45 seconds' end
$$;

-- Alguien se fue de la sala a media mano.
create or replace function private.mdu_mesa_sin(p_sala uuid,p_jugador uuid)
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  a public.mdu_asientos%rowtype;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  select * into a from public.mdu_asientos where jugador_id=p_jugador;
  if m.fase not in ('apostar','jugar') or a.lugar is null or a.estado='fuera' then return; end if;
  if m.juego='mentirosa' and m.dato->>'quien'=p_jugador::text then m.dato:=m.dato||jsonb_build_object('n',0,'quien',null,'dijo',null); end if;
  if m.juego='burro' then
    m.dato:=m.dato||jsonb_build_object('salieron',coalesce((select jsonb_agg(x) from jsonb_array_elements(m.dato->'salieron') x where x<>to_jsonb(p_jugador)),'[]'));
  end if;
  update public.mdu_mesas set dato=m.dato,mesa=case when juego='burro' then mesa||a.cartas else mesa end,paso=paso+1,ultimo=null where sala_id=p_sala;
  update public.mdu_asientos set estado='fuera',listo=true,cartas='{}' where jugador_id=p_jugador;
  perform private.mdu_avanza(p_sala);
end;
$$;

-- Todo lo que se hace en la mesa. "p_paso" es lo último que vio la persona: si la mesa ya cambió, lo que puede hacer
-- cualquiera (seguir sin alguien, la siguiente mano, reclamar) no se repite.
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
      when 'siguiente' then true when 'seguir' then true
      when 'mentira' then (p_valor->>'quien') is distinct from (m.dato->>'quien') or (p_valor->>'van') is distinct from cardinality(m.mesa)::text
      when 'creer' then (p_valor->>'quien') is distinct from (m.dato->>'quien') or (p_valor->>'van') is distinct from cardinality(m.mesa)::text
      when 'rompio' then m.ultimo->>'que'='rompio' and (m.ultimo->>'a') is not distinct from (p_valor->>'quien')
      when 'voltear' then m.turno is distinct from yo.id or coalesce((m.dato->>'abierta')::boolean,false)
      when 'perdio' then m.turno is distinct from yo.id or not coalesce((m.dato->>'abierta')::boolean,false)
      else false end) then return jsonb_build_object('ok',true); end if;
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

-- La mesa como la ve cada quien. Una carta tapada va como -1. Lo que falta por salir y las manos de otros no salen de la base.
create or replace function private.mdu_ver_mesa(p_sala uuid,p_yo uuid)
returns jsonb language sql stable set search_path='' as $$
  select jsonb_build_object(
    'juego',m.juego,'mano',m.mano,'de',m.de,'fase',m.fase,'paso',m.paso,'turno',m.turno,'desde',m.desde,'saltar',private.mdu_mesa_espera(m),'dato',m.dato,'ultimo',m.ultimo,
    'faltan',coalesce((select jsonb_agg(x) from private.mdu_mesa_faltan(m) x),'[]'::jsonb),'monton',cardinality(m.monton),
    'mesa',case when m.juego in ('mentirosa','burro') then to_jsonb(array_fill(-1,array[cardinality(m.mesa)]))
      when m.juego='veintiuna' and m.fase='jugar' then to_jsonb(array[m.mesa[1],-1])
      when m.juego='siete' and m.fase='jugar' then '[-1]'::jsonb else to_jsonb(m.mesa) end,
    'gano',m.gano,'debe',m.debe,'prenda',m.prenda,'puntos',m.puntos,
    'tengo',case when m.juego='poker' then (select to_jsonb(private.mdu_poker_vale(y.cartas||m.mesa)) from public.mdu_asientos y where y.jugador_id=p_yo and cardinality(y.cartas)>0) end,
    'asientos',(select jsonb_agg(jsonb_build_object(
        'id',a.jugador_id,'juega',a.lugar is not null and a.estado is distinct from 'fuera','fichas',a.fichas,'fiado',a.fiado,'apuesta',a.apuesta,'ronda',a.ronda,'n',cardinality(a.cartas),'listo',a.listo,'estado',a.estado,'gana',a.gana,
        'jugada',case when m.juego='mayor' and m.fase='jugar' and a.estado is null and a.jugador_id<>p_yo then null else a.jugada end,
        'cartas',case
          when a.jugador_id=p_yo or m.juego='veintiuna' then to_jsonb(a.cartas)
          when m.juego='siete' then case when m.fase='resultado' or a.estado='paso' or cardinality(a.cartas)=0 then to_jsonb(a.cartas) else to_jsonb((-1)::smallint||a.cartas[2:]) end
          when m.juego='poker' and m.fase='resultado' and (m.dato->>'muestra')::boolean and a.estado is distinct from 'fuera' then to_jsonb(a.cartas)
          when m.juego='loteria' and m.gano=a.jugador_id then to_jsonb(a.cartas)
          else '[]'::jsonb end
      ) order by a.lugar nulls last) from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id where a.sala_id=m.sala_id and (j.salio_en is null or a.apuesta>0)))
  from public.mdu_mesas m where m.sala_id=p_sala
$$;

-- ---------------------------------------------------------------- acciones de la sala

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

  if s.estado='espera' then
    update public.mdu_salas set tipo=p_tipo,rev=rev+1 where id=p_sala;
    return jsonb_build_object('ok',true);
  end if;
  if private.mdu_activos(p_sala)<private.mdu_minimo(p_tipo) then return private.mdu_error('faltan_tres'); end if;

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
    elsif s.estado='jugando' and private.mdu_de_naipes(s.tipo) then perform private.mdu_ultima_sin(p_sala,yo.id);
    elsif s.estado='jugando' and private.mdu_de_mesa(s.tipo) then perform private.mdu_mesa_sin(p_sala,yo.id); end if;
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
    'ultima',case when s.estado='jugando' and private.mdu_de_naipes(s.tipo) then private.mdu_ver_ultima(p_sala,yo.id) end,
    'mesa',case when s.estado='jugando' and private.mdu_de_mesa(s.tipo) then private.mdu_ver_mesa(p_sala,yo.id) end
  );
end;
$$;

-- ---------------------------------------------------------------- avisos al celular

-- Sirve para las dos mesas: la de Última carta y la de los demás juegos de cartas.
create or replace function private.mdu_al_cambiar_turno()
returns trigger language plpgsql volatile set search_path='' as $$
begin
  if new.fase='jugar' and new.turno is not null then perform private.mdu_avisar(new.turno,'Te toca','Es tu turno en '||case new.juego when 'piedad' then 'Sin piedad' when 'poker' then 'Póker' when 'mentirosa' then 'Mentirosa' when 'burro' then 'Burro castigado' when 'rey' then 'El Rey manda' else 'Última carta' end||'.',jsonb_build_object('dura',900)); end if;
  return null;
exception when others then
  raise warning 'mdu_al_cambiar_turno: %',sqlerrm;
  return null;
end;
$$;
drop trigger if exists mdu_avisa_turno on public.mdu_mesas;
create trigger mdu_avisa_turno after update of turno on public.mdu_mesas for each row when (new.turno is distinct from old.turno) execute function private.mdu_al_cambiar_turno();

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_mesa(p_sala uuid,p_paso integer,p_accion text,p_valor jsonb default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_mesa(p_sala,p_paso,p_accion,p_valor) $$;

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
