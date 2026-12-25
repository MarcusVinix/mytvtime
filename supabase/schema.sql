-- ============================================================
-- MyTVTime - Schema SQL Completo (Instalação do Zero)
-- Cole e execute este script inteiro no SQL Editor do Supabase
-- ============================================================

-- 1. Tabela de Séries acompanhadas pelo usuário
create table if not exists public.user_shows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tmdb_id integer not null,
  title text not null,
  poster_path text,
  backdrop_path text,
  status text not null default 'watching' check (status in ('watching', 'completed', 'plan_to_watch', 'stopped')),
  total_episodes integer not null default 0,
  number_of_seasons integer not null default 1,
  first_air_date date,
  next_episode_date date,
  rating smallint check (rating is null or (rating >= 1 and rating <= 5)),
  reaction text,
  is_favorite boolean not null default false,
  rewatch_count integer not null default 0,
  genres text[] not null default '{}',
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, tmdb_id)
);

-- 2. Tabela de Episódios assistidos
create table if not exists public.watched_episodes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tmdb_show_id integer not null,
  season_number integer not null,
  episode_number integer not null,
  runtime_minutes integer not null default 45,
  rating smallint check (rating is null or (rating >= 1 and rating <= 5)),
  reaction text,
  watched_at timestamptz not null default now(),
  unique (user_id, tmdb_show_id, season_number, episode_number)
);

-- 3. Tabela de Filmes (Watchlist e Assistidos)
create table if not exists public.user_movies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tmdb_id integer not null,
  title text not null,
  poster_path text,
  backdrop_path text,
  release_date date,
  status text not null default 'watchlist' check (status in ('watchlist', 'watched')),
  runtime_minutes integer not null default 110,
  rating smallint check (rating is null or (rating >= 1 and rating <= 5)),
  reaction text,
  is_favorite boolean not null default false,
  rewatch_count integer not null default 0,
  genres text[] not null default '{}',
  watched_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, tmdb_id)
);

-- 4. Listas Personalizadas
create table if not exists public.custom_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.custom_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.custom_lists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  media_type text not null check (media_type in ('tv', 'movie')),
  tmdb_id integer not null,
  title text not null,
  poster_path text,
  added_at timestamptz not null default now(),
  unique (list_id, media_type, tmdb_id)
);

-- 5. Assinaturas Web Push (Notificações em segundo plano)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- Índices para performance
create index if not exists idx_user_shows_user on public.user_shows(user_id, updated_at desc);
create index if not exists idx_watched_episodes_user_show on public.watched_episodes(user_id, tmdb_show_id);
create index if not exists idx_user_movies_user on public.user_movies(user_id, updated_at desc);
create index if not exists idx_custom_lists_user on public.custom_lists(user_id, updated_at desc);
create index if not exists idx_custom_list_items_list on public.custom_list_items(list_id, added_at desc);
create index if not exists idx_push_subscriptions_user on public.push_subscriptions(user_id);

-- Habilitar Row Level Security (RLS)
alter table public.user_shows enable row level security;
alter table public.watched_episodes enable row level security;
alter table public.user_movies enable row level security;
alter table public.custom_lists enable row level security;
alter table public.custom_list_items enable row level security;
alter table public.push_subscriptions enable row level security;

-- Políticas de segurança: cada usuário só acessa os próprios dados
drop policy if exists "Users manage own shows" on public.user_shows;
create policy "Users manage own shows"
  on public.user_shows for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own watched episodes" on public.watched_episodes;
create policy "Users manage own watched episodes"
  on public.watched_episodes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own movies" on public.user_movies;
create policy "Users manage own movies"
  on public.user_movies for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own custom lists" on public.custom_lists;
create policy "Users manage own custom lists"
  on public.custom_lists for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own custom list items" on public.custom_list_items;
create policy "Users manage own custom list items"
  on public.custom_list_items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;
create policy "Users manage own push subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6. Fase 4: Perfis Públicos, Amigos (Mútuos) e Comentários
-- (Ver supabase/migration_v4_security_social.sql para versão incremental completa)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(trim(display_name)) between 1 and 50),
  bio text check (bio is null or char_length(bio) <= 200),
  avatar_color text not null default '#F5C518',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create unique index if not exists idx_friendships_pair_unique
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_type text not null check (media_type in ('tv', 'movie', 'episode')),
  tmdb_id integer not null,
  season_number integer,
  episode_number integer,
  content text not null check (char_length(trim(content)) between 1 and 1000),
  is_spoiler boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.comment_likes (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (comment_id, user_id)
);

-- 7. Fase 5: Moderação (Bloqueio de Usuários e Denúncias)
create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists idx_user_blocks_blocker on public.user_blocks(blocker_id);
create index if not exists idx_user_blocks_blocked on public.user_blocks(blocked_id);

alter table public.user_blocks enable row level security;

drop policy if exists "Users view own blocks" on public.user_blocks;
create policy "Users view own blocks"
  on public.user_blocks for select
  to authenticated
  using ((select auth.uid()) = blocker_id);

drop policy if exists "Users insert own blocks" on public.user_blocks;
create policy "Users insert own blocks"
  on public.user_blocks for insert
  to authenticated
  with check ((select auth.uid()) = blocker_id);

drop policy if exists "Users delete own blocks" on public.user_blocks;
create policy "Users delete own blocks"
  on public.user_blocks for delete
  to authenticated
  using ((select auth.uid()) = blocker_id);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('comment', 'user')),
  target_comment_id uuid references public.comments(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  reason text not null check (reason in ('spam', 'harassment', 'hate_speech', 'spoiler_abuse', 'other')),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_content_reports_reporter on public.content_reports(reporter_id);
create index if not exists idx_content_reports_comment on public.content_reports(target_comment_id);
create index if not exists idx_content_reports_user on public.content_reports(target_user_id);

alter table public.content_reports enable row level security;

drop policy if exists "Users view own reports" on public.content_reports;
create policy "Users view own reports"
  on public.content_reports for select
  to authenticated
  using ((select auth.uid()) = reporter_id);

drop policy if exists "Users insert own reports" on public.content_reports;
create policy "Users insert own reports"
  on public.content_reports for insert
  to authenticated
  with check ((select auth.uid()) = reporter_id and status = 'open');

-- 8. Fase 6: Notas Privadas isoladas + Bloqueio em Amizades + Validação Hex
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

-- 9. Fase 7: Assinaturas (free / pro) — somente leitura pelo cliente
create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro')),
  status text not null default 'active' check (status in ('active', 'canceled', 'past_due', 'trialing')),
  provider text check (provider is null or provider in ('stripe', 'mercadopago', 'google_play', 'manual')),
  provider_customer_id text,
  provider_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_subscriptions enable row level security;

drop policy if exists "Users read own subscription" on public.user_subscriptions;
create policy "Users read own subscription"
  on public.user_subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);
