# Supabase setup — run this SQL in the dashboard

Run in **Supabase Dashboard → SQL Editor**. The app code does not run migrations; the schema lives
in the dashboard. This creates `profiles` (auto-populated on signup) and `saved_matches` (per-user,
RLS-protected). Idempotent — safe to re-run.

Also, under **Authentication → Providers → Email**, keep **Email** enabled. For v1 you may turn
**"Confirm email"** off for a frictionless signup, or leave it on (the app handles both — it shows a
"check your email" message when a session isn't returned immediately).

```sql
-- ============ profiles ============
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ saved_matches ============
create table if not exists public.saved_matches (
  id          bigint generated always as identity primary key,
  user_id     uuid   not null references auth.users(id) on delete cascade,
  location_id bigint not null,   -- matches atl_locations4.id
  created_at  timestamptz not null default now(),
  unique (user_id, location_id)
);

-- Optional: enforce referential integrity to your locations table.
-- Only add this if atl_locations4.id is an integer/bigint primary key:
-- alter table public.saved_matches
--   add constraint saved_matches_location_fk
--   foreign key (location_id) references public.atl_locations4(id) on delete cascade;

alter table public.saved_matches enable row level security;

drop policy if exists "saved_select_own" on public.saved_matches;
create policy "saved_select_own"
  on public.saved_matches for select
  using (auth.uid() = user_id);

drop policy if exists "saved_insert_own" on public.saved_matches;
create policy "saved_insert_own"
  on public.saved_matches for insert
  with check (auth.uid() = user_id);

drop policy if exists "saved_delete_own" on public.saved_matches;
create policy "saved_delete_own"
  on public.saved_matches for delete
  using (auth.uid() = user_id);
```

## Out of scope for v1 (see PARKING-LOT.md)
OAuth providers, magic links, and password reset are intentionally not built. Add them later.
