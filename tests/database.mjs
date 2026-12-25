import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {mkdtemp,readdir,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import EmbeddedPostgres from "embedded-postgres";

test("Postgres 17 • fresh replay, staff, enrollment, results, finance and restoration",async t=>{
 const db=new EmbeddedPostgres({databaseDir:await mkdtemp(tmpdir()+"/office-"),port:55132,user:"postgres",password:randomUUID(),persistent:false,autoRehydrateSymlinks:true,onLog:()=>{},onError:()=>{}});
 await db.initialise();await db.start();
 const clients=[];
 t.after(async()=>{await Promise.all(clients.map(c=>c.end()));await db.stop()});
 async function client(database="postgres"){const c=db.getPgClient(database);await c.connect();clients.push(c);return c}
 const admin=await client()
 await db.createDatabase("school")
 const root=await client("school")
 await root.query(`create role anon;create role authenticated;create schema auth; create schema storage;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,banned_until timestamptz,invited_at timestamptz);
 create table auth.sessions(id uuid,user_id uuid,not_after timestamptz);
 create function auth.jwt() returns jsonb language sql as $$select current_setting('request.jwt.claims',true)::jsonb$$;
 create function auth.uid() returns uuid language sql as $$select (auth.jwt()->>'sub')::uuid$$;
 grant usage on schema auth,storage to authenticated;
 create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);alter table storage.objects enable row level security;
 grant select,insert on storage.objects to authenticated;`)
 for(const file of (await readdir("supabase/migrations")).sort()){
 const content=await readFile("supabase/migrations/"+file,"utf8");
 try{await root.query(content)}catch(err){console.error(content.slice(Number(err.position)-90,Number(err.position)+100));throw err}
 }
 async function identity(name){
 const id=randomUUID(), email=name+"@example.invalid",sid=randomUUID()
 await root.query("insert into auth.users values($1,$2,now(),null,now())",[id,email])
 await root.query("insert into auth.sessions values($1,$2,null)",[sid,id])
 const c=await client("school");await c.query("set role authenticated")
 await c.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,session_id:sid})])
 const call=async(op,p={},school=s)=>(await c.query("select public.office_request($1,$2,$3) as r",[school,op,p])).rows[0].r
 const ok=async(...args)=>{let r=await call(...args);assert.ok(!r.error,args[0]+" "+r.error);return r}
 return {id,email,c,call,ok,snap:()=>ok("snapshot")}
 }
 const [owner,vp,one,two,head,team,other]=await Array.fromAsync(["owner","vp","one","two","head","team","other"],identity)
 const bootstrap=async o=>(await root.query("select office.bootstrap($1,$2,'Willow Academy') as id",[o.id,o.email])).rows[0].id
 const s=await bootstrap(owner),foreign=await bootstrap(other)
 const no=async(promise)=>assert.ok((await promise).error,"Expected denied request")
 await no(one.call("snapshot",{},foreign))
 await assert.rejects(one.c.query("select * from students"),/permission denied/)
 await assert.rejects(one.c.query("select office.bootstrap(null,null,null)"),/permission denied/)
 await assert.rejects(root.query("insert into auth.users(id) values(gen_random_uuid())"),/invitation/)
 for (const person of [vp,one,two,head,team]){
 await owner.ok("invite",{email:person.email});assert.equal((await person.ok("me")).schools.length,1)
 }
 const role=async name=>(await owner.snap()).roles.find(r=>r.name===name).id
 const grant=async (issuer,person,name,expires)=>issuer.ok("grant",{member:person.id,role_id:await role(name),expires})
 await grant(owner,vp,"Vice Principal"); await grant(vp,head,"Finance Head")
 await no(vp.call("grant",{member:vp.id,role_id:await role("Finance Head")}))
 await no(owner.call("access",{member:owner.id,active:false}))
 const year=Number((await owner.snap()).today.slice(0,4)), day=year+"-01-01",ends=year+"-12-31"
 const setup=async (op,p)=>(await vp.ok(op,p)).id
 const session_id=await setup("session",{name:"Current",starts:day,ends})
 const class_id=await setup("class",{name:"9"})
 const section=async name=>setup("section",{class_id,name,session_id})
 const A=await section("A"),B=await section("B")
 const assign=(person,section_id,starts,end)=>setup("assign",{member:person.id,section_id,starts,ends:end,entry:true})
 await assign(one,A,day,ends); await assign(two,B,day,ends)
 const row=i=>({name:"Pupil "+i,roll:String(i),admission:"A"+i,guardian:"Guardian",phone:"1234567890",guardian_phone:"1234567890"})
 const batch=(section_id,rows)=>({section_id,rows,token:randomUUID()})
 await no(two.call("register",batch(A,[row(0)])))
 const rows=Array.from({length:500},(_,i)=>row(i%470))
 const all=batch(A,rows)
 assert.equal((await one.ok("preview",all)).errors.length,30)
 await no(one.call("register",all));assert.equal((await one.snap()).students.length,0)
 const good=batch(A,rows.slice(0,470))
 await one.ok("register",good);assert.ok((await one.ok("register",good)).replay)
 await two.ok("register",batch(B,[row(500)]))
 assert.equal((await owner.snap()).students.length,471)
 assert.equal((await two.snap()).students.length,1)
 const first=await one.snap(), e=first.enrollments[0],student_id=e.student_id
 assert.equal(first.students.length,470);assert.equal(first.charges.length,0)
 await no(one.call("archive",{id:e.id}))
 await owner.ok("role",{name:"Senior",rights:["archive"]})
 await grant(owner,one,"Senior","2020-01-01")
 await no(one.call("archive",{id:e.id})); await grant(owner,one,"Senior")
 await one.ok("archive",{id:e.id}); await no(one.call("settings",{}));await owner.ok("restore",{id:e.id})
 await owner.ok("revoke",{member:one.id,role_id:await role("Senior")})
 await no(one.call("archive",{id:e.id}))
 const doc=await one.ok("stage",{enrollment_id:e.id,name:"proof.pdf"})
 const upload="insert into storage.objects values($1,$2)"
 await assert.rejects(two.c.query(upload,[doc.bucket,doc.path]))
 await one.c.query(upload,[doc.bucket,doc.path]);await one.ok("finish",{id:doc.id})
 assert.equal((await two.c.query("select * from storage.objects")).rowCount,0)
 assert.equal((await owner.c.query("select * from storage.objects")).rowCount,1)
 const exam_id=await setup("exam",{session_id,day,name:"Year test",eligible:true})
 const subject_id=await setup("subject",{exam_id,name:"Maths",possible:100})
 const mark=earned=>({section_id:A,subject_id,rows:[{admission:"A0",earned}]})
 await no(one.call("marks",mark(101)));await no(two.call("marks",mark(70)));await one.ok("marks",mark(70))
 const department=async (branch,name,section_id,parent_id)=>(await head.ok("department",{branch,name,section_id,parent_id})).id
 const parent=await department("Fees","Fees"),fees=await department("Fees","Team A",A,parent)
 const ops=await department("Operations","Running costs"),pay=await department("Payroll","Staff costs")
 await head.ok("join",{member:team.id,department_id:fees})
 assert.equal((await team.snap()).students.length,0);assert.equal((await team.snap()).accounts.length,470)
 await no(team.call("operation",{department_id:ops,amount:123,day,vendor:"Vendor",name:"Utility"}))
 for (let i=0;i<2;i++)await team.ok("charge",{enrollment_id:e.id,name:"Fee "+i,amount:500000,due:day})
 const payment={student_id,amount:600000,method:"Cash",day,receipt:"R1"}
 const receipt=await team.ok("payment",payment)
 assert.ok((await team.ok("payment",payment)).replay)
 const competing=await Promise.all([head,owner].map((person,i)=>person.call("payment",{...payment,amount:400000,receipt:"X"+i})))
 assert.equal(competing.filter(r=>r.error).length,1)
 await no(team.call("reverse",{id:receipt.id,day,reason:"Correction"}))
 await owner.ok("reverse",{id:receipt.id,day,reason:"Correction"})
 assert.equal((await owner.snap()).allocations.reduce((a,b)=>a+b.amount,0),1000000)
 await owner.ok("settings",{timezone:"Asia/Kolkata",include_ties:true,cross_grade:false,threshold:1})
 const expense={department_id:ops,amount:100,day,vendor:"Vendor",name:"Utility"}
 const {id}=await head.ok("operation",expense)
 await no(head.call("disburse",{id,day}));await head.ok("return",{id,note:"Check"})
 await head.ok("resubmit",{...expense,id});await head.ok("approve",{id});await head.ok("disburse",{id,day})
 const employee=await head.ok("employee",{name:"Sam",job:"Guard",department_id:pay})
 await head.ok("payroll",{department_id:pay,employee_id:employee.id,amount:500,day,allowances:100,reimbursement:50,deductions:75,period:"Jan"})
 assert.equal((await head.snap()).expenses.find(x=>x.employee_id).amount,575)
 const next=await setup("session",{starts:(year+1)+"-01-01",ends:(year+1)+"-12-31",name:"Next"})
 const nextSection=await setup("section",{name:"B",session_id:next,class_id:await setup("class",{name:"10"})})
 await owner.ok("promote",{id:e.id,section_id:nextSection,roll:"2",status:"Promoted"})
 const history=await owner.snap()
 assert.equal(history.enrollments.filter(x=>x.student_id===student_id).length,2)
 assert.equal(history.charges.length,2);assert.equal(history.results.length,1);assert.equal(history.documents.length,1)
 await owner.ok("access",{member:one.id,active:false});await no(one.call("snapshot"))
 await root.query("delete from auth.sessions where user_id=$1",[two.id]);await assert.rejects(two.snap(),/Permission denied/)
 await Promise.all(clients.splice(1).map(c=>c.end()))
 await admin.query("create database restored template school")
 const restored=await client("restored")
 assert.equal((await restored.query("select * from students")).rowCount,471)
})
