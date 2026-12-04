-- SSC 2006 Reunion — database schema (idempotent; safe to run repeatedly)
create extension if not exists pgcrypto;

-- Single-row event settings, editable from /admin
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  event_at timestamptz not null default '2026-12-18 10:00:00+06',
  date_text text not null default '১৮ ডিসেম্বর ২০২৬, শুক্রবার',
  time_text text not null default '[সময়]',
  venue_short text not null default '[ভেন্যুর নাম]',
  venue_full text not null default '[ভেন্যুর নাম, এলাকা]',
  batch_total int,
  fund_goal int not null default 200000,
  fund_offline int not null default 0,
  organizers text not null default '[আয়োজকদের নাম]',
  contact_phone text not null default '[ফোন নাম্বার]',
  bkash text not null default '',
  nagad text not null default '',
  rocket text not null default '',
  updated_at timestamptz not null default now()
);
insert into settings (id) values (1) on conflict (id) do nothing;

-- Batch members: RSVP + directory in one table
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  nick text check (char_length(nick) <= 40),
  grp text not null check (grp in ('science', 'commerce', 'arts')),
  roll text check (char_length(roll) <= 20),
  phone text not null check (char_length(phone) between 5 and 25),
  city text check (char_length(city) <= 60),
  work text check (char_length(work) <= 60),
  coming boolean not null default true,
  show_phone boolean not null default true,
  hidden boolean not null default false,
  edit_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists members_phone_key on members (phone);

-- Chanda submissions; organizers verify them in /admin
create table if not exists contributions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  roll text check (char_length(roll) <= 20),
  wallet text not null check (wallet in ('bkash', 'nagad', 'rocket', 'cash', 'other')),
  amount int not null check (amount > 0 and amount <= 1000000),
  trx_id text check (char_length(trx_id) <= 60),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

-- Old photos; organizers approve them in /admin
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  caption text check (char_length(caption) <= 80),
  uploader text check (char_length(uploader) <= 80),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Lock everything down: only the server (service role key) touches these tables.
alter table settings enable row level security;
alter table members enable row level security;
alter table contributions enable row level security;
alter table photos enable row level security;

-- Public storage bucket for photos (reads public; uploads only via server-signed URLs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif'])
on conflict (id) do nothing;

-- v2: multiple bKash collectors; record which collector received each চাঁদা
alter table settings add column if not exists bkash_collectors jsonb not null default '[]'::jsonb;
alter table contributions add column if not exists collector text check (char_length(collector) <= 80);

-- v3: fixed fees — record guests and children per payment (for food / T-shirt headcount)
alter table contributions add column if not exists guests int not null default 0 check (guests between 0 and 20);
alter table contributions add column if not exists kids_over5 int not null default 0 check (kids_over5 between 0 and 20);
alter table contributions add column if not exists kids_under5 int not null default 0 check (kids_under5 between 0 and 20);

-- v4: only name is required for the হাজিরা খাতা; phone and বিভাগ can be added later
-- (the unique index on phone still applies, but Postgres allows many NULLs)
alter table members alter column phone drop not null;
alter table members alter column grp drop not null;

-- v5: no photo approval step — uploads appear in the album immediately; organizers can delete from /admin
alter table photos alter column approved set default true;
update photos set approved = true where approved = false;
