# School ERP workflow atlas
Read with SCHOOL_ERP.md. This is a reconstruction of the planning discussion for implementation, not a chat transcript. The earlier two-role model and Next.js/FastAPI proposal are superseded. Build one Expo Router app for web, Android and iOS with Supabase. No separate Admin, parent or student login. Staff is a category, not a universal permission. Diagrams describe target behavior, not current implementation.

## 1. Authority flows down and reports flow back
```mermaid
flowchart TD
 P[Principal] -->|Grants authority| V[Vice Principal]
 V -->|Assigns section and entry rights| T[Class teachers]
 V -->|Reviews plans and actions| S[Other staff]
 V -->|Appoints| H[Finance Head]
 H --> O[School operations]
 H --> F[Student finance]
 H --> W[Staff costs]
 F --> B[Multiple scoped teams]
 T --> R[Profiles, files and results]
 R -->|Student ID and enrollment| B
 O --> A[Financial reporting]
 W --> A
 B --> A
 A --> P
 R -->|Profiles and rankings| P
```
Principal can inspect and edit school records, set sensitive rights independently and revoke delegated access. VP runs staffing, plan reviews and assignments. Support custom roles instead of fixed higher, middle and lower tiers. Do not make the Principal manually provision every staff login.

## 2. Permission changes and onboarding
```mermaid
flowchart TD
 P[Principal defines permissions] --> D[Set delegation limits]
 D --> V[VP assigns staff]
 V --> T[Teacher and section]
 V --> H[Finance Head]
 V --> O[Other staff and tasks]
 H --> F[Branch and team members]
 T --> C{Within delegation limit?}
 F --> C
 O --> C
 C -->|No| X[Reject and log]
 C -->|Yes| I[Link verified identity to assignment]
 I --> L[Activate and audit]
 L --> R[Review, reassign or suspend]
 R --> D
```
Example acceptance test. Grant archive rights to a senior staff role while withholding settings access. Two other roles cannot archive even via direct API. Revocation must take effect on the next request. Invitations are proposed. Employees such as guards can have expenses without a login.

## 3. Authorization for every operation
```mermaid
flowchart TD
 A[Authenticate] --> B{Active school membership?}
 B -->|Yes| C{Allowed action?}
 C -->|Yes| D{Assigned record and valid dates?}
 D -->|Yes| E[Validate fields and execute]
 E --> F[Audit change and return result]
 B -->|No| X[Deny]
 C -->|No| X
 D -->|No| X
```
Apply to reads, writes, bulk jobs, reports, file downloads and exports. Teacher A assigned 10-A cannot read or alter 10-B even by changing IDs. A second explicit assignment can extend scope. Finance sees only required student identifiers and financial data. Settings, export, archive, restore, payment reversal and role grants are distinct capabilities.

## 4. Class creation and admission
```mermaid
flowchart TD
 A[VP or authorized staff] --> B[Session then class then section]
 B --> C[VP assigns teacher]
 C --> D{Entry enabled?}
 D -->|No| E[Request VP authorization]
 E -->|Granted| D
 D -->|Yes| F[Teacher opens assigned roster]
 F --> G[Individual form]
 F --> H[Excel upload]
 G --> I[Validate and preview]
 H --> I
 I --> J[Confirm registration]
 J --> K[Save student and enrollment]
 K --> L[Initialize fee account]
 K --> M[Principal directory]
```
Teacher supplies admission number, roll number, name, phone, guardians, academic data and supporting files. Proposed optional fields include DOB, photo, address, admission date, previous school and emergency contact. Minimize sensitive fields. Principal can view and correct records and open files. Never require staff to re-enter the student in finance.

## 5. Bulk import
```mermaid
flowchart TD
 A[Download section template] --> B[Upload hundreds of rows]
 B --> C[Check file size, type and columns]
 C --> D[Check scope, required values and duplicates]
 D --> E[Row errors with reasons]
 E --> F[Correct and retry]
 F --> B
 D --> G[Preview valid rows and counts]
 G --> H{Confirm valid rows?}
 H -->|No| I[Cancel without writes]
 H -->|Yes| J[Recheck permissions and commit batch]
 J -->|Failure| K[Rollback and report]
 J -->|Success| L[Audit and refresh rosters]
```
Test 500 rows with 470 valid and 30 invalid. Show exact counts. Retrying the same batch must not create duplicate profiles, enrollments or charges.

## 6. Promotion and historical data
```mermaid
flowchart TD
 A[Review current enrollment] --> B{Outcome}
 B -->|Promote or repeat| C[Close old enrollment]
 C --> D[Create next session enrollment]
 D --> E[Assign section, roll and teacher]
 E --> F[Apply new fee rules]
 B -->|Graduate or transfer| G[Close enrollment with status]
 G --> H[Permanent student history]
 F --> H
```
A student moving from 9-A to 10-B retains the same ID, past teacher, results, documents and original outstanding charges. Do not double count old dues. Keep historical teacher assignments date-effective.

## 7. Operations expenses
```mermaid
flowchart TD
 A[Utilities, furniture, maintenance or custom cost] --> B[Date, amount, vendor and private invoice]
 B --> C{Approval configured?}
 C -->|Yes| D[Finance Head review]
 D -->|Return| B
 D -->|Approve| E[Post expense]
 C -->|No| E
 E --> F[Operations ledger and report]
```

