-- Only the trusted project operator may change this installation setting.
create table office.login_policy (
  singleton boolean primary key default true check (singleton),
  require_mfa boolean not null default false
);
alter table office.login_policy enable row level security;
revoke all on office.login_policy from public,anon,authenticated;
insert into office.login_policy default values;

create function office.needs_factor() returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal','aal1') <> 'aal2'
    and (coalesce((select require_mfa from office.login_policy where singleton),true)
       or exists(select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified'))
$$;
revoke all on function office.needs_factor() from public,anon,authenticated;

-- Keep the confirmed email, ban and active session checks on every path.
create or replace function office.live() returns boolean
language sql stable security definer set search_path='' as $$
 select not office.needs_factor() and exists(
   select 1 from auth.sessions s join auth.users u on u.id=s.user_id
   where s.id=(auth.jwt()->>'session_id')::uuid and u.id=auth.uid()
     and u.email_confirmed_at is not null and (s.not_after is null or s.not_after>now())
     and (u.banned_until is null or u.banned_until<=now()))
$$;

-- AAL1 can learn that a challenge is required, but cannot see any school data.
alter function office.run(uuid,text,jsonb) rename to run_after_assurance;
revoke all on function office.run_after_assurance(uuid,text,jsonb) from public,anon,authenticated;
create function office.run(s uuid,op text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if office.needs_factor() then
   return jsonb_build_object('error','MFA_REQUIRED');
 end if;
 return office.run_after_assurance(s,op,p);
end $$;
revoke all on function office.run(uuid,text,jsonb) from public,anon;
grant execute on function office.run(uuid,text,jsonb) to authenticated;
create or replace function public.office_request(s uuid,op text,p jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$ select office.run(s,op,p) $$;

-- Authorization decisions use role grants AND an active target. A delegated grant
-- cannot provision the protected VP role, even if its permissions were edited.
alter function office.manage(uuid,text,jsonb) rename to manage_checked_target;
revoke all on function office.manage_checked_target(uuid,text,jsonb) from public,anon,authenticated;
create function office.manage(s uuid,op text,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare target uuid:=(p->>'member')::uuid;
begin
 if op in ('grant','assign','join') then
   perform office.check_input(exists(
     select 1 from public.staff_memberships where school_id=s and user_id=target
       and active and not principal and user_id<>auth.uid()));
 end if;
 if op in ('grant','revoke') and not office.cap(s,'principal') then
   perform office.check_input(not exists(select 1 from public.roles where school_id=s
     and id=(p->>'role_id')::uuid and name='Vice Principal'));
 end if;
 return office.manage_checked_target(s,op,p);
end $$;
revoke all on function office.manage(uuid,text,jsonb) from public,anon,authenticated;
