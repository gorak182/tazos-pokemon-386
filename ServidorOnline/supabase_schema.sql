-- Esquema seguro para Tazos Pokemon 386 (Login con Google + Guardado en la nube)
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.perfiles_tazos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default '',
  progreso jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.perfiles_tazos enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.perfiles_tazos to authenticated;

drop policy if exists "perfiles_tazos_select_own" on public.perfiles_tazos;
create policy "perfiles_tazos_select_own"
  on public.perfiles_tazos
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "perfiles_tazos_insert_own" on public.perfiles_tazos;
create policy "perfiles_tazos_insert_own"
  on public.perfiles_tazos
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "perfiles_tazos_update_own" on public.perfiles_tazos;
create policy "perfiles_tazos_update_own"
  on public.perfiles_tazos
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
