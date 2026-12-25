# School Office delivery checklist

Baseline 87a902a. Read AGENTS, master prompt, school brief, all 12 workflow flows and both ER diagrams, progress, README, Expo starter, tests and foundation migration. Verified main and the ap-south-1 dev ref. Live foundation matches the migration, no Auth users, public functions or Edge functions. Preserve existing rows and bucket privacy.

The six milestones below follow SCHOOL_ERP. W numbers trace WORKFLOWS. Master steps 1–3 map to M1–2, 4 to M2, 5 to M3, 6 to M4, 7 to M5 and 8 to M6. Each screen lives in the same Expo Router workspace at /, with sign-in gating the workspace. Boxes track acceptance evidence, including any pending checks in PROGRESS.md.

| Check | Workflow and milestone | Screen and persistence | Acceptance tests |
|---|---|---|---|
| [x] | M1 inventory and plan | schools, staff_memberships, storage.buckets, migration history | inspect grants, policies, functions and dev identity before DDL |
| [ ] | M1 W1–3,12 verified invitation only, bootstrap, recovery, persistence and revocation | Sign in, Staff, auth.users, sessions, invites, memberships, invitation Edge function | reject anonymous and unverified users, sign in, reload, reset, suspend, sign out, no first-user promotion |
| [ ] | M1 W1–3,13 Principal, VP, custom roles and ceilings | Access, roles, role_permissions, user_roles, membership | independent archive, restore, settings, delegate, export and reverse, reject self elevation, last Principal removal, excess grants and foreign IDs |
| [ ] | M1 W3,12 every read and write | scoped API, private functions, RLS, audit_logs | direct authenticated requests by Principal, VP, two teachers, revoked and expired grants, cross-school and unassigned IDs, redacted immutable logs |
| [ ] | M2 W1,2,4 staff tasks, entry permission and review | Staff, Plans, assignments, staff_plans | submit, request entry, VP review, grant, change and suspend, appoint Finance Head |
| [ ] | M2 W4,13 class setup | Academics setup, academic_sessions, classes, sections, teacher_assignments | authorized creation in order, date and multi-section checks, read-only assignment |
| [ ] | M2 W4,13 directory and admission | Students, students, guardians, enrollments, fee accounts | validate admission, roll, contact and guardian, preview, create once, edit, archive and restricted restore, no invented charges |
| [ ] | M2 W5 Excel | Import, import_batches, same registration transaction | template, size, columns, 500 rows with 470 valid, correction download, cancel, server revalidation, rollback and replay |
| [ ] | M2 W4,7,12 files | Student and expense details, documents, private buckets | validate file type and size, failed upload cleanup, scoped access, expiring downloads, reject other section and branch |
| [ ] | M2 W6 history | Student timeline, enrollments, assignments, fee_structures and charges | promote, repeat, graduate, transfer, preserve ID, prior results, files and dues once |
| [ ] | M3 W11,13 assessments | Results, examinations, subjects, results | manual or spreadsheet marks, unique enrollment/exam/subject, invalid range, incomplete list, historical teacher |
| [ ] | M3 W11 comparable progress | Rankings and student history | weighted score, eligibility, school/class/section top ten, ties, class trends and individual drill-down |
| [ ] | M4 W1–3,13 finance teams | Teams, departments, department_members and section scopes | head creates subteams, bounded membership, only minimal identifiers, deny sibling branch |
| [ ] | M4 W8,13 offline student accounts | Fees, fee_structures, charges, payments, allocations, reversals | integer paise, discount, 10000 less 6000, overdue, multiple charges, receipt, retry, competing payments and compensations |
| [ ] | M4 W7 operations and approvals | Operations, expenses, documents, review history | vendor, custom category, invoice, threshold, return, resubmit, approve, paid vs pending, immutable posting |
| [ ] | M4 W9,13 personnel | Payroll, employees and staff costs | guard without login, period, base + allowances + reimbursement − deductions, pending vs disbursed and employee history |
| [ ] | M5 W10 reports | Overview and filtered ledgers | timezone, day/week/month/year/custom, prior period/year, absolute and percent, zero baseline, categories, payment counts, dues, net receipts minus paid expenses and drill-down |
| [ ] | M5 W10–12 evidence | Audit, charts, PDF, XLSX, audit_logs | actor/action/date filters, safe spreadsheet cells, accessible values, authorized print/share/download, totals match ledgers |
| [ ] | M6 W12–14 cross platform | Expo, generated types, EAS, README | clean install, strict TS, lint, unit, Postgres integration and concurrency, web and mobile width journeys, Expo exports, native runtime checks separately |
| [ ] | M6 W14 release | development only, backup and recovery | fresh migration replay, synthetic fixture restore, advisors, Edge and Auth checks, no keys tracked, verify main after push |

Proposed defaults for validation, pending owner review. Individual invitations, section-level entry, minimal personal fields, independent archive/restore, private files immediately available to authorized staff, offline INR, configurable expense approval and ranking rules. No student, parent, standalone admin, biometric, AI or gateway features. Explicit user request for native Expo targets takes precedence over the older scope note.

### Verification ledger
M1–M4 database acceptance covered in tests/database.mjs via public.office_request, the office schema, table grant denials, and scoped_upload/scoped_download RLS. Live Auth, UI and cross-platform acceptance tracked separately. M5 and M6 in progress.
M1–M3 screens now implemented under app/index.tsx using src/Office.tsx and src/{Admin,Students,Results}.tsx. Workbook coverage lives in tests/excel.mjs. Remote smoke uses temporary claims and rollback. Email and native runtime checks remain open.
M4–M5 screens in src/Finance.tsx and src/Overview.tsx use the reconciliation functions in src/analytics.ts. See tests/analytics.mjs for comparison and ranking edge cases. M6 Chromium journeys in tests/browser.js run the exported app against isolated database sessions. Device and email acceptance remain separate.
