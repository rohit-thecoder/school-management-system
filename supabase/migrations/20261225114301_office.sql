-- Only the invoker gateway is exposed. Private helpers use explicit identity and scope checks.
create schema office;
revoke all on schema office from public, anon, authenticated;
grant usage on schema office to authenticated;
alter default privileges in schema office revoke execute on functions from public;
alter table public.schools add column timezone text not null default 'Asia/Kolkata',
 add column threshold bigint check(threshold>=0), add column include_ties boolean not null default true,
 add column cross_grade boolean not null default false;
alter table public.staff_memberships add column principal boolean not null default false, add column name text;
create table public.roles (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 name text not null,
 rights text[] not null default '{}',
 ceiling text[] not null default '{}',
 unique(school_id,name),
 unique(school_id,id)
);
alter table public.roles enable row level security;
revoke all on public.roles from public,anon,authenticated;

create table public.user_roles (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 member uuid not null,
 role_id uuid not null,
 expires date,
 unique(school_id,member,role_id),
 unique(school_id,id),
 foreign key(school_id,member) references public.staff_memberships(school_id,user_id),
 foreign key(school_id,role_id) references public.roles(school_id,id)
);
alter table public.user_roles enable row level security;
revoke all on public.user_roles from public,anon,authenticated;
create index on public.user_roles(school_id,role_id);
create table public.invites (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 email text not null,
 issuer uuid not null,
 expires timestamptz default now()+interval '7 days',
 unique(school_id,email),
 unique(school_id,id),
 foreign key(school_id,issuer) references public.staff_memberships(school_id,user_id)
);
alter table public.invites enable row level security;
revoke all on public.invites from public,anon,authenticated;
create index on public.invites(school_id,issuer);
create table public.staff_plans (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 member uuid not null,
 name text not null,
 review text,
 status text default 'Submitted',
 unique(school_id,id),
 foreign key(school_id,member) references public.staff_memberships(school_id,user_id)
);
alter table public.staff_plans enable row level security;
revoke all on public.staff_plans from public,anon,authenticated;
create index on public.staff_plans(school_id,member);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 actor uuid not null,
 action text not null,
 target text,
 recorded timestamptz not null default now(),
 unique(school_id,id)
);
alter table public.audit_logs enable row level security;
revoke all on public.audit_logs from public,anon,authenticated;

create table public.academic_sessions (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 name text not null,
 starts date not null,
 ends date not null check(ends>starts),
 unique(school_id,name),
 unique(school_id,id)
);
alter table public.academic_sessions enable row level security;
revoke all on public.academic_sessions from public,anon,authenticated;

create table public.classes (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 name text not null,
 unique(school_id,name),
 unique(school_id,id)
);
alter table public.classes enable row level security;
revoke all on public.classes from public,anon,authenticated;

create table public.sections (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 session_id uuid not null,
 class_id uuid not null,
 name text not null,
 unique(school_id,session_id,class_id,name),
 unique(school_id,id),
 foreign key(school_id,session_id) references public.academic_sessions(school_id,id),
 foreign key(school_id,class_id) references public.classes(school_id,id)
);
alter table public.sections enable row level security;
revoke all on public.sections from public,anon,authenticated;
create index on public.sections(school_id,class_id);
create table public.teacher_assignments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 member uuid not null,
 section_id uuid not null,
 starts date not null,
 ends date not null check(ends>=starts),
 entry boolean not null,
 unique(school_id,id),
 foreign key(school_id,member) references public.staff_memberships(school_id,user_id),
 foreign key(school_id,section_id) references public.sections(school_id,id)
);
alter table public.teacher_assignments enable row level security;
revoke all on public.teacher_assignments from public,anon,authenticated;
create index on public.teacher_assignments(school_id,member);
create index on public.teacher_assignments(school_id,section_id);
create table public.students (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 admission text not null,
 name text not null,
 phone text not null,
 archived boolean not null default false,
 unique(school_id,admission),
 unique(school_id,id)
);
alter table public.students enable row level security;
revoke all on public.students from public,anon,authenticated;

create table public.guardians (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 student_id uuid not null,
 name text not null,
 phone text not null,
 unique(school_id,student_id),
 unique(school_id,id),
 foreign key(school_id,student_id) references public.students(school_id,id)
);
alter table public.guardians enable row level security;
revoke all on public.guardians from public,anon,authenticated;

create table public.enrollments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 student_id uuid not null,
 section_id uuid not null,
 roll text not null,
 status text not null default 'Active',
 unique(school_id,section_id,roll),unique(school_id,section_id,student_id),
 unique(school_id,id),
 foreign key(school_id,student_id) references public.students(school_id,id),
 foreign key(school_id,section_id) references public.sections(school_id,id)
);
alter table public.enrollments enable row level security;
revoke all on public.enrollments from public,anon,authenticated;
create index on public.enrollments(school_id,student_id);
create table public.import_batches (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 section_id uuid not null,
 token uuid not null,
 rows_count int not null,
 unique(school_id,token),
 unique(school_id,id),
 foreign key(school_id,section_id) references public.sections(school_id,id)
);
alter table public.import_batches enable row level security;
revoke all on public.import_batches from public,anon,authenticated;
create index on public.import_batches(school_id,section_id);
create table public.examinations (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 session_id uuid not null,name text not null,
 day date not null,
 eligible boolean not null,
 unique(school_id,session_id,name),
 unique(school_id,id),
 foreign key(school_id,session_id) references public.academic_sessions(school_id,id)
);
alter table public.examinations enable row level security;
revoke all on public.examinations from public,anon,authenticated;

