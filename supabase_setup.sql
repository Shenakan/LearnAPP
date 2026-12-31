-- ============================================================================
-- NEURAL_OS // Ruta Ciencia de Datos & IA
-- Esquema de base de datos y políticas de seguridad para Supabase
-- Ejecuta este script completo en: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabla principal de progreso por usuario
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_items jsonb not null default '{}'::jsonb,
  notes jsonb not null default '{}'::jsonb,
  custom_resources jsonb not null default '{}'::jsonb,
  sessions jsonb not null default '[]'::jsonb,
  streak_data jsonb not null default '{"activeDates": [], "longestStreak": 0}'::jsonb,
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- Migración idempotente por si la tabla ya existía sin custom_resources
alter table public.user_progress
  add column if not exists custom_resources jsonb not null default '{}'::jsonb;

-- 2. Función + trigger para mantener updated_at actualizado automáticamente
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

drop trigger if exists set_user_progress_updated_at on public.user_progress;

create trigger set_user_progress_updated_at
  before update on public.user_progress
  for each row
  execute function public.handle_updated_at();

-- 3. Activar Row Level Security (RLS)
alter table public.user_progress enable row level security;

-- 4. Políticas RLS: cada usuario autenticado solo accede a sus propios datos
drop policy if exists "Users can view own progress" on public.user_progress;
create policy "Users can view own progress"
  on public.user_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own progress" on public.user_progress;
create policy "Users can insert own progress"
  on public.user_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own progress" on public.user_progress;
create policy "Users can update own progress"
  on public.user_progress
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own progress" on public.user_progress;
create policy "Users can delete own progress"
  on public.user_progress
  for delete
  using (auth.uid() = user_id);
