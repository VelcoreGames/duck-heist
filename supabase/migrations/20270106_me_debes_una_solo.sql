-- Zafo: las marcas de Jugar solo (partidas ganadas, mejor tiempo, mejor racha) de quien entró con su cuenta.
-- Cada celular guarda las suyas en su propio renglón y recibe las de los demás: así nada se pisa ni se cuenta dos veces.
-- Va después de 20261226_me_debes_una.sql. Se puede aplicar más de una vez.
begin;

create table if not exists public.mdu_solo_marcas (
  user_id uuid not null references auth.users(id) on delete cascade,
  aparato uuid not null,
  marcas jsonb not null default '{}'::jsonb check (jsonb_typeof(marcas)='object' and pg_column_size(marcas)<40000),
  en timestamptz not null default clock_timestamp(),
  primary key (user_id,aparato)
);
alter table public.mdu_solo_marcas enable row level security;
revoke all on public.mdu_solo_marcas from public,anon,authenticated;
drop policy if exists "sin acceso directo" on public.mdu_solo_marcas;
create policy "sin acceso directo" on public.mdu_solo_marcas as restrictive for all to anon,authenticated using (false) with check (false);
comment on table public.mdu_solo_marcas is 'Zafo, Jugar solo: las marcas de cada celular de una cuenta.';

-- De lo que mandó el juego, solo claves y números que pueden ser. Son marcas para uno mismo: no hay tabla de ganadores ni premios.
create or replace function private.mdu_solo_limpia(p jsonb)
returns jsonb language sql immutable set search_path='' as $$
  select coalesce(jsonb_object_agg(k,v),'{}'::jsonb) from (
    select m.key as k,(
      select jsonb_object_agg(c.key,floor((c.value#>>'{}')::numeric)) from jsonb_each(case when jsonb_typeof(m.value)='object' then m.value else '{}'::jsonb end) c
      where c.key in ('j','g','e','r','mr','m') and jsonb_typeof(c.value)='number' and (c.value#>>'{}')::numeric between 0 and 100000000
    ) as v
    from jsonb_each(case when jsonb_typeof(p)='object' then p else '{}'::jsonb end) m
    where m.key ~ '^[a-z0-9.]{2,60}$' order by m.key limit 300
  ) q where v ? 'j'
$$;

-- Guarda las de este celular y regresa las de los otros de la misma cuenta. A un invitado no se le guarda nada.
create or replace function private.mdu_solo(p_aparato uuid,p_marcas jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare v_yo uuid:=auth.uid(); v_marcas jsonb:=private.mdu_solo_limpia(p_marcas);
begin
  if v_yo is null then return jsonb_build_object('ok',false,'code','sin_sesion'); end if;
  if not exists(select 1 from auth.users u where u.id=v_yo and not coalesce(u.is_anonymous,false)) then return jsonb_build_object('ok',false,'code','invitado'); end if;
  if p_aparato is null then return jsonb_build_object('ok',false,'code','datos'); end if;
  if v_marcas<>'{}'::jsonb then
    insert into public.mdu_solo_marcas as t(user_id,aparato,marcas) values(v_yo,p_aparato,v_marcas)
    on conflict(user_id,aparato) do update set marcas=excluded.marcas,en=clock_timestamp() where t.marcas<>excluded.marcas;
    -- Con veinte celulares sobra; si alguien junta más, se olvida el que lleva más tiempo sin usarse.
    delete from public.mdu_solo_marcas where user_id=v_yo and aparato in (select aparato from public.mdu_solo_marcas where user_id=v_yo order by en desc offset 20);
  end if;
  return jsonb_build_object('ok',true,'otros',coalesce((select jsonb_agg(marcas order by en desc) from public.mdu_solo_marcas where user_id=v_yo and aparato<>p_aparato),'[]'::jsonb));
end;
$$;

create or replace function public.mdu_solo(p_aparato uuid,p_marcas jsonb)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_solo(p_aparato,p_marcas) $$;
revoke all on function private.mdu_solo_limpia(jsonb) from public,anon,authenticated;
revoke all on function private.mdu_solo(uuid,jsonb),public.mdu_solo(uuid,jsonb) from public,anon;
grant execute on function private.mdu_solo(uuid,jsonb),public.mdu_solo(uuid,jsonb) to authenticated;

commit;
