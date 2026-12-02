-- Base de datos del comparador (Supabase).
-- Se pega una sola vez en Supabase: SQL Editor -> New query -> Run.
-- Se puede volver a correr sin problema: no borra datos.

-- Lo que cada persona registrada tiene guardado: su lista, su ubicación y cómo compra.
create table if not exists public.preferencias (
  usuario uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  lista jsonb not null default '{}'::jsonb,       -- código de barras -> cantidad
  ubicacion jsonb,                                -- { lat, lon, nombre }
  modo text not null default 'gondola' check (modo in ('gondola', 'online')),
  actualizado timestamptz not null default now()
);

-- Seguridad: cada persona puede ver y cambiar solamente SUS datos.
alter table public.preferencias enable row level security;

drop policy if exists "ver mis datos" on public.preferencias;
create policy "ver mis datos" on public.preferencias
  for select to authenticated using ((select auth.uid()) = usuario);

drop policy if exists "crear mis datos" on public.preferencias;
create policy "crear mis datos" on public.preferencias
  for insert to authenticated with check ((select auth.uid()) = usuario);

drop policy if exists "cambiar mis datos" on public.preferencias;
create policy "cambiar mis datos" on public.preferencias
  for update to authenticated using ((select auth.uid()) = usuario) with check ((select auth.uid()) = usuario);

drop policy if exists "borrar mis datos" on public.preferencias;
create policy "borrar mis datos" on public.preferencias
  for delete to authenticated using ((select auth.uid()) = usuario);

-- Las personas sin cuenta no pueden tocar esta tabla; las registradas sí (siempre con las reglas de arriba).
revoke all on public.preferencias from anon;
grant select, insert, update, delete on public.preferencias to authenticated;
