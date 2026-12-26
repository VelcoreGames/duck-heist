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
