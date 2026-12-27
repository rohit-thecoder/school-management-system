# Database and release guide

## Local instance

Use Supabase CLI 3.8 or compatible with Docker and sufficient space for its Postgres image. From the repository root run `supabase start`. The local stack uses PostgreSQL 17, API port 54321 and database port 54322. The checked-in config disables open registration. Treat local status output as sensitive. Configure Expo with only the local API URL and publishable key. Use the designated hosted development project on a physical device. Localhost is allowed only on the machine running the local stack.

To initialize an empty **local** database, privately set PGPASSWORD for the local database and SCHOOL_TEST_PASSWORD to a disposable password of at least 12 characters. Run `node scripts/seed-local.mjs` and unset those variables. The script connects only to 127.0.0.1 on port 54322 and refuses existing users or schools. The SQL seed does nothing without the temporary password setting. The fixture accounts are principal, vp, teacher-a and teacher-b at example.invalid. Never install these accounts in a hosted school.

## Hosted development

The only configured hosted project is school-management-system-dev in ap-south-1, ref rwrcucfisfvdmiyssghu. Migrations are already applied there. Do not reset, reseed or replay those versions on that project.

1. Verify the project name and ref before any change. Preview the pending migration list and back up the target. Use a fresh disposable local database to replay migrations and run the tests before release.
2. For a separately authorized development release, link the intended project, inspect `supabase migration list` and `supabase db push --dry-run` before applying reviewed migrations. Deploy school-setup, staff-invite and document-access from their function folders. The latter two functions explicitly validate bearer tokens through getUser, then use the caller's session for action-specific authorization. This is why gateway legacy JWT verification is disabled. Never disable the in-function checks.
3. In Auth enable email with verification, disable public signups and anonymous accounts, set the Site URL to the exact staff web origin, and allow the web recovery origin and schooloffice:// for native recovery. Configure a transactional SMTP provider and test its delivery limits. Optionally set SCHOOL_APP_URL as a server function secret to override the invitation redirect. Leaving it unset uses the Auth Site URL. A deferred database trigger also rejects Auth insertions without invited_at at commit.
4. Keep the office schema outside the exposed Data API schemas. Direct client writes are revoked. office_request calls the private gateway for active session and membership checks. Domain tables use deny-by-default RLS. Storage allows only scoped staged uploads. For reads document-access checks authorization and signs the server-selected path for 60 seconds. Already issued links remain valid until expiry. Check for failed uploads and orphaned storage objects during maintenance.
5. Regenerate public schema types after DDL and compare with src/database.types.ts. Inspect security and performance advisors. Test direct negative requests, email invitation, recovery, revocation, file expiry and ledgers before allowing actual records.

## First Principal

Verify the school owner and email out of band. On a blank installation, complete [first-school activation](../WEB_GUIDE.md#c-create-the-first-school-on-localhost) at /setup. Only a project operator can generate a one-time code from the SQL Editor. The code expires in 15 minutes. Generating a new one cancels any pending activation. The reservation lasts seven days. The actual email link has its own Auth expiration. The invited account must confirm and sign in. After activation use Staff for all invitations.

## Production rollout

See [release instructions](../RELEASE.md). Keep the development project separate. Test TOTP on an isolated account before executing checks/require-mfa.sql in the intended project. Enrollment or verification is then required before any school data is returned. With the installation flag off, already enrolled users still need their factor. Never bypass auth by exposing the private office schema.

## Backup and recovery

Before release, verify the project's database retention and recovery options. Save encrypted, access-restricted copies of private object contents separately from Postgres, along with versioned schema and Edge configuration. Never store database dumps or file copies in the repository. Restore into an isolated, explicitly designated recovery environment with outbound email disabled. Match Auth IDs to memberships, bucket paths to document metadata, student and enrollment counts, charge allocations, net receipts and paid expenses. Re-run denial tests before considering cutover. The automated template-clone test verifies synthetic database rows only. A hosted backup and object restoration drill is separate.
