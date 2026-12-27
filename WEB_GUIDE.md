# School Office • Staff handbook

Open **Home → Open staff portal** for sign-in. **Set up school** opens /setup. For build steps, MFA and deployment, see [Release](RELEASE.md).

## 1. Start with an individual login

Use the connected school website. Choose **Sign in** with the email that received your invitation. A school and verified Principal must exist first. See section 3 for that one-time setup. On a narrow screen, tap **Menu**. Use separate browser profiles for different users. Do not share a Principal password.

## 2. From Principal to first admission

1. **Principal → Staff → Invite staff**. Enter the future Vice Principal’s own **Staff email**. They accept the link, set a password and open the school. Refresh to see their membership.
2. **Principal → Staff → Grant role**. Select the accepted member and **Vice Principal**. Save. Leave Valid through blank for an open-ended grant. Ask them to refresh and check **Staff**, **Classes**, **Results** and **Activity**.
3. **Vice Principal → Staff**. Repeat the invitation and grant process for each teacher. Choose **Class Teacher**. This label alone does not authorize a class.
4. **Vice Principal → Classes**. Create the academic session first with its dates. Create Grade 10 once, then add sections A and B separately using that class and session.
5. **Classes → Assign teacher**. Select the staff member, section, dates within the session and **Allow roster and marks entry**. Save. Repeat for each section. Check **Section coverage**. Use **Change entry rights** to switch an existing assignment from read-only to editing. End a previous overlapping assignment first.
6. **Teacher → My access**. Confirm the section and Entry enabled. Go to **Students → New admission**. Enter admission number, roll, name, phone, guardian and guardian phone. Choose **Preview admission → Confirm valid rows → Confirm**. Entry permission is granted for the assignment, not a separate approval for each submission.
7. **Principal → Students**. Check the student and section. Another teacher must only see their own assigned sections. Use section 5 for imports, marks and fees.

If only Overview and Work plans appear, check you opened the latest connected app. Use **My access**, verify the email, grant and expiry, and press **Refresh**. An invitation adds membership. A role, a dated teaching assignment and a finance team each serve different purposes. Revoking a role does not end a separate section assignment.

## 3. Register a connected school

The connected website is invitation-only. There is no public **Register school** button, shared admin password or role selector. A Supabase project administrator performs the initial school setup once. The Principal administers school access through the ERP afterward. Do not give ordinary staff Supabase dashboard access.

### A. Start the connected website

Use the same repository checkout with dependencies installed. For a new checkout only, copy the template if there is no local file.

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Keep `EXPO_PUBLIC_APP_ENV=development`. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the ignored file. Get the matching publishable key from **Project Settings → API Keys**. For the designated development project the URL is `https://rwrcucfisfvdmiyssghu.supabase.co`. Never place secret keys, service-role keys, access tokens or database passwords in Expo, chat or Git.

```powershell
npm run web -- --localhost --port 3000 --clear
```

Open [the connected local website](http://localhost:3000). Keep the server running. The browser connects to the designated hosted database. Changes there can persist across sessions. Use only approved development records. Never run the local seed script against hosted infrastructure.

### B. Configure email before inviting anyone

Open [school-management-system-dev](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu). Check the project reference before every administrative operation.

1. Under **Authentication → Sign In / Providers**, enable email and confirmation, turn off new public signups and anonymous sign-ins. Keep the invitation-only database trigger enabled.
2. In [URL Configuration](https://supabase.com/dashboard/project/rwrcucfisfvdmiyssghu/auth/url-configuration), set the Site URL and allow the exact web redirect origin. For a single-computer test use `http://localhost:3000` and open the email on that same computer. Other people need a reachable HTTPS website. A private Cloud preview may require the owner's login. Avoid broad wildcards.
3. Check any server-side `SCHOOL_APP_URL` override for staff invitations. When absent, the Auth Site URL is used. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) before inviting ordinary staff. The default sender can restrict delivery to project team addresses. Test invitation and recovery delivery separately.

### C. Create the first school on localhost

1. As project administrator, verify the school name and the intended Principal’s email privately. Check the redirect and mail settings in B before sending. For testing on the same machine use http://localhost:3000 as the Auth Site URL and open the invite on that computer. For a remote Principal use the deployed HTTPS URL.
2. At **Welcome back**, choose **Set up school**. **Read staff handbook** is the separate documentation link. Enter the school name and Principal email. The project administrator does not automatically receive Principal access.
3. Choose **Open Supabase SQL Editor** and run this single query as the project administrator.

```sql
select office.issue_setup_code();
```

4. Paste the result into **One-time setup code** within 15 minutes. Keep it private. Check the address and choose **Send Principal invitation**. The code is single-use. Generating a new code invalidates the previous code and cancels any pending first-school activation.
5. The Principal opens the invitation, sets a password and enters the school. For an existing confirmed invited identity, sign in directly. Only this designated, verified account can activate the school during the seven-day setup window. The email link can expire sooner. If the school already exists, setup is closed.
6. After activation, follow section 2 to invite the Vice Principal and assign staff. Do not use first-school setup to add another employee.
7. If email delivery fails, inspect Auth users, logs, sender settings and the Site URL first. A trusted project administrator may invite the same address in Supabase Auth while the pending activation remains valid. Confirm the intended recipient before resending.

For self-hosted development, apply all repository migrations and deploy the school-setup Edge Function with in-function authorization. It runs before login and validates a one-time code through a service-only database operation. Keep privileged keys out of Expo. The original console bootstrap remains a restricted alternative for trusted administrators. Do not use both paths for the same school.

## 4. Assign and remove access

### Onboard a colleague

The Principal or another authorized inviter opens **Staff → Invite staff → Staff email → Send invitation**. The recipient follows the email and sets a password. An existing confirmed user can sign in again to accept the pending school invitation. The app checks matching email, invitation expiry and the issuer's current authority. School invitations last seven days. The email link can expire sooner. The staff member must open the app before appearing in **School staff**.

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

Before using real personal or financial information, test a verified invitation, password recovery, role revocation, private upload, file expiry and cancellation on the actual web origin. Verify public signup is off, assess the email provider, run multi-user isolation tests and restore encrypted database and Storage backups in an isolated environment. See [release checks](PROGRESS.md) and [database procedures](supabase/README.md). Publish only a fresh, reviewed connected web export over HTTPS. Configure the web host to serve index.html for direct workspace links. Android and iOS distribution are separate later steps.
