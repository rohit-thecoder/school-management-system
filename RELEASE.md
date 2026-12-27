# School Office • installation and release

## Start on development

Use Node 24 and npm in the repository root. For Windows PowerShell use the following commands.

```powershell
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
```

Keep EXPO_PUBLIC_APP_ENV=development and the template URL. Copy the matching sb_publishable_ key from Project Settings → API Keys. Never include privileged keys in Expo. The hosted development project is rwrcucfisfvdmiyssghu. Six migrations and three functions are installed. Do not reset it, replay applied SQL or load local seeds into it. The alternative local stack requires Docker and Supabase CLI 3.8.0. Run npx supabase@3.8.0 start and use its own 127.0.0.1:54321 URL and publishable key on the same computer.

```powershell
npm run verify
npm run web -- --localhost --port 3000 --clear
```

Run npm run check:dev after configuring Auth. This read-only command checks the published authentication settings with the configured project key and reports missing restrictions without printing secrets.

Set Auth Site URL and exact allowed redirect for the development site to http://localhost:3000. Enable verified email, disable public registrations and anonymous login and configure custom SMTP. In Edge Function secrets, check the optional SCHOOL_APP_URL override. Follow the [school setup and staff handbook](WEB_GUIDE.md) to activate the owner, then verify delegated staff access using approved test accounts. Use only synthetic records.

## Verify first

Run npm run build:web followed by npm run journey with Chromium installed. The local tests use disposable PostgreSQL and a simulated Auth transport. Test an actual invitation, recovery, MFA, revocation, phone layouts, storage authorization, receipt reversal, a restore and the expected roster size in development. Inspect Supabase logs and advisors. Never use a production identity in automation.

## Separate production installation

Create a separate empty project under the school's approved organization and region. Verify the project ID, backups, email sender, public HTTPS web address and administrative ownership. Back up any nonempty project. Command examples target Supabase CLI 3.8.0.

```powershell
npx supabase@3.8.0 login
$ProdRef = Read-Host "Confirmed production project ref"
if ($ProdRef -notmatch '^[a-z0-9]{20}$' -or $ProdRef -eq 'rwrcucfisfvdmiyssghu') { throw "Check project" }
npx supabase@3.8.0 migration list --remote=$ProdRef
npx supabase@3.8.0 db push --remote=$ProdRef --dry-run --skip-vault
```

Review the exact remote and migration list. Only after approval, execute the following commands individually. Stop at any error.

```powershell
npx supabase@3.8.0 db push --remote=$ProdRef --skip-vault
npx supabase@3.8.0 functions deploy school-setup staff-invite document-access --remote=$ProdRef --use-api --no-verify-jwt
npx supabase@3.8.0 migration list --remote=$ProdRef
```

The three functions implement their own authorization. The first requires an operator-issued code. The others verify the session with getUser and enforce permissions via office_request. Keep gateway settings scoped to these functions. Do not push the development Auth configuration. Use the exact production HTTPS origin, verified email, no public signups, no anonymous accounts and a tested SMTP provider. Use the schooloffice:// recovery redirect only for controlled native builds. Keep office private and both storage buckets private. Confirm TOTP enrollment, verification and an identity-checked recovery process, then execute supabase/checks/require-mfa.sql before onboarding. Execute supabase/checks/read-only.sql and check mfa_required and staff_rpc are true, private_buckets is 2, tables_without_rls is 0 and anon_rpc, bypass_allowed and direct_student_write are false.

## Build and operate

Create .env.release.local with the same three public variable names, production mode and the distinct production URL and publishable key. Run npm run check:production before npm run release:web. Fix any Auth warnings first. It isolates release variables, checks the target format and writes release-web with a project-specific connection policy. It cannot verify ownership or key matching. Use a private HTTPS staging deployment to verify that pairing. Publish only release-web to a host with SPA fallback, security headers and TLS. Netlify-style _headers and _redirects are included. Configure equivalents on other hosts. Hard refresh /teacher/students, verify staff denials, login, recovery, protected files, exports and inactivity behavior.

Use separate EAS environments for development, preview and production. Supply the matching public URL and key in each environment. The profile sets the mode and a post-install hook checks it. Verify the application identifiers and signing credentials with the owner. Test internal builds on both devices before store submission. Sign in after opening the web invite on the correct host. Never share a Principal account.

Activate the real Principal only after launch checks. Monitor Auth, function errors, slow queries and unfinished uploads. Back up Postgres and private object bytes independently. Test restoration away from live users. Retain the previous web deployment, use compatible forward schema fixes, and avoid database resets or destructive rollbacks. Review school privacy and retention requirements with the owner before processing any actual student records.
