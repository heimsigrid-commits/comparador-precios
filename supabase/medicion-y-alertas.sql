-- Medición de uso y avisos de precio (se pega una vez en Supabase: SQL Editor -> New query -> Run).

-- 1. Eventos de uso, anónimos: visitas, búsquedas, productos agregados, comparaciones…
--    Cualquiera puede MANDAR un evento (lo hace la web sola), pero nadie puede leerlos desde la web.
--    Vos los ves en Supabase -> Table Editor, o con los resúmenes de más abajo.
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  visitante uuid, -- número al azar del navegador: no identifica a nadie
  tipo text not null check (char_length(tipo) between 2 and 40),
  zona text check (char_length(zona) <= 20),
  modo text check (modo in ('gondola', 'online')),
  dispositivo text check (dispositivo in ('celular', 'compu')),
  datos jsonb not null default '{}' check (pg_column_size(datos) <= 4000)
);
create index if not exists eventos_creado on public.eventos (creado);
create index if not exists eventos_tipo_creado on public.eventos (tipo, creado);
alter table public.eventos enable row level security;
drop policy if exists "registrar eventos" on public.eventos;
create policy "registrar eventos" on public.eventos for insert to anon, authenticated with check (true);
revoke all on public.eventos from anon, authenticated;
grant insert on public.eventos to anon, authenticated;

-- Resúmenes para mirar los números (solo vos los ves, desde Supabase)
create or replace view public.uso_por_dia with (security_invoker = true) as
select
  (creado at time zone 'America/Argentina/Buenos_Aires')::date as dia,
  count(distinct visitante) filter (where tipo = 'visita') as personas,
  count(*) filter (where tipo = 'visita') as visitas,
  count(*) filter (where tipo = 'busqueda') as busquedas,
  count(*) filter (where tipo = 'agregar') as productos_agregados,
  count(*) filter (where tipo = 'comparacion') as comparaciones,
  count(*) filter (where tipo = 'controlar') as controles_de_precio,
  count(*) filter (where tipo = 'alerta') as avisos_pedidos
from public.eventos
group by 1
order by 1 desc;

create or replace view public.busquedas_frecuentes with (security_invoker = true) as
select
  datos ->> 'termino' as termino,
  count(*) as veces,
  count(*) filter (where (datos ->> 'resultados')::int = 0) as sin_resultados
from public.eventos
where tipo = 'busqueda' and creado > now() - interval '30 days'
group by 1
order by 2 desc;

create or replace view public.supers_ganadores with (security_invoker = true) as
select
  zona,
  modo,
  datos ->> 'ganador' as supermercado,
  count(*) as veces_mas_barato,
  round(avg((datos ->> 'total')::numeric)) as compra_promedio
from public.eventos
where tipo = 'comparacion' and datos ->> 'ganador' is not null and creado > now() - interval '30 days'
group by 1, 2, 3
order by 4 desc;

create or replace view public.de_donde_vienen with (security_invoker = true) as
select
  coalesce(datos ->> 'fuente', datos ->> 'origen', 'directo') as origen,
  datos ->> 'campana' as campana,
  count(*) as visitas,
  count(distinct visitante) as personas
from public.eventos
where tipo = 'visita' and creado > now() - interval '30 days'
group by 1, 2
order by 3 desc;

revoke all on public.uso_por_dia, public.busquedas_frecuentes, public.supers_ganadores, public.de_donde_vienen
  from anon, authenticated;

-- 2. Avisos de precio ("Avisame si baja"): cada persona ve y maneja solo los suyos.
create table if not exists public.alertas (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('producto', 'busqueda')),
  ean text check (char_length(ean) <= 40),
  busqueda text check (char_length(busqueda) <= 80),
  nombre text not null check (char_length(nombre) between 1 and 200),
  zona text not null check (char_length(zona) <= 20),
  modo text not null check (modo in ('gondola', 'online')),
  precio_referencia numeric check (precio_referencia >= 0),
  referencia jsonb not null default '{}', -- búsquedas: último precio visto de cada producto
  ultimo_aviso timestamptz,
  activa boolean not null default true,
  check ((tipo = 'producto' and ean is not null) or (tipo = 'busqueda' and busqueda is not null)),
  unique nulls not distinct (usuario, tipo, ean, busqueda, zona, modo)
);
alter table public.alertas enable row level security;
drop policy if exists "ver mis alertas" on public.alertas;
drop policy if exists "crear mis alertas" on public.alertas;
drop policy if exists "borrar mis alertas" on public.alertas;
create policy "ver mis alertas" on public.alertas for select to authenticated using (usuario = (select auth.uid()));
create policy "crear mis alertas" on public.alertas for insert to authenticated with check (usuario = (select auth.uid()));
create policy "borrar mis alertas" on public.alertas for delete to authenticated using (usuario = (select auth.uid()));
revoke all on public.alertas from anon, authenticated;
grant select, insert, delete on public.alertas to authenticated;
