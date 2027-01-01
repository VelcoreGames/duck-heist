-- Zafo 2.2: el historial del grupo, invitar con un toque a gente con la que ya se jugó y las cartas de temporada.
-- Va después de 20270108_me_debes_una_noche.sql y de 20270101_me_debes_una_cartas.sql (que trae las cartas de temporada). Se puede repetir.
begin;

-- ---------------------------------------------------------------- lo que se guarda

-- Una partida terminada, o una noche ya con campeón (tipo 'noche'). No apunta a la sala a propósito: se queda aunque la borren.
create table if not exists public.mdu_partidas (
  id bigint generated always as identity primary key,
  sala_id uuid not null,
  sala text,
  modo text not null,
  tipo text not null,
  noche integer not null,
  jugada_en timestamptz not null default now()
);
create unique index if not exists mdu_partidas_noche_idx on public.mdu_partidas(sala_id,noche) where tipo='noche';
create table if not exists public.mdu_partidas_gente (
  partida_id bigint not null references public.mdu_partidas(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  cara smallint,
  puntos integer not null,
  gano boolean not null,
  primary key (partida_id,user_id)
);
create index if not exists mdu_partidas_gente_de_idx on public.mdu_partidas_gente(user_id,partida_id desc);

-- La gente con la que ya jugó cada quien. "callado": no quiere sus invitaciones. "oculto": la quitó de su lista.
create table if not exists public.mdu_conocidos (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  otro uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  cara smallint,
  veces integer not null default 1,
  ultima timestamptz not null default now(),
  callado boolean not null default false,
  oculto boolean not null default false,
  unique (user_id,otro)
);
create index if not exists mdu_conocidos_otro_idx on public.mdu_conocidos(otro);

create table if not exists public.mdu_invitaciones (
  id bigint generated always as identity primary key,
  sala_id uuid not null references public.mdu_salas(id) on delete cascade,
  de uuid not null references public.mdu_jugadores(id) on delete cascade,
  para uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  cara smallint,
  respuesta text check (respuesta in ('si','no')),
  creada_en timestamptz not null default now(),
  unique (sala_id,para)
);
create index if not exists mdu_invitaciones_para_idx on public.mdu_invitaciones(para,creada_en desc);
create index if not exists mdu_invitaciones_de_idx on public.mdu_invitaciones(de);

-- Un aviso puede ser para alguien que todavía no está en la sala.
alter table public.mdu_avisos alter column jugador_id drop not null;
alter table public.mdu_avisos add column if not exists user_id uuid references auth.users(id) on delete cascade;
create index if not exists mdu_avisos_user_idx on public.mdu_avisos(user_id) where user_id is not null;

alter table public.mdu_cartas add column if not exists temporada text;
alter table public.mdu_tarjetas add column if not exists temporada text;

do $$
declare v text;
begin
  foreach v in array array['mdu_partidas','mdu_partidas_gente','mdu_conocidos','mdu_invitaciones'] loop
    execute format('alter table public.%I enable row level security',v);
    execute format('revoke all on public.%I from public,anon,authenticated',v);
    if not exists(select 1 from pg_catalog.pg_policies where schemaname='public' and tablename=v) then
      execute format('create policy "sin acceso directo" on public.%I for all to anon,authenticated using (false) with check (false)',v);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------- cartas de temporada

-- Las mismas fechas están en src/temporada.ts.
create or replace function private.mdu_temporada(p_dia date default (now() at time zone 'America/Mexico_City')::date)
returns text language sql stable set search_path='' as $$
  select case when d>=1227 or d<=107 then 'anonuevo' when d between 201 and 215 then 'amor' when d between 901 and 917 then 'patrias' when d between 1025 and 1103 then 'muertos' when d between 1212 and 1226 then 'posadas' end
  from (select (extract(month from p_dia)*100+extract(day from p_dia))::integer as d) x
$$;
-- Prende las de la temporada de hoy y apaga las demás. Casi siempre no hay nada que cambiar.
create or replace function private.mdu_temporada_al_dia(p_hoy text default private.mdu_temporada())
returns void language sql volatile set search_path='' as $$
  update public.mdu_cartas set activa=not activa where temporada is not null and activa<>(temporada=coalesce(p_hoy,''));
  update public.mdu_tarjetas set activa=not activa where temporada is not null and activa<>(temporada=coalesce(p_hoy,''));
$$;

-- En su temporada, como tres de cada diez son de las de temporada hasta que ya salieron todas.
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
    where s.id=p_sala and t.activa and t.mazo=p_mazo and t.modo in ('todos',s.modo) and (not t.picante or (s.picantes and t.nivel<=s.nivel))
      and (p_grupo is null or t.grupo=p_grupo) and (p_nivel is null or t.nivel=p_nivel)
    order by coalesce(v.veces,0),random()*case when t.temporada is null then 1 else (select w from peso) end
    limit p_cuantas) x
