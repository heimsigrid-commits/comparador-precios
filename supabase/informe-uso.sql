-- Informe de uso de Tu Bolsi (últimos 7 días). Se pega en Supabase: SQL Editor -> New query -> Run.
-- Solo lee: no cambia nada. Para otro período, cambiá '7 days' (por ejemplo '30 days') en la línea de "periodo".
-- Sale una sola tabla con todo. Se puede bajar con "Export -> CSV".
with periodo as (select now() - interval '7 days' as desde),
ev as (select e.* from public.eventos e, periodo p where e.creado >= p.desde),
por_persona as (
  select visitante,
    bool_or(tipo = 'busqueda' or tipo = 'categoria') as busco,
    bool_or(tipo = 'agregar' or tipo = 'ejemplo') as agrego,
    bool_or(tipo = 'ver_bolsi') as vio_bolsi,
    bool_or(tipo = 'comparacion') as comparo,
    bool_or(tipo = 'ubicacion') as ubicacion,
    count(*) filter (where tipo = 'visita') as visitas
  from ev group by visitante
)
select * from (
  -- 1. Recorrido: de las personas que entraron, cuántas hicieron cada paso
  select 1 as orden, '1. Recorrido' as seccion, 'Personas que entraron' as dato, count(*)::text as valor from por_persona
  union all select 2, '1. Recorrido', 'Volvieron más de una vez', count(*) filter (where visitas > 1)::text from por_persona
  union all select 3, '1. Recorrido', 'Buscaron algo o abrieron una categoría', count(*) filter (where busco)::text from por_persona
  union all select 4, '1. Recorrido', 'Agregaron algo a su bolsi', count(*) filter (where agrego)::text from por_persona
  union all select 5, '1. Recorrido', 'Abrieron su bolsi', count(*) filter (where vio_bolsi)::text from por_persona
  union all select 6, '1. Recorrido', 'Vieron la comparación completa', count(*) filter (where comparo)::text from por_persona
  union all select 7, '1. Recorrido', 'Eligieron su ubicación', count(*) filter (where ubicacion)::text from por_persona
  -- 2. Por día
  union all select 10, '2. Por día', to_char(creado at time zone 'America/Argentina/Buenos_Aires', 'DD/MM (Dy)'),
    count(distinct visitante)::text || ' personas · ' || count(*) filter (where tipo = 'busqueda')::text || ' búsquedas'
    from ev group by 3
  -- 3. De dónde vienen (primera visita de cada persona)
  union all select 20, '3. De dónde vienen', o, count(*)::text from (
    select distinct on (visitante) coalesce(datos ->> 'fuente', datos ->> 'origen', 'directo / sin dato') as o
    from ev where tipo = 'visita' order by visitante, creado) x group by o
  -- 4. Celular o compu
  union all select 30, '4. Dispositivo', coalesce(dispositivo, 'sin dato'), count(distinct visitante)::text from ev where tipo = 'visita' group by dispositivo
  -- 5. Zona y modo elegidos
  union all select 40, '5. Zona', coalesce(zona, 'sin dato'), count(distinct visitante)::text from ev group by zona
  union all select 45, '5. Modo', case modo when 'gondola' then 'En el súper' when 'online' then 'Online' else 'sin dato' end, count(distinct visitante)::text from ev group by modo
  -- 6. Qué buscaron (las 20 más buscadas)
  union all select * from (select 50, '6. Más buscado', datos ->> 'termino', count(*)::text || case when count(*) filter (where (datos ->> 'resultados')::int = 0) > 0 then ' (sin resultados)' else '' end
    from ev where tipo = 'busqueda' group by datos ->> 'termino' order by count(*) desc limit 20) b
  -- 7. Categorías
  union all select * from (select 60, '7. Categorías', datos ->> 'categoria', count(*)::text from ev where tipo = 'categoria' group by 3 order by count(*) desc limit 12) c
  -- 8. Otras acciones
  union all select 70, '8. Acciones', t, count(*)::text from ev, lateral (select case tipo
      when 'ejemplo' then 'Probaron la compra de ejemplo' when 'controlar' then 'Abrieron «Controlá los precios»'
      when 'metodologia' then 'Leyeron «¿De dónde salen los precios?»' when 'registro' then 'Crearon una cuenta'
      when 'alerta' then 'Pidieron un aviso de precio' when 'instalar' then 'Tocaron «Instalá Tu Bolsi»'
      when 'instalada' then 'Instalaron la app' when 'elegir_super' then 'Eligieron un súper para comprar' end as t) x
    where t is not null group by t
) informe
order by orden, valor desc;
