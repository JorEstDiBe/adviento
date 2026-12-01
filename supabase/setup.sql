-- =====================================================================
--  Calendario de adviento: configuración de Supabase
--  Pega TODO este archivo en Supabase → SQL Editor → New query → Run.
--  Se puede volver a ejecutar sin perder el contenido que ya cargaste.
-- =====================================================================


-- 1) Los 25 días -------------------------------------------------------
create table if not exists public.advent_days (
  day         smallint primary key check (day between 1 and 25),
  unlock_at   timestamptz not null,
  title       text not null default '',
  message     text not null default '',
  images      text[] not null default '{}',
  link_url    text not null default '',
  link_label  text not null default '',
  updated_at  timestamptz not null default now()
);

-- Fechas por defecto: 1 al 25 de diciembre de 2026 a las 12:00 a. m. (hora de Colombia).
-- Luego puedes cambiar la fecha y hora de cada día desde admin.html.
insert into public.advent_days (day, unlock_at)
select d, make_timestamptz(2026, 12, d, 0, 0, 0, 'America/Bogota')
from generate_series(1, 25) as d
on conflict (day) do nothing;


-- 2) Quién puede editar ------------------------------------------------
create table if not exists public.advent_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.advent_days   enable row level security;
alter table public.advent_admins enable row level security;

create or replace function public.is_advent_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.advent_admins where user_id = auth.uid());
$$;

grant usage on schema public to anon, authenticated;
grant execute on function public.is_advent_admin() to authenticated;
grant select, update on public.advent_days to authenticated;
grant select on public.advent_admins to authenticated;

-- Solo la admin lee y edita la tabla completa. Nadie más tiene acceso directo.
drop policy if exists "adviento: admin edita" on public.advent_days;
create policy "adviento: admin edita" on public.advent_days
  for all to authenticated
  using (public.is_advent_admin())
  with check (public.is_advent_admin());

drop policy if exists "adviento: admin se ve" on public.advent_admins;
create policy "adviento: admin se ve" on public.advent_admins
  for select to authenticated
  using (user_id = auth.uid());


-- 3) Lo que ve quien recibe el link ------------------------------------
-- Devuelve las 25 ventanas, pero el contenido SOLO de las que ya se abrieron,
-- comparando con la hora del servidor (cambiar la hora del celular no sirve).
drop function if exists public.get_advent_calendar();
create function public.get_advent_calendar()
returns table (
  day        smallint,
  unlock_at  timestamptz,
  is_open    boolean,
  title      text,
  message    text,
  images     text[],
  link_url   text,
  link_label text,
  server_now timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select d.day,
         d.unlock_at,
         d.unlock_at <= now(),
         case when d.unlock_at <= now() then d.title      else '' end,
         case when d.unlock_at <= now() then d.message    else '' end,
         case when d.unlock_at <= now() then d.images     else '{}'::text[] end,
         case when d.unlock_at <= now() then d.link_url   else '' end,
         case when d.unlock_at <= now() then d.link_label else '' end,
         now()
  from public.advent_days d
  order by d.day;
$$;

grant execute on function public.get_advent_calendar() to anon, authenticated;


-- 4) Fotos y videos ----------------------------------------------------
-- Bucket público con nombres aleatorios: una foto solo se puede ver si se
-- conoce su dirección exacta, y esa dirección solo la entrega la función
-- de arriba cuando el día ya se abrió.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'adviento', 'adviento', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "adviento: admin lista archivos" on storage.objects;
create policy "adviento: admin lista archivos" on storage.objects
  for select to authenticated
  using (bucket_id = 'adviento' and public.is_advent_admin());

drop policy if exists "adviento: admin sube archivos" on storage.objects;
create policy "adviento: admin sube archivos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'adviento' and public.is_advent_admin());

drop policy if exists "adviento: admin cambia archivos" on storage.objects;
create policy "adviento: admin cambia archivos" on storage.objects
  for update to authenticated
  using (bucket_id = 'adviento' and public.is_advent_admin())
  with check (bucket_id = 'adviento' and public.is_advent_admin());

drop policy if exists "adviento: admin borra archivos" on storage.objects;
create policy "adviento: admin borra archivos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'adviento' and public.is_advent_admin());


-- 5) Hazte admin -------------------------------------------------------
-- Primero crea tu usuario en Authentication → Users → Add user.
-- Después cambia el correo de abajo, selecciona SOLO estas líneas y ejecútalas:
--
-- insert into public.advent_admins (user_id)
-- select id from auth.users where email = 'tu-correo@ejemplo.com'
-- on conflict do nothing;
