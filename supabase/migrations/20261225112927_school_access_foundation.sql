create table public.schools (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name))>0)
);
create table public.staff_memberships (
 school_id uuid references public.schools on delete restrict,
 user_id uuid references auth.users on delete restrict,
 active boolean not null default false,
 primary key (school_id,user_id)
);
create index staff_by_user on public.staff_memberships(user_id);
alter table public.schools enable row level security;
alter table public.staff_memberships enable row level security;
revoke all on public.schools, public.staff_memberships from public, anon, authenticated;
grant select on public.schools, public.staff_memberships to authenticated;
create policy read_own_active_membership on public.staff_memberships for select to authenticated
 using (user_id=(select auth.uid()) and active);
create policy read_member_school on public.schools for select to authenticated
 using (exists (select 1 from public.staff_memberships m where m.school_id=schools.id and m.user_id=(select auth.uid()) and m.active));
insert into storage.buckets (id,name,public) values
('student-documents','student-documents',false),('finance-invoices','finance-invoices',false);
