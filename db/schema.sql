create table if not exists public.polls (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  code text not null unique
    default substring(md5(random()::text || clock_timestamp()::text), 1, 6)
    check (code ~ '^[a-f0-9]{6}$'),
  question text not null
    check (char_length(btrim(question)) between 1 and 120),
  is_open boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists polls_owner_created_at_idx
  on public.polls (owner_id, created_at desc);

create table if not exists public.options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 60),
  position integer not null check (position >= 0),
  unique (poll_id, position),
  unique (id, poll_id)
);

create index if not exists options_poll_id_idx
  on public.options (poll_id);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  option_id uuid not null,
  voter_id uuid not null,
  created_at timestamptz not null default now(),
  unique (poll_id, voter_id),
  foreign key (option_id, poll_id)
    references public.options (id, poll_id) on delete cascade
);

create index if not exists votes_option_id_idx
  on public.votes (option_id);

alter table public.polls enable row level security;
alter table public.options enable row level security;
alter table public.votes enable row level security;

drop policy if exists "Polls are readable by everyone" on public.polls;
create policy "Polls are readable by everyone"
  on public.polls for select
  to anon, authenticated
  using (true);

drop policy if exists "Hosts create their own polls" on public.polls;
create policy "Hosts create their own polls"
  on public.polls for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "Hosts update their own polls" on public.polls;
create policy "Hosts update their own polls"
  on public.polls for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "Hosts delete their own polls" on public.polls;
create policy "Hosts delete their own polls"
  on public.polls for delete
  to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "Options are readable by everyone" on public.options;
create policy "Options are readable by everyone"
  on public.options for select
  to anon, authenticated
  using (true);

drop policy if exists "Hosts add options to their own polls" on public.options;
create policy "Hosts add options to their own polls"
  on public.options for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.polls
      where polls.id = options.poll_id
        and polls.owner_id = (select auth.uid())
    )
  );

drop policy if exists "Votes are readable by everyone" on public.votes;
create policy "Votes are readable by everyone"
  on public.votes for select
  to anon, authenticated
  using (true);

drop policy if exists "Anyone can vote while a poll is open" on public.votes;
create policy "Anyone can vote while a poll is open"
  on public.votes for insert
  to anon, authenticated
  with check (
    exists (
      select 1
      from public.polls
      join public.options on options.poll_id = polls.id
      where polls.id = votes.poll_id
        and options.id = votes.option_id
        and polls.is_open
    )
  );

grant select, insert, update, delete on public.polls to authenticated;
grant select on public.polls to anon;
grant select, insert on public.options to authenticated;
grant select on public.options to anon;
grant select, insert on public.votes to anon, authenticated;

create or replace view public.poll_results
with (security_invoker = true)
as
select
  options.poll_id,
  options.id as option_id,
  options.label,
  options.position,
  count(votes.id)::bigint as votes
from public.options
left join public.votes
  on votes.option_id = options.id
 and votes.poll_id = options.poll_id
group by options.poll_id, options.id, options.label, options.position;

grant select on public.poll_results to anon, authenticated;
