-- ============================================================
-- RSTL Africa Intelligence — database schema
-- Run once in Supabase → SQL Editor. Then run seed.sql.
-- ============================================================
create extension if not exists pgcrypto;

-- ---------- admins (only Robert for now) ----------
create table if not exists public.admin_emails (
  email text primary key
);
insert into public.admin_emails(email) values ('CHANGE_ME@rstl-africa.com')
on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_emails a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email',''))
  );
$$;

-- ---------- profiles / leads ----------
create type public.account_status as enum ('pending','approved','rejected');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  company text,
  job_title text,
  country text,
  phone text,
  whatsapp text,
  metals text[],            -- e.g. {copper,cobalt,sulphur}
  monthly_volume text,      -- free text e.g. "500-2000 MT"
  heard_from text,
  message text,
  status public.account_status not null default 'pending',
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by text
);
create index if not exists profiles_status_idx on public.profiles(status, created_at desc);

-- auto-create profile from signup metadata
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id,email,full_name,company,job_title,country,phone,whatsapp,metals,monthly_volume,heard_from,message)
  values (
    new.id, new.email,
    m->>'full_name', m->>'company', m->>'job_title', m->>'country',
    m->>'phone', m->>'whatsapp',
    case when m ? 'metals' then array(select jsonb_array_elements_text(m->'metals')) else null end,
    m->>'monthly_volume', m->>'heard_from', m->>'message'
  ) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- producers (dashboard data) ----------
create table if not exists public.producers (
  id bigint generated always as identity primary key,
  name text not null,
  owner text,
  country text not null,
  node text not null,
  lat double precision not null,
  lng double precision not null,
  product text not null,       -- Cathode | Blister/anode | Cathode + Blister | Ore/concentrate
  process text,
  kt_low numeric,
  kt_high numeric,
  lme text,
  tier text not null,          -- Major | Mid | Small | Blister | Project | NotCathode
  access text not null,        -- Locked | Partial | Open | None
  confidence int check (confidence between 1 and 3),
  note text,
  updated_at timestamptz not null default now()
);

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.producers enable row level security;
alter table public.admin_emails enable row level security;

-- profiles: user sees own row; admin sees/edits all
create policy "own profile read" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "own profile update limited" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and status = (select status from public.profiles p where p.id = auth.uid()));
create policy "admin update profiles" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

-- producers: ONLY approved users or admin can read. Writes: admin only.
create policy "approved read producers" on public.producers for select using (
  public.is_admin() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved')
);
create policy "admin write producers" on public.producers for all using (public.is_admin()) with check (public.is_admin());

-- admin_emails: readable only by admin (is_admin() itself is security definer)
create policy "admin read admins" on public.admin_emails for select using (public.is_admin());

-- helper view for the admin panel
create or replace view public.lead_counts as
  select status, count(*) from public.profiles group by status;
