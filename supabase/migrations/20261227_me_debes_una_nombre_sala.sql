-- Me Debes Una: la sala puede llevar un nombre que ven todos y que cualquiera de adentro cambia.
-- Va después de 20261227_me_debes_una_borrar.sql. Se puede aplicar más de una vez.
begin;

-- Se llama "titulo" para no confundirse con mdu_jugadores.nombre. Vacío (null) es "sin nombre".
alter table public.mdu_salas add column if not exists titulo text check (char_length(titulo) between 1 and 24);

-- Limpia lo que escriban. Deja emojis compuestos; quita saltos de línea y caracteres invisibles que voltean el texto.
create or replace function private.mdu_titulo(p_titulo text)
returns text language sql immutable set search_path='' as $$
  select case when regexp_replace(n,U&'[ \200C\200D\FE00-\FE0F]','','g')<>'' then n end
  from (select btrim(regexp_replace(regexp_replace(coalesce(p_titulo,''),U&'[\200B\200E\200F\202A-\202E\2060-\2064\2066-\2069\FEFF]','','g'),U&'[\0001-\0020\007F-\00A0\2028\2029]+',' ','g')) as n) x
$$;

create or replace function private.mdu_nombrar(p_sala uuid,p_titulo text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  v_titulo text:=private.mdu_titulo(p_titulo);
begin
  if auth.uid() is null then return private.mdu_error('sin_sesion'); end if;
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  if char_length(v_titulo)>24 then return private.mdu_error('titulo_invalido'); end if;
  update public.mdu_salas set titulo=v_titulo,rev=rev+1 where id=p_sala;
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.mdu_nombrar(p_sala uuid,p_titulo text)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_nombrar(p_sala,p_titulo) $$;

revoke all on function private.mdu_titulo(text),private.mdu_nombrar(uuid,text),public.mdu_nombrar(uuid,text) from public,anon,authenticated;
grant execute on function private.mdu_nombrar(uuid,text),public.mdu_nombrar(uuid,text) to authenticated;

-- Iguales que antes, con el nombre de la sala. La revancha lo hereda.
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
  select * into s from public.mdu_salas where id=p_sala;
  if not found then return private.mdu_error('sala_borrada'); end if;
  if p_rev=s.rev then return jsonb_build_object('ok',true,'sinCambios',true,'rev',s.rev,'ahora',now()); end if;

  return jsonb_build_object(
    'ok',true,'rev',s.rev,'ahora',now(),
    'sala',jsonb_build_object(
      'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,
      'empezada',s.empezada_en,'termina',s.termina_en,'soyCreador',s.creador_id=yo.id,
      'revancha',(select r.codigo from public.mdu_salas r where r.id=s.revancha_id)),
    'yo',jsonb_build_object(
      'id',yo.id,'nombre',yo.nombre,'puntos',yo.puntos,'aceptaPicantes',yo.acepta_picantes,
      'escudoHasta',case when yo.escudo_hasta>now() then yo.escudo_hasta end,
      'proximaCarta',case when s.estado='jugando' and s.duracion<>'noche' then yo.robo_desde+interval '24 hours' end),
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
      ) g),'[]'::jsonb)
  );
end;
$$;

create or replace function private.mdu_mis_salas()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  return jsonb_build_object('ok',true,'salas',coalesce((
    select jsonb_agg(x.fila order by x.orden desc) from (
      select coalesce(s.empezada_en,s.creada_en) as orden, jsonb_build_object(
        'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'duracion',s.duracion,
        'estado',case when s.estado='jugando' and s.termina_en<=now() then 'terminada' else s.estado end,
        'termina',s.termina_en,
        'con',coalesce((select jsonb_agg(o.nombre order by o.unido_en) from public.mdu_jugadores o where o.sala_id=s.id and o.id<>j.id and o.salio_en is null),'[]'::jsonb),
        'porResponder',(select count(*) from public.mdu_jugadas g where g.estado='lanzada' and g.vence_en>now() and g.para=j.id)
      ) as fila
      from public.mdu_jugadores j join public.mdu_salas s on s.id=j.sala_id
      where j.user_id=v_user and j.salio_en is null and (s.estado='espera' or s.termina_en>now()-interval '7 days')
      order by orden desc limit 20
    ) x),'[]'::jsonb));
end;
$$;

create or replace function private.mdu_revancha(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  yo public.mdu_jugadores%rowtype;
  s public.mdu_salas%rowtype;
  v_codigo text;
  r jsonb;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  select * into s from public.mdu_salas where id=p_sala;
  if s.estado<>'terminada' then return private.mdu_error('no_ha_terminado'); end if;
  select codigo into v_codigo from public.mdu_salas where id=s.revancha_id;
  if v_codigo is not null then return private.mdu_unirse(v_codigo,yo.nombre); end if;
  r:=private.mdu_crear_sala(yo.nombre,s.modo,s.duracion);
  if (r->>'ok')::boolean then
    update public.mdu_salas set revancha_id=(r->>'sala')::uuid,rev=rev+1 where id=p_sala;
    update public.mdu_salas set titulo=s.titulo where id=(r->>'sala')::uuid;
  end if;
  return r;
end;
$$;

commit;
