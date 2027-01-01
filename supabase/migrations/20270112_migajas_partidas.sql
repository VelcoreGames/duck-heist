-- Migajas: una partida guardada con su nombre y su clave, para seguirla en otro aparato sin tener cuenta. Son tablas aparte: no cambian nada de los otros juegos.
-- La clave se guarda revuelta (bcrypt) y nadie toca las tablas directo: todo pasa por mg_sube y mg_baja. Se puede aplicar más de una vez.
begin;

create table if not exists public.mg_partidas (
  nombre text primary key check (char_length(nombre) between 3 and 24),
  clave text not null,
  datos jsonb not null check (octet_length(datos::text)<=262144),
  revision integer not null default 1,
  fallas smallint not null default 0,
  cerrada_hasta timestamptz,
  creada timestamptz not null default now(),
  en timestamptz not null default now()
);
-- De dónde se intentó, revuelto y solo por un día: sirve para frenar a quien quiera llenar la nube o adivinar claves.
create table if not exists public.mg_intentos (
  quien text not null,
  que text not null check (que in ('nueva','falla')),
  en timestamptz not null default now()
);
create index if not exists mg_intentos_idx on public.mg_intentos(quien,que,en);

do $$ declare t text; begin
  foreach t in array array['mg_partidas','mg_intentos'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('drop policy if exists "deny direct migajas access" on public.%I',t);
    execute format('create policy "deny direct migajas access" on public.%I as restrictive for all to anon,authenticated using (false) with check (false)',t);
  end loop;
end $$;

-- El mismo nombre aunque cambien mayúsculas, acentos o espacios. Vacío si no sirve.
create or replace function private.mg_nombre(p text)
returns text language sql immutable set search_path='' as $$
  select case when n ~ '^[a-z0-9ñ][a-z0-9ñ _.-]{1,22}[a-z0-9ñ]$' then n end
  from (select regexp_replace(translate(lower(btrim(coalesce(p,''))),'áéíóúü','aeiouu'),'\s+',' ','g') as n) q
$$;

create or replace function private.mg_quien()
returns text language plpgsql stable set search_path='' as $$
declare h json; begin
  begin h:=nullif(current_setting('request.headers',true),'')::json; exception when others then h:=null; end;
  return md5('migajas:'||current_date::text||':'||coalesce(nullif(split_part(coalesce(h->>'x-forwarded-for',''),',',1),''),h->>'cf-connecting-ip','nadie'));
end;
$$;

-- Abre la partida con su clave, o dice por qué no. Deja cerrado el nombre un rato si alguien está adivinando.
create or replace function private.mg_abre(p_nombre text,p_clave text,out r public.mg_partidas,out mal text)
language plpgsql volatile security definer set search_path='' as $$
declare v_quien text:=private.mg_quien();
begin
  if private.mg_nombre(p_nombre) is null then mal:='nombre'; return; end if;
  if (select count(*) from public.mg_intentos where quien=v_quien and que='falla' and en>now()-interval '15 minutes')>=12 then mal:='espera'; return; end if;
  select * into r from public.mg_partidas where nombre=private.mg_nombre(p_nombre) for update;
  if not found then mal:='no_hay'; return; end if;
  if r.cerrada_hasta>now() then mal:='espera'; return; end if;
  if extensions.crypt(coalesce(p_clave,''),r.clave)=r.clave then
    if r.fallas>0 then update public.mg_partidas set fallas=0,cerrada_hasta=null where nombre=r.nombre; end if; return;
  end if;
  insert into public.mg_intentos(quien,que) values(v_quien,'falla');
  update public.mg_partidas set fallas=case when fallas>=7 then 0 else fallas+1 end,cerrada_hasta=case when fallas>=7 then now()+interval '10 minutes' end where nombre=r.nombre;
  mal:='clave';
end;
$$;

-- Guarda. Si el nombre es nuevo lo aparta con esa clave; si ya existe, pide la clave. Con p_revision, avisa si en la nube hay algo que este aparato no ha visto.
create or replace function private.mg_sube(p_nombre text,p_clave text,p_datos jsonb,p_revision integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_nombre text:=private.mg_nombre(p_nombre); v record; v_quien text:=private.mg_quien(); v_rev integer;
begin
  if v_nombre is null then return jsonb_build_object('ok',false,'code','nombre'); end if;
  if p_clave is null or char_length(p_clave) not between 4 and 64 then return jsonb_build_object('ok',false,'code','clave_corta'); end if;
  if p_datos is null or jsonb_typeof(p_datos)<>'object' or p_datos->>'v' is distinct from '1' or jsonb_typeof(p_datos->'panadero') is distinct from 'object' or jsonb_typeof(p_datos->'mapa') is distinct from 'string' then return jsonb_build_object('ok',false,'code','datos'); end if;
  if octet_length(p_datos::text)>262144 then return jsonb_build_object('ok',false,'code','grande'); end if;
  delete from public.mg_intentos where en<now()-interval '1 day';
  select * into v from private.mg_abre(v_nombre,p_clave);
  if v.mal='no_hay' then
    if (select count(*) from public.mg_intentos where quien=v_quien and que='nueva')>=12 then return jsonb_build_object('ok',false,'code','espera'); end if;
    insert into public.mg_partidas(nombre,clave,datos) values(v_nombre,extensions.crypt(p_clave,extensions.gen_salt('bf',8)),p_datos) on conflict(nombre) do nothing;
    if not found then return jsonb_build_object('ok',false,'code','clave'); end if;
    insert into public.mg_intentos(quien,que) values(v_quien,'nueva');
    return jsonb_build_object('ok',true,'revision',1,'nueva',true);
  end if;
  if v.mal is not null then return jsonb_build_object('ok',false,'code',v.mal); end if;
  if p_revision is not null and p_revision<>(v.r).revision then return jsonb_build_object('ok',false,'code','choque','revision',(v.r).revision,'en',(v.r).en); end if;
  update public.mg_partidas set datos=p_datos,revision=revision+1,en=now() where nombre=v_nombre returning revision into v_rev;
  return jsonb_build_object('ok',true,'revision',v_rev,'nueva',false);
end;
$$;

create or replace function private.mg_baja(p_nombre text,p_clave text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v record;
begin
  select * into v from private.mg_abre(p_nombre,p_clave);
  if v.mal is not null then return jsonb_build_object('ok',false,'code',v.mal); end if;
  return jsonb_build_object('ok',true,'datos',(v.r).datos,'revision',(v.r).revision,'en',(v.r).en);
end;
$$;

create or replace function public.mg_sube(p_nombre text,p_clave text,p_datos jsonb,p_revision integer default null) returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mg_sube(p_nombre,p_clave,p_datos,p_revision) $$;
create or replace function public.mg_baja(p_nombre text,p_clave text) returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mg_baja(p_nombre,p_clave) $$;

revoke all on function private.mg_nombre(text),private.mg_quien(),private.mg_abre(text,text),private.mg_sube(text,text,jsonb,integer),private.mg_baja(text,text),public.mg_sube(text,text,jsonb,integer),public.mg_baja(text,text) from public,anon,authenticated;
grant execute on function private.mg_sube(text,text,jsonb,integer),private.mg_baja(text,text),public.mg_sube(text,text,jsonb,integer),public.mg_baja(text,text) to anon,authenticated;

comment on table public.mg_partidas is 'Migajas: partidas guardadas con nombre y clave, para seguirlas en otro aparato sin cuenta.';
comment on table public.mg_intentos is 'Migajas: freno contra quien adivina claves o llena la nube. Se borra al día siguiente.';
commit;
