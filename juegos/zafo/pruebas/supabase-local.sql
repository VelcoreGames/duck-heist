-- Imita lo que Supabase ya trae puesto, para probar las migraciones con los mismos permisos.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role dueno login createrole createdb bypassrls in role anon, authenticated, service_role;
create schema auth;
create schema extensions;
create extension pgcrypto with schema extensions;
grant usage on schema extensions, auth to dueno, anon, authenticated, service_role;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  email_confirmed_at timestamptz,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now()
);
grant all on auth.users to dueno;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
$$;
grant create, usage on schema public to dueno;
grant usage on schema public to anon, authenticated, service_role;
do $$ begin execute format('grant create on database %I to dueno', current_database()); end $$;
-- Supabase da permiso a todos en lo que se crea en public: cada migración debe quitarlo.
alter default privileges for role dueno in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role dueno in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges for role dueno in schema public grant all on sequences to anon, authenticated, service_role;

-- pg_net y pg_cron no existen aquí: se imitan apuntando a dónde se tocó el timbre y qué quedó programado.
create schema net;
create table net.pedidos (id bigint generated always as identity primary key, url text, headers jsonb);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds integer default 5000)
returns bigint language sql as $$ insert into net.pedidos(url, headers) values (http_post.url, http_post.headers) returning id $$;
create schema cron;
create table cron.job (jobid bigint generated always as identity primary key, jobname text unique, schedule text, command text);
create table cron.job_run_details (jobid bigint, end_time timestamptz);
create function cron.schedule(job_name text, schedule text, command text) returns bigint language sql as $$
  insert into cron.job(jobname, schedule, command) values (job_name, schedule.schedule, schedule.command)
  on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid
$$;
grant usage on schema net, cron to dueno;
grant all on all tables in schema net, cron to dueno;
