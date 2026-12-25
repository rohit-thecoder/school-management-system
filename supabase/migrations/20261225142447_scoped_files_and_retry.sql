-- The storage signing endpoint accepts caller-selected lifetimes. Only the
-- authenticated Edge function may mint links, with a fixed 60-second limit.
drop policy scoped_download on storage.objects;
create table office.post_requests (
 school_id uuid not null, token uuid not null, actor uuid not null,
 action text not null, body jsonb not null, expense_id uuid not null,
 primary key(school_id, token),
 foreign key(school_id,actor) references public.staff_memberships(school_id,user_id),
 foreign key(school_id,expense_id) references public.expenses(school_id,id)
);
alter table office.post_requests enable row level security;
revoke all on office.post_requests from public, anon, authenticated;
create index on office.post_requests(school_id,actor);
create index on office.post_requests(school_id,expense_id);
create or replace function office.run(s uuid,op text,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); answer jsonb; own_email text;
 attachment documents; bucket_name text; prior office.post_requests; request_id uuid;
begin
 perform office.check_input(office.live());
 if op='me' then
  select lower(email) into own_email from auth.users where id=u;
  insert into staff_memberships(school_id,user_id,active,name)
  select school_id,u,true,own_email from invites where email=own_email and expires>now() and office.cap(school_id,'invite',issuer)
  on conflict do nothing;
  with accepted as (delete from invites where email=own_email and exists(select from staff_memberships m
    where m.school_id=invites.school_id and m.user_id=u and m.active) returning school_id)
   insert into audit_logs(school_id,actor,action,target) select school_id,u,'accepted',u from accepted;
  return jsonb_build_object('schools',coalesce((select jsonb_agg(sc) from schools sc join staff_memberships m on sc.id=m.school_id where m.active and m.user_id=u),'[]'));
 end if;
 if op<>'snapshot' then perform pg_advisory_xact_lock(hashtextextended(s::text,0)); end if;
 if not exists(select from staff_memberships where school_id=s and user_id=u and active) then
  if exists(select from staff_memberships where school_id=s and user_id=u) then
   insert into audit_logs(school_id,actor,action) values(s,u,'denied');
  end if;
  return jsonb_build_object('error','No active school access');
 end if;
 if op='snapshot' then return office.snapshot(s); end if;
 begin
  if op in ('operation','payroll') then
   request_id:=(p->>'token')::uuid;
   perform office.check_input(request_id is not null and office.team(s,(p->>'department_id')::uuid),'Check department access and transaction reference');
   select * into prior from office.post_requests where school_id=s and token=request_id;
   if found then
    perform office.check_input(prior.actor=u and prior.action=op and prior.body=p,'Transaction reference already used');
    return jsonb_build_object('id',prior.expense_id,'replay',true);
   end if;
  end if;
  case
  when op in ('documentLink','cancelUpload') then
   select * into attachment from documents where id=(p->>'id')::uuid and school_id=s for update;
   perform office.check_input(found);
   bucket_name:=case when attachment.expense_id is null then 'student-documents' else 'finance-invoices' end;
   if op='documentLink' then
    perform office.check_input(office.file_allowed(bucket_name,attachment.path,false));
   else
    perform office.check_input(not attachment.ready and attachment.owner_id=u);
    delete from documents where id=attachment.id;
   end if;
   answer:=jsonb_build_object('id',attachment.id,'bucket',bucket_name,'path',attachment.path);
  when op in ('preview','register','edit','archive','restore','promote') then answer:=office.admit(s,op,p);
  when op in ('exam','subject','marks') then answer:=office.assess(s,op,p);
  when op in ('structure','charge','payment','reverse','employee','operation','payroll','approve','return','resubmit','disburse','reverseExpense') then answer:=office.finance(s,op,p);
  when op in ('stage','finish','discard') then answer:=office.file_action(s,op,p);
  when op='export' then
   perform office.check_input(office.cap(s,'export')); answer:=office.snapshot(s);
  else answer:=office.manage(s,op,p);
  end case;
  if request_id is not null then
   insert into office.post_requests(school_id,token,actor,action,body,expense_id)
    values(s,request_id,u,op,p,(answer->>'id')::uuid);
  end if;
 exception
  when raise_exception then answer:=jsonb_build_object('error',sqlerrm);
  when unique_violation then answer:=jsonb_build_object('error','Duplicate record');
  when integrity_constraint_violation or data_exception then answer:=jsonb_build_object('error','Check required fields, dates, amounts and references');
 end;
 if op<>'preview' or answer?'error' then
  insert into audit_logs(school_id,actor,action,target)
  values(s,u,case when answer?'error' then 'denied' else op end,case when not answer?'error' then answer->>'id' end);
 end if;
 return answer;
end $$;