$$;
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
    random()*case when c.temporada is null then 1 else 0.07 end
  limit 1
$$;

-- ---------------------------------------------------------------- historial

-- Anota una partida o una noche. "v_gente" trae de quién son los puntos; gana quien tenga más, y si nadie tiene no se anota.
create or replace function private.mdu_apuntar(s public.mdu_salas,p_tipo text,p_noche integer,p_puntos jsonb)
returns void language plpgsql volatile set search_path='' as $$
declare
  v_max integer;
  v_id bigint;
begin
  select max(v::integer) into v_max from jsonb_each_text(p_puntos) as x(k,v);
  if coalesce(v_max,0)<=0 or (select count(*) from jsonb_object_keys(p_puntos))<2 then return; end if;
  insert into public.mdu_partidas(sala_id,sala,modo,tipo,noche) values(s.id,s.titulo,s.modo,p_tipo,p_noche) on conflict do nothing returning id into v_id;
  if v_id is null then return; end if;
  insert into public.mdu_partidas_gente(partida_id,user_id,nombre,cara,puntos,gano)
  select v_id,j.user_id,j.nombre,j.cara,x.v::integer,x.v::integer=v_max from jsonb_each_text(p_puntos) as x(k,v) join public.mdu_jugadores j on j.id=x.k::uuid on conflict do nothing;
end;
$$;

-- La noche se anota con dos juegos o más: con uno, ya está la partida.
create or replace function private.mdu_apuntar_noche(s public.mdu_salas,p_noche integer)
returns void language plpgsql volatile set search_path='' as $$
declare v_puntos jsonb;
begin
  if (select count(*) from public.mdu_noches where sala_id=s.id and noche=p_noche)<2 then return; end if;
  select jsonb_object_agg(j.id,coalesce(t.p,0)) into v_puntos from public.mdu_jugadores j
    left join (select x.k,sum(x.v::integer) as p from public.mdu_noches n cross join lateral jsonb_each_text(n.puntos) as x(k,v) where n.sala_id=s.id and n.noche=p_noche group by x.k) t on t.k=j.id::text
  where j.sala_id=s.id and (j.salio_en is null or t.p>0);
  perform private.mdu_apuntar(s,'noche',p_noche,v_puntos);
end;
$$;

create or replace function private.mdu_recordar_gente(p_sala uuid,p_cuenta integer)
returns void language sql volatile set search_path='' as $$
  insert into public.mdu_conocidos as c (user_id,otro,nombre,cara,veces)
  select a.user_id,b.user_id,b.nombre,b.cara,1 from public.mdu_jugadores a join public.mdu_jugadores b on b.sala_id=a.sala_id and b.user_id<>a.user_id
  where a.sala_id=p_sala and a.salio_en is null and b.salio_en is null order by 1,2
  on conflict (user_id,otro) do update set nombre=excluded.nombre,cara=excluded.cara,ultima=now(),oculto=false,veces=c.veces+p_cuenta
$$;

create or replace function private.mdu_al_guardar()
returns trigger language plpgsql volatile set search_path='' as $$
declare v_puntos jsonb;
begin
  if tg_op='DELETE' then
    -- La borran a media noche: se queda quién iba ganando.
    if old.noche_fin is null then perform private.mdu_apuntar_noche(old,old.noche); end if;
    return old;
  end if;
  if new.estado<>old.estado and new.estado in ('jugando','terminada') then perform private.mdu_recordar_gente(new.id,case when new.estado='jugando' then 1 else 0 end); end if;
  -- Los de cama no se guardan nunca, y los de platicar no tienen quién gane.
  if new.estado='terminada' and old.estado='jugando' and not private.mdu_es_caliente(new.tipo) and new.tipo is distinct from 'fondo' then
    select jsonb_object_agg(id,puntos) into v_puntos from public.mdu_jugadores where sala_id=new.id and salio_en is null;
    perform private.mdu_apuntar(new,coalesce(new.tipo,'clasico'),new.noche,v_puntos);
  end if;
  if new.noche<>old.noche then
    if old.noche_fin is null then perform private.mdu_apuntar_noche(old,old.noche); end if;
  elsif new.noche_fin is not null and old.noche_fin is null then perform private.mdu_apuntar_noche(new,new.noche);
  elsif new.noche_fin is null and old.noche_fin is not null then delete from public.mdu_partidas where sala_id=new.id and tipo='noche' and noche=new.noche;
  end if;
  return new;
