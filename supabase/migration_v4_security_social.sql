-- ============================================================
-- MyTVTime - Migração Fase 4:
-- Segurança RLS + Perfis Públicos, Amigos (mútuos) e Comentários
-- (Já aplicada diretamente no Supabase via MCP)
-- ============================================================

do $$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    execute 'revoke all on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

create index if not exists idx_custom_list_items_user on public.custom_list_items(user_id);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(trim(display_name)) between 1 and 50),
  bio text check (bio is null or char_length(bio) <= 200),
  avatar_color text not null default '#F5C518',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_username on public.profiles(username);

alter table public.profiles enable row level security;

drop policy if exists "Profiles readable by authenticated" on public.profiles;
create policy "Profiles readable by authenticated"
  on public.profiles for select to authenticated using (true);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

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
create index if not exists idx_friendships_requester on public.friendships(requester_id);
create index if not exists idx_friendships_addressee on public.friendships(addressee_id);

alter table public.friendships enable row level security;

drop policy if exists "Users view own friendships" on public.friendships;
create policy "Users view own friendships"
  on public.friendships for select to authenticated
  using ((select auth.uid()) = requester_id or (select auth.uid()) = addressee_id);

drop policy if exists "Users send friend requests" on public.friendships;
create policy "Users send friend requests"
  on public.friendships for insert to authenticated
  with check ((select auth.uid()) = requester_id and status = 'pending');

drop policy if exists "Addressee accepts friend requests" on public.friendships;
create policy "Addressee accepts friend requests"
  on public.friendships for update to authenticated
  using ((select auth.uid()) = addressee_id and status = 'pending')
  with check ((select auth.uid()) = addressee_id and status = 'accepted');

drop policy if exists "Participants delete friendships" on public.friendships;
create policy "Participants delete friendships"
  on public.friendships for delete to authenticated
  using ((select auth.uid()) = requester_id or (select auth.uid()) = addressee_id);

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

create index if not exists idx_comments_media
  on public.comments(media_type, tmdb_id, season_number, episode_number, created_at desc);
create index if not exists idx_comments_user on public.comments(user_id, created_at desc);

alter table public.comments enable row level security;

drop policy if exists "Authenticated read comments" on public.comments;
create policy "Authenticated read comments"
  on public.comments for select to authenticated using (true);

drop policy if exists "Users insert own comments" on public.comments;
create policy "Users insert own comments"
  on public.comments for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own comments" on public.comments;
create policy "Users update own comments"
  on public.comments for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own comments" on public.comments;
create policy "Users delete own comments"
  on public.comments for delete to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.comment_likes (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (comment_id, user_id)
);

create index if not exists idx_comment_likes_comment on public.comment_likes(comment_id);
create index if not exists idx_comment_likes_user on public.comment_likes(user_id);

alter table public.comment_likes enable row level security;

drop policy if exists "Authenticated read comment likes" on public.comment_likes;
create policy "Authenticated read comment likes"
  on public.comment_likes for select to authenticated using (true);

drop policy if exists "Users insert own comment likes" on public.comment_likes;
create policy "Users insert own comment likes"
  on public.comment_likes for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own comment likes" on public.comment_likes;
create policy "Users delete own comment likes"
  on public.comment_likes for delete to authenticated
  using ((select auth.uid()) = user_id);
