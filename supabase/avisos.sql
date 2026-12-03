-- Avisos de precios y sugerencias (se pega una vez en Supabase: SQL Editor -> New query -> Run).
-- Cualquier persona puede MANDAR un aviso o sugerencia (con o sin cuenta), pero nadie puede leer
-- los de los demás desde la web. Vos los ves en Supabase -> Table Editor.

-- 1. "Fui al local y el precio era otro"
create table if not exists public.reportes_precio (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  usuario uuid default auth.uid() references auth.users (id) on delete set null,
  ean text not null check (char_length(ean) between 4 and 20),
  super_id text not null check (char_length(super_id) between 2 and 30),
  sucursal text check (char_length(sucursal) <= 200),
  modo text not null check (modo in ('gondola', 'online')),
  motivo text not null check (motivo in ('precio_distinto', 'sin_stock', 'no_lo_venden', 'otro')),
  precio_mostrado numeric check (precio_mostrado >= 0 and precio_mostrado < 10000000),
  precio_visto numeric check (precio_visto > 0 and precio_visto < 10000000),
  comentario text check (char_length(comentario) <= 500)
);
alter table public.reportes_precio enable row level security;
drop policy if exists "mandar avisos" on public.reportes_precio;
create policy "mandar avisos" on public.reportes_precio
  for insert to anon, authenticated with check (usuario is null or usuario = (select auth.uid()));
revoke all on public.reportes_precio from anon, authenticated;
grant insert on public.reportes_precio to anon, authenticated;

-- Resumen público de los avisos de los últimos 30 días (sin datos de quién avisó),
-- para mostrar los antecedentes en cada producto.
create or replace function public.resumen_reportes()
returns table (ean text, super_id text, motivo text, cantidad bigint, ultimo_precio numeric, ultima_fecha timestamptz)
language sql stable security definer set search_path = public as $$
  select distinct on (r.ean, r.super_id, r.motivo)
    r.ean, r.super_id, r.motivo,
    count(*) over (partition by r.ean, r.super_id, r.motivo),
    r.precio_visto, r.creado
  from public.reportes_precio r
  where r.creado > now() - interval '30 days'
  order by r.ean, r.super_id, r.motivo, r.creado desc
$$;
revoke all on function public.resumen_reportes() from public;
grant execute on function public.resumen_reportes() to anon, authenticated;

-- 2. "Mi supermercado no está" y otras sugerencias
create table if not exists public.sugerencias (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  usuario uuid default auth.uid() references auth.users (id) on delete set null,
  tipo text not null check (tipo in ('supermercado', 'producto', 'error', 'otro')),
  supermercado text check (char_length(supermercado) <= 100),
  zona text check (char_length(zona) <= 100),
  mensaje text not null check (char_length(mensaje) between 3 and 1000),
  contacto text check (char_length(contacto) <= 200),
  estado text not null default 'nueva' check (estado in ('nueva', 'vista', 'respondida', 'sumada', 'descartada'))
);
alter table public.sugerencias enable row level security;
drop policy if exists "mandar sugerencias" on public.sugerencias;
create policy "mandar sugerencias" on public.sugerencias
  for insert to anon, authenticated
  with check ((usuario is null or usuario = (select auth.uid())) and estado = 'nueva');
revoke all on public.sugerencias from anon, authenticated;
grant insert on public.sugerencias to anon, authenticated;