exception when others then
  raise warning 'mdu_al_guardar: %',sqlerrm;
  return case when tg_op='DELETE' then old else new end;
end;
$$;
create or replace trigger mdu_al_guardar after update of estado,noche,noche_fin on public.mdu_salas for each row execute function private.mdu_al_guardar();
create or replace trigger mdu_al_guardar_antes before delete on public.mdu_salas for each row execute function private.mdu_al_guardar();

-- Con sala: solo las partidas donde estuvieron al menos dos de quienes están ahí, y solo esa gente. Sin sala: todas las mías.
create or replace function private.mdu_historial(p_sala uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_van uuid[];
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if p_sala is not null then
    select array_agg(user_id) into v_van from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
    if not v_user=any(coalesce(v_van,'{}')) then return private.mdu_error('no_estas'); end if;
  end if;
  return (
    with mias as (
      select p.* from public.mdu_partidas p join public.mdu_partidas_gente g on g.partida_id=p.id and g.user_id=v_user
      where v_van is null or exists(select 1 from public.mdu_partidas_gente o where o.partida_id=p.id and o.user_id<>v_user and o.user_id=any(v_van))
    ), filas as (
      select g.*,m.tipo,m.jugada_en from mias m join public.mdu_partidas_gente g on g.partida_id=m.id where v_van is null or g.user_id=any(v_van)
    ), juegos as (
      select user_id,tipo,count(*) filter (where gano) as gano,count(*) as jugo,row_number() over (partition by user_id order by count(*) filter (where gano) desc,count(*),max(jugada_en) desc) as va
      from filas where tipo<>'noche' group by user_id,tipo
    ), gente as (
      select f.user_id,(array_agg(f.nombre order by f.jugada_en desc))[1] as nombre,(array_agg(f.cara order by f.jugada_en desc))[1] as cara,
        count(*) filter (where f.tipo<>'noche') as jugo,count(*) filter (where f.tipo<>'noche' and f.gano) as gano,count(*) filter (where f.tipo='noche' and f.gano) as noches
      from filas f group by f.user_id
    )
    select jsonb_build_object('ok',true,
      'gente',coalesce((select jsonb_agg(jsonb_build_object('yo',x.user_id=v_user,'nombre',x.nombre,'cara',x.cara,'jugo',x.jugo,'gano',x.gano,'noches',x.noches,
          'mejor',(select jsonb_build_object('tipo',k.tipo,'gano',k.gano) from juegos k where k.user_id=x.user_id and k.va=1 and k.gano>0)) order by x.noches desc,x.gano desc,x.jugo,x.nombre)
        from (select * from gente order by (user_id=v_user) desc,jugo desc limit 20) x),'[]'::jsonb),
      'partidas',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'tipo',u.tipo,'sala',u.sala,'jugada',u.jugada_en,
          'gente',(select jsonb_agg(jsonb_build_object('yo',g.user_id=v_user,'nombre',g.nombre,'cara',g.cara,'puntos',g.puntos,'gano',g.gano) order by g.puntos desc,g.nombre) from public.mdu_partidas_gente g where g.partida_id=u.id)) order by u.jugada_en desc,u.id desc)
        from (select * from mias order by jugada_en desc,id desc limit 30) u),'[]'::jsonb)));
end;
$$;

-- Borra lo mío: a los demás les quedan sus partidas, ya sin mi nombre.
create or replace function private.mdu_historial_borrar()
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if auth.uid() is null then return private.mdu_error('sin_sesion'); end if;
  delete from public.mdu_partidas_gente where user_id=auth.uid();
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- invitar con un toque

