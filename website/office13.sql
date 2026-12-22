begin;
create table public.mp_docs(k text primary key,v bigint not null default 1,body text not null);
create table public.mp_reads(k text primary key,n bigint not null,first_at timestamptz,last_at timestamptz);
create table public.mp_events(k text primary key,owner text not null,created timestamptz default now(),finished boolean default false);
create index mp_events_owner on public.mp_events(owner);
create table public.mp_replies(k text primary key,owner text not null,v bigint default 1,body text not null);
create table public.mp_hearts(k text primary key,owner text not null);
alter table public.mp_docs enable row level security;
alter table public.mp_reads enable row level security;
alter table public.mp_events enable row level security;
alter table public.mp_replies enable row level security;
alter table public.mp_hearts enable row level security;
revoke all on public.mp_docs,public.mp_reads,public.mp_events,public.mp_replies,public.mp_hearts from public,anon,authenticated;
grant select,insert,update on public.mp_docs,public.mp_reads,public.mp_events,public.mp_replies,public.mp_hearts to service_role;
create function public.mp_commit(batch jsonb) returns boolean language plpgsql set search_path='' as $$
declare item jsonb;
begin
for item in select value from jsonb_array_elements(batch) order by value->>'k' loop
if (item->>'v')::bigint=0 then
insert into public.mp_docs(k,body) values(item->>'k',item->>'body');
else
update public.mp_docs set body=item->>'body',v=v+1 where k=item->>'k' and v=(item->>'v')::bigint;
if not found then raise serialization_failure; end if;
end if;
end loop;return true;
exception when unique_violation or serialization_failure then return false;
end $$;
create function public.mp_open(doc text,version_id bigint,counter text,request_id text,initial_count bigint,capacity bigint) returns boolean language plpgsql set search_path='' as $$
begin
perform 1 from public.mp_docs where k=doc and v=version_id for share;
if not found then return false;end if;
insert into public.mp_events(k,owner) values(request_id,counter) on conflict do nothing;
if not found then return exists(select 1 from public.mp_events where k=request_id and owner=counter);end if;
if capacity>0 and initial_count>=capacity then raise check_violation;end if;
insert into public.mp_reads as r values(counter,initial_count+1,now(),now()) on conflict(k) do update set n=r.n+1,last_at=now() where capacity=0 or r.n<capacity;
if not found then raise check_violation;end if;
return true;
exception when check_violation then return false;
end $$;
revoke execute on function public.mp_commit(jsonb),public.mp_open(text,bigint,text,text,bigint,bigint) from public,anon,authenticated;
grant execute on function public.mp_commit(jsonb),public.mp_open(text,bigint,text,text,bigint,bigint) to service_role;
commit;
