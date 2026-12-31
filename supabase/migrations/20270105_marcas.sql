-- Duck Heist: marcas entre amigos. Diseño en docs/superpowers/specs/2026-12-31-marcas-design.md.
-- Va después de 20261231_amigos.sql. Se puede aplicar más de una vez.
-- Los puntos los calcula cada aparato: aquí solo se topan los números absurdos. Por eso es entre amigos y sin premios.
-- Nadie toca las tablas directo: todo pasa por las funciones vg_marcas_*, que solo usan quién abrió la sesión.
begin;

-- ---------------------------------------------------------------- tablas

-- Lo mejor que hizo cada quien en el Desafío diario de cada día. "dia" es la fecha del banco, no la hora del servidor.
create table if not exists public.vg_marcas (
  user_id uuid not null references public.vg_auth_profiles(user_id) on delete cascade,
  dia date not null,
  puntos integer not null check (puntos between 0 and 99999),
  piso smallint not null check (piso between 1 and 6),
  en timestamptz not null default now(),
  primary key (user_id,dia)
);

-- Sus demás récords. "sinfin" son rondas y "banco" y "tren" son segundos, cada uno por dificultad. Y cuántas veces ha guardado en la última hora.
create table if not exists public.vg_records (
  user_id uuid primary key references public.vg_auth_profiles(user_id) on delete cascade,
  sinfin jsonb not null default '{}'::jsonb,
  banco jsonb not null default '{}'::jsonb,
  tren jsonb not null default '{}'::jsonb,
  sebusca smallint not null default 0 check (sebusca between 0 and 10),
  guardo_desde timestamptz not null default now(),
  guardo_n integer not null default 0
);

alter table public.vg_marcas enable row level security;
alter table public.vg_records enable row level security;
revoke all on public.vg_marcas,public.vg_records from public,anon,authenticated;

drop policy if exists "deny direct daily scores access" on public.vg_marcas;
create policy "deny direct daily scores access" on public.vg_marcas as restrictive for all to anon,authenticated using (false) with check (false);
drop policy if exists "deny direct records access" on public.vg_records;
create policy "deny direct records access" on public.vg_records as restrictive for all to anon,authenticated using (false) with check (false);

-- ---------------------------------------------------------------- piezas

-- Una fecha escrita como 2027-01-05, o vacío si no lo es.
create or replace function private.vg_marcas_dia(p_dia text)
returns date language plpgsql immutable set search_path='' as $$
begin
  if p_dia is null or p_dia !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' then return null; end if;
  return p_dia::date;
exception when others then return null;
end;
$$;

-- De lo que mandó el juego, solo las cuatro dificultades y solo con números que se pueden hacer jugando.
create or replace function private.vg_marcas_limpia(p jsonb,p_min integer,p_max integer)
returns jsonb language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(k,floor(n)::integer),'{}'::jsonb)
  from (select k,case when jsonb_typeof(p->k)='number' then (p->>k)::numeric end as n from unnest(array['easy','normal','hard','mad']) as k) q
  where n>=p_min and n<p_max+1
$$;

-- Lo mejor de dos: el tiempo más corto o la ronda más lejana.
create or replace function private.vg_marcas_junta(p_a jsonb,p_b jsonb,p_menor boolean)
returns jsonb language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(k,case when p_menor then least(x,y) else greatest(x,y) end),'{}'::jsonb)
  from (select k,(p_a->>k)::integer as x,(p_b->>k)::integer as y from unnest(array['easy','normal','hard','mad']) as k) q
  where x is not null or y is not null
$$;

-- ---------------------------------------------------------------- funciones