-- La gente con la que ya jugué. Con sala, dice además cómo va cada quien: si ya está, si ya se le invitó o si dijo que no.
create or replace function private.mdu_gente(p_sala uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if p_sala is not null and not exists(select 1 from public.mdu_jugadores where sala_id=p_sala and user_id=v_user and salio_en is null) then return private.mdu_error('no_estas'); end if;
  return jsonb_build_object('ok',true,'gente',coalesce((
    select jsonb_agg(jsonb_build_object('id',c.id,'nombre',c.nombre,'cara',c.cara,'veces',c.veces,'ultima',c.ultima,'deAntes',c.ultima=c.tope,
      'avisa',exists(select 1 from public.mdu_celulares k where k.user_id=c.otro),
      'como',case when exists(select 1 from public.mdu_jugadores j where j.sala_id=p_sala and j.user_id=c.otro and j.salio_en is null) then 'aqui'
        when i.respuesta='no' then 'no' when i.id is not null then 'invitada' end) order by c.ultima desc,c.veces desc,c.nombre)
    from (select *,max(ultima) over () as tope from public.mdu_conocidos where user_id=v_user and not oculto order by ultima desc limit 40) c
      left join public.mdu_invitaciones i on i.sala_id=p_sala and i.para=c.otro
    where not exists(select 1 from public.mdu_jugadores j where j.sala_id=p_sala and j.user_id=c.otro and j.salio_en is not null)),'[]'::jsonb));
end;
$$;

create or replace function private.mdu_invitar(p_sala uuid,p_gente bigint[])
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  c public.mdu_conocidos%rowtype;
  v_van integer:=0;
  v_nueva boolean;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado='terminada' then return private.mdu_error('sala_terminada'); end if;
  if coalesce(cardinality(p_gente),0) not between 1 and 9 then return private.mdu_error('datos_invalidos'); end if;
  if private.mdu_activos(p_sala)>=(case when s.modo='pareja' then 2 when s.estado='jugando' then private.mdu_maximo(s.tipo) else 10 end) then return private.mdu_error('sala_llena'); end if;
  if (select count(*) from public.mdu_invitaciones i join public.mdu_jugadores j on j.id=i.de where j.user_id=yo.user_id and i.creada_en>now()-interval '1 hour')+cardinality(p_gente)>40 then return private.mdu_error('demasiadas_invitaciones'); end if;
  for c in select * from public.mdu_conocidos where user_id=yo.user_id and id=any(p_gente) and not oculto order by array_position(p_gente,id) loop
    continue when exists(select 1 from public.mdu_jugadores where sala_id=p_sala and user_id=c.otro);
    v_van:=v_van+1;
    -- Otra vez a la misma persona: solo después de dos minutos, para no llenarla de avisos.
    insert into public.mdu_invitaciones as i (sala_id,de,para,nombre,cara) values(p_sala,yo.id,c.otro,c.nombre,c.cara)
    on conflict (sala_id,para) do update set de=excluded.de,nombre=excluded.nombre,cara=excluded.cara,respuesta=null,creada_en=now() where i.creada_en<now()-interval '2 minutes'
    returning true into v_nueva;
    -- Si esa persona ya no quiere invitaciones de aquí, ni le suena ni la ve (mdu_me_invitan), y a quien invita no se le dice.
    if v_nueva and exists(select 1 from public.mdu_celulares where user_id=c.otro) and not exists(select 1 from public.mdu_conocidos where user_id=c.otro and otro=yo.user_id and callado) then
      insert into public.mdu_avisos(user_id,titulo,cuerpo,codigo,etiqueta,dura)
      values(c.otro,yo.nombre||' te invita a jugar',coalesce(s.titulo||': ','')||'toca para entrar a la sala.',s.codigo,s.codigo,case when private.mdu_juntos(s.tipo) then 3600 else 86400 end);
      perform private.mdu_timbre();
    end if;
    v_nueva:=null;
  end loop;
  if v_van=0 then return private.mdu_error('persona_invalida'); end if;
  perform private.mdu_tocar(p_sala);
  return jsonb_build_object('ok',true,'van',v_van);
end;
$$;

-- Las que me han hecho y todavía sirven.
create or replace function private.mdu_me_invitan(p_user uuid)
returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'codigo',s.codigo,'sala',s.titulo,'tipo',coalesce(s.tipo,'clasico'),'estado',s.estado,'van',private.mdu_activos(s.id),'de',j.nombre,'cara',j.cara,'nombre',i.nombre) order by i.creada_en desc),'[]'::jsonb)
  from public.mdu_invitaciones i join public.mdu_salas s on s.id=i.sala_id join public.mdu_jugadores j on j.id=i.de
  where i.para=p_user and i.respuesta is null and i.creada_en>now()-interval '1 day' and s.estado<>'terminada' and s.termina_en is distinct from least(s.termina_en,now())
    and not exists(select 1 from public.mdu_jugadores x where x.sala_id=s.id and x.user_id=p_user)
    and not exists(select 1 from public.mdu_conocidos c where c.user_id=p_user and c.otro=j.user_id and c.callado)
    and private.mdu_activos(s.id)<(case when s.modo='pareja' then 2 when s.estado='jugando' then private.mdu_maximo(s.tipo) else 10 end)
