-- Zafo 0.2.6: cada quien escoge su color favorito y con ese lo ven en todos los juegos.
-- Va después de 20270112_me_debes_una_rummy.sql. Se puede repetir.
begin;

-- El que escogió, tal cual. Si dos de la sala quieren el mismo no es un error: el juego se lo deja a quien entró primero
-- y a la otra persona le pone uno parecido. Sin escoger va vacío y le toca el de su lugar.
alter table public.mdu_jugadores add column if not exists color smallint constraint mdu_jugadores_color_check check (color between 0 and 11);

create or replace function private.mdu_color(p_sala uuid,p_color integer)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare yo public.mdu_jugadores%rowtype;
begin
  yo:=private.mdu_entrar(p_sala);
  if yo.id is null then return private.mdu_error('no_estas'); end if;
  if p_color is null or p_color not between 0 and 11 then return private.mdu_error('datos_invalidos'); end if;
  if yo.color is distinct from p_color then
    update public.mdu_jugadores set color=p_color where id=yo.id;
    perform private.mdu_tocar(p_sala);
  end if;
  return jsonb_build_object('ok',true);
end;
$$;
create or replace function public.mdu_color(p_sala uuid,p_color integer)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_color(p_sala,p_color) $$;

-- El último que escogió alguien, para quienes ya jugaron con esa persona.
create or replace function private.mdu_su_color(p_user uuid)
returns smallint language sql stable set search_path='' as $$
  select color from public.mdu_jugadores where user_id=p_user and color is not null order by unido_en desc limit 1
$$;

-- ---------------------------------------------------------------- donde salen las personas, ahora con su color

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
      'gente',coalesce((select jsonb_agg(jsonb_build_object('yo',x.user_id=v_user,'nombre',x.nombre,'cara',x.cara,'color',private.mdu_su_color(x.user_id),'jugo',x.jugo,'gano',x.gano,'noches',x.noches,
          'mejor',(select jsonb_build_object('tipo',k.tipo,'gano',k.gano) from juegos k where k.user_id=x.user_id and k.va=1 and k.gano>0)) order by x.noches desc,x.gano desc,x.jugo,x.nombre)
        from (select * from gente order by (user_id=v_user) desc,jugo desc limit 20) x),'[]'::jsonb),
      'partidas',coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'tipo',u.tipo,'sala',u.sala,'jugada',u.jugada_en,
          'gente',(select jsonb_agg(jsonb_build_object('yo',g.user_id=v_user,'nombre',g.nombre,'cara',g.cara,'puntos',g.puntos,'gano',g.gano) order by g.puntos desc,g.nombre) from public.mdu_partidas_gente g where g.partida_id=u.id)) order by u.jugada_en desc,u.id desc)
        from (select * from mias order by jugada_en desc,id desc limit 30) u),'[]'::jsonb)));
end;
$$;