create table public.subjects (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 exam_id uuid not null,
 name text not null,
 possible int not null check(possible between 1 and 10000),unique(school_id,exam_id,name),
 unique(school_id,id),
 foreign key(school_id,exam_id) references public.examinations(school_id,id)
);
alter table public.subjects enable row level security;
revoke all on public.subjects from public,anon,authenticated;

create table public.results (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 enrollment_id uuid not null,
 subject_id uuid not null,
 earned numeric(8,2) not null check(earned>=0),
 unique(school_id,enrollment_id,subject_id),
 unique(school_id,id),
 foreign key(school_id,enrollment_id) references public.enrollments(school_id,id),
 foreign key(school_id,subject_id) references public.subjects(school_id,id)
);
alter table public.results enable row level security;
revoke all on public.results from public,anon,authenticated;
create index on public.results(school_id,subject_id);
create table public.departments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 name text not null,
 branch text not null check(branch in ('Fees','Operations','Payroll')),
 parent_id uuid,section_id uuid,
 unique(school_id,name),check(branch<>'Fees' or section_id is not null or parent_id is null),
 unique(school_id,id),
 foreign key(school_id,parent_id) references public.departments(school_id,id),
 foreign key(school_id,section_id) references public.sections(school_id,id)
);
alter table public.departments enable row level security;
revoke all on public.departments from public,anon,authenticated;
create index on public.departments(school_id,parent_id);
create index on public.departments(school_id,section_id);
create table public.department_members (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 department_id uuid not null,
 member uuid not null,
 expires date,
 unique(school_id,department_id,member),
 unique(school_id,id),
 foreign key(school_id,department_id) references public.departments(school_id,id),
 foreign key(school_id,member) references public.staff_memberships(school_id,user_id)
);
alter table public.department_members enable row level security;
revoke all on public.department_members from public,anon,authenticated;
create index on public.department_members(school_id,member);
create table public.fee_accounts (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 student_id uuid not null,
 unique(school_id,student_id),
 unique(school_id,id),
 foreign key(school_id,student_id) references public.students(school_id,id)
);
alter table public.fee_accounts enable row level security;
revoke all on public.fee_accounts from public,anon,authenticated;

create table public.fee_structures (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 section_id uuid not null,name text not null,amount bigint not null check(amount between 1 and 100000000000),due date not null,
 unique(school_id,section_id,name),
 unique(school_id,id),
 foreign key(school_id,section_id) references public.sections(school_id,id)
);
alter table public.fee_structures enable row level security;
revoke all on public.fee_structures from public,anon,authenticated;

create table public.charges (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 enrollment_id uuid not null,
 structure_id uuid,
 name text not null,
 amount bigint not null check(amount between 1 and 100000000000),
 discount bigint not null default 0 check(discount between 0 and amount),due date not null,
 unique(school_id,enrollment_id,name),
 unique(school_id,id),
 foreign key(school_id,enrollment_id) references public.enrollments(school_id,id),
 foreign key(school_id,structure_id) references public.fee_structures(school_id,id)
);
alter table public.charges enable row level security;
revoke all on public.charges from public,anon,authenticated;
create index on public.charges(school_id,structure_id);
create table public.payments (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 student_id uuid not null,
 receipt text not null,
 actor uuid not null,
 day date not null,
 amount bigint not null check(amount between 1 and 100000000000),method text not null check(method in ('Cash','Cheque','Bank transfer','UPI')),unique(school_id,receipt),
 unique(school_id,id),
 foreign key(school_id,student_id) references public.students(school_id,id),
 foreign key(school_id,actor) references public.staff_memberships(school_id,user_id)
);
alter table public.payments enable row level security;
revoke all on public.payments from public,anon,authenticated;
create index on public.payments(school_id,student_id);
create index on public.payments(school_id,actor);
create table public.allocations (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 payment_id uuid not null,
 charge_id uuid not null,
 amount bigint not null check(amount>0),unique(school_id,payment_id,charge_id),
 unique(school_id,id),
 foreign key(school_id,payment_id) references public.payments(school_id,id),
 foreign key(school_id,charge_id) references public.charges(school_id,id)
);
alter table public.allocations enable row level security;
revoke all on public.allocations from public,anon,authenticated;
create index on public.allocations(school_id,charge_id);
create table public.reversals (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 payment_id uuid not null,
 day date not null,reason text not null,unique(school_id,payment_id),
 unique(school_id,id),
 foreign key(school_id,payment_id) references public.payments(school_id,id)
);
alter table public.reversals enable row level security;
revoke all on public.reversals from public,anon,authenticated;

