# School Office handoff

## Current release candidate • 27 December 2026

Start at / for services and staff onboarding, /setup for one-time project activation or /login for an invited account. Read [RELEASE.md](RELEASE.md) for environment isolation, release commands, MFA and launch checks. Historical notes below describe earlier revisions.

- Development only. Confirmed 6 migrations through 20261226155158_staff_assurance and 3 active functions. The aggregate check returned zero schools, users and students at inspection, 2 private buckets and 0 tables without RLS in office and public. Anonymous RPC, bypass and direct student writes were false. Security advisors reported informational RLS notices for closed tables. No owner has been assigned or emailed.
- The database now checks TOTP assurance for enrolled users and supports installation-wide enforcement. The hosted development flag remains false. Roster, role and team grants require a different active non-Principal target. VP role grants are reserved to the Principal.
- Verified with Node 24, npm ci, typecheck, lint, 13 automated tests with PostgreSQL 17, all three Expo exports, two Chromium journeys and the Metro login test. The browser uses synthetic Auth with actual migrated PostgreSQL. MFA enrollment UI was exercised with a simulated challenge. The release checks rejected the development target and built an unpublished web bundle with synthetic production configuration. No signed app or device run.
- Hosted Auth check found email enabled, confirmation required, anonymous sign-ins disabled and public signups still enabled at inspection. The invitation-only database trigger remains in place. Disable new public signups in the project dashboard, then rerun npm run check:dev. Read-only checks of anonymous calls returned 401 for office_request and staff-invite, 403 for document-access and 400 for an empty school-setup request. No real invitation was attempted.
- Before any real data, provision and check a separate production project. Verify signup restrictions, SMTP, exact redirects, invitation and recovery delivery, end-to-end MFA, server access denials, signed files, restore, school-size load, signing and device behavior. Do not carry test data into production. The browser currently refreshes a scoped snapshot on focus, after changes and at 90-second intervals. Benchmark on representative data before larger deployments.

## Earlier implementation notes

The Expo starter has been replaced with a connected staff application. Four migrations are recorded in school-management-system-dev (rwrcucfisfvdmiyssghu, ap-south-1) and matched to versioned SQL. Both staff-invite and document-access are active. Hosted verification used rolled-back synthetic transactions. At the final check there were zero Auth identities, zero schools and two private buckets. No real student or financial data was used.

## Release checks still open

- A trusted administrator must verify the actual owner and school, invite the Principal and run the restricted bootstrap described in [the database guide](supabase/README.md). No identity was assumed. Without this step real staff cannot open a school.
- The hosted Auth configuration endpoint reported email verification on and anonymous sign-ins off. The hosted registration toggle remained on. The invitation trigger rejects uninvited account creation at commit. The Supabase connector has no Auth settings update tool and the Cloud browser could not start for dashboard access. Turn off public signup, set the intended Site URL, allow the app redirect URLs, configure SMTP and verify real invitation and recovery delivery before release.
- Test a real private file upload, signed download expiry, cancellation and removal over Storage HTTP. SQL scope tests and anonymous Edge denials passed. A network interruption can leave an orphan, so reconcile staged records against Storage.
- Only Expo exports and Chromium mobile-width tests were available here. Run the [Maestro flow](.maestro/staff.yaml) on Android and iOS test builds and verify secure persistence, keyboard behavior, file picking and PDF sharing. No signed builds or publication.
- Exercise isolated hosted database and object backup restoration. The synthetic template-clone test does not cover hosted backup retention or Storage bytes. The complete local Docker stack exceeded the workspace disk budget. Fresh schema tests used embedded PostgreSQL with stand-in Auth and Storage schemas.
- Review defaults with the owner. Rankings use sum earned over sum possible, include ties at tenth by default, and restrict cross-grade ranking unless enabled. Section authorization replaces individual submission review. Operating cost review is off until a threshold is set. Payments settle authorized charges oldest first. One primary guardian and one effective teacher per section are supported. The scoped workspace snapshot is paginated on the client. Load-test larger school histories before production.

## Verification after final changes

- Node 24, npm ci, npm run typecheck, npm run lint, and ESLint for the local seed script passed.
- npm test passed 9 tests including the multi-identity transaction suite. It covers 470 valid and 30 invalid rows, failed batch rollback, concurrent payments, reversals, expense retries, previous dues, historical results, delegated entry changes, RLS, session revocation and restore.
- npx expo export --platform all produced web, Android and iOS bundles. npm run journey passed with isolated Auth transport and the real SQL gateway in PostgreSQL, including a spreadsheet download and print document rendering. Mobile-width tests covered admission, file selection, preview cancellation and revocation.
- Supabase Auth and REST probes denied anonymous access to the invitation function (401), document function (403) and RPC (401). Development SQL verified the invitation update sequence, owner session, school isolation and fixture schema in rollback-only transactions. Advisors reported only informational deny-by-default RLS and unused-index findings.
- Migration 20261225142447 removed direct Storage reads so the caller cannot choose an arbitrary signing lifetime. Links are issued by the Edge function for 60 seconds. Retry references protect operations and payroll.

