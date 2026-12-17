-- Darse de baja de los avisos de precio con un toque desde el mail, sin tener que iniciar sesión.
-- Se pega una vez en Supabase: SQL Editor -> New query -> Run.

-- Cada aviso tiene un código secreto al azar. El mail lleva ese código en el enlace "Dejar de recibir".
alter table public.alertas add column if not exists token_baja uuid not null default gen_random_uuid();
create unique index if not exists alertas_token_baja on public.alertas (token_baja);

-- Qué aviso es (para mostrar "Vas a dejar de seguir…" antes de confirmar). No devuelve el mail ni datos personales.
create or replace function public.ver_baja(token uuid)
returns table (nombre text, total integer)
language sql stable security definer set search_path = ''
as $$
  select a.nombre, (select count(*)::int from public.alertas b where b.usuario = a.usuario)
  from public.alertas a where a.token_baja = token
$$;

-- Borra ese aviso, o todos los avisos de esa persona si todos = true. Devuelve cuántos borró.
create or replace function public.dar_de_baja(token uuid, todos boolean default false)
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  u uuid;
  n integer;
begin
  select usuario into u from public.alertas where token_baja = token;
  if u is null then return 0; end if;
  if todos then
    delete from public.alertas where usuario = u;
  else
    delete from public.alertas where token_baja = token;
  end if;
  get diagnostics n = row_count;
  return n;
end
$$;

revoke all on function public.ver_baja(uuid) from public;
revoke all on function public.dar_de_baja(uuid, boolean) from public;
grant execute on function public.ver_baja(uuid) to anon, authenticated;
grant execute on function public.dar_de_baja(uuid, boolean) to anon, authenticated;