create or replace function private.mdu_gente(p_sala uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v_user uuid:=auth.uid();
begin
  if v_user is null then return private.mdu_error('sin_sesion'); end if;
  if p_sala is not null and not exists(select 1 from public.mdu_jugadores where sala_id=p_sala and user_id=v_user and salio_en is null) then return private.mdu_error('no_estas'); end if;
  return jsonb_build_object('ok',true,'gente',coalesce((
    select jsonb_agg(jsonb_build_object('id',c.id,'nombre',c.nombre,'cara',c.cara,'color',private.mdu_su_color(c.otro),'veces',c.veces,'ultima',c.ultima,'deAntes',c.ultima=c.tope,
      'avisa',exists(select 1 from public.mdu_celulares k where k.user_id=c.otro),
      'como',case when exists(select 1 from public.mdu_jugadores j where j.sala_id=p_sala and j.user_id=c.otro and j.salio_en is null) then 'aqui'
        when i.respuesta='no' then 'no' when i.id is not null then 'invitada' end) order by c.ultima desc,c.veces desc,c.nombre)
    from (select *,max(ultima) over () as tope from public.mdu_conocidos where user_id=v_user and not oculto order by ultima desc limit 40) c
      left join public.mdu_invitaciones i on i.sala_id=p_sala and i.para=c.otro
    where not exists(select 1 from public.mdu_jugadores j where j.sala_id=p_sala and j.user_id=c.otro and j.salio_en is not null)),'[]'::jsonb));
end;
$$;

create or replace function private.mdu_me_invitan(p_user uuid)
returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'codigo',s.codigo,'sala',s.titulo,'tipo',coalesce(s.tipo,'clasico'),'estado',s.estado,'van',private.mdu_activos(s.id),'de',j.nombre,'cara',j.cara,'color',j.color,'nombre',i.nombre) order by i.creada_en desc),'[]'::jsonb)
  from public.mdu_invitaciones i join public.mdu_salas s on s.id=i.sala_id join public.mdu_jugadores j on j.id=i.de
  where i.para=p_user and i.respuesta is null and i.creada_en>now()-interval '1 day' and s.estado<>'terminada' and s.termina_en is distinct from least(s.termina_en,now())
    and not exists(select 1 from public.mdu_jugadores x where x.sala_id=s.id and x.user_id=p_user)
    and not exists(select 1 from public.mdu_conocidos c where c.user_id=p_user and c.otro=j.user_id and c.callado)
    and private.mdu_activos(s.id)<(case when s.modo='pareja' then 2 when s.estado='jugando' then private.mdu_maximo(s.tipo) else 10 end)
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
      'id',s.id,'codigo',s.codigo,'nombre',s.titulo,'modo',s.modo,'tipo',coalesce(s.tipo,'clasico'),'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,'tragos',s.tragos,'familiar',s.familiar,'equipos',s.equipos,'largo',s.largo,'ayuda',s.ayuda,
      -- Cuántas serían en corta, normal y larga con los que están. null: ese juego no se alarga.
      'cuantas',(select case when private.mdu_cuantas(s.tipo,0,2) is not null then jsonb_agg(private.mdu_cuantas(s.tipo,l,least(private.mdu_maximo(s.tipo),greatest(private.mdu_minimo(s.tipo),x.n)),case when s.equipos and s.tipo in ('mimica','prohibida') and least(x.sol,x.luna)>=2 then greatest(x.sol,x.luna) end) order by l) end
        from generate_series(-1,1) l cross join (select count(*)::integer as n,(count(*) filter (where bando=0))::integer as sol,(count(*) filter (where bando=1))::integer as luna from public.mdu_jugadores where sala_id=s.id and salio_en is null) x),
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
        'creador',j.id=s.creador_id,'activo',j.salio_en is null,'cara',j.cara,'color',j.color,
        'gesto',case when j.gesto_en>now()-interval '12 seconds' then jsonb_build_object('n',j.gesto,'en',j.gesto_en) end,'aceptaPicantes',j.acepta_picantes,'sinAlcohol',j.sin_alcohol,'bando',case when s.equipos then j.bando end
      ) order by j.unido_en) from public.mdu_jugadores j where j.sala_id=s.id and (j.salio_en is null or s.estado<>'espera')),
    'noche',jsonb_build_object('num',s.noche,'fin',s.noche_fin is not null,'hazanas',case when s.noche_fin is not null then private.mdu_hazanas(s.id,s.noche) end,'pausa',s.pausa,'lista',to_jsonb(s.lista),
      'juegos',coalesce((select jsonb_agg(jsonb_build_object('tipo',n.tipo,'puntos',n.puntos,'equipos',n.equipos) order by n.num) from public.mdu_noches n where n.sala_id=s.id and n.noche=s.noche),'[]'::jsonb)),
    'invitados',case when s.estado='espera' then coalesce((select jsonb_agg(jsonb_build_object('nombre',i.nombre,'cara',i.cara,'color',private.mdu_su_color(i.para),'no',i.respuesta is not null) order by i.creada_en,i.id)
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