## Implementation run
- M1 inventory and requirements mapping complete. See PLAN.md. No existing owner identity or school data in development. Do not grant access without owner verification.
- M1–M2 database. Private gateway, verified sessions and invitations, custom roles, ceilings, assignments, enrollment, imports and storage written. Role permissions and delegation limits use arrays on roles. Enrollment scope links files and results. Department membership is explicit, without automatic inheritance. Auth signup is gated by invitation. Application and hosted verification pending.
- M3 database. Subjects belong to a session exam. Missing scores are absent rows. Dated teacher joins and weighted comparisons will be handled by the scoped client.
- M4 database. One expenses relation with separate branch checks, approval history and compensation, integer paise. School-level advisory lock serializes mutations. Charges apply on registration or rule creation. No default charges.
- First fresh replay passed on embedded PostgreSQL 17.12 with simulated auth and storage schemas, seven identities, 500-row preview, rollback/replay, direct denials, concurrent payments, corrections, promotion, storage and template restoration. This does not test GoTrue or Storage HTTP.
- Hosted migration 20261225114828 applied to development and local filename aligned to Supabase history. Security advisor only reported intentionally closed tables. Performance advisor only reported unused indexes. staff-invite deployed with explicit caller token verification via getUser before permission RPC. Generated types saved in src/database.types.ts. A hosted synthetic Principal and unrelated identity passed a rollback-only session and isolation check. No persistent school or Principal created.
- M1–M3 UI implemented in Office, Admin, Students and Results. Section authorization, admission preview/correction, file staging, dated marks and historical views use the same RPC. Excel 500-row literal-text round trip passed. App journey, hosted email flow and hardware checks pending.
- M4–M5 screens implemented for team access, fee rules, receipts and corrections, costs and disbursement, reporting, drill-down, PDF and Excel. Financial analytics tests cover leap-year and previous periods, reversals, category sums and current balances.
- M6 first pass. Three Expo exports and 9 automated tests passed. Chromium desktop and phone-size journey passed using disposable PostgreSQL with synthetic HTTP Auth. Hosted Auth settings show email verification on, anonymous access off and the public signup toggle on. Migration 20261225141937 defers the invite condition until after GoTrue writes invited_at. Anonymous RPC and invitation HTTP probes returned 401. The complete Docker stack failed to unpack the Postgres image due to disk space. No real invitation sent.

## Login diagnostics follow-up

- Reproduced the React Native Web empty text error at app/index.tsx line 147 in development. The error guard passed an empty string to View when the client was configured. Updated this guard and the corresponding dashboard filter condition to avoid raw text children.
- Removed the deprecated processLock option from src/api.ts. Session storage and automatic refresh remain enabled. Updated TypeScript from 5.9.3 to Expo's recommended ~6.0.3 and synchronized the npm lockfile.
- A fresh Metro session passed the new Chromium test for initial sign-in, blank email validation, opening recovery and returning to the login form. The only web console entry was the React DevTools information message. No account or email was used.
- Expo dependency check, strict typecheck, lint and all 9 unit and database tests passed. No hosted configuration or schema change.
- Expo exports for web, Android and iOS passed. The rebuilt web app passed the desktop and phone-width Chromium journey with synthetic accounts.

## Web-first walkthrough

- Added the [web handbook](WEB_GUIDE.md) and a login help link. The separate practice build runs Office against in-memory PGlite with synthetic identities. It uses the migration files and shared test fixtures. Switching users retains work in the tab. Reloading clears it. Invitations and private file delivery are disabled in practice.
- Chromium passed both practice entry paths on the loopback test server and the personal preview server. All nine accounts, scoped navigation, 13 and 2 student rosters, work plan handoff, a VP grant on a new school and narrow-screen navigation passed. The connected app's separate synthetic browser journey passed, along with typecheck, lint, 9 automated tests and Expo exports.
- Read-only development check found no Auth users, schools or memberships. Both Edge Functions are active and both Storage buckets are private. Email confirmation is required and anonymous login is off. Public signup still needs to be turned off in Auth settings. No hosted school or account was created. The hosted and hardware release checks above remain open. Store deployment is deferred during web review.

## Role navigation and onboarding • 26 December 2026

- Connected app is the default workflow. The old practice npm commands have been removed. Staff email is the invitee's own address. Staff now have My access, role-scoped paths and action panels. VP sees assignments and coverage. Teacher access requires a dated assignment, with a separate entry checkbox. No changes to hosted grants or school data.
- Local Node 24 checks passed for typecheck, lint, 9 tests including PostgreSQL 17 replay, Expo exports for web, Android and iOS, and two Chromium journeys. The isolated PostgreSQL fixture used TCP. Browser tests use simulated authentication and real local SQL. Verified VP grant, two teacher assignments, student registration, cross-section isolation, blocked teacher access to Principal settings, Finance Head appointment and a fee-only clerk.
- The hosted development project had zero schools, active memberships, grants, assignments or invitations at inspection. Production owner bootstrap, SMTP delivery, hosting history fallback, native device checks and remaining release checks above are still open. Do not use fictional screenshots as live credentials.

## First-school activation • 26 December 2026

The login screen now separates Set up school from Read staff handbook. Migration 20261226033630 and the school-setup Edge Function were deployed to the development project. Restricted SQL code issuance authorizes one pre-login reservation. The invited and confirmed Principal activates the first school on the verified me request. No real school, owner or email was created during testing.

Local tests passed for PostgreSQL replay and activation, two browser journeys including setup navigation, lint, TypeScript and web/Android/iOS exports. Hosted SQL privileges were inspected. The direct Edge HTTP probe timed out from the build environment. Check a real invitation, Auth redirects, SMTP, password setup and native devices before rollout. No credentials are in this repository.
