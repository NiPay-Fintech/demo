-- NiPay demo: one table that remembers each demo shop.
-- DEMO DATA ONLY: made-up names and balances. No ID numbers, no phone
-- numbers, no real merchant data (Law 058/2021; servers are outside Rwanda).

create table if not exists public.demo_shops (
  id          text primary key check (char_length(id) between 4 and 12),
  label       text not null check (char_length(label) <= 60),
  state       jsonb not null,
  updated_at  timestamptz not null default now()
);

alter table public.demo_shops enable row level security;

-- Anyone with the demo link can open and update a demo shop (no logins in the
-- demo). Fine for fake data; never reuse this policy for real money.
create policy "demo read"   on public.demo_shops for select to anon using (true);
create policy "demo insert" on public.demo_shops for insert to anon with check (true);
create policy "demo update" on public.demo_shops for update to anon using (true) with check (true);

-- Keep the table small: size guard on the saved state.
alter table public.demo_shops
  add constraint demo_state_size check (pg_column_size(state) < 200000);
