// Public Auth settings are a limited deployment check. Keep SQL/Storage checks separate.
export function authWarnings(settings) {
  const issues = [];
  if (settings?.disable_signup !== true)
    issues.push(
      "Turn off Allow new users to sign up in Authentication > Sign In / Providers.",
    );
  if (settings?.external?.email !== true)
    issues.push("Enable the Email provider.");
  if (settings?.external?.anonymous_users !== false)
    issues.push("Disable anonymous sign-ins.");
  if (settings?.mailer_autoconfirm !== false)
    issues.push("Require email confirmation.");
  return issues;
}
