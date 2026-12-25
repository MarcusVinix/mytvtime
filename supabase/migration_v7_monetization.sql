-- ============================================================
-- Watchly - Migração Fase 7:
-- Estrutura de Planos / Assinaturas (free / pro)
-- (Aplicada diretamente no Supabase via MCP)
-- ============================================================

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

-- Somente SELECT para o próprio usuário; alterações apenas via webhook server-side (service_role)
drop policy if exists "Users read own subscription" on public.user_subscriptions;
create policy "Users read own subscription"
  on public.user_subscriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);
