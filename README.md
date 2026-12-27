# School Office

A staff-only school ERP for web, Android and iOS. One Expo Router app uses Supabase Auth, PostgreSQL, private Storage and Edge Functions. The signed-in workspace adapts to school membership, effective roles, teacher assignments and finance teams. The connected app uses invitation-only access.

[Development and production steps](RELEASE.md) · **Start on web** · [Connected school setup, roles and daily operations](WEB_GUIDE.md). Use Node 24, `npm ci`, the Supabase configuration below and `npm run web`. Each staff member signs in individually. No account picker is part of the connected app.

[Requirements checklist](PLAN.md) · [Verification and outstanding checks](PROGRESS.md) · [Workflows](WORKFLOWS.md) · [Database and release guide](supabase/README.md)

## Development

Use Node 24 and npm. Run `npm ci` in the repository root. Copy `.env.example` to the ignored `.env.local` for a new checkout. Supply the URL and matching **publishable** key of the selected development project. The template URL points at school-management-system-dev. For a local stack replace both values with the local pair. Never include a service role key, access token or database password in Expo or Git.

Run `npm run web -- --localhost --port 3000 --clear`. Home opens first. Use /setup for the initial installation and /login for the staff portal. Use an authorized invitation link to set the initial password. For a blank project use **Set up school** on the login screen. See [first-school activation](WEB_GUIDE.md#c-create-the-first-school-on-localhost) for the administrator code and verified Principal email. For private testing, that guide also covers creating a disposable local school.

## First school session

1. Open **Classes** as Principal. Create a session with dates, then a class and its section.
2. In **Staff**, invite a colleague. After they accept and sign in, grant the Vice Principal role. Role editing controls individual permissions and which rights can be delegated. Staff logins and paid employee records are separate.
3. Assign a teacher under **Classes**. Enable entry for the required dates. Teachers can request access in **Work plans**. A VP can review a plan and change the assignment separately.
4. Use **Students** to enter an admission or download the Excel template. Preserve leading zeroes by formatting IDs and phones as text. Upload one .xlsx worksheet containing 1–1,000 rows, up to 3 MB. Inspect row errors before confirming. The correction report includes row and reason columns. Copy corrected values into the original template before retrying.
5. Select a student to edit, attach PDF, JPEG or PNG files up to 5 MB, or change enrollment. Previous balances, marks and files stay with their original enrollment. Select **All** to see past enrollments.
6. Define an exam and its required subjects in **Results**. Mark only comparable exams eligible. Record individual scores or upload a marks workbook with admission and earned columns. A missing score excludes a student from ranking. **Settings** controls cross-grade comparisons, tenth-place ties, expense approval and timezone.
7. Grant Finance Head to a staff member. In **Teams** create departments for Fees, Operations and Payroll. Assign fee teams to explicit sections. Membership does not automatically grant access to subteams.
8. Use **Student fees** to add fee rules, record concessions on individual charges and issue offline receipts. One receipt reference identifies one payment. Allocations settle the oldest authorized balances first. Open the receipt to reverse a posting. **Operations** and **Payroll** record pending costs before disbursement.
9. **Overview** compares posted entries by period and branch. Week covers seven days ending on the selected date. Month and year run through the selected date. Previous period uses the same number of days. Outstanding and pending values are current, independent of the chart. Select a bar and open a transaction for details. The export right enables Excel and print or PDF sharing.

## Verification


- `npm test` creates a temporary PostgreSQL 17 cluster using port 55132 and replays migrations. Run as a non-root user. It tests scoped transactions, RLS, competing payments, restoration and business calculations without a hosted account.
- `npm run typecheck` and `npm run lint` check the Expo application and test sources. Edge functions use Deno and are deployed separately.
- `npx expo export --platform all` builds dist for all three targets. Keep the build directory out of Git.
- `npm run journey` runs the exported web app in Chromium at desktop and mobile widths using isolated PostgreSQL on 55133. It intercepts Auth and RPC traffic, with actual SQL operations executed locally. Set CHROME_BIN to a Chromium executable if needed. SCHOOL_CAPTURE_DIR optionally saves synthetic screenshots.
- For development-only login diagnostics, run `npm run web -- --localhost --port 8090` and then `npm run test:login-dev` in a second terminal. The test opens the sign-in and recovery forms without sending an email.
- For native acceptance, install a development or preview build on a device or simulator. Run `maestro test .maestro/staff.yaml` with STAFF_EMAIL and STAFF_PASSWORD supplied privately for a disposable teacher with entry access. Verify recovery links, safe areas, keyboards, private files, sharing and printing on both platforms. Do not use a production account.

## Distribution

The EAS profiles in eas.json are unsigned configuration. Confirm the proposed bundle identifier, team ownership and signing profiles before a build. Supply only the public Expo variables for the intended environment. Use `eas build --profile preview --platform android` and the corresponding ios command on an authorized account. For web, deploy the release-web export from npm run release:web behind HTTPS with a fallback to index.html and allow the exact origin in Auth. No build publication or store submission is performed by this repository.

## Hosting role routes

Serve index.html as the fallback for app paths such as /vice-principal/classes and /teacher/students. Preserve real assets. The signed-in school snapshot determines the available pages, and PostgreSQL checks operations independently. Opening a link cannot assign a role.
