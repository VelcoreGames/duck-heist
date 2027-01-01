-- Zafo: en los juegos con fichas la casa ya no presta. En cuanto alguien se queda sin fichas se acaba el juego y gana quien tenga más.
-- Aplica después de 20270106_me_debes_una_sin_fichas.sql: además dice quién se quedó sin nada y deja apostar lo último cuando quedan menos de 5. Se puede repetir sin perder nada.

-- Apostar al empezar la mano. En la carrera también se escoge caballo. Se puede cambiar mientras falte alguien.
-- Lo menos son 5. Si quedan menos de 5, se apuesta todo lo que queda.
create or replace function private.mdu_apuesta(a public.mdu_asientos,p_juego text,p_accion text,p_valor jsonb)
returns text language plpgsql volatile set search_path='' as $$
declare v_n integer:=private.mdu_num(p_valor,'n');
begin
  if p_accion='auto' then update public.mdu_asientos set fichas=fichas+apuesta,apuesta=0,estado='fuera',listo=true where jugador_id=a.jugador_id; return null; end if;
  if p_accion<>'apostar' then return 'datos_invalidos'; end if;
  if v_n is null or v_n<greatest(1,least(5,a.fichas+a.apuesta)) or v_n>a.fichas+a.apuesta then return 'apuesta_invalida'; end if;
  if p_juego='caballos' and coalesce(private.mdu_num(p_valor,'palo'),9)>3 then return 'falta_caballo'; end if;
  update public.mdu_asientos set fichas=fichas+apuesta-v_n,apuesta=v_n,listo=true,jugada=case when p_juego='caballos' then p_valor->>'palo' end where jugador_id=a.jugador_id;
  return null;
end;
$$;

-- Se cierra la mano. Sin fichas, "p_puntos" se suma ya. Con fichas, la última enseña cuántos puntos valieron y quién le debe a quién.
-- La última es la que toca, o antes si alguien se quedó sin nada: "sin" dice quiénes.
create or replace function private.mdu_cerrar_mesa(p_sala uuid,p_puntos jsonb default '{}',p_gano uuid default null,p_debe uuid default null,p_fase text default 'resultado')
returns void language plpgsql volatile set search_path='' as $$
declare
  m public.mdu_mesas%rowtype;
  v_sin jsonb;
begin
  update public.mdu_mesas set fase=p_fase,turno=null,desde=now() where sala_id=p_sala returning * into m;
  if private.mdu_con_fichas(m.juego) then
    select jsonb_agg(a.jugador_id order by a.lugar) into v_sin from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id and j.salio_en is null where a.sala_id=p_sala and a.lugar is not null and a.fichas<=0;
    if v_sin is not null then update public.mdu_mesas set dato=dato||jsonb_build_object('sin',v_sin) where sala_id=p_sala; elsif m.mano<m.de then return; end if;
    p_puntos:=private.mdu_premios(p_sala);
    select a.jugador_id into p_gano from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id and j.salio_en is null where a.sala_id=p_sala order by a.fichas-a.fiado desc,random() limit 1;
    select a.jugador_id into p_debe from public.mdu_asientos a join public.mdu_jugadores j on j.id=a.jugador_id and j.salio_en is null
      where a.sala_id=p_sala and a.fichas-a.fiado<(select fichas-fiado from public.mdu_asientos where jugador_id=p_gano) order by a.fichas-a.fiado,random() limit 1;
    if p_debe is null then p_gano:=null; end if;
  else
    update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(p_puntos) x where j.id::text=x.key;
  end if;
  if p_debe is not null then m.prenda:=private.mdu_prenda(p_sala,m.prendas); else m.prenda:=null; end if;
  update public.mdu_mesas set puntos=p_puntos,gano=p_gano,debe=p_debe,prenda=m.prenda,prendas=case when m.prenda is null then prendas else prendas||m.prenda end where sala_id=p_sala;
end;
$$;

