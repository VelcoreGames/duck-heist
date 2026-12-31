-- Duck Heist: amigos e invitaciones a la sala. Diseño en docs/superpowers/specs/2026-12-31-amigos-design.md.
-- Va después de las migraciones de cuentas (vg_auth_profiles). Se puede aplicar más de una vez.
-- Nadie toca las tablas directo: todo pasa por las funciones vg_amigos_*, que solo usan quién abrió la sesión.
begin;

-- ---------------------------------------------------------------- tablas

-- Una fila por pareja, siempre con el identificador menor en "a". "pidio" es quien mandó la solicitud.
-- Decir que no deja la fila en "rechazada": quien pidió la sigue viendo pendiente y no puede insistir.
-- "retirada" es que quien pidió se arrepintió después de ese no; la fila se queda para que el no siga valiendo.
create table if not exists public.vg_amigos (
  a uuid not null references public.vg_auth_profiles(user_id) on delete cascade,
  b uuid not null references public.vg_auth_profiles(user_id) on delete cascade,
  pidio uuid not null,
  estado text not null default 'pendiente' check (estado in ('pendiente','amigos','rechazada')),
  retirada boolean not null default false,
  creada_en timestamptz not null default now(),
  cambio_en timestamptz not null default now(),
  primary key (a,b),
  check (a<b),
  check (pidio in (a,b))
);
create index if not exists vg_amigos_b_idx on public.vg_amigos(b);

-- Dónde anda cada quien y cuánto ha pedido o invitado. Se escribe a lo más cada 20 segundos.
create table if not exists public.vg_amigos_yo (
  user_id uuid primary key references public.vg_auth_profiles(user_id) on delete cascade,
  visto_en timestamptz,
  haciendo text not null default 'guarida',
  aspecto text not null default 'robber',
  pidio_desde timestamptz not null default now(),
  pidio_n integer not null default 0,
  invito_desde timestamptz not null default now(),
  invito_n integer not null default 0
);

-- Una invitación viva por persona invitada: la nueva pisa a la anterior.
create table if not exists public.vg_invitaciones (
  de uuid not null references public.vg_auth_profiles(user_id) on delete cascade,
  para uuid not null references public.vg_auth_profiles(user_id) on delete cascade,
  codigo text not null check (codigo ~ '^[ACDEFGHJKMNPQRTUVWXY34679]{5}$'),
  estado text not null default 'viva' check (estado in ('viva','no')),
  creada_en timestamptz not null default now(),
  vence_en timestamptz not null default now()+interval '10 minutes',
  primary key (de,para),
  check (de<>para)
);
create index if not exists vg_invitaciones_para_idx on public.vg_invitaciones(para);

alter table public.vg_amigos enable row level security;
alter table public.vg_amigos_yo enable row level security;
alter table public.vg_invitaciones enable row level security;
revoke all on public.vg_amigos,public.vg_amigos_yo,public.vg_invitaciones from public,anon,authenticated;

drop policy if exists "deny direct friends access" on public.vg_amigos;
create policy "deny direct friends access" on public.vg_amigos as restrictive for all to anon,authenticated using (false) with check (false);
drop policy if exists "deny direct presence access" on public.vg_amigos_yo;
create policy "deny direct presence access" on public.vg_amigos_yo as restrictive for all to anon,authenticated using (false) with check (false);
drop policy if exists "deny direct invites access" on public.vg_invitaciones;
create policy "deny direct invites access" on public.vg_invitaciones as restrictive for all to anon,authenticated using (false) with check (false);

-- ---------------------------------------------------------------- piezas

-- Por qué no puede usar esto: sin sesión o sin nombre de usuario. Vacío si sí puede.
create or replace function private.vg_amigos_falta()
returns text language sql stable security definer set search_path='' as $$
  select case when auth.uid() is null then 'invalid_session'
    when not exists(select 1 from public.vg_auth_profiles where user_id=auth.uid()) then 'sin_usuario' end
