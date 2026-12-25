-- Local development only. With no explicitly supplied password this does nothing.
do $$
declare
 pw text:=current_setting('school.seed_password',true);
 names text[]:=array['principal','vp','teacher-a','teacher-b'];
 actor uuid; actors uuid[]:='{}'; mail text;
 s uuid; yr uuid; grade uuid; sec uuid; pupil uuid; start_day date; last_day date;
begin
 if pw is null or length(pw)<12 then return; end if;
 if exists(select from public.schools) or exists(select from auth.users) then
  raise exception 'Seed needs an empty local instance. Existing records preserved.';
 end if;
 foreach mail in array names loop
  actor:=gen_random_uuid();
  actors:=array_append(actors,actor);
  mail:=mail||'@example.invalid';
  insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,invited_at,
   raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change,email_change_token_new)
  values(actor,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',mail,
   extensions.crypt(pw,extensions.gen_salt('bf')),now(),now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
  insert into auth.identities(id,user_id,provider_id,identity_data,provider,created_at,updated_at)
   values(gen_random_uuid(),actor,actor::text,jsonb_build_object('sub',actor,'email',mail,'email_verified',true),'email',now(),now());
 end loop;
 s:=office.bootstrap(actors[1],'principal@example.invalid','Willow Academy');
 for i in 2..4 loop
  insert into public.staff_memberships(school_id,user_id,active,name) values(s,actors[i],true,names[i]);
  insert into public.user_roles(school_id,member,role_id)
   select s,actors[i],id from public.roles where school_id=s and name=case when i=2 then 'Vice Principal' else 'Class Teacher' end;
 end loop;
 start_day:=date_trunc('year',office.today(s))::date;
 last_day:=(start_day+interval '1 year')::date-1;
 insert into public.academic_sessions(school_id,name,starts,ends) values(s,'Current',start_day,last_day) returning id into yr;
 insert into public.classes(school_id,name) values(s,'Grade 10') returning id into grade;
 for i in 3..4 loop
  insert into public.sections(school_id,class_id,session_id,name) values(s,grade,yr,chr(62+i)) returning id into sec;
  insert into public.teacher_assignments(school_id,member,section_id,starts,ends,entry) values(s,actors[i],sec,start_day,last_day,true);
  insert into public.students(school_id,admission,name,phone) values(s,'TEST-'||i,'Synthetic learner '||i,'0000000000') returning id into pupil;
  insert into public.guardians(school_id,student_id,name,phone) values(s,pupil,'Test Guardian','0000000000');
  insert into public.fee_accounts(school_id,student_id) values(s,pupil);
  perform office.enroll(s,pupil,sec,'1');
 end loop;
end $$;
