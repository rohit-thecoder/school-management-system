# Handoff
Starter available. Expo Router, strict TypeScript, sample section filter, fee summary and roster. No live app integration yet. Supabase foundation provisioned below.
Verified on Node 24 with npm install, npm test (2 passed), npm run typecheck and Expo export for web, Android and iOS. No device testing or signed builds.
Next follow CODEX_MASTER_PROMPT.md from step 1. Build the schema, access policies and sign-in first. All live ERP modules remain pending.

## Supabase development target
Infinetic Studios / school-management-system-dev / ap-south-1. Project ref rwrcucfisfvdmiyssghu. Do not create a duplicate project. Verify the ref before writing. Migration 20261225112927 is already applied remotely. Inspect schema and migration history before extending it. No remote resets.
Use the connected Supabase integration to fetch the publishable key for this exact project and set EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in ignored .env.local alongside EXPO_PUBLIC_SUPABASE_URL=https://rwrcucfisfvdmiyssghu.supabase.co. Never commit keys. If the integration is absent, use local development and explain how to connect it.
Existing schools and staff_memberships tables have read-only policies for active members. No client writes. Private buckets student-documents and finance-invoices need scoped policies before use. No Principal account has been provisioned. Bootstrap securely with verified owner identity, never auto-promote the first signup.

## Implementation run
- M1 inventory and requirements mapping complete. See PLAN.md. No existing owner identity or school data in development. Do not grant access without owner verification.