$$;

create or replace function private.vg_amigos_id(p_usuario text)
returns uuid language sql stable security definer set search_path='' as $$
  select user_id from public.vg_auth_profiles where username_norm=lower(trim(coalesce(p_usuario,'')))
$$;

create or replace function private.vg_amigos_cuantos(p_quien uuid)
returns integer language sql stable security definer set search_path='' as $$
  select count(*)::integer from public.vg_amigos where (a=p_quien or b=p_quien) and estado='amigos'
$$;

-- ---------------------------------------------------------------- funciones

-- Dice que estás aquí y regresa todo lo que ven las pantallas.
create or replace function private.vg_amigos_ver(p_haciendo text,p_aspecto text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_haciendo text:=case when p_haciendo in ('guarida','atraco','sinfin','diario','juntos') then p_haciendo else 'guarida' end;
  v_aspecto text:=case when p_aspecto ~ '^[a-z0-9_]{1,24}$' then p_aspecto else 'robber' end;
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;

  insert into public.vg_amigos_yo as y(user_id,visto_en,haciendo,aspecto) values(v_yo,now(),v_haciendo,v_aspecto)
  on conflict(user_id) do update set visto_en=now(),haciendo=excluded.haciendo,aspecto=excluded.aspecto
    where y.visto_en is null or y.visto_en<now()-interval '20 seconds' or y.haciendo<>excluded.haciendo or y.aspecto<>excluded.aspecto;

  return jsonb_build_object('ok',true,
    'amigos',coalesce((
      select jsonb_agg(jsonb_build_object('u',z.username,'aspecto',z.aspecto,'haciendo',z.haciendo,'invite',z.invite) order by (z.haciendo='') ,z.username_norm)
      from (
        select p.username,p.username_norm,coalesce(y.aspecto,'robber') as aspecto,
          case when y.visto_en>now()-interval '45 seconds' then y.haciendo else '' end as haciendo,
          case i.estado when 'viva' then 'mandada' when 'no' then 'no' end as invite
        from public.vg_amigos f
        join public.vg_auth_profiles p on p.user_id=case when f.a=v_yo then f.b else f.a end
        left join public.vg_amigos_yo y on y.user_id=p.user_id
        left join public.vg_invitaciones i on i.de=v_yo and i.para=p.user_id and i.vence_en>now()
        where (f.a=v_yo or f.b=v_yo) and f.estado='amigos'
      ) z),'[]'::jsonb),
    'piden',coalesce((
      select jsonb_agg(jsonb_build_object('u',p.username,'aspecto',coalesce(y.aspecto,'robber')) order by f.creada_en)
      from public.vg_amigos f
      join public.vg_auth_profiles p on p.user_id=f.pidio
      left join public.vg_amigos_yo y on y.user_id=f.pidio
      where (f.a=v_yo or f.b=v_yo) and f.pidio<>v_yo and f.estado='pendiente'),'[]'::jsonb),
    'pedi',coalesce((
      select jsonb_agg(p.username order by f.creada_en)
      from public.vg_amigos f
      join public.vg_auth_profiles p on p.user_id=case when f.a=v_yo then f.b else f.a end
      where f.pidio=v_yo and (f.a=v_yo or f.b=v_yo) and f.estado<>'amigos' and not f.retirada),'[]'::jsonb),
    'invitan',coalesce((
      select jsonb_agg(jsonb_build_object('u',p.username,'aspecto',coalesce(y.aspecto,'robber'),'codigo',i.codigo,'quedan',ceil(extract(epoch from i.vence_en-now()))::integer) order by i.creada_en desc)
      from public.vg_invitaciones i
      join public.vg_auth_profiles p on p.user_id=i.de
      join public.vg_amigos_yo y on y.user_id=i.de
      where i.para=v_yo and i.estado='viva' and i.vence_en>now() and y.visto_en>now()-interval '3 minutes'),'[]'::jsonb));
end;
$$;

-- Manda una solicitud. Si la otra persona ya te había agregado, quedan de amigos.
create or replace function private.vg_amigos_pedir(p_usuario text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_otro uuid:=private.vg_amigos_id(p_usuario);
  v_a uuid;
  v_b uuid;
  v_mio public.vg_amigos_yo;
  v_fila public.vg_amigos;
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  if v_otro is null then return jsonb_build_object('ok',false,'code','no_existe'); end if;
  if v_otro=v_yo then return jsonb_build_object('ok',false,'code','tu'); end if;
  v_a:=least(v_yo,v_otro); v_b:=greatest(v_yo,v_otro);

  insert into public.vg_amigos_yo(user_id) values(v_yo) on conflict do nothing;
  select * into v_mio from public.vg_amigos_yo where user_id=v_yo for update;

  select * into v_fila from public.vg_amigos where a=v_a and b=v_b for update;
  if not found then
    if private.vg_amigos_cuantos(v_yo)>=100 then return jsonb_build_object('ok',false,'code','lleno'); end if;
    if v_mio.pidio_desde>now()-interval '1 hour' and v_mio.pidio_n>=20 then return jsonb_build_object('ok',false,'code','muchas'); end if;
    if (select count(*) from public.vg_amigos f where f.pidio=v_yo and (f.a=v_yo or f.b=v_yo) and f.estado<>'amigos' and not f.retirada)>=30 then return jsonb_build_object('ok',false,'code','pendientes'); end if;
    insert into public.vg_amigos(a,b,pidio) values(v_a,v_b,v_yo) on conflict do nothing;
    if found then
      update public.vg_amigos_yo set pidio_n=case when pidio_desde>now()-interval '1 hour' then pidio_n+1 else 1 end,
        pidio_desde=case when pidio_desde>now()-interval '1 hour' then pidio_desde else now() end where user_id=v_yo;
      return jsonb_build_object('ok',true,'code','mandada');
    end if;
    -- La otra persona pidió en este mismo momento: su fila ya está.
    select * into v_fila from public.vg_amigos where a=v_a and b=v_b for update;
    if not found then return jsonb_build_object('ok',false,'code','otra_vez'); end if;
  end if;

  if v_fila.estado='amigos' then return jsonb_build_object('ok',true,'code','ya'); end if;
  if v_fila.pidio=v_yo then
    if v_fila.retirada then update public.vg_amigos set retirada=false,creada_en=now() where a=v_a and b=v_b; end if;
    return jsonb_build_object('ok',true,'code','mandada');
  end if;
  if v_fila.retirada then
    update public.vg_amigos set pidio=v_yo,estado='pendiente',retirada=false,creada_en=now(),cambio_en=now() where a=v_a and b=v_b;
    return jsonb_build_object('ok',true,'code','mandada');
  end if;
  if private.vg_amigos_cuantos(v_yo)>=100 then return jsonb_build_object('ok',false,'code','lleno'); end if;
  if private.vg_amigos_cuantos(v_otro)>=100 then return jsonb_build_object('ok',false,'code','lleno_otro'); end if;
  update public.vg_amigos set estado='amigos',cambio_en=now() where a=v_a and b=v_b;
  return jsonb_build_object('ok',true,'code','amigos');
end;
$$;

-- Acepta o rechaza una solicitud que te mandaron.
create or replace function private.vg_amigos_contestar(p_usuario text,p_si boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_otro uuid:=private.vg_amigos_id(p_usuario);
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  perform 1 from public.vg_amigos where a=least(v_yo,v_otro) and b=greatest(v_yo,v_otro) and pidio=v_otro and v_otro<>v_yo and estado='pendiente' for update;
  if not found then return jsonb_build_object('ok',false,'code','no_hay'); end if;
  if coalesce(p_si,false) then
    if private.vg_amigos_cuantos(v_yo)>=100 then return jsonb_build_object('ok',false,'code','lleno'); end if;
    if private.vg_amigos_cuantos(v_otro)>=100 then return jsonb_build_object('ok',false,'code','lleno_otro'); end if;
  end if;
  update public.vg_amigos set estado=case when coalesce(p_si,false) then 'amigos' else 'rechazada' end,cambio_en=now()
    where a=least(v_yo,v_otro) and b=greatest(v_yo,v_otro);
  return jsonb_build_object('ok',true,'code','ok');
end;
$$;

-- Quita a un amigo, o retira una solicitud que mandaste.
create or replace function private.vg_amigos_quitar(p_usuario text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_otro uuid:=private.vg_amigos_id(p_usuario);
  v_fila public.vg_amigos;
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  select * into v_fila from public.vg_amigos where a=least(v_yo,v_otro) and b=greatest(v_yo,v_otro) for update;
  if not found or (v_fila.estado<>'amigos' and (v_fila.pidio<>v_yo or v_fila.retirada)) then return jsonb_build_object('ok',false,'code','no_hay'); end if;
  if v_fila.estado='rechazada' then
    update public.vg_amigos set retirada=true where a=v_fila.a and b=v_fila.b;
  else
    delete from public.vg_amigos where a=v_fila.a and b=v_fila.b;
    delete from public.vg_invitaciones where (de=v_yo and para=v_otro) or (de=v_otro and para=v_yo);
  end if;
  return jsonb_build_object('ok',true,'code','ok');
end;
$$;

-- Invita a un amigo a la sala donde estás. Dura diez minutos y solo se ve mientras quien invita siga ahí.
create or replace function private.vg_amigos_invitar(p_usuario text,p_codigo text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_otro uuid:=private.vg_amigos_id(p_usuario);
  v_mio public.vg_amigos_yo;
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  perform 1 from public.vg_amigos where a=least(v_yo,v_otro) and b=greatest(v_yo,v_otro) and estado='amigos';
  if not found then return jsonb_build_object('ok',false,'code','no_amigos'); end if;
  if coalesce(p_codigo,'') !~ '^[ACDEFGHJKMNPQRTUVWXY34679]{5}$' then return jsonb_build_object('ok',false,'code','codigo'); end if;

  insert into public.vg_amigos_yo(user_id) values(v_yo) on conflict do nothing;
  select * into v_mio from public.vg_amigos_yo where user_id=v_yo for update;
  if v_mio.invito_desde>now()-interval '10 minutes' and v_mio.invito_n>=40 then return jsonb_build_object('ok',false,'code','muchas'); end if;
  update public.vg_amigos_yo set visto_en=now(),haciendo='juntos',invito_n=case when invito_desde>now()-interval '10 minutes' then invito_n+1 else 1 end,
    invito_desde=case when invito_desde>now()-interval '10 minutes' then invito_desde else now() end where user_id=v_yo;

  insert into public.vg_invitaciones(de,para,codigo) values(v_yo,v_otro,p_codigo)
  on conflict(de,para) do update set codigo=excluded.codigo,estado='viva',creada_en=now(),vence_en=now()+interval '10 minutes';
  return jsonb_build_object('ok',true,'code','mandada');
end;
$$;

-- Contesta una invitación. Al aceptarla regresa el código de la sala.
create or replace function private.vg_amigos_invitacion(p_usuario text,p_si boolean)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_yo uuid:=auth.uid();
  v_falta text:=private.vg_amigos_falta();
  v_otro uuid:=private.vg_amigos_id(p_usuario);
  v_codigo text;
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  if coalesce(p_si,false) then
    if not exists(select 1 from public.vg_amigos_yo where user_id=v_otro and visto_en>now()-interval '3 minutes') then return jsonb_build_object('ok',false,'code','vencida'); end if;
    delete from public.vg_invitaciones where de=v_otro and para=v_yo and estado='viva' and vence_en>now() returning codigo into v_codigo;
  else
    update public.vg_invitaciones set estado='no' where de=v_otro and para=v_yo and estado='viva' and vence_en>now() returning codigo into v_codigo;
  end if;
  if v_codigo is null then return jsonb_build_object('ok',false,'code','vencida'); end if;
  if coalesce(p_si,false) then return jsonb_build_object('ok',true,'code','ok','codigo',v_codigo); end if;
  return jsonb_build_object('ok',true,'code','ok');
end;
$$;

-- Quien invitó salió de la sala: sus invitaciones a ella ya no sirven.
create or replace function private.vg_amigos_cerrar(p_codigo text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  v_falta text:=private.vg_amigos_falta();
begin
  if v_falta is not null then return jsonb_build_object('ok',false,'code',v_falta); end if;
  delete from public.vg_invitaciones where de=auth.uid() and codigo=p_codigo;
  return jsonb_build_object('ok',true,'code','ok');
end;
$$;

-- ---------------------------------------------------------------- lo que ve el juego

create or replace function public.vg_amigos_ver(p_haciendo text default 'guarida',p_aspecto text default 'robber')
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_amigos_ver(p_haciendo,p_aspecto) $$;
create or replace function public.vg_amigos_pedir(p_usuario text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_amigos_pedir(p_usuario) $$;
create or replace function public.vg_amigos_contestar(p_usuario text,p_si boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_amigos_contestar(p_usuario,p_si) $$;
create or replace function public.vg_amigos_quitar(p_usuario text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_amigos_quitar(p_usuario) $$;
create or replace function public.vg_amigos_invitar(p_usuario text,p_codigo text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_amigos_invitar(p_usuario,p_codigo) $$;
create or replace function public.vg_amigos_invitacion(p_usuario text,p_si boolean)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_amigos_invitacion(p_usuario,p_si) $$;
create or replace function public.vg_amigos_cerrar(p_codigo text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.vg_amigos_cerrar(p_codigo) $$;

-- Las piezas no se llaman desde fuera; las demás, solo con sesión.
revoke all on function private.vg_amigos_falta(),private.vg_amigos_id(text),private.vg_amigos_cuantos(uuid) from public,anon,authenticated;
revoke all on function private.vg_amigos_ver(text,text),private.vg_amigos_pedir(text),private.vg_amigos_contestar(text,boolean),private.vg_amigos_quitar(text),
  private.vg_amigos_invitar(text,text),private.vg_amigos_invitacion(text,boolean),private.vg_amigos_cerrar(text) from public,anon;
grant execute on function private.vg_amigos_ver(text,text),private.vg_amigos_pedir(text),private.vg_amigos_contestar(text,boolean),private.vg_amigos_quitar(text),
  private.vg_amigos_invitar(text,text),private.vg_amigos_invitacion(text,boolean),private.vg_amigos_cerrar(text) to authenticated;
revoke all on function public.vg_amigos_ver(text,text),public.vg_amigos_pedir(text),public.vg_amigos_contestar(text,boolean),public.vg_amigos_quitar(text),
  public.vg_amigos_invitar(text,text),public.vg_amigos_invitacion(text,boolean),public.vg_amigos_cerrar(text) from public,anon;
grant execute on function public.vg_amigos_ver(text,text),public.vg_amigos_pedir(text),public.vg_amigos_contestar(text,boolean),public.vg_amigos_quitar(text),
  public.vg_amigos_invitar(text,text),public.vg_amigos_invitacion(text,boolean),public.vg_amigos_cerrar(text) to authenticated;

comment on table public.vg_amigos is 'Duck Heist: parejas de amigos y solicitudes, una fila por pareja.';
comment on table public.vg_amigos_yo is 'Duck Heist: dónde anda cada quien y sus topes de solicitudes e invitaciones.';
comment on table public.vg_invitaciones is 'Duck Heist: invitaciones vivas a una sala.';

commit;