-- Se levanta la mesa. Si se jugó con fichas y se completó al menos una mano, se vuelven puntos. Los que ya se enseñaron no cambian,
-- aunque quien se quedó sin fichas se salga antes de que alguien siga.
create or replace function private.mdu_levantar(p_sala uuid)
returns void language plpgsql volatile set search_path='' as $$
declare m public.mdu_mesas%rowtype;
begin
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if not found then return; end if;
  if private.mdu_con_fichas(m.juego) and (m.mano>1 or m.fase in ('correr','resultado')) then
    update public.mdu_jugadores j set puntos=j.puntos+x.value::integer from jsonb_each_text(case when m.fase in ('correr','resultado') and m.puntos<>'{}' then m.puntos else private.mdu_premios(p_sala) end) x where j.id::text=x.key;
  end if;
  delete from public.mdu_asientos where sala_id=p_sala;
  delete from public.mdu_mesas where sala_id=p_sala;
end;
$$;

-- Empieza la mano "p_mano": sienta a los que están y reparte. Si en la anterior alguien se quedó sin fichas, ya no hay otra.
create or replace function private.mdu_mesa_mano(p_sala uuid,p_mano integer)
returns void language plpgsql volatile set search_path='' as $$
declare
  s public.mdu_salas%rowtype;
  m public.mdu_mesas%rowtype;
  v_orden uuid[];
  v_n integer;
  v_baraja smallint[];
  v_mesa smallint[]:='{}';
  v_dato jsonb:='{}';
  v_turno uuid;
  v_boton uuid;
  v_ciega integer;
  v_cada integer:=0;
