-- Me Debes Una: avisos al celular (te lanzaron una carta, te toca, ya cumplió, se acaba el tiempo…).
-- La base decide qué se avisa y a quién. La función "mdu-avisos" (supabase/functions) los cifra y los manda.
-- Va después de 20261231_me_debes_una_rondas.sql. Se puede aplicar más de una vez.
begin;

-- pg_net le toca el timbre a la función al guardar un aviso; pg_cron mueve el reloj y los recordatorios.
do $$
begin
  if exists(select 1 from pg_catalog.pg_available_extensions where name='pg_net') then create extension if not exists pg_net with schema extensions; end if;
  if exists(select 1 from pg_catalog.pg_available_extensions where name='pg_cron') then create extension if not exists pg_cron with schema pg_catalog; end if;
end $$;

-- ---------------------------------------------------------------- tablas

-- Los celulares que pidieron avisos. "direccion" la da el navegador y solo sirve para mandarle avisos de este juego.
create table if not exists public.mdu_celulares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  direccion text not null unique,
  p256dh text not null,
  auth text not null,
  zona text not null default 'America/Mexico_City',
  creado_en timestamptz not null default now(),
  usado_en timestamptz not null default clock_timestamp()
);
create index if not exists mdu_celulares_user_idx on public.mdu_celulares(user_id);

-- Lo que está por mandarse. Los recordatorios llevan "clave" para no repetirse, y por eso se guardan un tiempo.
create table if not exists public.mdu_avisos (
  id bigint generated always as identity primary key,
  jugador_id uuid not null references public.mdu_jugadores(id) on delete cascade,
  clave text,
  titulo text not null,
  cuerpo text not null,
  codigo text not null,
  etiqueta text not null check (etiqueta ~ '^[A-Za-z0-9_-]{1,32}$'),
  dura integer not null,
  creado_en timestamptz not null default now(),
  desde timestamptz not null default now(),
  tomado_en timestamptz
);
create unique index if not exists mdu_avisos_clave_idx on public.mdu_avisos(jugador_id,clave) where clave is not null;
create index if not exists mdu_avisos_jugador_idx on public.mdu_avisos(jugador_id);
create index if not exists mdu_avisos_pendientes_idx on public.mdu_avisos(desde) where tomado_en is null;

-- Pase para seguir la partida en otro lado. En iPhone los avisos solo llegan con el juego instalado, y la app
-- instalada no ve las salas que se abrieron en Safari.
create table if not exists public.mdu_pases (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pase text not null unique,
  vence_en timestamptz not null
);

