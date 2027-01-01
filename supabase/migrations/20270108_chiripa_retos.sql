-- Chiripa: la tabla de mejores del Reto del día. Es una tabla aparte: no cambia nada de los otros juegos.
-- Solo sale quien quiso participar, con su nombre de usuario. El tiempo lo cuenta cada aparato: aquí se topan los números imposibles, y por eso no hay premios.
-- Nadie toca la tabla directo: todo pasa por las funciones ch_reto_*, que solo usan quién abrió la sesión. Se puede aplicar más de una vez.
begin;

create table if not exists public.ch_retos (
  user_id uuid not null references auth.users(id) on delete cascade,
  dia date not null,
  hechos smallint not null check (hechos between 1 and 3),
  seg integer not null check (seg between 1 and 86400),
  en timestamptz not null default now(),
  primary key (user_id,dia)
);
create index if not exists ch_retos_orden on public.ch_retos(dia,hechos desc,seg,en);

alter table public.ch_retos enable row level security;
revoke all on public.ch_retos from public,anon,authenticated;
drop policy if exists "deny direct chiripa access" on public.ch_retos;
create policy "deny direct chiripa access" on public.ch_retos as restrictive for all to anon,authenticated using (false) with check (false);

-- Una fecha escrita como 2027-01-05 y que sea de estos días, o vacío. Se da un día de más por los husos horarios.
create or replace function private.ch_reto_dia(p_dia text,p_atras integer)
returns date language plpgsql stable set search_path='' as $$
declare v date; v_hoy date:=(now() at time zone 'utc')::date;
begin
  if p_dia is null or p_dia !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then return null; end if;
  v:=p_dia::date;
  return case when v between v_hoy-p_atras and v_hoy+1 then v end;
exception when others then return null;
end;
$$;

-- Los 20 mejores de un día, cuántos van y tu lugar aunque no salgas entre ellos.
create or replace function private.ch_reto_ver(p_dia text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_yo uuid:=auth.uid(); v_dia date:=private.ch_reto_dia(p_dia,7);
begin
  if v_yo is null then return jsonb_build_object('ok',false,'code','invalid_session'); end if;
  if v_dia is null then return jsonb_build_object('ok',false,'code','dia'); end if;
  return (
    with l as (
      select r.user_id,p.username,r.hechos,r.seg,row_number() over (order by r.hechos desc,r.seg,r.en) as lugar,count(*) over () as van
      from public.ch_retos r join public.vg_auth_profiles p on p.user_id=r.user_id where r.dia=v_dia
    )
    select jsonb_build_object('ok',true,'van',coalesce(max(van),0),
      'gente',coalesce(jsonb_agg(jsonb_build_object('u',username,'n',hechos,'s',seg,'l',lugar,'yo',user_id=v_yo) order by lugar) filter (where lugar<=20 or user_id=v_yo),'[]'::jsonb))
    from l);
end;
$$;

-- Anota lo tuyo de un día y regresa la tabla. Solo cambia si es mejor: más retos, o los mismos en menos tiempo.
create or replace function private.ch_reto_poner(p_dia text,p_hechos integer,p_seg integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_yo uuid:=auth.uid(); v_dia date:=private.ch_reto_dia(p_dia,1);
begin
  if v_yo is null then return jsonb_build_object('ok',false,'code','invalid_session'); end if;
  if not exists(select 1 from public.vg_auth_profiles where user_id=v_yo) then return jsonb_build_object('ok',false,'code','profile_required'); end if;
  if v_dia is null then return jsonb_build_object('ok',false,'code','dia'); end if;
  if p_hechos is null or p_hechos not between 1 and 3 or p_seg is null or p_seg not between p_hechos*3 and 86400 then return jsonb_build_object('ok',false,'code','no_se_puede'); end if;
  insert into public.ch_retos as m(user_id,dia,hechos,seg) values(v_yo,v_dia,p_hechos,p_seg)
  on conflict(user_id,dia) do update set hechos=excluded.hechos,seg=excluded.seg,en=now()
  where excluded.hechos>m.hechos or (excluded.hechos=m.hechos and excluded.seg<m.seg);
  delete from public.ch_retos where user_id=v_yo and dia<(now() at time zone 'utc')::date-14;
  return private.ch_reto_ver(p_dia);
end;
$$;

-- Dejar de salir en la tabla: se borra todo lo tuyo.
create or replace function private.ch_reto_salir()
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'code','invalid_session'); end if;
  delete from public.ch_retos where user_id=auth.uid();
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.ch_reto_ver(p_dia text) returns jsonb language sql stable security invoker set search_path='' as $$ select private.ch_reto_ver(p_dia) $$;
create or replace function public.ch_reto_poner(p_dia text,p_hechos integer,p_seg integer) returns jsonb language sql volatile security invoker set search_path='' as $$ select private.ch_reto_poner(p_dia,p_hechos,p_seg) $$;
create or replace function public.ch_reto_salir() returns jsonb language sql volatile security invoker set search_path='' as $$ select private.ch_reto_salir() $$;

revoke all on function private.ch_reto_dia(text,integer),private.ch_reto_ver(text),private.ch_reto_poner(text,integer,integer),private.ch_reto_salir(),public.ch_reto_ver(text),public.ch_reto_poner(text,integer,integer),public.ch_reto_salir() from public,anon,authenticated;
grant execute on function private.ch_reto_ver(text),private.ch_reto_poner(text,integer,integer),private.ch_reto_salir(),public.ch_reto_ver(text),public.ch_reto_poner(text,integer,integer),public.ch_reto_salir() to authenticated;

comment on table public.ch_retos is 'Chiripa: cuántos retos del día cumplió cada quien y en cuánto tiempo, una fila por persona y día.';
commit;