create table public.employees (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 department_id uuid not null,name text not null,
 job text not null,
 unique(school_id,id),
 foreign key(school_id,department_id) references public.departments(school_id,id)
);
alter table public.employees enable row level security;
revoke all on public.employees from public,anon,authenticated;
create index on public.employees(school_id,department_id);
create table public.expenses (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 department_id uuid not null,
 name text not null,
 vendor text,
 employee_id uuid,
 period text,
 base bigint not null check(base between 1 and 100000000000),allowances bigint not null default 0 check(allowances between 0 and 100000000000),
 reimbursement bigint not null default 0 check(reimbursement between 0 and 100000000000),
 deductions bigint not null default 0 check(deductions between 0 and 100000000000),amount bigint generated always as (base+allowances+reimbursement-deductions) stored check(amount>0),day date not null,paid date,
 status text not null,
 unique(school_id,employee_id,period),
 unique(school_id,id),
 foreign key(school_id,department_id) references public.departments(school_id,id),
 foreign key(school_id,employee_id) references public.employees(school_id,id)
);
alter table public.expenses enable row level security;
revoke all on public.expenses from public,anon,authenticated;
create index on public.expenses(school_id,department_id);
create table public.approvals (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 expense_id uuid not null,actor uuid not null,decision text not null,note text,recorded timestamptz default now(),
 unique(school_id,id),
 foreign key(school_id,expense_id) references public.expenses(school_id,id),
 foreign key(school_id,actor) references public.staff_memberships(school_id,user_id)
);
alter table public.approvals enable row level security;
revoke all on public.approvals from public,anon,authenticated;
create index on public.approvals(school_id,expense_id);
create index on public.approvals(school_id,actor);
create table public.documents (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 enrollment_id uuid,expense_id uuid,owner_id uuid not null,name text not null,
 path text not null unique,ready boolean not null default false,
 created timestamptz default now(),check(num_nonnulls(enrollment_id,expense_id)=1),
 unique(school_id,id),
 foreign key(school_id,enrollment_id) references public.enrollments(school_id,id),
 foreign key(school_id,expense_id) references public.expenses(school_id,id),
 foreign key(school_id,owner_id) references public.staff_memberships(school_id,user_id)
);
alter table public.documents enable row level security;
revoke all on public.documents from public,anon,authenticated;
create index on public.documents(school_id,enrollment_id);
create index on public.documents(school_id,expense_id);
create index on public.documents(school_id,owner_id);
create table public.expense_reversals (
 id uuid primary key default gen_random_uuid(), school_id uuid not null references public.schools,
 expense_id uuid not null,
 day date not null,reason text not null,unique(school_id,expense_id),
 unique(school_id,id),
 foreign key(school_id,expense_id) references public.expenses(school_id,id)
);
alter table public.expense_reversals enable row level security;
revoke all on public.expense_reversals from public,anon,authenticated;

create unique index one_current on public.enrollments(school_id,student_id) where status='Active';
create index on public.audit_logs(school_id,recorded desc);
create index on public.payments(school_id,day);
create index on public.expenses(school_id,paid);
create index on public.invites(email);
create index on public.teacher_assignments(school_id,member,starts,ends);
-- Identity comes from the verified session, never from client metadata.
create function office.live() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.sessions s join auth.users u on u.id=s.user_id
 where s.id=(auth.jwt()->>'session_id')::uuid and u.id=auth.uid() and u.email_confirmed_at is not null
 and (s.not_after is null or s.not_after>now()) and (u.banned_until is null or u.banned_until<=now()))
$$;
create function office.today(s uuid) returns date language sql stable set search_path='' as $$
 select (now() at time zone timezone)::date from public.schools where id=s
$$;
create function office.cap(s uuid,capability text,who uuid default auth.uid()) returns boolean
language sql stable set search_path='' as $$
 select exists(select 1 from public.staff_memberships m where m.school_id=s and m.user_id=who and m.active and
 (m.principal or exists(select 1 from public.user_roles u join public.roles r on r.id=u.role_id
 where u.school_id=s and u.member=who and (u.expires is null or u.expires>=office.today(s)) and capability=any(r.rights))))
$$;
create function office.delegable(s uuid,rights_needed text[]) returns boolean language sql stable set search_path='' as $$
 select office.cap(s,'principal') or (office.cap(s,'delegate') and rights_needed <@ array(
 select unnest(r.ceiling) from public.user_roles u join public.roles r on r.id=u.role_id
 where u.school_id=s and u.member=auth.uid() and (u.expires is null or u.expires>=office.today(s))))
$$;
create function office.teach(s uuid,sec uuid,editing boolean default false) returns boolean
language sql stable set search_path='' as $$
 select office.cap(s,'principal') or exists(select 1 from public.teacher_assignments a where a.school_id=s
 and a.section_id=sec and a.member=auth.uid() and office.today(s) between starts and ends and (not editing or entry))
$$;
create function office.team(s uuid,d uuid) returns boolean language sql stable set search_path='' as $$
 select office.cap(s,'finance') or exists(select 1 from public.department_members m where m.school_id=s
 and m.member=auth.uid() and m.department_id=d and (expires is null or expires>=office.today(s)))
$$;
create function office.fees(s uuid,sec uuid) returns boolean language sql stable set search_path='' as $$
 select office.cap(s,'finance') or exists(select 1 from public.departments d where d.school_id=s
 and branch='Fees' and d.section_id=sec and office.team(s,d.id))
