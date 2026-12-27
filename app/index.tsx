import { usePathname, useRouter } from "expo-router";
import Landing from "../src/Landing";
import SecondFactor from "../src/SecondFactor";
import { useCallback, useEffect, useState, useRef } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Pressable,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFonts,
  Manrope_500Medium,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import Feather from "@expo/vector-icons/Feather";
import type { Session } from "@supabase/supabase-js";
import {
  db,
  message,
  request,
  emptyId,
  isPasswordLink,
  clearPasswordLink,
  configurationError,
  appEnv,
  type School,
} from "../src/api";
import {
  T,
  Field,
  Button,
  blue,
  s,
  muted,
  compact,
  Banner,
  navy,
} from "../src/ui";
import SchoolSetup from "../src/SchoolSetup";
import Campus from "../src/Campus";
import Office from "../src/Office";

const web = Platform.OS === "web";
function WebGuide() {
  if (!web) return null;
  return (
    <Button
      icon="book-open"
      label="Read staff handbook"
      onPress={() =>
        void Linking.openURL(
          "https://github.com/rohit-thecoder/school-management-system/blob/main/WEB_GUIDE.md",
        )
      }
    />
  );
}
function Login({ reset, onDone }: { reset: boolean; onDone: () => void }) {
  const router = useRouter();
  const small = compact(),
    [email, setEmail] = useState(""),
    [pw, setPw] = useState(""),
    [forgot, setForgot] = useState(false);
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [sent, send] = useState(false);
  async function submit() {
    if (!db || busy) return;
    fail("");
    wait(true);
    try {
      if (!reset && !/^\S+@\S+\.\S+$/.test(email.trim()))
        throw Error("Enter your staff email address.");
      if (!forgot && pw.length < (reset ? 10 : 1))
        throw Error(
          reset ? "Use at least 10 characters." : "Enter your password.",
        );
      const result = reset
        ? await db.auth.updateUser({ password: pw })
        : forgot
          ? await db.auth.resetPasswordForEmail(email.trim(), {
              redirectTo: web ? window.location.origin : "schooloffice://",
            })
          : await db.auth.signInWithPassword({
              email: email.trim(),
              password: pw,
            });
      if (result.error) throw result.error;
      if (forgot) send(true);
      if (reset) onDone();
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }

  const logo = (
    <View
      style={[
        s.row,
        small && {
          backgroundColor: "#ffffffef",
          padding: 6,
          paddingRight: 14,
          borderRadius: 16,
        },
      ]}
    >
      <View
        style={[
          s.center,
          { backgroundColor: blue, width: 42, height: 42, borderRadius: 13 },
        ]}
      >
        <Feather name="book-open" size={24} color="white" />
      </View>
      <T size={21} bold>
        School Office
      </T>
    </View>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={web ? undefined : "padding"}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            flexDirection: small ? "column" : "row",
            padding: small ? 0 : 20,
          }}
        >
          <View
            style={{
              flex: small ? undefined : 1,
              height: small ? 252 : undefined,
              minHeight: small ? 252 : 600,
              borderRadius: small ? 0 : 24,
              overflow: "hidden",
              backgroundColor: "#c5dfff",
            }}
          >
            <View style={{ position: "absolute", inset: 0 }}>
              <Campus />
            </View>
            <View
              style={{ padding: small ? 20 : 36, alignItems: "flex-start" }}
            >
              {logo}
            </View>
          </View>
          <View
            style={[
              s.center,
              {
                flex: 1,
                paddingHorizontal: small ? 24 : 46,
                paddingVertical: small ? 28 : 54,
              },
            ]}
          >
            <View style={{ gap: 22, width: "100%", maxWidth: 397 }}>
              <View style={{ gap: 8 }}>
                <View style={s.row}>
                  <View
                    style={{ width: 24, height: 2, backgroundColor: blue }}
                  />
                  <T bold style={s.caption} color={blue}>
                    Staff portal
                    {appEnv === "development" ? " / Development" : ""}
                  </T>
                </View>
                <T size={small ? 30 : 37} bold style={{ letterSpacing: -1.4 }}>
                  {reset
                    ? "Set your password"
                    : forgot
                      ? "Reset password"
                      : "Welcome back"}
                </T>
                <T color={muted} size={15}>
                  {reset
                    ? "Use at least 10 characters for your new password."
                    : forgot
                      ? "We’ll send a recovery link to your staff email."
                      : "Sign in to your school workspace."}
                </T>
              </View>
              {!reset && (
                <Field
                  icon="mail"
                  label="Email address"
                  value={email}
                  change={setEmail}
                  email
                  placeholder="name@example.com"
                />
              )}
              {!forgot && (
                <Field
                  label={reset ? "New password" : "Password"}
                  icon="lock"
                  secret
                  value={pw}
                  change={setPw}
                  placeholder="Enter your password"
                  submit={submit}
                />
              )}
              {!reset && !forgot && (
                <Pressable
                  accessibilityRole="button"
                  style={{ alignSelf: "flex-end", marginTop: -10 }}
                  hitSlop={10}
                  onPress={() => {
                    setForgot(true);
                    fail("");
                  }}
                >
                  <T color={blue} bold size={13}>
                    Forgot password?
                  </T>
                </Pressable>
              )}
              {(!db || !!error) && (
                <Banner>{error || configurationError}</Banner>
              )}
              {sent && (
                <T color={blue}>Check your inbox for a recovery link.</T>
              )}
              <Button
                style={{ minHeight: 52 }}
                primary
                disabled={busy || !db}
                label={
                  busy
                    ? "Please wait…"
                    : reset
                      ? "Save password"
                      : forgot
                        ? "Send recovery link"
                        : "Sign in"
                }
                icon="arrow-right"
                onPress={submit}
              />
              {forgot ? (
                <Button
                  label="Back to sign in"
                  onPress={() => {
                    setForgot(false);
                    send(false);
                    fail("");
                  }}
                />
              ) : (
                <View
                  style={[
                    s.row,
                    s.center,
                    {
                      borderTopWidth: 1,
                      borderColor: "#e3eaf4",
                      paddingTop: 23,
                      marginTop: 8,
                    },
                  ]}
                >
                  <Feather name="shield" color={muted} size={16} />
                  <T color={muted} size={13}>
                    Access by staff invitation only
                  </T>
                </View>
              )}
              {!forgot && !reset && (
                <View style={{ gap: 10 }}>
                  <T bold>First time here?</T>
                  <Button
                    label="Set up school"
                    icon="home"
                    onPress={() => router.replace("/setup")}
                  />
                  <View style={s.row}>
                    <Button
                      label="Home"
                      icon="arrow-left"
                      onPress={() => router.replace("/")}
                    />
                    <WebGuide />
                  </View>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export default function Home() {
  const [fonts, fontError] = useFonts({
    Regular: Manrope_500Medium,
    Strong: Manrope_800ExtraBold,
    ...Feather.font,
  });
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [reset, setReset] = useState(isPasswordLink);
  const path = usePathname(),
    router = useRouter(),
    ticket = useRef(0);
  const [mfa, challenge] = useState(false),
    [recoveryVerified, verifiedRecovery] = useState(false);
  const currentUser = useRef<string | null>(null);
  const [schools, setSchools] = useState<School[]>(),
    [school, select] = useState<School>(),
    [error, fail] = useState("");
  useEffect(() => {
    const api = db;
    if (!api) {
      setSession(null);
      return;
    }
    const { data } = api.auth.onAuthStateChange((event, current) => {
      if (event === "PASSWORD_RECOVERY") {
        verifiedRecovery(false);
        setReset(true);
      }
      if (event === "SIGNED_OUT") {
        clearPasswordLink();
        setReset(false);
        verifiedRecovery(false);
      }
      if (currentUser.current !== (current?.user.id ?? null)) {
        currentUser.current = current?.user.id ?? null;
        ++ticket.current;
        challenge(false);
        select(undefined);
        setSchools(undefined);
      }
      setSession(current);
    });
    async function link(url: string | null | undefined) {
      if (!url) return;
      const params = new URLSearchParams(url.split("#")[1] || "");
      const access_token = params.get("access_token"),
        refresh_token = params.get("refresh_token");
      if (
        url.startsWith("schooloffice://") &&
        ["invite", "recovery"].includes(params.get("type") || "") &&
        access_token &&
        refresh_token
      ) {
        const r = await api!.auth.setSession({ access_token, refresh_token });
        if (r.error) {
          fail(r.error.message);
          return;
        }
        verifiedRecovery(false);
        setReset(true);
      }
    }
    const handler = !web
      ? Linking.addEventListener("url", (e) => link(e.url))
      : undefined;
    if (!web) Linking.getInitialURL().then(link);
    return () => {
      data.subscription.unsubscribe();
      handler?.remove();
    };
  }, []);
  const refresh = useCallback(async () => {
    const requestId = ++ticket.current;
    select(undefined);
    fail("");
    setSchools(undefined);
    try {
      const a = await request(emptyId, "me");
      if (requestId !== ticket.current) return;
      challenge(false);
      setSchools(a.schools);
      if (a.schools.length === 1) select(a.schools[0]);
    } catch (e) {
      if (requestId !== ticket.current) return;
      if (message(e) === "MFA_REQUIRED") {
        challenge(true);
        return;
      }
      challenge(false);
      fail(message(e));
    }
  }, []);
  useEffect(() => {
    if (session && !reset) void refresh();
  }, [session?.user.id, reset, refresh]);
  if ((!fonts && !fontError) || session === undefined)
    return <ActivityIndicator style={{ flex: 1 }} color={blue} />;
  if (!session && path === "/") return <Landing />;
  if (!session && path === "/setup")
    return <SchoolSetup back={() => router.replace("/login")} />;
  if (
    session &&
    reset &&
    !recoveryVerified &&
    session.user.factors?.some((f) => f.status === "verified")
  )
    return (
      <SecondFactor
        key={session.user.id}
        verified={() => verifiedRecovery(true)}
        exit={() => void db?.auth.signOut({ scope: "local" })}
      />
    );
  if (!session || reset)
    return (
      <Login
        reset={!!session && reset}
        onDone={() => {
          clearPasswordLink();
          setReset(false);
        }}
      />
    );
  if (mfa)
    return (
      <SecondFactor
        key={session.user.id}
        verified={refresh}
        exit={() => void db?.auth.signOut({ scope: "local" })}
      />
    );
  if (school)
    return (
      <Office
        school={school}
        verifyFactor={() => challenge(true)}
        key={school.id + session.user.id}
        switchSchool={
          (schools?.length ?? 0) > 1 ? () => select(undefined) : undefined
        }
      />
    );
  return (
    <SafeAreaView
      style={[
        s.center,
        s.stack,
        { flex: 1, padding: 30, backgroundColor: "white" },
      ]}
    >
      <T size={24} color={navy} bold>
        {error
          ? "Unable to load schools"
          : !schools
            ? "Loading…"
            : schools.length
              ? "Choose a school"
              : "No active school access"}
      </T>
      {error ? (
        <Banner>{error}</Banner>
      ) : (
        schools?.length === 0 && (
          <T color={muted}>
            Ask your Principal to verify your staff invitation.
          </T>
        )
      )}
      {schools?.map((o) => (
        <Button key={o.id} label={o.name} onPress={() => select(o)} primary />
      ))}
      <Button label="Retry" onPress={refresh} />
      <WebGuide />
      <Button
        label="Sign out"
        onPress={() => db?.auth.signOut({ scope: "local" })}
      />
    </SafeAreaView>
  );
}
