-- ============================================================
-- Watchly - Migração Fase 5:
-- Moderação de Conteúdo (Bloqueio de Usuários e Denúncias)
-- (Aplicada diretamente no Supabase via MCP)
-- ============================================================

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
