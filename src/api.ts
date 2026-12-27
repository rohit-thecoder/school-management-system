import { environmentIssue } from "./environment";
import "react-native-url-polyfill/auto";
import { AppState, Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json, Tables } from "./database.types";
export type School = Tables<"schools">;
export type Snapshot = {
  [
    K in Exclude<
      keyof Database["public"]["Tables"],
      "schools" | "teacher_assignments"
    >
  ]: Tables<K>[];
} & {
  user: string;
  principal: boolean;
  school: School;
  today: string;
  rights: string[];
  entry: string[];
  teaching: string[];
  fee_sections: string[];
  accounts: {
    id: string;
    student_id: string;
    section_id: string;
    name: string;
    admission: string;
  }[];
  teacher_assignments: (Tables<"teacher_assignments"> & { teacher: string })[];
};
export type Payload = Record<string, Json | undefined>;
export type Answer = {
  error?: string;
  id: string;
  bucket: string;
  path: string;
  schools: School[];
  errors: { row: number; reason: string }[];
};
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const web = Platform.OS === "web";
// Capture the intent before the Auth client consumes and clears the fragment.
export const appEnv = process.env.EXPO_PUBLIC_APP_ENV || "development";
export const configurationError = environmentIssue(
  appEnv,
  url ?? "",
  key ?? "",
);
function hasPasswordLink() {
  if (!web || typeof location === "undefined") return false;
  const p = new URLSearchParams(location.hash.slice(1));
  return !!(
    p.get("access_token") &&
    p.get("refresh_token") &&
    ["invite", "recovery"].includes(p.get("type") || "")
  );
}
let passwordLink = hasPasswordLink();
export function isPasswordLink() {
  return passwordLink;
}
export function clearPasswordLink() {
  passwordLink = false;
}
const storage = {
  async getItem(k: string) {
    const count = Number(await SecureStore.getItemAsync(k));
    if (!count) return null;
    const parts = await Promise.all(
      Array.from({ length: count }, (_, i) =>
        SecureStore.getItemAsync(k + "-" + i),
      ),
    );
    return parts.includes(null) ? null : parts.join("");
  },
  async setItem(k: string, v: string) {
    await storage.removeItem(k);
    const parts = v.match(/[\s\S]{1,450}/g) ?? [];
    await Promise.all(
      parts.map((p, i) => SecureStore.setItemAsync(k + "-" + i, p)),
    );
    await SecureStore.setItemAsync(k, String(parts.length));
  },
  async removeItem(k: string) {
    const count = Number(await SecureStore.getItemAsync(k));
    await SecureStore.deleteItemAsync(k);
    await Promise.all(
      Array.from({ length: count }, (_, i) =>
        SecureStore.deleteItemAsync(k + "-" + i),
      ),
    );
  },
};
export const db =
  !configurationError && url && key
    ? createClient<Database>(url, key, {
        auth: {
          storage: web ? undefined : storage,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: web,
        },
      })
    : null;
if (!web && db)
  AppState.addEventListener("change", (state) =>
    state === "active" ? db.auth.startAutoRefresh() : db.auth.stopAutoRefresh(),
  );
export async function request<T = Answer>(
  s: string,
  op: string,
  p: Payload = {},
) {
  if (!db) throw Error("Missing Supabase configuration");
  const { data, error } = await db.rpc("office_request", { s, op, p });
  if (error)
    throw Error(
      error.message === "Permission denied"
        ? "Session expired. Sign in again."
        : error.message,
    );
  const answer = data as Answer;
  if (!answer || answer.error)
    throw Error(answer?.error || "No response from school");
  return data as T;
}
export const emptyId = "00000000-0000-0000-0000-000000000000";
export function message(e: unknown) {
  return e instanceof Error ? e.message : "Request failed. Please try again.";
}
