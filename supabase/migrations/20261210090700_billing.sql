-- CyberX foundation: plans, subscriptions and payment records.
-- Entitlements are always resolved server side; clients never write these tables.

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  description text,
  price_cents int not null default 0,
  currency char(3) not null default 'USD',
  billing_interval public.billing_interval not null default 'month',
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint plans_price_non_negative check (price_cents >= 0),
  constraint plans_key_format check (key ~ '^[a-z0-9_-]{2,40}$')
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete restrict,
  status public.subscription_status not null default 'incomplete',
  provider public.payment_provider not null default 'stripe',
  provider_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_user_idx on public.subscriptions (user_id);
create index subscriptions_active_idx on public.subscriptions (user_id) where status in ('active', 'trialing');

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  subscription_id uuid references public.subscriptions (id) on delete set null,
  provider public.payment_provider not null default 'stripe',
  provider_transaction_id text not null unique,
  amount_cents int not null,
  currency char(3) not null default 'USD',
  status public.payment_status not null default 'pending',
  receipt_url text,
  created_at timestamptz not null default now(),
  constraint payment_transactions_amount_non_negative check (amount_cents >= 0)
);

create index payment_transactions_user_idx on public.payment_transactions (user_id, created_at desc);

create table public.payment_webhooks (
  id uuid primary key default gen_random_uuid(),
  provider public.payment_provider not null default 'stripe',
  event_id text not null unique,
  event_type text not null,
  payload jsonb not null,
  status text not null default 'received',
  processed_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  constraint payment_webhooks_status check (status in ('received', 'processed', 'failed', 'ignored'))
);

create or replace function public.has_active_subscription(p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = p_user
      and s.status in ('active', 'trialing')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;

create trigger plans_set_updated_at before update on public.plans
  for each row execute function public.set_updated_at();
create trigger subscriptions_set_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();