begin
  select * into s from public.mdu_salas where id=p_sala;
  select * into m from public.mdu_mesas where sala_id=p_sala;
  if private.mdu_con_fichas(m.juego) and coalesce(m.dato ? 'sin',false) then perform private.mdu_terminar(p_sala); return; end if;
  select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null and not ausente;
  if coalesce(cardinality(v_orden),0)<private.mdu_minimo(s.tipo) then
    select array_agg(id order by unido_en) into v_orden from public.mdu_jugadores where sala_id=p_sala and salio_en is null;
  end if;
  v_orden:=v_orden[1:private.mdu_maximo(s.tipo)];
  v_n:=coalesce(cardinality(v_orden),0);
  if v_n<private.mdu_minimo(s.tipo) then perform private.mdu_terminar(p_sala); return; end if;

  delete from public.mdu_asientos a using public.mdu_jugadores j where a.sala_id=p_sala and j.id=a.jugador_id and j.salio_en is not null;
  insert into public.mdu_asientos(jugador_id,sala_id,fichas) select x,p_sala,case when private.mdu_con_fichas(s.tipo) then 100 else 0 end from unnest(v_orden) x on conflict do nothing;
  update public.mdu_asientos set lugar=array_position(v_orden,jugador_id),apuesta=0,ronda=0,cartas='{}',listo=false,estado=null,jugada=null,gana=null where sala_id=p_sala;
  if private.mdu_mesa_nueva(s.tipo) then perform private.mdu_reparte(p_sala,s.tipo,p_mano,v_orden); return; end if;

  v_turno:=v_orden[1+(p_mano-1)%v_n];
  v_baraja:=case s.tipo when 'veintiuna' then private.mdu_barajar(208) when 'siete' then private.mdu_barajar(80) when 'poker' then private.mdu_barajar(52) when 'mayor' then private.mdu_barajar(52)
    when 'rey' then coalesce(m.monton,private.mdu_barajar(40)) when 'mentirosa' then private.mdu_barajar(case when v_n>5 then 80 else 40 end) when 'burro' then private.mdu_barajar(40)
    -- En la carrera los cuatro caballos no están en el montón: corren.
    when 'caballos' then (select array_agg(x::smallint order by random()) from generate_series(0,39) x where x%10<>8)
    else (select array_agg(x order by random()) from unnest(private.mdu_loteria()) x) end;
  if s.tipo='rey' and cardinality(v_baraja)=0 then v_baraja:=private.mdu_barajar(40); end if;

  if s.tipo in ('mentirosa','burro') then v_cada:=case s.tipo when 'burro' then least(5,32/v_n) else 7 end; elsif s.tipo='poker' then v_cada:=2; end if;
  if v_cada>0 then
    update public.mdu_asientos set cartas=v_baraja[lugar*v_cada-v_cada+1:lugar*v_cada] where sala_id=p_sala and lugar is not null;
    v_baraja:=v_baraja[v_n*v_cada+1:];
  elsif s.tipo='loteria' then
    -- Cada tabla son 16 de las 54. Lo que se canta va en "mesa", y cada celular la va enseñando con su reloj.
    update public.mdu_asientos set cartas=(select array_agg(y.x) from (select x from unnest(private.mdu_loteria()) x where lugar is not null order by random() limit 16) y) where sala_id=p_sala and lugar is not null;
    v_mesa:=v_baraja; v_baraja:='{}'; v_turno:=null;
    v_dato:=jsonb_build_object('cada',4.5,'antes',5);
  end if;
  if s.tipo in ('veintiuna','siete','mayor','caballos') then v_turno:=null; end if;
  if s.tipo='mentirosa' then v_dato:=jsonb_build_object('toca',floor(random()*10)::integer,'n',0,'quien',null,'dijo',null);
  elsif s.tipo='burro' then v_dato:=jsonb_build_object('palo',null,'baza','[]'::jsonb,'llevo',null,'salieron','[]'::jsonb);
  elsif s.tipo='rey' then v_dato:=jsonb_build_object('regla',m.dato->'regla','abierta',false);
  elsif s.tipo='poker' then
    -- El botón se recorre. Entre dos, quien lo tiene pone la ciega chica.
    v_boton:=coalesce(private.mdu_despues(p_sala,(m.dato->>'boton')::uuid),v_orden[1+floor(random()*v_n)::integer]);
    if m.sala_id is null then v_boton:=v_orden[1+floor(random()*v_n)::integer]; end if;
    v_ciega:=(array[1,1,2,2,3,3,5,5])[least(p_mano,8)];
    v_dato:=jsonb_build_object('boton',v_boton,'ciega',v_ciega*2,'va',v_ciega*2,'sube',v_ciega*2);
  end if;

  insert into public.mdu_mesas(sala_id,juego,mano,de,fase,turno,monton,mesa,dato)
  values(p_sala,s.tipo,p_mano,
    case s.tipo when 'veintiuna' then 6 when 'siete' then 6 when 'poker' then 8 when 'mayor' then 5 when 'caballos' then 4 when 'mentirosa' then 2 when 'burro' then 3 when 'loteria' then 4
      else coalesce(m.de,v_n*ceil(15.0/v_n)::integer) end,
    case when s.tipo in ('veintiuna','siete','mayor','caballos') then 'apostar' else 'jugar' end,v_turno,v_baraja,v_mesa,v_dato)
  on conflict (sala_id) do update set juego=excluded.juego,mano=excluded.mano,de=excluded.de,fase=excluded.fase,turno=excluded.turno,monton=excluded.monton,mesa=excluded.mesa,dato=excluded.dato,
    desde=now(),paso=mdu_mesas.paso+1,ultimo=null,gano=null,debe=null,prenda=null,puntos='{}';

  if s.tipo='poker' then
    v_turno:=case when v_n=2 then v_boton else private.mdu_despues(p_sala,v_boton) end;
    perform private.mdu_poker_pone(v_turno,v_ciega);
    v_turno:=private.mdu_despues(p_sala,v_turno);
    -- Si la ciega chica se quedó sin fichas, sigue contando para saber quién va.
    perform private.mdu_poker_pone(v_turno,v_ciega*2);
    update public.mdu_mesas set turno=coalesce(private.mdu_despues(p_sala,v_turno),v_turno) where sala_id=p_sala;
    perform private.mdu_avanza(p_sala);
  end if;
end;
$$;