$$;
create function office.file_allowed(bucket text,object_name text,writing boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select office.live() and exists(select 1 from public.documents f
 join public.staff_memberships m on m.school_id=f.school_id and m.active and m.user_id=auth.uid()
 left join public.enrollments e on e.id=f.enrollment_id left join public.expenses x on x.id=f.expense_id
 where f.path=object_name and (case when writing then not f.ready and f.owner_id=auth.uid() else f.ready end)
 and ((bucket='student-documents' and e.id is not null and office.teach(f.school_id,e.section_id,writing)
 and (not writing or e.status='Active')) or (bucket='finance-invoices' and x.id is not null and office.team(f.school_id,x.department_id))))
$$;
update storage.buckets set file_size_limit=5242880,allowed_mime_types=array['application/pdf','image/jpeg','image/png']
where id in ('student-documents','finance-invoices') and not public;
create policy scoped_upload on storage.objects for insert to authenticated with check(office.file_allowed(bucket_id,name,true));
create policy scoped_download on storage.objects for select to authenticated using(office.file_allowed(bucket_id,name,false));
-- No direct mutation of completed files.
create function office.check_input(ok boolean,reason text default 'Permission denied') returns void
language plpgsql set search_path='' as $$ begin
 if ok is not true then raise exception using message=reason, errcode='P0001'; end if;
end $$;
create function office.required(val text) returns text language plpgsql immutable set search_path='' as $$
begin
 perform office.check_input(length(trim(val)) between 1 and 180,'A required value is missing or too long');
 return trim(val);
end $$;
-- Console only. Verify the identity and email out of band before running this.
create function office.bootstrap(owner_id uuid,verified_email text,school_name text) returns uuid
language plpgsql set search_path=public,pg_temp as $$
declare s uuid;
begin
 perform office.check_input(exists(select from auth.users where id=owner_id and lower(email)=lower(verified_email) and email_confirmed_at is not null));
 perform pg_advisory_xact_lock(hashtext(owner_id::text));
 perform office.check_input(not exists(select from staff_memberships where user_id=owner_id));
 insert into schools(name) values(office.required(school_name)) returning id into s;
 insert into staff_memberships(school_id,user_id,active,principal,name) values(s,owner_id,true,true,verified_email);
 insert into roles(school_id,name,rights,ceiling) values
 (s,'Vice Principal','{invite,delegate,assign,setup,review,exam}','{finance,setup,exam,export}'),
 (s,'Finance Head','{finance}','{}'),(s,'Class Teacher','{}','{}');
 insert into audit_logs(school_id,actor,action,target) values(s,owner_id,'bootstrap',s);
 return s;
end $$;

-- A single entry point serializes school-level mutations and checks each requested operation.
create function office.manage(s uuid,op text,p jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare
 u uuid:=auth.uid(); target uuid:=(p->>'member')::uuid; k uuid:=(p->>'id')::uuid;
 sec uuid:=(p->>'section_id')::uuid; d uuid:=(p->>'department_id')::uuid;
 rights_list text[]; limits text[]; r roles; a teacher_assignments; t departments;
begin
 case op
 when 'settings' then
  perform office.check_input(office.cap(s,'settings') and exists(select from pg_timezone_names where name=p->>'timezone'));
  update schools set timezone=p->>'timezone', threshold=(p->>'threshold')::bigint,
   include_ties=(p->>'include_ties')::boolean,cross_grade=(p->>'cross_grade')::boolean where id=s;
 when 'invite' then
  perform office.check_input(office.cap(s,'invite') and p->>'email' ~ '^[^ @]+@[^ @]+[.][^ @]+$');
  insert into invites(school_id,email,issuer) values(s,lower(p->>'email'),u)
  on conflict(school_id,email) do update set expires=now()+interval '7 days', issuer=u returning id into k;
 when 'cancelInvite' then
  delete from invites where school_id=s and id=k and (issuer=u or office.cap(s,'principal'));
  perform office.check_input(found);
 when 'role' then
  rights_list:=array(select jsonb_array_elements_text(p->'rights'));
  limits:=array(select jsonb_array_elements_text(p->'ceiling'));
  perform office.check_input(office.cap(s,'principal') and (rights_list||limits) <@
   array['invite','delegate','assign','setup','review','exam','finance','export','settings','archive','restore','reverse','promote']);
  insert into roles(school_id,name,rights,ceiling) values(s,office.required(p->>'name'),rights_list,limits)
  on conflict(school_id,name) do update set rights=excluded.rights,ceiling=excluded.ceiling returning id into k;
 when 'grant','revoke' then
  select * into r from roles where school_id=s and id=(p->>'role_id')::uuid;
  perform office.check_input(found and target<>u and office.delegable(s,r.rights||r.ceiling)
   and exists(select from staff_memberships where school_id=s and user_id=target and not principal));
  if op='grant' then
   insert into user_roles(school_id,member,role_id,expires) values(s,target,r.id,(p->>'expires')::date)
   on conflict(school_id,member,role_id) do update set expires=excluded.expires;
  else
   delete from user_roles where school_id=s and member=target and role_id=r.id;
  end if;
  k:=target;
 when 'access' then
  perform office.check_input(office.cap(s,'principal') and target<>u);
  update staff_memberships set active=(p->>'active')::boolean where school_id=s and user_id=target and not principal;
  perform office.check_input(found); k:=target;
 when 'plan' then
  insert into staff_plans(school_id,member,name) values(s,u,office.required(p->>'name')) returning id into k;
 when 'review' then
  update staff_plans set review=office.required(p->>'review'),status='Reviewed'
  where school_id=s and id=k and office.cap(s,'review'); perform office.check_input(found);
 when 'session','class','section' then
  perform office.check_input(office.cap(s,'setup'));
  if op='session' then
   insert into academic_sessions(school_id,name,starts,ends) values(s,office.required(p->>'name'),(p->>'starts')::date,(p->>'ends')::date) returning id into k;
  elsif op='class' then
   insert into classes(school_id,name) values(s,office.required(p->>'name')) returning id into k;
  else
   insert into sections(school_id,name,class_id,session_id) values(s,office.required(p->>'name'),(p->>'class_id')::uuid,(p->>'session_id')::uuid) returning id into k;
  end if;
 when 'assign','unassign' then
  perform office.check_input(office.cap(s,'assign'));
  if op='assign' then
   perform office.check_input(target<>u and exists(select from sections z join academic_sessions y on y.id=z.session_id
    where z.school_id=s and z.id=sec and (p->>'starts')::date>=y.starts and (p->>'ends')::date<=y.ends),'Check teacher and session dates');
   perform office.check_input(not exists(select from teacher_assignments where school_id=s and section_id=sec
    and daterange(starts,ends,'[]') && daterange((p->>'starts')::date,(p->>'ends')::date,'[]')),'End the previous assignment first');
   insert into teacher_assignments(school_id,member,section_id,starts,ends,entry)
    values(s,target,sec,(p->>'starts')::date,(p->>'ends')::date,(p->>'entry')::boolean) returning id into k;
  else
   select * into a from teacher_assignments where school_id=s and id=k;
   perform office.check_input(found and a.member<>u and a.ends>=office.today(s));
   if a.starts>=office.today(s) then delete from teacher_assignments where id=k;
   else update teacher_assignments set ends=office.today(s)-1 where id=k; end if;
  end if;
 when 'entry' then
  update teacher_assignments set entry=(p->>'entry')::boolean where school_id=s and id=k and member<>u and office.cap(s,'assign');
  perform office.check_input(found);
 when 'department' then
  perform office.check_input(office.cap(s,'finance'));
  if p->>'parent_id' is not null then
   select * into t from departments where school_id=s and id=(p->>'parent_id')::uuid;
   perform office.check_input(found and t.branch=p->>'branch' and (t.section_id is null or t.section_id=sec));
  end if;
  insert into departments(school_id,name,branch,parent_id,section_id)
  values(s,office.required(p->>'name'),p->>'branch',t.id,sec) returning id into k;
 when 'join','leave' then
  perform office.check_input(office.cap(s,'finance') and target<>u and exists(select from departments where school_id=s and id=d and (branch<>'Fees' or section_id is not null)));
  if op='join' then
   insert into department_members(school_id,member,department_id,expires) values(s,target,d,(p->>'expires')::date)
   on conflict(school_id,department_id,member) do update set expires=excluded.expires;
  else delete from department_members where school_id=s and department_id=d and member=target; end if;
  k:=target;
 else raise exception 'Unknown operation';
 end case;
 return jsonb_build_object('id',k);
end $$;
create function office.enroll(s uuid,student uuid,sec uuid,num text) returns uuid language plpgsql set search_path=public,pg_temp as $$
declare k uuid;
begin
 insert into enrollments(school_id,student_id,section_id,roll) values(s,student,sec,upper(office.required(num))) returning id into k;
 insert into charges(school_id,enrollment_id,structure_id,name,amount,due)
 select s,k,id,name,amount,due from fee_structures where school_id=s and section_id=sec;
 return k;
end $$;

create function office.admit(s uuid,op text,p jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare
 sec uuid:=(p->>'section_id')::uuid; token_id uuid:=(p->>'token')::uuid;
 k uuid:=(p->>'id')::uuid; st uuid; row_data jsonb; reason text; errors jsonb:='[]';
 n int:=0; a text; num text; seen_a text[]:='{}'; seen_r text[]:='{}'; e enrollments;
begin
 if op in ('preview','register','edit') then
  perform office.check_input(office.teach(s,sec,true));
  if op='edit' then
   select student_id into st from enrollments where school_id=s and section_id=sec and id=k and status='Active';
   perform office.check_input(found);
  end if;
  perform office.check_input(jsonb_array_length(p->'rows') between 1 and (case when op='edit' then 1 else 1000 end),'Select 1 to 1000 rows');
  if op='register' then
   select id into k from import_batches where school_id=s and token=token_id and section_id=sec;
   if found then return jsonb_build_object('id',k,'replay',true); end if;
  end if;
  for row_data in select jsonb_array_elements(p->'rows') loop
   n:=n+1; a:=upper(trim(row_data->>'admission')); num:=upper(trim(row_data->>'roll'));
   reason:=case
    when exists(select from unnest(array['name','admission','roll','guardian','phone','guardian_phone']) field
      where coalesce(length(trim(row_data->>field)),0) not between 1 and 180) then 'Missing or oversized field'
    when row_data->>'phone' !~ '^[+0-9 ()-]{7,22}$' or row_data->>'guardian_phone' !~ '^[+0-9 ()-]{7,22}$' then 'Invalid phone'
    when a=any(seen_a) or exists(select from students where school_id=s and admission=a and id is distinct from st) then 'Duplicate admission'
    when num=any(seen_r) or exists(select from enrollments where school_id=s and section_id=sec and roll=num and id is distinct from k) then 'Duplicate roll'
   end;
   if reason is not null then
    errors:=errors||jsonb_build_object('row',n+1,'reason',reason);
    continue;
   end if;
   seen_a:=array_append(seen_a,a); seen_r:=array_append(seen_r,num);
   if op='register' then
    insert into students(school_id,name,admission,phone) values(s,trim(row_data->>'name'),a,row_data->>'phone') returning id into st;
    insert into guardians(school_id,student_id,name,phone) values(s,st,row_data->>'guardian',row_data->>'guardian_phone');
    insert into fee_accounts(school_id,student_id) values(s,st);
    perform office.enroll(s,st,sec,num);
    st:=null;
   elsif op='edit' then
    update students set name=trim(row_data->>'name'),admission=a,phone=row_data->>'phone' where id=st;
    update guardians set name=row_data->>'guardian',phone=row_data->>'guardian_phone' where student_id=st;
    update enrollments set roll=num where id=k;
   end if;
  end loop;
  if op='preview' then return jsonb_build_object('errors',errors); end if;
  perform office.check_input(errors='[]',coalesce(errors->0->>'reason','Invalid rows'));
  if op='register' then
   insert into import_batches(school_id,section_id,token,rows_count) values(s,sec,token_id,n) returning id into k;
  end if;
 else
  select * into e from enrollments where school_id=s and id=k and status='Active';
  perform office.check_input(found and office.teach(s,e.section_id,true));
  if op in ('archive','restore') then
   perform office.check_input(office.cap(s,op));
   update students set archived=(op='archive') where id=e.student_id;
  elsif op='promote' then
   perform office.check_input(office.cap(s,'promote') and p->>'status' in ('Promoted','Repeated','Graduated','Transferred'));
   update enrollments set status=p->>'status' where id=k;
   if p->>'status' in ('Promoted','Repeated') then
    perform office.check_input(office.teach(s,sec,true) and exists(select from sections z
     join academic_sessions y on z.session_id=y.id join sections prior on prior.id=e.section_id
     join academic_sessions old on prior.session_id=old.id where z.school_id=s and z.id=sec and y.starts>old.ends
     and (p->>'status'<>'Repeated' or z.class_id=prior.class_id)),'Select an authorized later session');
    k:=office.enroll(s,e.student_id,sec,p->>'roll');
   end if;
  else raise exception 'Unknown enrollment action';
  end if;
 end if;
 return jsonb_build_object('id',k,'count',n);
end $$;

create function office.assess(s uuid,op text,p jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare k uuid; row_data jsonb; subj uuid:=(p->>'subject_id')::uuid; pts numeric;
begin
 if op='exam' then
  perform office.check_input(office.cap(s,'exam') and exists(select from academic_sessions where id=(p->>'session_id')::uuid
   and school_id=s and (p->>'day')::date between starts and ends));
  insert into examinations(school_id,session_id,name,day,eligible) values(s,(p->>'session_id')::uuid,office.required(p->>'name'),
  (p->>'day')::date,(p->>'eligible')::boolean) returning id into k;
 elsif op='subject' then
  perform office.check_input(office.cap(s,'exam'));
  insert into subjects(school_id,exam_id,name,possible) values(s,(p->>'exam_id')::uuid,office.required(p->>'name'),(p->>'possible')::int) returning id into k;
 else
  perform office.check_input(jsonb_array_length(p->'rows') between 1 and 1000);
  for row_data in select jsonb_array_elements(p->'rows') loop
   pts:=(row_data->>'earned')::numeric;
   select e.id into k from enrollments e join sections z on z.id=e.section_id join students st on st.id=e.student_id
   join examinations x on x.session_id=z.session_id join subjects b on b.exam_id=x.id
   where e.school_id=s and z.id=(p->>'section_id')::uuid and b.id=subj and st.admission=upper(trim(row_data->>'admission'))
    and office.teach(s,z.id,true) and pts between 0 and b.possible and round(pts,2)=pts;
   perform office.check_input(found,'Check section access, admission, subject and mark range');
   insert into results(school_id,enrollment_id,subject_id,earned) values(s,k,subj,pts)
    on conflict(school_id,enrollment_id,subject_id) do update set earned=excluded.earned;
  end loop;
 end if;
 return jsonb_build_object('id',k);
end $$;
create function office.finance(s uuid,op text,p jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare k uuid:=(p->>'id')::uuid; d uuid:=(p->>'department_id')::uuid; sec uuid:=(p->>'section_id')::uuid;
 u uuid:=auth.uid(); st uuid:=(p->>'student_id')::uuid; amt bigint:=(p->>'amount')::bigint;
 dt date:=(p->>'day')::date; due_left bigint:=amt; c record; paid_part bigint; old payments;
 x expenses; branch_name text; lim bigint; receipt_no text;
begin
 if op='structure' then
  perform office.check_input(office.cap(s,'finance'));
  insert into fee_structures(school_id,section_id,name,amount,due) values(s,sec,office.required(p->>'name'),amt,(p->>'due')::date) returning id into k;
  insert into charges(school_id,enrollment_id,structure_id,name,amount,due)
  select s,id,k,office.required(p->>'name'),amt,(p->>'due')::date from enrollments where school_id=s and section_id=sec and status='Active';
 elsif op='charge' then
  perform office.check_input(exists(select from enrollments where school_id=s and id=(p->>'enrollment_id')::uuid and office.fees(s,section_id)));
  insert into charges(school_id,enrollment_id,name,amount,discount,due)
   values(s,(p->>'enrollment_id')::uuid,office.required(p->>'name'),amt,coalesce((p->>'discount')::bigint,0),(p->>'due')::date) returning id into k;
 elsif op='payment' then
  receipt_no:=upper(office.required(p->>'receipt'));
  perform office.check_input(dt<=office.today(s) and exists(select from enrollments where student_id=st and school_id=s and office.fees(s,section_id)));
  select * into old from payments where school_id=s and receipt=receipt_no;
  if found then
   perform office.check_input(old.actor=u and old.student_id=st and old.amount=amt and old.day=dt and old.method=p->>'method','Receipt already used');
   return jsonb_build_object('id',old.id,'replay',true);
  end if;
  insert into payments(school_id,student_id,receipt,actor,day,amount,method) values(s,st,receipt_no,u,dt,amt,p->>'method') returning id into k;
  for c in select h.id,h.amount-h.discount-coalesce((select sum(l.amount) from allocations l
    where l.charge_id=h.id and not exists(select from reversals v where v.payment_id=l.payment_id)),0) remaining
    from charges h join enrollments e on h.enrollment_id=e.id where e.school_id=s and e.student_id=st
    and office.fees(s,e.section_id) order by h.due,h.id for update of h loop
   paid_part:=least(c.remaining,due_left);
   if paid_part>0 then
    insert into allocations(school_id,payment_id,charge_id,amount) values(s,k,c.id,paid_part);
    due_left:=due_left-paid_part;
   end if;
   exit when due_left=0;
  end loop;
  perform office.check_input(due_left=0,'Payment exceeds outstanding charges');
 elsif op='reverse' then
  select * into old from payments where id=k and school_id=s;
  perform office.check_input(found and office.cap(s,'reverse') and dt between old.day and office.today(s)
   and not exists(select from allocations l join charges h on l.charge_id=h.id join enrollments e on h.enrollment_id=e.id
    where l.payment_id=k and not office.fees(s,e.section_id)));
  insert into reversals(school_id,payment_id,day,reason) values(s,k,dt,office.required(p->>'reason'));
 elsif op in ('employee','operation','payroll') then
  select branch into branch_name from departments where school_id=s and id=d and office.team(s,d);
  perform office.check_input(branch_name=case when op='operation' then 'Operations' else 'Payroll' end);
  if op='employee' then
   insert into employees(school_id,department_id,name,job) values(s,d,office.required(p->>'name'),office.required(p->>'job')) returning id into k;
  elsif op='operation' then
   select threshold into lim from schools where id=s;
   insert into expenses(school_id,department_id,name,vendor,base,day,status) values(s,d,office.required(p->>'name'),
    office.required(p->>'vendor'),amt,dt,case when amt>=lim then 'Review' else 'Pending' end) returning id into k;
  else
   perform office.check_input(exists(select from employees where department_id=d and id=(p->>'employee_id')::uuid));
   insert into expenses(school_id,department_id,name,employee_id,period,base,allowances,reimbursement,deductions,day,status)
   values(s,d,'Payroll',(p->>'employee_id')::uuid,office.required(p->>'period'),amt,coalesce((p->>'allowances')::bigint,0),
    coalesce((p->>'reimbursement')::bigint,0),coalesce((p->>'deductions')::bigint,0),dt,'Pending') returning id into k;
  end if;
 else
  select * into x from expenses where id=k and school_id=s and office.team(s,department_id) for update;
  perform office.check_input(found);
  case op
  when 'approve','return' then
   perform office.check_input(office.cap(s,'finance') and x.status='Review');
   update expenses set status=case when op='approve' then 'Pending' else 'Returned' end where id=k;
  when 'resubmit' then
   perform office.check_input(x.status='Returned');
   update expenses set status='Review',vendor=office.required(p->>'vendor'),base=amt,name=office.required(p->>'name'),day=dt where id=k;
  when 'disburse' then
   perform office.check_input(x.status='Pending' and dt between x.day and office.today(s),'Check approval and payment date');
   update expenses set status='Paid',paid=dt where id=k;
  when 'reverseExpense' then
   perform office.check_input(office.cap(s,'reverse') and dt between x.paid and office.today(s));
   insert into expense_reversals(school_id,expense_id,day,reason) values(s,k,dt,office.required(p->>'note'));
  else raise exception 'Invalid action';
  end case;
  insert into approvals(school_id,expense_id,actor,decision,note) values(s,k,u,op,left(p->>'note',180));
 end if;
 return jsonb_build_object('id',k);
end $$;
create function office.file_action(s uuid,op text,p jsonb) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare f documents; b text; k uuid:=(p->>'id')::uuid;
begin
 if op='stage' then
  insert into documents(school_id,enrollment_id,expense_id,name,owner_id,path) values(s,(p->>'enrollment_id')::uuid,
   (p->>'expense_id')::uuid,office.required(p->>'name'),auth.uid(),s::text||'/'||gen_random_uuid()::text) returning * into f;
 else
  select * into f from documents where school_id=s and id=k and owner_id=auth.uid() and not ready;
  perform office.check_input(found);
 end if;
 b:=case when f.expense_id is null then 'student-documents' else 'finance-invoices' end;
 if op='discard' then
  delete from documents where id=k and not exists(select from storage.objects where bucket_id=b and name=f.path);
 else
  perform office.check_input(office.file_allowed(b,f.path,true));
  if op='finish' then
   perform office.check_input(exists(select from storage.objects where bucket_id=b and name=f.path),'Upload missing');
   update documents set ready=true where id=k;
  end if;
 end if;
 return jsonb_build_object('id',f.id,'bucket',b,'path',f.path);
end $$;
-- One consistent, permission-filtered read model for the office. No privileged client keys.
create function office.snapshot(s uuid) returns jsonb language plpgsql stable set search_path=public,pg_temp as $$
declare
 u uuid:=auth.uid(); boss boolean:=office.cap(s,'principal'); planner boolean:=office.cap(s,'assign');
 reviewer boolean:=office.cap(s,'review'); head boolean:=office.cap(s,'finance'); examiner boolean:=office.cap(s,'exam');
 staff boolean:=planner or reviewer or head or office.cap(s,'delegate') or office.cap(s,'invite');
 setup boolean:=planner or head or examiner or office.cap(s,'setup');
 teaching uuid[]:=array(select id from sections where school_id=s and office.teach(s,id));
 fee_sections uuid[]:=array(select id from sections where school_id=s and office.fees(s,id));
 visible uuid[]:=teaching||fee_sections;
 pupils uuid[]:=array(select student_id from enrollments where school_id=s and section_id=any(teaching));
 teams uuid[]:=array(select id from departments where school_id=s and office.team(s,id));
 costs uuid[]:=array(select id from expenses where school_id=s and department_id=any(teams));
 bills uuid[]:=array(select h.id from charges h join enrollments e on e.id=h.enrollment_id where e.school_id=s and e.section_id=any(fee_sections));
 receipts uuid[]:=array(select payment_id from allocations where school_id=s and charge_id=any(bills));
begin
 return jsonb_build_object(
 'school',(select to_jsonb(q) from schools q where id=s),'user',u,'today',office.today(s),'principal',boss,
 'rights',array(select distinct unnest(r.rights) from roles r join user_roles g on g.role_id=r.id where g.school_id=s and g.member=u and (g.expires is null or g.expires>=office.today(s))),
 'teaching',teaching,'entry',array(select z from unnest(teaching) z where office.teach(s,z,true)),
 'fee_sections',fee_sections,
 'accounts',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'student_id',e.student_id,'section_id',e.section_id,'name',st.name,'admission',st.admission))
 from enrollments e join students st on st.id=e.student_id where e.school_id=s and e.section_id=any(fee_sections)),'[]'),
 'staff_memberships',coalesce((select jsonb_agg(q) from staff_memberships q where q.school_id=s and (staff or q.user_id=u)),'[]'),
 'roles',coalesce((select jsonb_agg(q) from roles q where q.school_id=s and (staff or exists(select from user_roles where member=u and role_id=q.id))),'[]'),
 'user_roles',coalesce((select jsonb_agg(q) from user_roles q where q.school_id=s and (staff or q.member=u)),'[]'),
 'invites',coalesce((select jsonb_agg(q) from invites q where q.school_id=s and (boss or q.issuer=u)),'[]'),
 'staff_plans',coalesce((select jsonb_agg(q) from staff_plans q where q.school_id=s and (reviewer or q.member=u)),'[]'),
 'audit_logs',coalesce((select jsonb_agg(q) from audit_logs q where q.school_id=s and reviewer),'[]'),
 'academic_sessions',coalesce((select jsonb_agg(q) from academic_sessions q where q.school_id=s and (setup or q.id in(select session_id from sections where id=any(visible)))),'[]'),
 'classes',coalesce((select jsonb_agg(q) from classes q where q.school_id=s and (setup or q.id in(select class_id from sections where id=any(visible)))),'[]'),
 'sections',coalesce((select jsonb_agg(q) from sections q where q.school_id=s and (setup or q.id=any(visible))),'[]'),
 'teacher_assignments',coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('teacher',(select name from staff_memberships where school_id=s and user_id=q.member))) from teacher_assignments q where q.school_id=s and (planner or q.section_id=any(teaching))),'[]'),
 'students',coalesce((select jsonb_agg(q) from students q where q.school_id=s and q.id=any(pupils)),'[]'),
 'guardians',coalesce((select jsonb_agg(q) from guardians q where q.school_id=s and q.student_id=any(pupils)),'[]'),
 'enrollments',coalesce((select jsonb_agg(q) from enrollments q where q.school_id=s and q.section_id=any(teaching)),'[]'),
 'examinations',coalesce((select jsonb_agg(q) from examinations q where q.school_id=s and (examiner or q.session_id in(select session_id from sections where id=any(teaching)))),'[]'),
 'subjects',coalesce((select jsonb_agg(q) from subjects q where q.school_id=s and (examiner or q.exam_id in(select id from examinations where session_id in(select session_id from sections where id=any(teaching))))),'[]'),
 'results',coalesce((select jsonb_agg(q) from results q where q.school_id=s and q.enrollment_id in(select id from enrollments where section_id=any(teaching))),'[]'),
 'departments',coalesce((select jsonb_agg(q) from departments q where q.school_id=s and q.id=any(teams)),'[]'),
 'department_members',coalesce((select jsonb_agg(q) from department_members q where q.school_id=s and (head or q.member=u)),'[]'),
 'fee_structures',coalesce((select jsonb_agg(q) from fee_structures q where q.school_id=s and q.section_id=any(fee_sections)),'[]'),
 'charges',coalesce((select jsonb_agg(q) from charges q where q.school_id=s and q.id=any(bills)),'[]'),
 'payments',coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('amount',(select sum(amount) from allocations where payment_id=q.id and charge_id=any(bills)))) from payments q where q.school_id=s and q.id=any(receipts)),'[]'),
 'allocations',coalesce((select jsonb_agg(q) from allocations q where q.school_id=s and q.charge_id=any(bills)),'[]'),
 'reversals',coalesce((select jsonb_agg(q) from reversals q where q.school_id=s and q.payment_id=any(receipts)),'[]'),
 'employees',coalesce((select jsonb_agg(q) from employees q where q.school_id=s and q.department_id=any(teams)),'[]'),
 'expenses',coalesce((select jsonb_agg(q) from expenses q where q.school_id=s and q.department_id=any(teams)),'[]'),
 'approvals',coalesce((select jsonb_agg(q) from approvals q where q.school_id=s and q.expense_id=any(costs)),'[]'),
 'documents',coalesce((select jsonb_agg(q) from documents q where q.school_id=s and q.ready and (q.expense_id=any(costs) or q.enrollment_id in(select id from enrollments where section_id=any(teaching)))),'[]'),
 'expense_reversals',coalesce((select jsonb_agg(q) from expense_reversals q where q.school_id=s and q.expense_id=any(costs)),'[]')
 );
