-- ============================================================
-- Watchly - Migração Fase 6:
-- Hardening de Segurança (Notas Privadas, Bloqueio em Amizades e Validação Hex)
-- (Aplicada diretamente no Supabase via MCP)
-- ============================================================

-- 1. Tabela exclusiva para notas privadas (nunca visível a amigos)
create table if not exists public.user_private_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_type text not null check (media_type in ('tv', 'movie', 'episode')),
  tmdb_id integer not null,
  season_number integer not null default 0,
  episode_number integer not null default 0,
  notes text not null check (char_length(trim(notes)) between 1 and 2000),
  updated_at timestamptz not null default now(),
  unique (user_id, media_type, tmdb_id, season_number, episode_number)
);

create index if not exists idx_user_private_notes_user on public.user_private_notes(user_id);

alter table public.user_private_notes enable row level security;

drop policy if exists "Users manage own private notes" on public.user_private_notes;
create policy "Users manage own private notes"
  on public.user_private_notes for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 2. Migrar notas existentes (se houver)
insert into public.user_private_notes (user_id, media_type, tmdb_id, season_number, episode_number, notes, updated_at)
select user_id, 'tv', tmdb_id, 0, 0, left(trim(notes), 2000), updated_at
from public.user_shows
where notes is not null and char_length(trim(notes)) > 0
on conflict (user_id, media_type, tmdb_id, season_number, episode_number) do nothing;

insert into public.user_private_notes (user_id, media_type, tmdb_id, season_number, episode_number, notes, updated_at)
select user_id, 'movie', tmdb_id, 0, 0, left(trim(notes), 2000), updated_at
from public.user_movies
where notes is not null and char_length(trim(notes)) > 0
on conflict (user_id, media_type, tmdb_id, season_number, episode_number) do nothing;

insert into public.user_private_notes (user_id, media_type, tmdb_id, season_number, episode_number, notes, updated_at)
select user_id, 'episode', tmdb_show_id, season_number, episode_number, left(trim(notes), 2000), watched_at
from public.watched_episodes
where notes is not null and char_length(trim(notes)) > 0
on conflict (user_id, media_type, tmdb_id, season_number, episode_number) do nothing;

-- 3. Remover coluna notes das tabelas compartilhadas com amigos
alter table public.user_shows drop column if exists notes;
alter table public.user_movies drop column if exists notes;
alter table public.watched_episodes drop column if exists notes;

-- 4. Impedir pedidos de amizade entre usuários bloqueados
drop policy if exists "Users send friend requests" on public.friendships;
create policy "Users send friend requests"
  on public.friendships for insert
  to authenticated
  with check (
    (select auth.uid()) = requester_id
    and status = 'pending'
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = (select auth.uid()) and b.blocked_id = addressee_id)
         or (b.blocker_id = addressee_id and b.blocked_id = (select auth.uid()))
    )
  );

-- 5. Validar avatar_color como hexadecimal em profiles
update public.profiles
set avatar_color = '#F5C518'
where avatar_color is null or avatar_color !~ '^#[0-9A-Fa-f]{6}$';

alter table public.profiles
  drop constraint if exists profiles_avatar_color_hex_check;

alter table public.profiles
  add constraint profiles_avatar_color_hex_check
  check (avatar_color ~ '^#[0-9A-Fa-f]{6}$');