## 8. Student payments
```mermaid
flowchart TD
 A[Team selects assigned student] --> B[Charges less concessions and net payments]
 B --> C[Record offline receipt and date]
 C --> D[Allocate amount atomically]
 D --> E{Balance}
 E -->|Zero| F[Paid]
 E -->|Some paid| G[Partial]
 E -->|Nothing paid| H[Unpaid]
 F --> I[Refresh collection report]
 G --> I
 H --> I
```
No online payment gateway. Proposed manual methods include cash, cheque, bank transfer and UPI. Record receipt number and actor. ₹10,000 charged and ₹6,000 paid leaves ₹4,000 due. Overdue depends on due date. Corrections reverse the original entry. Reject duplicate and concurrent overpayments.

## 9. Staff expenses
```mermaid
flowchart TD
 A[Teacher, guard or other employee] --> B[Pay period and base amount]
 B --> C[Add allowances and reimbursements]
 C --> D[Subtract deductions]
 D --> E[Review payable amount]
 E --> F[Pending]
 F -->|Record disbursement| G[Paid with date]
 G --> H[Employee history and staff cost report]
```
Keep staff costs separate from operations. Pending payroll is excluded from paid cash expenses.

## 10. Principal financial dashboard
```mermaid
flowchart TD
 A[Operations costs] --> D[Choose period and branch]
 B[Student payments and dues] --> D
 C[Staff costs] --> D
 D --> E[Day, week, month, year or custom]
 E --> F[Compare previous period or prior year]
 F --> G[Absolute and percentage changes]
 G --> H[Trend charts and category totals]
 H --> I[Select data point]
 I --> J[Filtered transactions and supporting files]
```
Compare each department separately. Track collected money, student counts by payment status and outstanding balances separately. Display N/A for a zero comparison baseline. Net cash surplus equals net collections minus paid operating and staff costs. Support PDF and spreadsheet reports.

## 11. Results and top ten
```mermaid
flowchart TD
 T[Teacher selects section, exam and subject] --> M[Enter or import marks]
 M --> V{Valid and complete?}
 V -->|Invalid| M
 V -->|Incomplete| X[Flag for follow-up]
 V -->|Yes| C[Choose comparable results]
 C --> P[Compute percentage]
 P --> J[Join enrollment and teacher on exam date]
 J --> R[Rank by school, class or section]
 R --> L[Top ten with name, class, teacher and score]
 L --> H[Open student history and progress]
```
Show principal school-wide top ten for eligible results. Proposed scoring is sum of earned marks divided by sum of possible marks. Expose exam eligibility, missing results and ties. Never silently mix incomparable grading schemes.

## 12. Data boundary and audit
```mermaid
flowchart TD
 A[Expo web, iOS and Android] --> B[Supabase Auth]
 B --> C[Authenticated requests]
 C --> D[Postgres RLS and transactional RPCs]
 C --> E[Private storage policies]
 C --> F[Privileged Edge Functions]
 F --> D
 D --> G[School records and audit events]
 G --> H[Authorized reporting queries]
 H --> A
```
Audit actor, action, target, timestamp and minimal redacted changes. Filter by date, staff and action. Prevent ordinary users from rewriting logs. Use private files and short-lived authorized access. Stage uploads safely and clean up failed submissions.

## 13. Persistence relationships
```mermaid
erDiagram
 SCHOOLS ||--o{ STAFF_MEMBERSHIPS : includes
 STAFF_MEMBERSHIPS ||--o{ USER_ROLES : receives
 ROLES ||--o{ USER_ROLES : assigned
 ROLES ||--o{ ROLE_PERMISSIONS : grants
 PERMISSIONS ||--o{ ROLE_PERMISSIONS : defines
 STAFF_MEMBERSHIPS ||--o{ TEACHER_ASSIGNMENTS : teaches
 SECTIONS ||--o{ TEACHER_ASSIGNMENTS : scopes
 SESSIONS ||--o{ SECTIONS : contains
 CLASSES ||--o{ SECTIONS : groups
 SECTIONS ||--o{ ENROLLMENTS : contains
 STUDENTS ||--o{ ENROLLMENTS : retains
 STUDENTS ||--o{ DOCUMENTS : owns
 STUDENTS ||--o{ GUARDIANS : has
 ENROLLMENTS ||--o{ RESULTS : earns
 EXAMS ||--o{ RESULTS : assesses
 SUBJECTS ||--o{ RESULTS : covers
```

```mermaid
erDiagram
 DEPARTMENTS ||--o{ DEPARTMENTS : subdivides
 DEPARTMENTS ||--o{ DEPARTMENT_MEMBERS : includes
 STAFF_MEMBERSHIPS ||--o{ DEPARTMENT_MEMBERS : joins
 DEPARTMENTS ||--o{ OPERATING_EXPENSES : posts
 DEPARTMENTS ||--o{ STAFF_EXPENSES : records
 EMPLOYEES ||--o{ STAFF_EXPENSES : receives
 ENROLLMENTS ||--o{ CHARGES : incurs
 FEE_STRUCTURES ||--o{ CHARGES : generates
 STUDENTS ||--o{ PAYMENTS : pays
 PAYMENTS ||--o{ ALLOCATIONS : distributes
 CHARGES ||--o{ ALLOCATIONS : settles
 PAYMENTS ||--o{ REVERSALS : corrects
```
Logical target only. Inspect live schema and migrations first. Enforce school consistency across foreign keys. Use existing staff_memberships and Auth identities.

## 14. Open decisions and completion evidence
Proposed defaults pending owner review include invitation method, section-level VP authorization versus per-submission review, document and expense approvals, archive and restore rules, partial payments, cross-grade ranking and ties. Keep explicit requirements intact. Do not claim proposals were agreed. Do not add optional future modules to MVP.
Before declaring completion, map sections 1–13 to actual routes, database policies, automated tests and unresolved limitations in PLAN.md. Test live role changes, negative access, duplicate imports, promotion, partial receipts, reversals, period comparisons and historical rankings. Verify web and both native platforms separately.