-- Tu tabla de un día: tú y tus amigos, primero quien va ganando y al final quien no ha jugado. "ayer" es quién ganó el día anterior.
create or replace function private.vg_marcas_ver(p_dia text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_dia date:=private.vg_marcas_dia(p_dia);
  v_hoy date:=(now() at time zone 'utc')::date;
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  if v_dia is null or v_dia<v_hoy-14 or v_dia>v_hoy+1 then return jsonb_build_object('ok',false,'code','dia'); end if;

  return (
    with gente as (
      select v_yo as id
      union all
      select case when f.a=v_yo then f.b else f.a end from public.vg_amigos f where (f.a=v_yo or f.b=v_yo) and f.estado='amigos'
    ), ayer as (
      select p.username,count(*) over () as jugaron,row_number() over (order by m.puntos desc,m.en,p.username_norm) as lugar
      from gente g join public.vg_marcas m on m.user_id=g.id and m.dia=v_dia-1 join public.vg_auth_profiles p on p.user_id=g.id
    )
    select jsonb_build_object('ok',true,'dia',to_char(v_dia,'YYYY-MM-DD'),
      'ayer',(select username from ayer where lugar=1 and jugaron>1),
      'gente',jsonb_agg(jsonb_strip_nulls(jsonb_build_object('u',p.username,'yo',case when g.id=v_yo then true end,'aspecto',coalesce(y.aspecto,'robber'),
        'puntos',m.puntos,'piso',m.piso,'sinfin',r.sinfin,'banco',r.banco,'tren',r.tren,'sebusca',r.sebusca)) order by m.puntos desc nulls last,m.en,p.username_norm))
    from gente g
    join public.vg_auth_profiles p on p.user_id=g.id
    left join public.vg_marcas m on m.user_id=g.id and m.dia=v_dia
    left join public.vg_records r on r.user_id=g.id
    left join public.vg_amigos_yo y on y.user_id=g.id);
end;
$$;

-- Guarda lo mejor que has hecho y regresa la tabla de ese día. Mandar lo mismo dos veces no cambia nada.
-- Sin "p_dia" guarda solo los récords. Se acepta el banco de anteayer porque la señal pudo volver tarde y en otro huso.
create or replace function private.vg_marcas_poner(p_dia text,p_puntos integer,p_piso integer,p_records jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_dia date:=private.vg_marcas_dia(p_dia);
  v_hoy date:=(now() at time zone 'utc')::date;
  v_mio public.vg_records;
  v_nivel integer:=case when jsonb_typeof(p_records->'sebusca')='number' then least(10,greatest(0,floor((p_records->>'sebusca')::numeric)))::integer else 0 end;
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  if p_dia is not null then
    if v_dia is null or v_dia<v_hoy-2 or v_dia>v_hoy+1 then return jsonb_build_object('ok',false,'code','dia'); end if;
    if p_puntos is null or p_puntos not between 0 and 99999 or p_piso is null or p_piso not between 1 and 6 then return jsonb_build_object('ok',false,'code','no_se_puede'); end if;
  end if;

  insert into public.vg_records(user_id) values(v_yo) on conflict do nothing;
  select * into v_mio from public.vg_records where user_id=v_yo for update;
  if v_mio.guardo_desde>now()-interval '1 hour' and v_mio.guardo_n>=60 then return jsonb_build_object('ok',false,'code','muchas'); end if;
  update public.vg_records set
    sinfin=private.vg_marcas_junta(sinfin,private.vg_marcas_limpia(p_records->'sinfin',1,999),false),
    banco=private.vg_marcas_junta(banco,private.vg_marcas_limpia(p_records->'banco',60,359999),true),
    tren=private.vg_marcas_junta(tren,private.vg_marcas_limpia(p_records->'tren',60,359999),true),
    sebusca=greatest(sebusca,v_nivel),
    guardo_n=case when guardo_desde>now()-interval '1 hour' then guardo_n+1 else 1 end,
    guardo_desde=case when guardo_desde>now()-interval '1 hour' then guardo_desde else now() end
  where user_id=v_yo;

  if v_dia is not null then
    insert into public.vg_marcas as m(user_id,dia,puntos,piso) values(v_yo,v_dia,p_puntos,p_piso)
    on conflict(user_id,dia) do update set puntos=greatest(m.puntos,excluded.puntos),piso=greatest(m.piso,excluded.piso),
      en=case when excluded.puntos>m.puntos then now() else m.en end;
    delete from public.vg_marcas where user_id=v_yo and dia<v_hoy-14;
    return private.vg_marcas_ver(p_dia);
  end if;
  return jsonb_build_object('ok',true);
end;
$$;

-- ---------------------------------------------------------------- lo que ve el juego

create or replace function public.vg_marcas_ver(p_dia text)
returns jsonb language sql stable security invoker set search_path='' as $$ select private.vg_marcas_ver(p_dia) $$;
create or replace function public.vg_marcas_poner(p_dia text default null,p_puntos integer default null,p_piso integer default null,p_records jsonb default '{}'::jsonb)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_marcas_poner(p_dia,p_puntos,p_piso,p_records) $$;

-- Las piezas no se llaman desde fuera; las demás, solo con sesión.
revoke all on function private.vg_marcas_dia(text),private.vg_marcas_limpia(jsonb,integer,integer),private.vg_marcas_junta(jsonb,jsonb,boolean) from public,anon,authenticated;
revoke all on function private.vg_marcas_ver(text),private.vg_marcas_poner(text,integer,integer,jsonb) from public,anon;
grant execute on function private.vg_marcas_ver(text),private.vg_marcas_poner(text,integer,integer,jsonb) to authenticated;
revoke all on function public.vg_marcas_ver(text),public.vg_marcas_poner(text,integer,integer,jsonb) from public,anon;
grant execute on function public.vg_marcas_ver(text),public.vg_marcas_poner(text,integer,integer,jsonb) to authenticated;

comment on table public.vg_marcas is 'Duck Heist: lo mejor de cada quien en el Desafío diario, una fila por persona y día.';
comment on table public.vg_records is 'Duck Heist: los demás récords que ven tus amigos.';

commit;
