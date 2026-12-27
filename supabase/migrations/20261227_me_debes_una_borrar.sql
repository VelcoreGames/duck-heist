-- Me Debes Una: cualquiera de la sala puede borrarla, y a los demás se les avisa.
-- Va después de 20261226_me_debes_una.sql. Se puede aplicar más de una vez.
begin;

-- Borra la sala con todo: jugadores, manos y jugadas se van en cascada.
create or replace function private.mdu_borrar(p_sala uuid)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if auth.uid() is null then return private.mdu_error('sin_sesion'); end if;
  delete from public.mdu_salas s where s.id=p_sala
    and exists(select 1 from public.mdu_jugadores j where j.sala_id=s.id and j.user_id=auth.uid() and j.salio_en is null);
  -- Si ya no existe, alguien se adelantó: queda como la persona quería.
  if not found and exists(select 1 from public.mdu_salas where id=p_sala) then return private.mdu_error('no_estas'); end if;
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.mdu_borrar(p_sala uuid)
returns jsonb language sql volatile security invoker set search_path='' as $$ select private.mdu_borrar(p_sala) $$;

revoke all on function private.mdu_borrar(uuid),public.mdu_borrar(uuid) from public,anon,authenticated;
grant execute on function private.mdu_borrar(uuid),public.mdu_borrar(uuid) to authenticated;

-- Igual que antes, pero distingue "ya no estás" de "la sala se borró".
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
      'id',s.id,'codigo',s.codigo,'modo',s.modo,'duracion',s.duracion,'estado',s.estado,'picantes',s.picantes,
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

commit;
