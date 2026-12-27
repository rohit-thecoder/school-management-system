import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Field, T, s, muted, blue, paper, Banner } from "./ui";
import { db, message } from "./api";
export default function SecondFactor({
  verified,
  exit,
}: {
  verified: () => void;
  exit: () => void;
}) {
  const [factor, setFactor] = useState<string>(),
    [secret, setSecret] = useState(""),
    [code, setCode] = useState("");
  const [busy, wait] = useState(true),
    [error, fail] = useState(""),
    [loaded, ready] = useState(false);
  async function load() {
    wait(true);
    fail("");
    try {
      const r = await db!.auth.mfa.listFactors();
      if (r.error) throw r.error;
      const active = r.data.totp[0];
      if (!active && r.data.all.some((f) => f.status === "verified"))
        throw Error(
          "This account uses another verification method. Contact the project administrator.",
        );
      setFactor(active?.id);
      ready(true);
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function next() {
    if (busy) return;
    wait(true);
    fail("");
    try {
      if (!factor) {
        const r = await db!.auth.mfa.enroll({
          factorType: "totp",
          issuer: "School Office",
        });
        if (r.error) throw r.error;
        setSecret(r.data.totp.secret);
        setFactor(r.data.id);
      } else {
        if (!/^\d{6}$/.test(code.trim()))
          throw Error("Enter the six digits from your authenticator.");
        const r = await db!.auth.mfa.challengeAndVerify({
          factorId: factor,
          code: code.trim(),
        });
        if (r.error) throw r.error;
        setSecret("");
        setCode("");
        verified();
      }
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
          flexGrow: 1,
          padding: 20,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View style={[s.panel, { maxWidth: 470, width: "100%", padding: 26 }]}>
          <T bold style={s.caption} color={blue}>
            School Office / Account security
          </T>
          <T bold size={25}>
            Two-step verification
          </T>
          {loaded && !factor && (
            <T color={muted}>
              Use an authenticator app on your own device. You will need it each
              time you sign in. Keep access to your recovery contact.
            </T>
          )}
          {!!secret && (
            <>
              <T>
                In your authenticator app, add a time-based account and enter
                this private setup key. Never share it or take screenshots.
              </T>
              <T bold style={{ userSelect: "text" }}>
                {secret}
              </T>
            </>
          )}
          {!!factor && (
            <Field
              label="Authenticator code"
              value={code}
              change={setCode}
              placeholder="6 digits"
              submit={next}
            />
          )}
          {!!error && <Banner>{error}</Banner>}
          <Button
            primary
            icon="shield"
            disabled={busy}
            label={
              busy
                ? "Please wait…"
                : !loaded
                  ? "Retry"
                  : factor
                    ? "Verify code"
                    : "Set up authenticator"
            }
            onPress={loaded ? next : load}
          />
          <Button label="Sign out" disabled={busy} onPress={exit} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