end $$;

create function office.run(s uuid,op text,p jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare u uuid:=auth.uid(); answer jsonb; own_email text;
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
  case
  when op in ('preview','register','edit','archive','restore','promote') then answer:=office.admit(s,op,p);
  when op in ('exam','subject','marks') then answer:=office.assess(s,op,p);
  when op in ('structure','charge','payment','reverse','employee','operation','payroll','approve','return','resubmit','disburse','reverseExpense') then answer:=office.finance(s,op,p);
  when op in ('stage','finish','discard') then answer:=office.file_action(s,op,p);
  when op='export' then
   perform office.check_input(office.cap(s,'export')); answer:=office.snapshot(s);
  else answer:=office.manage(s,op,p);
  end case;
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
revoke all on all functions in schema office from public,anon,authenticated;
grant execute on function office.run(uuid,text,jsonb),office.file_allowed(text,text,boolean),office.live() to authenticated;
create function public.office_request(s uuid,op text,p jsonb default '{}') returns jsonb language sql security invoker
set search_path='' as $$ select office.run(s,op,p) $$;
revoke all on function public.office_request(uuid,text,jsonb) from public,anon;
grant execute on function public.office_request(uuid,text,jsonb) to authenticated;
alter policy read_own_active_membership on public.staff_memberships using (user_id=(select auth.uid()) and active and (select office.live()));
-- Only invited identities can be created. Existing verified accounts can also accept a school invite.
create function office.invited_only() returns trigger language plpgsql set search_path='' as $$
begin
 if new.invited_at is null then raise exception 'An invitation is required'; end if;
 return new;
end $$;
revoke all on function office.invited_only() from public,anon,authenticated;
create trigger school_invites_only before insert on auth.users for each row execute function office.invited_only();
