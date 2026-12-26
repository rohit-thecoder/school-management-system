# School Office • Web handbook

Start with [a practice school](#1-try-it-on-your-computer). Then [set up a connected school](#3-register-a-connected-school) with the verified Principal. Use [the role table](#4-assign-and-remove-access) to give each person the access they need. The [technical guide](#6-how-security-works) explains where the database enforces these decisions.

## 1. Try it on your computer

On Windows, install Node.js 24 and Git. In PowerShell, open the existing school-management-system folder. Stop Expo with **Ctrl+C** if you are using the same terminal. Run each command separately.

```powershell
git pull --ff-only origin main
npm ci
npm run practice
```

For a first checkout, run `git clone https://github.com/rohit-thecoder/school-management-system.git` and `cd school-management-system` before installing dependencies. Wait for the ready message. Open **[the practice page](http://127.0.0.1:4173/practice/)** in a recent desktop browser with WebAssembly enabled. Keep PowerShell open. Stop the server with **Ctrl+C**.

This separate web test build runs the app's screens and migrations using PostgreSQL in memory inside the tab. No password, Docker, Supabase project or Expo environment file is needed. Each tab has its own records. **Reloading or closing the tab discards the school.** Files you export stay on your computer. Use only fictional data. The practice identities and session checks are simulated. Email, password recovery and private file storage require the connected app.

### Explore Willow Academy

Choose **Explore Willow Academy**. Give the local database time to load. You start on **Overview** as Principal. Use **Switch role** at the top to move between accounts without reloading. On a narrow screen, press **Menu** to open navigation.

| Practice account | Try this | What you should see initially |
| --- | --- | --- |
| Principal | Open **Students**, then **Overview** | 15 students. ₹78,000 collected less ₹8,525 operations and ₹26,500 payroll leaves ₹42,975 cash surplus. |
| Vice Principal | Open **Classes** and **Work plans** | Teacher assignments and staff plans. No Payroll menu. |
| Teacher A | Open **Students** and look for Mira Kapoor | 13 students in Grade 10 A. No Grade 10 B roster. |
| Teacher B | Open **Students** and look for Sahil Kumar | 2 students in Grade 10 B. No Grade 10 A roster. |
| Finance Head | Open **Teams** | Fees, Operations and Payroll. No full academic directory by default. |
| Fee clerk | Open **Student fees** | 13 accounts in Grade 10 A. No payroll access. |
| Operations clerk | Open **Operations** | Campus Power expense. No fee accounts. |
| Payroll clerk | Open **Payroll** | Jules Shah and payroll history. No operating costs. |
| Staff | Use **Work plans → Submit plan** | Submit a request, switch to Vice Principal and review the same plan. |

**Try removing access.** As Principal, go to **Classes → Change entry rights**, select Teacher A's assignment, set **Allow entry** to No and save. Switch to Teacher A. The roster remains visible but editing is restricted. Restore entry as Principal. A role label alone does not give or remove roster access.

## 2. Practice creating your own school

Reload the practice page. Under **Set up a school**, enter a fictional name and choose **Practice setup**. You start with one Principal and eight staff accounts that have already accepted simulated invitations. Only the Principal starts with elevated rights.

1. Open **Settings → Edit school settings**. Choose the school timezone, for example `Asia/Kolkata`. Leave the expense review threshold blank to disable review or enter zero to review every operating expense.
2. Open **Staff → Grant role**. Select `vp@example.invalid`, select **Vice Principal**, and save. Leave **Valid through** blank for an open-ended grant. Switch to **vp**. The Classes menu should now appear.
3. In **Classes**, select **Session**. Give it a name and dates that include today. Use YYYY-MM-DD. Next create **Class** named Grade 10, then **Section** named A using that class and session. Repeat for section B.
4. In **Classes → Assign teacher**, select `teacher-a@example.invalid`, section A, dates inside the session covering today and **Allow roster and marks entry → Yes**. Assign Teacher B to B. The same teacher can be assigned several sections. Each section can have only one teacher for any date.
5. Switch to **teacher-a**. In **Students → New admission**, fill the required fields with fictional data. Select **Preview admission → Confirm valid rows → Confirm**. Check the new student as Principal. Switch to **teacher-b** to check isolation.
6. Switch to **vp**. In **Staff → Grant role**, give `finance@example.invalid` the **Finance Head** role. Switch to **finance**.
7. Use **Teams → New department** to create a Fees team with section A, an Operations department and a Payroll department. Use **Add member** separately for **fees**, **operations** and **payroll**. The selector identifies each account by its example.invalid address. Test the resulting menus.

In this exercise the account picker displays account names. The current grants determine what people can actually do. If you suspend a practice user, switch back to Principal to reactivate them.

## 3. Register a connected school

The connected website is invitation-only. There is no public **Register school** button, shared admin password or role selector. A Supabase project administrator performs the initial school setup once. The Principal administers school access through the ERP afterward. Do not give ordinary staff Supabase dashboard access.

### A. Start the connected website

Use the same repository checkout with dependencies installed. For a new checkout only, copy the template if there is no local file.

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the ignored file. Get the matching publishable key from **Project Settings → API Keys**. For the designated development project the URL is `https://rwrcucfisfvdmiyssghu.supabase.co`. Never place secret keys, service-role keys, access tokens or database passwords in Expo, chat or Git.

```powershell
npm run web -- --localhost --port 3000 --clear
```

Open [the connected local website](http://localhost:3000). Keep the server running. The browser connects to the designated hosted database. Changes there can persist across sessions. Use only approved development records. Never run the local seed script against hosted infrastructure.

### B. Configure email before inviting anyone

Open [school-management-system-dev](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu). Check the project reference before every administrative operation.

1. Under **Authentication → Sign In / Providers**, enable email and confirmation, turn off new public signups and anonymous sign-ins. Keep the invitation-only database trigger enabled.
2. In [URL Configuration](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/auth/url-configuration), set the Site URL and allow the exact web redirect origin. For a single-computer test use `http://localhost:3000` and open the email on that same computer. Other people need a reachable HTTPS website. A private Cloud preview may require the owner's login. Avoid broad wildcards.
3. Check any server-side `SCHOOL_APP_URL` override for staff invitations. When absent, the Auth Site URL is used. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting ordinary staff. The default sender can restrict delivery to project team addresses. Test invitation and recovery delivery separately.

### C. Invite and verify the first Principal

1. Verify the school owner and their email through a trusted channel. In [Authentication → Users](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/auth/users), choose **Add user → Send invitation**. Use the verified email. Direct account creation can fail because the database requires an invitation.
2. The owner opens the email on the right device and uses **Set your password → Save password**. The app requires at least 10 characters. Use a unique password. **No active school access** is expected before the next step.
3. In the Users dashboard verify the confirmed address and copy its user UUID privately. In the [SQL Editor](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/sql/new), a trusted project administrator can check the exact match with this read-only query. Replace both placeholders. Escape any apostrophe inside SQL text by doubling it.

```sql
select u.id, u.email, u.email_confirmed_at, u.invited_at,
       exists (select 1 from public.staff_memberships m
               where m.user_id = u.id) as already_a_member
from auth.users u
where u.id = '<verified-user-uuid>'::uuid
  and lower(u.email) = lower('<verified-email>');
```

4. Continue only if there is exactly one matching invited and confirmed identity, the owner has been verified and `already_a_member` is false. If the person already has a school membership, investigate it first. The current bootstrap requires a new owner identity. Run this separately **once**, after replacing all three values privately.

```sql
select office.bootstrap(
  '<verified-user-uuid>'::uuid,
  '<verified-email>',
  '<approved-school-name>'
) as school_id;
```

5. Keep the returned school ID private. The transaction creates the school, active Principal membership, three starter roles and an audit event. Choose **Retry** in the app, or sign in again. Confirm the school name, Principal access and **Activity** entry. Follow section 2 using real invitations in place of the simulated staff. Do not rerun bootstrap to fix a login problem.

## 4. Assign and remove access

### Onboard a colleague

The Principal or another authorized inviter opens **Staff → Invite staff → School email → Send invitation**. The recipient follows the email and sets a password. An existing confirmed user can sign in again to accept the pending school invitation. The app checks matching email, invitation expiry and the issuer's current authority. School invitations last seven days. The email link can expire sooner. The staff member must open the app before appearing in **School staff**.

Use **Staff → Grant role** after acceptance. A new staff member has basic access, including Work plans. Staff sign in with individual email addresses at the same web page. If they have more than one active school they can choose a school. To test separate users use separate browser profiles, since tabs can share a real login.

| Assignment | Who sets it | Default effect |
| --- | --- | --- |
| Principal | Trusted administrator during bootstrap | Full school access. This is a protected membership flag. The app cannot assign it like an ordinary role. |
| Vice Principal | Principal | Invite staff, delegate within limits, assign teachers, create classes, review activity and work plans, set exams. No automatic full student or finance access. |
| Class Teacher | Principal or authorized delegate, then assign under Classes | The starter role has no permissions of its own. An active dated section assignment controls roster access. Entry is a separate switch. |
| Finance Head | Principal or default Vice Principal | All finance branches, team administration, rules and review. Reversal and export require separate permissions. |
| Fee, Operations or Payroll clerk | Principal or Finance Head under Teams | Explicit department scope. Fees require a section. Parent membership does not give access to subteams. |
| Other staff | Inviter, then authorized managers | Work plans plus any custom grants. An employee in Payroll does not automatically have a login. |

### Custom permissions

The Principal uses **Staff → New role** or selects an existing role under **Roles**. **Permissions** controls what a holder can do. **May delegate** controls which rights a holder with `delegate` can grant to others. Both the target role's permissions and its delegation list must fit the grantor's combined active limits. The default VP can delegate `finance`, `setup`, `exam` and `export`. This does not give the VP finance or export access personally. A grantor cannot grant to themselves.

| Permission | Purpose |
| --- | --- |
| invite, delegate | Send school invitations, or grant and revoke permitted roles |
| setup, assign | Create academic structure, or manage teaching assignments and entry rights |
| review, exam | Review work plans and activity, or configure exams and subjects |
| finance | Manage all finance teams, fee rules and operating expense decisions |
| export, reverse | Export permitted reports, or reverse authorized posted transactions |
| archive, restore, promote | Separate student lifecycle operations within the permitted scope |
| settings | Edit timezone, ranking rules and expense review threshold |

**Example.** Give an assigned teacher export access by creating a role with only `export` and an empty delegation list. Grant it to that teacher with an end date. Verify the permitted report and confirm another section remains inaccessible.

### Offboarding

For immediate school suspension, the Principal selects a non-Principal in **Staff → School staff** and confirms **Suspend**. For narrower changes, select a row under **Role grants** to revoke, select the assignment under **Classes** to end it, or select the member under **Teams** to remove access. Cancel outstanding invitations under **Staff → Invitations**. Review all grants before reactivation. Removing one grant leaves independent assignments and team memberships intact.

Changes are checked on the next request. Press **Refresh** in the app to update the displayed workspace. Previously downloaded files and displayed data cannot be recalled. For a compromised account suspend access, have a trusted Auth administrator revoke sessions, reset credentials and review **Activity**. Signing out of the app signs out the local session.

## 5. Run day-to-day operations

| Task | Web workflow | Check |
| --- | --- | --- |
| Admissions | In **Students** choose a section, then **New admission** or **Excel template → Import Excel**. Use one .xlsx sheet, 1–1,000 rows and at most 3 MB. Keep phone numbers and IDs as text. | Check valid and rejected counts. Use **Correction report**, fix the original template and retry only missing records. Confirming valid rows creates enrollments and fee accounts. |
| Documents | Select the student and use **Upload** in the connected app. An expense has a separate invoice area. | Use PDF, JPEG or PNG up to 5 MB. Avoid real student files in development. |
| New term | Create the new session and sections, then open the student and select **Change enrollment**. | Promote, repeat, graduate or transfer. Prior results, documents and balances stay with the original enrollment. Use **Enrollment → All** to see history. |
| Exams | In **Results**, create an exam within the session, select eligibility, then add subjects and maximum marks. An assigned teacher can use **Enter marks** or **Import marks**. | A missing score is different from zero. Only complete eligible results enter ranking. The score uses total earned divided by total possible. Review cross-grade comparisons and ties in Settings. |
| Student fees | A Finance Head or Principal uses **Student fees → New rule**. For one student use **Add charge**. Select the account, then **Record payment → Post receipt**. | Offline payments only. A ₹10,000 charge less a ₹6,000 payment leaves ₹4,000 due. Use a unique receipt number and check the original before retrying. Payments settle oldest eligible charges first. Use **Reverse receipt** for corrections. |
| Operations | Choose **Operations → New expense**. Record date, department, category, vendor and amount. | When review is required, Finance Head or Principal approves or returns it. Approval leaves it pending until **Record disbursement**. |
| Payroll | Use **Payroll → Add employee**, then **Prepare payroll**. | Check base plus allowances and reimbursements less deductions. Save pending, then record actual disbursement. Use a reversal for a paid error. |
| Reports | In **Overview** switch period, comparison and branch. Select a bar, then the transaction. Use **Excel** or **PDF** with export permission. | Compare cash received to paid costs. Outstanding fees and pending costs are current amounts. A zero comparison baseline shows N/A. Protect exported files separately. |

## 6. How security works

The connected app has no separate Express middleware server to start. Supabase Auth, the database gateway and two Edge Functions perform the server-side checks. Hiding a menu only makes navigation easier.

1. **Identity.** [app/index.tsx](app/index.tsx) handles invitations, login and recovery. [src/api.ts](src/api.ts) uses the project URL and publishable key. Supabase maintains the user session. A publishable key alone gives no staff membership.
2. **School selection.** The app calls `public.office_request` with the operation `me`. The database checks the live session, confirmation and ban status. It accepts eligible school invitations and returns active schools. A user with one school enters directly.
3. **Authorization.** The authenticated RPC passes the request to `office.run`. For school operations it checks active membership and dispatches the requested action. `office.cap` checks actual permissions and expiration, `office.delegable` checks delegation limits, `office.teach` checks dates and entry, and `office.team` and `office.fees` check finance scope. `office.snapshot` returns filtered data. Exports request a fresh authorized snapshot.
4. **Database protection.** Direct app writes to ERP tables are revoked. Row Level Security (RLS) is enabled. Limited reads allow an active member to see their own membership and school. Other domain data flows through the authorized operations. Privileged database functions perform explicit checks. Keep the `office` schema outside exposed Data API schemas. Never disable RLS to fix a missing screen.
5. **Privileged functions.** [staff-invite](supabase/functions/staff-invite/index.ts) verifies the bearer token with Auth and authorizes the invitation using the caller's session before requesting an email. [document-access](supabase/functions/document-access/index.ts) performs the same identity check, gets the allowed bucket and path from SQL, and signs a read for 60 seconds. Previously issued links can work until expiry. Privileged keys belong only on the server.
6. **Uploads and audit.** The app stages file metadata, uploads under a scoped Storage policy, then finalizes it. Keep both buckets private. Review **Activity** by actor, action and date for grants, changes and recorded denials. Consult Auth and function logs for failures outside the gateway. History is not a complete record of every page view.

### Where to inspect data

For trusted development administrators only, use [Table Editor](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/editor), [Auth Users](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/auth/users), [Storage](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/storage/buckets) and [Edge Functions](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/functions). The dashboard can show more data than staff can see. Verify access with separate staff accounts. Use the ERP for operational edits so validation and audit checks run.

| Area | Records and relationships |
| --- | --- |
| Access | `auth.users` and `auth.sessions` establish identity. `schools` and `staff_memberships` connect staff to a school. `invites`, `roles`, `user_roles`, `staff_plans` and `audit_logs` record access and activity. |
| Academics | `academic_sessions` and `classes` meet in `sections`. `teacher_assignments` define scope. `students` link to `guardians` and `enrollments`. `import_batches` tracks registration retries. `examinations`, `subjects` and `results` hold assessments. |
| Fees | `departments` and `department_members` determine team access. `fee_accounts`, `fee_structures`, `charges`, `payments`, `allocations` and `reversals` preserve posting history. Amounts are stored in integer paise. |
| Costs and files | `employees`, `expenses`, `approvals` and `expense_reversals` track Operations and Payroll. `documents` stores metadata. File bytes live in private `student-documents` and `finance-invoices` buckets. |

Use the following read-only check for a specific development school. It returns counts without listing personal information.

```sql
select s.id,
       count(*) filter (where m.active) as active_staff,
       count(*) filter (where m.active and m.principal) as active_principals
from public.schools s
left join public.staff_memberships m on m.school_id = s.id
where s.id = '<school-uuid>'::uuid
group by s.id;
```

## 7. Troubleshoot and prepare for web release

| Symptom | Next check |
| --- | --- |
| No active school access | First Principal awaiting bootstrap, wrong email or project, expired invitation, suspended membership or inviter lost permission. Correct the cause, then choose **Retry**. |
| An email never arrives | Check Auth logs, SMTP restrictions, spam and the exact email. Existing confirmed users can sign in again. Reissue a pending invitation through Staff if needed. |
| Link opens the wrong page | Verify Site URL, redirect allowlist, server override and the browser's actual port. Request a fresh link. Never share a link containing tokens. |
| Teacher sees nothing or cannot edit | Check section, session dates, school timezone, teacher assignment and entry flag. Reviewing a plan alone does not enable entry. |
| Fee clerk sees no accounts | Verify active membership in the exact Fees department with a section, enrollments and fee rules. Granting the full Finance Head role would expand access to all branches. |
| Permission denied or session expired | Refresh and sign in again. Inspect membership, current role limits, assignments, team scope and Activity. Never add privileged keys to the app. |
| Login configuration message | Verify the two public Expo variables, matching project and restart Expo with `--clear`. |
| Practice changes disappeared | Reloading resets the in-memory database. Choose the connected website for persistent records. |

Before using real personal or financial information, test a verified invitation, password recovery, role revocation, private upload, file expiry and cancellation on the actual web origin. Verify public signup is off, assess the email provider, run multi-user isolation tests and restore encrypted database and Storage backups in an isolated environment. See [release checks](PROGRESS.md) and [database procedures](supabase/README.md). Publish only a fresh, reviewed connected web export over HTTPS. Keep the practice harness out of release artifacts. Android and iOS distribution are separate later steps.