$$;

-- si: entra directo, con el nombre con que ya lo conocen. no: ahorita no. callar: no, y tampoco quiero más de esa persona.
create or replace function private.mdu_invitacion(p_id bigint,p_accion text,p_nombre text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  i public.mdu_invitaciones%rowtype;
  v_codigo text;
  v_nombre text;
  r jsonb;
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if coalesce(p_accion,'') not in ('si','no','callar') then return private.mdu_error('datos_invalidos'); end if;
  select * into i from public.mdu_invitaciones where id=p_id and para=v_user;
  if not found then return private.mdu_error('invitacion_vencida'); end if;
  if p_accion='si' then
    select codigo into v_codigo from public.mdu_salas where id=i.sala_id;
    v_nombre:=coalesce(private.mdu_nombre(p_nombre),i.nombre);
    r:=private.mdu_unirse(v_codigo,v_nombre);
    for n in 2..9 loop
      exit when r->>'code' is distinct from 'nombre_repetido';
      r:=private.mdu_unirse(v_codigo,btrim(left(v_nombre,14))||' '||n);
    end loop;
    if not (r->>'ok')::boolean then return r; end if;
    update public.mdu_invitaciones set respuesta='si' where id=i.id;
    return r;
  end if;
  update public.mdu_invitaciones set respuesta='no' where id=i.id;
  if p_accion='callar' then
    insert into public.mdu_conocidos(user_id,otro,nombre,cara,callado,oculto) select v_user,j.user_id,j.nombre,j.cara,true,true from public.mdu_jugadores j where j.id=i.de and j.user_id<>v_user
    on conflict (user_id,otro) do update set callado=true,oculto=true;
  end if;
  perform private.mdu_tocar(i.sala_id);
  return jsonb_build_object('ok',true);
end;
$$;

-- La quita de mi lista. Si vuelven a jugar, regresa.
create or replace function private.mdu_gente_quitar(p_id bigint)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if auth.uid() is null then return private.mdu_error('sin_sesion'); end if;
  update public.mdu_conocidos set oculto=true where id=p_id and user_id=auth.uid();
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.cartero_mdu_tomar(p_clave text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  b private.mdu_buzon%rowtype;
  v_avisos jsonb;
  v_n integer;
begin
  select * into b from private.mdu_buzon;
  if b.clave is distinct from p_clave then return private.mdu_error('no_eres_el_cartero'); end if;
  if b.publica is null then return jsonb_build_object('ok',true,'publica',null); end if;
  with t as (
    update public.mdu_avisos set tomado_en=now() where id in (
      select id from public.mdu_avisos where tomado_en is null and desde<=now() order by id limit 40 for update skip locked)
    returning *)
  select count(*),coalesce(jsonb_agg(jsonb_build_object('titulo',t.titulo,'cuerpo',t.cuerpo,'sala',t.codigo,'etiqueta',t.etiqueta,'dura',t.dura,'celulares',c.lista) order by t.id)
      filter (where c.lista is not null and t.desde+t.dura*interval '1 second'>now()),'[]'::jsonb)
    into v_n,v_avisos
  from t left join public.mdu_jugadores j on j.id=t.jugador_id
    left join lateral (select jsonb_agg(jsonb_build_object('id',k.id,'direccion',k.direccion,'p256dh',k.p256dh,'auth',k.auth)) as lista
      from public.mdu_celulares k where k.user_id=coalesce(t.user_id,j.user_id) and (t.user_id is not null or j.salio_en is null)) c on true;
  return jsonb_build_object('ok',true,'publica',b.publica,'privada',b.privada,'avisos',v_avisos,'mas',v_n=40);
end;
$$;

-- ---------------------------------------------------------------- lo de antes, con lo nuevo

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
    ) x),'[]'::jsonb),'invitaciones',private.mdu_me_invitan(v_user));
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
        'creador',j.id=s.creador_id,'activo',j.salio_en is null,'cara',j.cara,
        'gesto',case when j.gesto_en>now()-interval '12 seconds' then jsonb_build_object('n',j.gesto,'en',j.gesto_en) end,'aceptaPicantes',j.acepta_picantes,'sinAlcohol',j.sin_alcohol
      ) order by j.unido_en) from public.mdu_jugadores j where j.sala_id=s.id and (j.salio_en is null or s.estado<>'espera')),
    'noche',jsonb_build_object('num',s.noche,'fin',s.noche_fin is not null,'pausa',s.pausa,'lista',to_jsonb(s.lista),
      'juegos',coalesce((select jsonb_agg(jsonb_build_object('tipo',n.tipo,'puntos',n.puntos) order by n.num) from public.mdu_noches n where n.sala_id=s.id and n.noche=s.noche),'[]'::jsonb)),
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
  -- Su historial y su gente. Lo que ya tenía la cuenta se queda como está.
  update public.mdu_partidas_gente g set user_id=v_user where g.user_id=v_viejo and not exists(select 1 from public.mdu_partidas_gente x where x.partida_id=g.partida_id and x.user_id=v_user);
  update public.mdu_conocidos c set user_id=v_user where c.user_id=v_viejo and c.otro<>v_user and not exists(select 1 from public.mdu_conocidos x where x.user_id=v_user and x.otro=c.otro);
  update public.mdu_conocidos c set otro=v_user where c.otro=v_viejo and c.user_id<>v_user and not exists(select 1 from public.mdu_conocidos x where x.otro=v_user and x.user_id=c.user_id);
  update public.mdu_invitaciones i set para=v_user where i.para=v_viejo and not exists(select 1 from public.mdu_invitaciones x where x.sala_id=i.sala_id and x.para=v_user);
  return jsonb_build_object('ok',true);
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
  perform private.mdu_temporada_al_dia();
  -- Partidas que ya nadie guarda en su historial.
  delete from public.mdu_partidas where id in (select p.id from public.mdu_partidas p where not exists(select 1 from public.mdu_partidas_gente g where g.partida_id=p.id) limit 200);
  -- Invitados (sin correo) que ya no están en ninguna sala ni, en medio año, en el historial de alguien. Si no se pueden borrar, el juego sigue igual.
  begin
    delete from auth.users where id in (
      select u.id from auth.users u
      where u.is_anonymous and u.created_at<now()-interval '30 days'
        and not exists(select 1 from public.mdu_jugadores j where j.user_id=u.id)
        and not exists(select 1 from public.mdu_partidas_gente g join public.mdu_partidas p on p.id=g.partida_id where g.user_id=u.id and p.jugada_en>now()-interval '180 days')
      limit 200);
  exception when insufficient_privilege or foreign_key_violation then null;
  end;
end;
$$;

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_historial(p_sala uuid default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_historial(p_sala) $$;
create or replace function public.mdu_historial_borrar()
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_historial_borrar() $$;
create or replace function public.mdu_gente(p_sala uuid default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_gente(p_sala) $$;
create or replace function public.mdu_gente_quitar(p_id bigint)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_gente_quitar(p_id) $$;
create or replace function public.mdu_invitar(p_sala uuid,p_gente bigint[])
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_invitar(p_sala,p_gente) $$;
create or replace function public.mdu_invitacion(p_id bigint,p_accion text,p_nombre text default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_invitacion(p_id,p_accion,p_nombre) $$;

-- Las de hoy quedan prendidas, y cada madrugada se revisa si cambió la temporada.
select private.mdu_temporada_al_dia();
do $$ begin
  if exists(select 1 from pg_catalog.pg_namespace where nspname='cron') then perform cron.schedule('mdu-temporada','2 6 * * *','select private.mdu_temporada_al_dia()'); end if;
end $$;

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