do $$
declare t text;
begin
  foreach t in array array['mdu_celulares','mdu_avisos','mdu_pases'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('drop policy if exists "sin acceso directo" on public.%I',t);
    execute format('create policy "sin acceso directo" on public.%I as restrictive for all to anon,authenticated using (false) with check (false)',t);
  end loop;
end $$;

-- Un solo renglón: a dónde se toca el timbre, la clave con que la función se identifica y las llaves con que se
-- firman los avisos. Las llaves las crea la propia función la primera vez: nadie las ve ni pasan por el repositorio.
create table if not exists private.mdu_buzon (
  unico boolean primary key default true check (unico),
  direccion text not null,
  clave text not null,
  publica text,
  privada text
);
alter table private.mdu_buzon enable row level security;
revoke all on private.mdu_buzon from public,anon,authenticated;
insert into private.mdu_buzon(direccion,clave)
values('https://nohiktjbysfkhtiqdbjy.supabase.co/functions/v1/mdu-avisos',encode(extensions.gen_random_bytes(32),'hex'))
on conflict do nothing;

-- ---------------------------------------------------------------- mandar un aviso

-- Le avisa a la función que hay algo por mandar. Una vez por transacción basta.
create or replace function private.mdu_timbre()
returns void language plpgsql volatile set search_path='' as $$
declare b private.mdu_buzon%rowtype;
begin
  if current_setting('mdu.timbre',true)=pg_catalog.pg_current_xact_id()::text or not exists(select 1 from pg_catalog.pg_namespace where nspname='net') then return; end if;
  perform set_config('mdu.timbre',pg_catalog.pg_current_xact_id()::text,true);
  select * into b from private.mdu_buzon;
  perform net.http_post(url:=b.direccion,headers:=jsonb_build_object('Content-Type','application/json','x-mdu-clave',b.clave),body:='{}'::jsonb,timeout_milliseconds:=20000);
end;
$$;

-- Cuándo se le puede mandar algo que no urge: ya, o a las 9 de la mañana de su ciudad si allá es de noche.
create or replace function private.mdu_buena_hora(p_user uuid)
returns timestamptz language sql stable set search_path='' as $$
  select case when extract(hour from l.aqui) between 9 and 21 then now()
    else (date_trunc('day',l.aqui)+case when extract(hour from l.aqui)<9 then interval '9 hours' else interval '33 hours' end) at time zone c.zona end
  from (select zona from public.mdu_celulares where user_id=p_user order by usado_en desc limit 1) c, lateral (select now() at time zone c.zona as aqui) l
$$;

-- Guarda un aviso para alguien de la sala, si tiene un celular que los pidió. A quien hizo la jugada no se le avisa.
-- Opciones: etiqueta (el siguiente con la misma lo reemplaza), dura (segundos que vale), calma (no de noche),
-- clave (para mandarlo una sola vez) y codigo (la sala que abre, si no es la suya).
create or replace function private.mdu_avisar(p_jugador uuid,p_titulo text,p_cuerpo text,p_opciones jsonb default '{}')
returns void language plpgsql volatile set search_path='' as $$
declare
  j record;
  v_desde timestamptz;
begin
  select u.user_id,s.codigo,s.titulo into j from public.mdu_jugadores u join public.mdu_salas s on s.id=u.sala_id where u.id=p_jugador and u.salio_en is null;
  if not found or j.user_id is not distinct from auth.uid() or not exists(select 1 from public.mdu_celulares where user_id=j.user_id) then return; end if;
  v_desde:=case when (p_opciones->>'calma')::boolean then private.mdu_buena_hora(j.user_id) else now() end;
  insert into public.mdu_avisos(jugador_id,clave,titulo,cuerpo,codigo,etiqueta,dura,desde)
  values(p_jugador,p_opciones->>'clave',p_titulo,coalesce(j.titulo||': ','')||p_cuerpo,coalesce(p_opciones->>'codigo',j.codigo),
    replace(coalesce(p_opciones->>'etiqueta',j.codigo),'-',''),coalesce((p_opciones->>'dura')::integer,86400),v_desde)
  on conflict (jugador_id,clave) where clave is not null do nothing;
  if found and v_desde<=now() then perform private.mdu_timbre(); end if;
end;
$$;

-- "Quedan 5 horas" o "Queda menos de una hora".
create or replace function private.mdu_quedan(p_hasta timestamptz)
returns text language sql stable set search_path='' as $$
  select case when h<=1 then 'Queda menos de una hora' else 'Quedan '||h||' horas' end from (select ceil(extract(epoch from p_hasta-now())/3600)::integer as h) x
$$;

-- ---------------------------------------------------------------- qué se avisa
-- Van en disparadores para no tocar las reglas. Si un aviso falla, la jugada sigue.
-- El nombre de una carta picante nunca sale en el aviso: se ve con el celular bloqueado.

create or replace function private.mdu_al_jugar()
returns trigger language plpgsql volatile set search_path='' as $$
declare
  v_carta text;
  v_de text;
  v_para text;
  v_verde text;
  v_entre text;
  o jsonb:=jsonb_build_object('etiqueta',new.id);
begin
  if new.de=new.para or (tg_op='UPDATE' and new.estado=old.estado) then return null; end if;
  select case when not picante then nombre end into v_carta from public.mdu_cartas where num=new.carta;
  select nombre into v_de from public.mdu_jugadores where id=new.de;
  select nombre into v_para from public.mdu_jugadores where id=new.para;
  if new.respuesta is not null then select nombre into v_verde from public.mdu_cartas where num=new.respuesta; end if;

  if tg_op='INSERT' then
    -- Con El Suplente la carta original todavía está en la mesa cuando nace la nueva.
    if new.sin_verde then
      select j.nombre into v_entre from public.mdu_jugadas g join public.mdu_jugadores j on j.id=g.para
        where g.sala_id=new.sala_id and g.id<>new.id and g.carta=new.carta and g.estado='lanzada' and g.de=new.de limit 1;
    end if;
    if v_entre is not null then
      perform private.mdu_avisar(new.para,'Te toca en lugar de '||v_entre,v_de||' lanzó '||coalesce(v_carta,'una carta')||'.',o);
    elsif new.sin_verde then
      perform private.mdu_avisar(new.para,v_de||' te rebotó tu carta','Ahora te toca a ti'||coalesce(': '||v_carta,'')||'.',o);
    else
      perform private.mdu_avisar(new.para,v_de||' te lanzó una carta',coalesce(v_carta||'.','Entra a ver qué te tocó.'),o);
    end if;
  elsif new.estado='aceptada' and old.estado='por_confirmar' then
    perform private.mdu_avisar(new.para,v_de||' dice que todavía no','Te falta cumplir '||coalesce(v_carta,'una carta')||'.',o);
  elsif new.estado='aceptada' then
    perform private.mdu_avisar(new.de,v_para||case when v_verde is null then ' aceptó tu carta' else ' te respondió con '||v_verde end,coalesce('La va a cumplir: '||v_carta||'.','Entra a ver cómo quedó.'),o);
  elsif new.estado='por_confirmar' then
    perform private.mdu_avisar(new.de,v_para||' dice que ya cumplió',coalesce(v_carta||'. ','')||'Confírmalo para que gane sus puntos.',o);
  elsif new.estado='cumplida' and old.estado='por_confirmar' then
    perform private.mdu_avisar(new.para,'¡Ganaste 3 puntos!','Cumpliste '||coalesce(v_carta,'una carta')||'.',o||jsonb_build_object('calma',auth.uid() is null));
  elsif new.estado='cumplida' then
    perform private.mdu_avisar(new.de,v_para||' ya cumplió',coalesce(v_carta||'.','Entra a ver cómo quedó.'),o);
  elsif new.estado='pasada' then
    perform private.mdu_avisar(new.de,v_para||' pasó tu carta',coalesce(v_carta,'La carta')||' regresó a tu mano.',o);
  elsif new.estado='cancelada' and v_verde is not null then
    perform private.mdu_avisar(new.de,v_para||' canceló tu carta con '||v_verde,coalesce(v_carta||'.','Entra a ver cómo quedó.'),o);
  elsif new.estado='suplida' then
    perform private.mdu_avisar(new.de,v_para||' mandó a alguien más',coalesce(v_carta||'.','Entra a ver cómo quedó.'),o);
  elsif new.estado in ('vencida','no_cumplida') then
    perform private.mdu_avisar(new.de,v_para||case when new.estado='vencida' then ' no contestó a tiempo' else ' no cumplió a tiempo' end,coalesce(v_carta,'La carta')||' regresó a tu mano.',o||jsonb_build_object('calma',true));
  end if;
  return null;
exception when others then
  raise warning 'mdu_al_jugar: %',sqlerrm;
  return null;
end;
$$;

create or replace function private.mdu_al_cambiar_sala()
returns trigger language plpgsql volatile set search_path='' as $$
declare
  j public.mdu_jugadores%rowtype;
  v_max integer;
  v_ganan text[];
  v_quien text;
begin
  if new.estado='jugando' and old.estado<>'jugando' then
    for j in select * from public.mdu_jugadores where sala_id=new.id and salio_en is null and id is distinct from new.turno_id loop
      perform private.mdu_avisar(j.id,'Ya empezó la partida',case when private.mdu_juntos(new.tipo) then 'Entra, te están esperando.' else 'Tus cartas te esperan.' end,
        jsonb_build_object('dura',case when private.mdu_juntos(new.tipo) then 3600 end));
    end loop;
  elsif new.estado='terminada' and old.estado='jugando' then
    select max(puntos) into v_max from public.mdu_jugadores where sala_id=new.id and salio_en is null;
    select array_agg(nombre) into v_ganan from public.mdu_jugadores where sala_id=new.id and salio_en is null and puntos=v_max;
    for j in select * from public.mdu_jugadores where sala_id=new.id and salio_en is null loop
      perform private.mdu_avisar(j.id,'Se acabó la partida',case
        when cardinality(v_ganan)>1 then 'Quedó en empate.'
        when j.puntos=v_max then '¡Ganaste!'
        else 'Ganó '||v_ganan[1]||'.' end,jsonb_build_object('calma',auth.uid() is null));
    end loop;
  end if;
  if new.turno_id is distinct from old.turno_id and new.estado='jugando' then
    perform private.mdu_avisar(new.turno_id,'Te toca','¿Pregunta o reto?',jsonb_build_object('dura',900));
  end if;
  if new.revancha_id is not null and old.revancha_id is null then
    select nombre into v_quien from public.mdu_jugadores where sala_id=new.id and user_id=auth.uid();
    for j in select * from public.mdu_jugadores where sala_id=new.id and salio_en is null loop
      perform private.mdu_avisar(j.id,coalesce(v_quien,'Alguien')||' quiere la revancha','Entra y juegan otra vez.',
        jsonb_build_object('codigo',(select codigo from public.mdu_salas where id=new.revancha_id)));
    end loop;
  end if;
  return null;
exception when others then
  raise warning 'mdu_al_cambiar_sala: %',sqlerrm;
  return null;
end;
$$;

create or replace function private.mdu_al_entrar_alguien()
returns trigger language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  n integer:=private.mdu_activos(new.sala_id);
begin
  select * into s from public.mdu_salas where id=new.sala_id;
  if s.estado='espera' and s.creador_id is not null then
    perform private.mdu_avisar(s.creador_id,new.nombre||' entró a la sala',case when n<private.mdu_minimo(s.tipo) then 'Van '||n||', falta más gente.' when s.modo='pareja' then 'Ya están los dos: empieza cuando quieras.' else 'Ya son '||n||': empieza cuando quieras.' end);
  end if;
  return null;
exception when others then
  raise warning 'mdu_al_entrar_alguien: %',sqlerrm;
  return null;
end;
$$;

-- En los juegos por rondas, a quien tiene a todos esperando.
create or replace function private.mdu_al_contestar()
returns trigger language plpgsql volatile set search_path='' as $$
declare
  r public.mdu_rondas%rowtype;
  v_faltan uuid[];
begin
  select * into r from public.mdu_rondas where id=new.ronda_id;
  if r.fase<>'adivinar' then
    select array_agg(x) into v_faltan from private.mdu_faltan(r) x;
    if cardinality(v_faltan)=1 then perform private.mdu_avisar(v_faltan[1],'Solo faltas tú','Ya contestaron los demás.',jsonb_build_object('dura',180)); end if;
  end if;
  return null;
exception when others then
  raise warning 'mdu_al_contestar: %',sqlerrm;
  return null;
end;
$$;

drop trigger if exists mdu_avisa_jugada on public.mdu_jugadas;
create trigger mdu_avisa_jugada after insert or update of estado on public.mdu_jugadas for each row execute function private.mdu_al_jugar();
drop trigger if exists mdu_avisa_sala on public.mdu_salas;
create trigger mdu_avisa_sala after update of estado,turno_id,revancha_id on public.mdu_salas for each row
  when (new.estado<>old.estado or new.turno_id is distinct from old.turno_id or new.revancha_id is distinct from old.revancha_id) execute function private.mdu_al_cambiar_sala();
drop trigger if exists mdu_avisa_entrada on public.mdu_jugadores;
create trigger mdu_avisa_entrada after insert on public.mdu_jugadores for each row execute function private.mdu_al_entrar_alguien();
drop trigger if exists mdu_avisa_respuesta on public.mdu_respuestas;
create trigger mdu_avisa_respuesta after insert on public.mdu_respuestas for each row execute function private.mdu_al_contestar();

-- ---------------------------------------------------------------- recordatorios

-- Corre cada 5 minutos. Solo mira salas donde alguien pidió avisos: las demás siguen como siempre.
create or replace function private.mdu_recordar()
returns void language plpgsql volatile set search_path='' as $$
declare x record;
begin
  -- Lo que se venció sin que nadie entrara.
  for x in select s.id from public.mdu_salas s where s.estado='jugando'
      and exists(select 1 from public.mdu_jugadores j join public.mdu_celulares c on c.user_id=j.user_id where j.sala_id=s.id and j.salio_en is null)
      and (s.termina_en<=now() or exists(select 1 from public.mdu_jugadas g where g.sala_id=s.id and g.estado in ('lanzada','aceptada','por_confirmar') and g.vence_en<=now()))
    limit 100 for update of s skip locked
  loop
    perform private.mdu_poner_al_dia(x.id);
  end loop;

  -- Una vez cada uno, de día, y solo en las partidas de varios días.
  for x in
    with gente as (
      select j.id,j.sala_id,j.robo_desde,s.modo,s.duracion,s.termina_en from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id
      where s.estado='jugando' and s.duracion in ('semana','mes','infinito') and j.salio_en is null
        and exists(select 1 from public.mdu_celulares c where c.user_id=j.user_id) and private.mdu_buena_hora(j.user_id)<=now()
    )
    select g.para as id,d.nombre||' espera tu respuesta' as titulo,private.mdu_quedan(g.vence_en)||' para contestar'||case when c.picante then '.' else ' '||c.nombre||'.' end as cuerpo,'contesta:'||g.id as clave,g.id::text as etiqueta
      from public.mdu_jugadas g join gente p on p.id=g.para join public.mdu_jugadores d on d.id=g.de join public.mdu_cartas c on c.num=g.carta
      where g.estado='lanzada' and g.vence_en>now() and g.vence_en<=now()+interval '12 hours'
    union all
    select g.para,'Te falta cumplir '||case when c.picante then 'una carta' else c.nombre end,private.mdu_quedan(g.vence_en)||' y vale 3 puntos.','cumple:'||g.id,g.id::text
      from public.mdu_jugadas g join gente p on p.id=g.para join public.mdu_cartas c on c.num=g.carta
      where g.estado='aceptada' and g.de<>g.para and g.vence_en>now() and g.vence_en<=now()+interval '24 hours'
    union all
    select p.id,'La partida está por acabarse',private.mdu_quedan(p.termina_en)||' para lanzar tus cartas.','acaba',null
      from gente p where p.termina_en>now() and p.termina_en<=now()+interval '24 hours'
    union all
    -- "robo_desde" se mueve cuando alguien abre la sala: si nadie entra, esto sale una sola vez.
    select p.id,'Te espera una carta nueva',case when p.modo='pareja' then coalesce((select 'Ábrela y lánzasela a '||o.nombre||'.' from public.mdu_jugadores o where o.sala_id=p.sala_id and o.id<>p.id and o.salio_en is null limit 1),'Ábrela.') else 'Ábrela y escoge a quién se la lanzas.' end,
      'carta:'||extract(epoch from p.robo_desde)::bigint,null
      from gente p where p.robo_desde<=now()-private.mdu_plazo(p.duracion,'robo') and p.termina_en>now()+interval '24 hours'
        and (select count(*) from public.mdu_manos m where m.jugador_id=p.id)<10
  loop
    perform private.mdu_avisar(x.id,x.titulo,x.cuerpo,jsonb_build_object('clave',x.clave,'etiqueta',x.etiqueta));
  end loop;

  delete from public.mdu_avisos where creado_en<now()-interval '60 days' or (clave is null and tomado_en<now()-interval '1 day');
  delete from public.mdu_pases where vence_en<now();
  -- El juego renueva "usado_en" cada vez que se abre.
  delete from public.mdu_celulares where usado_en<now()-interval '180 days';
  if exists(select 1 from pg_catalog.pg_namespace where nspname='cron') then
    delete from cron.job_run_details where end_time<now()-interval '1 day' and jobid in (select jobid from cron.job where jobname='mdu-recordar');
  end if;
  if exists(select 1 from public.mdu_avisos where tomado_en is null and desde<=now()) then perform private.mdu_timbre(); end if;
end;
$$;

do $$
begin
  if exists(select 1 from pg_catalog.pg_namespace where nspname='cron') then perform cron.schedule('mdu-recordar','*/5 * * * *','select private.mdu_recordar()'); end if;
end $$;

-- ---------------------------------------------------------------- lo que pide el celular

-- Con qué llave pública se suscribe. null: los avisos todavía no están listos.
create or replace function private.mdu_avisos_llave()
returns jsonb language sql stable security definer set search_path='' as $$
  select case when auth.uid() is null then private.mdu_error('sin_sesion') else jsonb_build_object('ok',true,'llave',(select publica from private.mdu_buzon)) end
$$;

-- Prende los avisos en este celular, o los renueva. Solo acepta direcciones de los servicios de avisos de los navegadores.
create or replace function private.mdu_avisos_prender(p_direccion text,p_p256dh text,p_auth text,p_zona text default null)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_zona text:=p_zona;
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if char_length(p_direccion)>1000 or not coalesce(p_direccion ~ '^https://([a-z0-9-]+\.)*(googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/[!-~]+$'
      and p_p256dh ~ '^B[A-Za-z0-9_-]{86}$' and p_auth ~ '^[A-Za-z0-9_-]{22}$',false) then
    return private.mdu_error('datos_invalidos');
  end if;
  begin
    if not coalesce(v_zona ~ '^[A-Za-z0-9_+/-]{1,40}$',false) then v_zona:='America/Mexico_City'; end if;
    perform now() at time zone v_zona;
  exception when others then v_zona:='America/Mexico_City';
  end;
  insert into public.mdu_celulares(user_id,direccion,p256dh,auth,zona) values(v_user,p_direccion,p_p256dh,p_auth,v_zona)
  on conflict (direccion) do update set user_id=excluded.user_id,p256dh=excluded.p256dh,auth=excluded.auth,zona=excluded.zona,usado_en=clock_timestamp();
  delete from public.mdu_celulares where id in (select id from public.mdu_celulares where user_id=v_user order by usado_en desc offset 5);
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function private.mdu_avisos_apagar(p_direccion text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if auth.uid() is null then return private.mdu_error('sin_sesion'); end if;
  delete from public.mdu_celulares where direccion=p_direccion and user_id=auth.uid();
  return jsonb_build_object('ok',true);
end;
$$;

-- Un pase de 8 letras que vale 30 minutos y una sola vez. Quien lo escribe se queda con mis lugares en las salas.
create or replace function private.mdu_pase_crear()
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_user uuid:=auth.uid();
  v_letras constant text:='ABCDEFGHJKMNOPQRSTUVWXYZ23456789';
  v_azar bytea:=extensions.gen_random_bytes(8);
  v_pase text:='';
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if not exists(select 1 from public.mdu_jugadores where user_id=v_user and salio_en is null) then return private.mdu_error('no_estas'); end if;
  for i in 0..7 loop v_pase:=v_pase||substr(v_letras,(get_byte(v_azar,i) & 31)+1,1); end loop;
  insert into public.mdu_pases(user_id,pase,vence_en) values(v_user,v_pase,now()+interval '30 minutes')
  on conflict (user_id) do update set pase=excluded.pase,vence_en=excluded.vence_en;
  return jsonb_build_object('ok',true,'pase',v_pase);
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
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- lo que pide la función que los manda
-- Se llaman distinto a propósito: lo que empieza con "mdu_" en public queda abierto a los jugadores.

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
  from t join public.mdu_jugadores j on j.id=t.jugador_id
    left join lateral (select jsonb_agg(jsonb_build_object('id',k.id,'direccion',k.direccion,'p256dh',k.p256dh,'auth',k.auth)) as lista
      from public.mdu_celulares k where k.user_id=j.user_id and j.salio_en is null) c on true;
  return jsonb_build_object('ok',true,'publica',b.publica,'privada',b.privada,'avisos',v_avisos,'mas',v_n=40);
end;
$$;

-- La primera vez la función crea las llaves y aquí se quedan. Si dos lo hacen a la vez, valen las primeras.
create or replace function public.cartero_mdu_llaves(p_clave text,p_publica text,p_privada text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if (select clave from private.mdu_buzon) is distinct from p_clave then return private.mdu_error('no_eres_el_cartero'); end if;
  if not coalesce(p_publica ~ '^B[A-Za-z0-9_-]{86}$' and p_privada ~ '^[A-Za-z0-9_-]{43}$',false) then return private.mdu_error('datos_invalidos'); end if;
  update private.mdu_buzon set publica=p_publica,privada=p_privada where publica is null;
  return jsonb_build_object('ok',true);
end;
$$;

-- Celulares que ya no existen: desinstalaron el juego o quitaron el permiso.
create or replace function public.cartero_mdu_borrar(p_clave text,p_celulares uuid[])
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if (select clave from private.mdu_buzon) is distinct from p_clave then return private.mdu_error('no_eres_el_cartero'); end if;
  delete from public.mdu_celulares where id=any(p_celulares);
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- puerta pública

create or replace function public.mdu_avisos_llave()
returns jsonb language sql stable security invoker set search_path='' as $$ select private.mdu_avisos_llave() $$;
create or replace function public.mdu_avisos_prender(p_direccion text,p_p256dh text,p_auth text,p_zona text default null)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_avisos_prender(p_direccion,p_p256dh,p_auth,p_zona) $$;
create or replace function public.mdu_avisos_apagar(p_direccion text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_avisos_apagar(p_direccion) $$;
create or replace function public.mdu_pase_crear()
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_pase_crear() $$;
create or replace function public.mdu_pase_usar(p_pase text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_pase_usar(p_pase) $$;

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
