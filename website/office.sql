-- Run only on a new Supabase project. Import the encrypted snapshot via the dashboard.
create table if not exists public.midnight_office(id integer primary key check(id=1), revision integer not null, box text not null);
alter table public.midnight_office enable row level security;
revoke all on public.midnight_office from public,anon,authenticated;
grant select,update,insert on public.midnight_office to service_role;
create table if not exists public.midnight_limits(k text primary key,win bigint,n int);
alter table public.midnight_limits enable row level security;
revoke all on public.midnight_limits from public,anon,authenticated;
grant all on public.midnight_limits to service_role;
create or replace function public.midnight_hit(ipkey text) returns int language sql set search_path='' as $$
insert into public.midnight_limits as m values(ipkey,floor(extract(epoch from now())/300)::bigint,1)
on conflict(k) do update set n=case when m.win=excluded.win then m.n+1 else 1 end,win=excluded.win returning n
$$;
revoke execute on function public.midnight_hit(text) from public,anon,authenticated;
grant execute on function public.midnight_hit(text) to service_role;
