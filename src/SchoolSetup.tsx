import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db, message, configurationError, appEnv } from "./api";
import { T, Button, Field, Banner, blue, muted, paper, s } from "./ui";

export default function SchoolSetup({ back }: { back: () => void }) {
  const [school, setSchool] = useState(""),
    [email, setEmail] = useState(""),
    [code, setCode] = useState("");
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [result, done] = useState("");
  const ref = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(
    process.env.EXPO_PUBLIC_SUPABASE_URL || "",
  )?.[1];
  async function submit() {
    if (!db || busy) return;
    fail("");
    wait(true);
    try {
      if (!school.trim() || school.trim().length > 180)
        throw Error("Enter a school name of up to 180 characters.");
      if (!/^\S+@\S+\.\S+$/.test(email.trim()))
        throw Error("Enter the Principal’s email address.");
      if (!/^[0-9a-f-]{36}$/.test(code.trim()))
        throw Error("Paste the one-time code from the SQL Editor.");
      const response = await db.functions.invoke("school-setup", {
        body: { school: school.trim(), email: email.trim(), code: code.trim() },
      });
      if (response.error) {
        const body = await response.error.context?.json?.().catch(() => null);
        throw Error(
          body?.message ||
            "Setup could not be confirmed. Check the project and invitation status before retrying.",
        );
      }
      setCode("");
      done(response.data.message);
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 20,
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={[
            s.panel,
            { maxWidth: 600, width: "100%", padding: 24, gap: 16 },
          ]}
        >
          <T bold color={blue} style={s.caption}>
            School Office /{" "}
            {appEnv === "production"
              ? "First installation"
              : "Development setup"}
          </T>
          <T bold size={27}>
            {result ? "Principal activation" : "Set up school"}
          </T>
          {result ? (
            <>
              <T bold>{school.trim()}</T>
              <T>{email.trim()}</T>
              <T>{result}</T>
              <T color={muted}>
                Once inside, open Staff → Invite staff. After the colleague
                signs in, use Grant role → Vice Principal.
              </T>
            </>
          ) : (
            <>
              <T color={muted}>
                For the project administrator only. This creates the first
                school when the invited Principal signs in. For an existing
                school, ask the Principal for a staff invitation.
              </T>
              <Field
                label="School name"
                value={school}
                change={setSchool}
                icon="home"
              />
              <Field
                label="Principal email"
                value={email}
                change={setEmail}
                email
                icon="mail"
              />
              <View
                style={{
                  backgroundColor: paper,
                  borderRadius: 12,
                  padding: 16,
                  gap: 10,
                }}
              >
                <T bold>Generate your one-time code</T>
                <T>
                  Run this query in your project's SQL Editor. Copy the result
                  below within 15 minutes. Generating a new code cancels any
                  pending activation.
                </T>
                <T bold color={blue} style={{ userSelect: "text" }}>
                  select office.issue_setup_code();
                </T>
                {ref && (
                  <Button
                    label="Open Supabase SQL Editor"
                    icon="external-link"
                    onPress={() =>
                      void Linking.openURL(
                        "https://supabase.com/dashboard/project/" +
                          ref +
                          "/sql/new",
                      )
                    }
                  />
                )}
              </View>
              <Field
                label="One-time setup code"
                value={code}
                change={setCode}
                secret
                icon="key"
              />
              <T color={muted}>
                Verify the email carefully. This person will have full control
                of school records. Only send to a confirmed owner.
              </T>
              {(!db || error !== "") && (
                <Banner>{error || configurationError}</Banner>
              )}
              <Button
                primary
                icon="send"
                disabled={busy || !db}
                label={busy ? "Please wait…" : "Send Principal invitation"}
                onPress={submit}
              />
            </>
          )}
          <Button label="Back to sign in" disabled={busy} onPress={back} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
