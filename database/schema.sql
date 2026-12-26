create extension if not exists pgcrypto;

create table if not exists public.bills (
 id uuid primary key default gen_random_uuid(),
 congress integer not null,
 bill_type text not null,
 bill_number integer not null,
 title text,
 origin_chamber text,
 introduced_date date,
 latest_action_date date,
 latest_action text,
 status text default 'unclassified',
 sponsor_name text,
 sponsor_party text,
 sponsor_state text,
 sponsors jsonb default '[]',
 cosponsors jsonb default '[]',
 policy_areas jsonb default '{}',
 official_url text,
 raw_data jsonb default '{}',
 last_synced_at timestamptz default now(),
 unique(congress,bill_type,bill_number)
);

create table if not exists public.bill_actions (
 id uuid primary key default gen_random_uuid(),
 bill_id uuid references public.bills(id) on delete cascade,
 action_date date,
 action_text text,
 raw_data jsonb default '{}',
 unique(bill_id,action_date,action_text)
);

create table if not exists public.bill_analyses (
 id uuid primary key default gen_random_uuid(),
 bill_id uuid references public.bills(id) on delete cascade,
 analysis_type text default 'comprehensive',
 model text,
 analysis jsonb,
 created_at timestamptz default now(),
 unique(bill_id,analysis_type)
);

create table if not exists public.members (
 bioguide_id text primary key,
 name text,
 party text,
 state text,
 chamber text,
 district integer,
 raw_data jsonb default '{}'
);

create table if not exists public.congressional_votes (
 id uuid primary key default gen_random_uuid(),
 congress integer,
 chamber text,
 session integer,
 roll_call_number integer,
 vote_date date,
 question text,
 result text,
 bill_id uuid references public.bills(id),
 votes jsonb default '[]',
 raw_data jsonb default '{}',
 unique(congress,chamber,session,roll_call_number)
);

create table if not exists public.sync_logs (
 id uuid primary key default gen_random_uuid(),
 congress integer,
 status text,
 records_processed integer default 0,
 error_message text,
 started_at timestamptz default now(),
 completed_at timestamptz
);

create index if not exists bills_congress_idx on public.bills(congress);
create index if not exists bills_status_idx on public.bills(status);
create index if not exists bills_date_idx on public.bills(latest_action_date desc);
create index if not exists bills_title_idx on public.bills using gin(to_tsvector('english',coalesce(title,'')));
create index if not exists bills_sponsor_idx on public.bills(sponsor_name);
create index if not exists actions_bill_idx on public.bill_actions(bill_id);
create index if not exists analyses_bill_idx on public.bill_analyses(bill_id);

alter table public.bills enable row level security;
alter table public.bill_actions enable row level security;
alter table public.bill_analyses enable row level security;
alter table public.members enable row level security;
alter table public.congressional_votes enable row level security;
alter table public.sync_logs enable row level security;

drop policy if exists "Public read bills" on public.bills;
create policy "Public read bills" on public.bills for select to anon, authenticated using (true);

drop policy if exists "Public read actions" on public.bill_actions;
create policy "Public read actions" on public.bill_actions for select to anon, authenticated using (true);

drop policy if exists "Public read analyses" on public.bill_analyses;
create policy "Public read analyses" on public.bill_analyses for select to anon, authenticated using (true);

drop policy if exists "Public read members" on public.members;
create policy "Public read members" on public.members for select to anon, authenticated using (true);

drop policy if exists "Public read votes" on public.congressional_votes;
create policy "Public read votes" on public.congressional_votes for select to anon, authenticated using (true);
