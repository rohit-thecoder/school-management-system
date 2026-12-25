# School ERP | Codex implementation brief
Version 1. Principal-led, staff-only school management. Latest hierarchy supersedes earlier two-role drafts. No student or parent accounts. The board is a visual reference, not a runtime dependency.
[Editable architecture board](https://www.figma.com/board/ga8gBfD7HTdr2d6e3MZfrX)

## Confirmed hierarchy and scope
- Principal has school-wide management, viewing and editing rights. Grants VP access, defines roles and decides who can delete students, alter settings or delegate permissions. Avoid fixed higher/middle/lower ranks.
- Vice Principal assigns teachers to specific classes and sections by session, controls data entry, reviews staff actions and work plans, and appoints a Finance Head. Authorized staff can create classes and sections. Principal can review all records and documents.
- Class teachers maintain only assigned rosters. Support multiple sections when explicitly assigned. Teachers supply admission number, roll number, name, contacts, guardian details, academic results and documents. Support manual entry and hundreds of rows per Excel import.
- Finance Head creates departments, assigns members and subdivides student finance into multiple teams. Restrict each team to its assigned branch and students. Employee records can exist without login access.

```mermaid
flowchart TD
 P[Principal] --> VP[Vice Principal]
 VP --> T[Assigned class teachers]
 VP --> H[Finance Head]
 T --> R[Profiles, marks and files]
 H --> O[School operations]
 H --> F[Student fees]
 H --> S[Employee costs]
 F --> B[Class or section teams]
 R --> D[Principal reports]
 O --> D
 B --> D
 S --> D
```

## Data lifecycle
1. Create session, class and section. VP assigns teacher and grants entry rights. Check authority on every request including exports, bulk jobs, files and direct ID access. Prevent self-escalation and grants beyond delegated authority.
2. Validate form or Excel template. Check scope, required fields, duplicate admission IDs, roll numbers and repeated rows. Show preview, row errors and downloadable correction report. Confirm valid rows. Atomic, retry-safe registration creates profile, enrollment, fee account and audit entry. Never invent a charge when fee rules are missing.
3. Preserve permanent student ID. Store each session's enrollment, teacher assignment dates, results and charges independently. Promotions create new enrollment, preserve outstanding balances without duplicating charges. Support repeating, graduating and transferring.
4. Teacher enters exam, subject, obtained and possible marks. Validate ranges and flag missing results. Principal sees top 10 with class, section and teacher at exam time, drill-down, progress and class trends.
5. Finance teams record offline payments and due status. No payment gateway in MVP. Keep operations (utilities, furniture, maintenance, invoices), fees (charges, concessions, receipts and allocations), and staff costs (teachers, guards, salaries and reimbursements) distinct.
6. Show daily, weekly, monthly, yearly and custom charts for each branch. Compare previous period and prior year, absolute and percent changes, N/A for zero baseline. Drill down to entries. Separate posted receipts, unpaid balances, pending expenses and paid costs. Cash surplus = net receipts minus paid operations and personnel costs. Include paid and due counts, category breakdowns and export.

```mermaid
flowchart TD
 UI[Role dashboard] --> API[Authenticate and check scope]
 API --> V{Allowed?}
 V -->|No| X[Deny and log]
 V -->|Yes| M[Validate and process]
 M --> DB[(PostgreSQL and audit history)]
 M --> FS[Private document storage]
 DB --> Q[Scoped reports]
 Q --> UI
```

## Proposed engineering design
Use Expo Router, React Native and TypeScript for Android, iOS and web. Supabase Auth, PostgreSQL, private Storage, RLS, transactional RPCs and Edge Functions for privileged work. Use integer paise, INR and configurable school timezone.

Core relational model, grouped by module
- schools, users, roles, permissions, user_roles, role_permissions with delegation limits, scoped assignments and validity dates, staff plans, invites
- academic_sessions, classes, sections, teacher_assignments, students, guardians, enrollments, documents, import_batches, examinations, subjects, results
- departments with parent_id, department_members, finance_scopes, fee_structures, fee_charges, payments, payment_allocations, reversals, school_expenses, employees, staff_expenses
- approvals, audit_logs with actor, action, entity, timestamp and redacted changes. Protect history, restrict exports and use expiring file links. Back up and test restoration.
Scope queries and constraints by school. Unique admission number per school, roll per session section, result per enrollment/exam/subject. Prevent duplicate receipts and over-allocation. Use compensating entries for financial corrections.

Logical operations to map to Supabase queries, RPCs or functions
- /auth/me, /staff/invite, /roles, /roles/{id}/permissions, /assignments
- /sessions, /classes, /sections, /students, /students/import, /enrollments/promote, /documents
- /results, /rankings, /finance/departments, /finance/payments, /finance/expenses, /finance/payroll
- /analytics/finance, /analytics/academics, /audit-logs

## Proposed defaults awaiting owner review
- Use individual invitations instead of manual account creation. VP authorizes data entry by section. Confirm whether each submission also needs approval.
- Archive deleted records with restricted restoration. Confirm restore rights and financial approval thresholds.
- Calculate paid, partial and unpaid from charges minus discounts minus net allocated payments. Track overdue separately by date.
- Use total earned divided by total possible for comparable exams. Confirm cross-grade comparison, missing marks and rank-10 ties before publishing rankings.
- Confirm scope of staff plan tracking and any additional personal fields. Avoid unnecessary sensitive data.

## Delivery milestones and checks
1. Foundation and permissions. Extend Expo starter, migrations, local setup, synthetic Principal, VP and two teachers with different sections. Build a working sign-in and assigned roster view. Test that Principal sees both, teachers cannot read/write across sections by URL or API, revoked access takes effect and unauthorized role grants fail.
2. Staff invitations, role editor, assignments, class setup, student CRUD, private documents, Excel preview and promotion. Test duplicate imports, invalid rows, cross-section files and retained history.
3. Academic records and leaderboard. Test missing scores, teacher changes and historical reports.
4. Three finance branches and subteams. Test partial payments, duplicate requests, reversals, branch isolation and previous-year dues.
5. Principal dashboard, comparisons, charts, exports, activity history and approvals. Reconcile charts against source transactions.
6. Accessibility, mobile and desktop checks, integration tests, backup restore drill and deployment guide. Keep online payments, parent/student portals, biometric attendance, AI and native mobile apps outside MVP.

For subsequent sessions read PLAN.md and PROGRESS.md, implement the next unfinished milestone, verify and update progress.
