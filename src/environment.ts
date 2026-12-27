export const developmentRef = "rwrcucfisfvdmiyssghu";
export function environmentIssue(mode: string, url: string, key: string) {
  if (!["development", "production"].includes(mode))
    return "Choose development or production.";
  const hosted = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(url)?.[1];
  const loopback = /^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(url);
  if (mode === "development" && hosted !== developmentRef && !loopback)
    return "Check the development project URL. Use the designated project or local stack.";
  if (mode === "production" && (!hosted || hosted === developmentRef))
    return "Use a separate HTTPS production Supabase project.";
  if (!/^sb_publishable_[A-Za-z0-9_-]{16,}$/.test(key))
    return "Set the matching Supabase publishable key. Private and legacy keys are not accepted.";
  return "";
}
