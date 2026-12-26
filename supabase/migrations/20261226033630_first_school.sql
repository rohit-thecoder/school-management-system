-- First school only. The SQL Editor owner issues a short-lived capability.
create table office.initial_setup (
 singleton boolean primary key default true check (singleton),
 code_hash bytea,
 valid_until timestamptz not null,
 principal_email text,
 school_name text
);
alter table office.initial_setup enable row level security;
revoke all on office.initial_setup from public, anon, authenticated;

create function office.issue_setup_code() returns text
language plpgsql set search_path='' as $$
declare code text:=gen_random_uuid()::text;
begin
 perform pg_advisory_xact_lock(hashtext('office.initial_setup'));
 perform office.check_input(not exists(select from public.schools),'School already configured');
 insert into office.initial_setup(code_hash,valid_until)
 values(sha256(convert_to(code,'UTF8')),now()+interval '15 minutes')
 on conflict(singleton) do update set code_hash=excluded.code_hash, valid_until=excluded.valid_until,
 principal_email=null,school_name=null;
 return code;
end $$;
revoke all on function office.issue_setup_code() from public,anon,authenticated;

-- Only the Edge Function service client can redeem a code.
create function public.reserve_first_school(setup_code text, school_label text, principal_address text)
returns text language plpgsql security definer set search_path='' as $$
declare addr text:=lower(trim(principal_address)); existing boolean;
begin
 perform pg_advisory_xact_lock(hashtext('office.initial_setup'));
 perform office.check_input(not exists(select from public.schools)
   and length(trim(school_label)) between 1 and 180
   and length(addr)<=254 and addr ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   and length(setup_code)=36,'Invalid setup request');
 update office.initial_setup set code_hash=null, principal_email=addr, school_name=trim(school_label),
   valid_until=now()+interval '7 days'
 where singleton and valid_until>now() and code_hash=sha256(convert_to(setup_code,'UTF8'));
 perform office.check_input(found,'Invalid or expired setup code');
 select exists(select from auth.users where lower(email)=addr and invited_at is not null and email_confirmed_at is not null) into existing;
 return case when existing then 'sign_in' else 'invite' end;
end $$;
revoke all on function public.reserve_first_school(text,text,text) from public,anon,authenticated;
grant execute on function public.reserve_first_school(text,text,text) to service_role;

-- Activate only on the verified invitee's first school lookup.
alter function office.run(uuid,text,jsonb) rename to run_existing;
revoke all on function office.run_existing(uuid,text,jsonb) from public,anon,authenticated;
create function office.run(s uuid,op text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare pending office.initial_setup%rowtype;
begin
 if op='me' and office.live() and not exists(select from public.schools) then
   perform pg_advisory_xact_lock(hashtext('office.initial_setup'));
   select i.* into pending from office.initial_setup i join auth.users u
     on u.id=auth.uid() and lower(u.email)=i.principal_email
     where i.valid_until>now() and i.code_hash is null and u.invited_at is not null
       and u.email_confirmed_at is not null;
   if found and not exists(select from public.schools) then
     perform office.bootstrap(auth.uid(),pending.principal_email,pending.school_name);
     delete from office.initial_setup;
   end if;
 end if;
 return office.run_existing(s,op,p);
end $$;
revoke all on function office.run(uuid,text,jsonb) from public,anon;
grant execute on function office.run(uuid,text,jsonb) to authenticated;
-- Explicitly rebind the invoker to the new entry point.
create or replace function public.office_request(s uuid,op text,p jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$ select office.run(s,op,p) $$;
