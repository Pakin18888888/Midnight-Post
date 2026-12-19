create table public.letters (
 id uuid primary key default gen_random_uuid(),
 token_hash text unique not null check(length(token_hash)=64),
 aliases text[] not null check(cardinality(aliases)=3),
 payload jsonb not null,
 active boolean not null default false
);
alter table public.letters enable row level security;
revoke all on public.letters from anon,authenticated;
grant select on public.letters to service_role;
-- Create a private media bucket
insert into storage.buckets(id,name,public) values('letters','letters',false) on conflict do nothing;
