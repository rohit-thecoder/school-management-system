-- GoTrue inserts a user and only sets invited_at after sending the invite,
-- within the same transaction. Inspect the final row, not the INSERT image.
drop trigger school_invites_only on auth.users;
create or replace function office.invited_only() returns trigger
language plpgsql set search_path='' as $$
begin
 if exists(select 1 from auth.users where id=new.id and invited_at is null)
 then raise exception 'An invitation is required'; end if;
 return null;
end $$;
create constraint trigger school_invites_only after insert on auth.users
 deferrable initially deferred for each row execute function office.invited_only();
