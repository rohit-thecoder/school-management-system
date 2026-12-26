import { useState } from "react";
import {
  useFonts,
  Manrope_500Medium,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import Feather from "@expo/vector-icons/Feather";
import { ScrollView, View, ActivityIndicator } from "react-native";
import {
  Button,
  Field,
  T,
  s,
  muted,
  navy,
  paper,
  blue,
  compact,
} from "../src/ui";
import { choose, practiceSchool } from "../src/api";
import Office from "../src/Office";

export default function Practice() {
  const [loaded, fontError] = useFonts({
    Regular: Manrope_500Medium,
    Strong: Manrope_800ExtraBold,
    ...Feather.font,
  });
  const [academy, setAcademy] = useState(null),
    [actor, setActor] = useState(null),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(false);
  const small = compact();
  const [name, setName] = useState("Willow Academy");
  const enter = (person) => {
    choose(person, () => setActor(null));
    setActor(person);
  };
  async function start(populated) {
    setBusy(true);
    try {
      const next = await practiceSchool(populated, name.trim());
      setAcademy({ ...next, populated });
      enter(next.people[0]);
    } catch (e) {
      console.error(e);
      fail(true);
    } finally {
      setBusy(false);
    }
  }
  if (!loaded && !fontError) return <ActivityIndicator />;
  if (actor)
    return (
      <View style={{ flex: 1 }}>
        <View
          style={[
            s.spread,
            {
              paddingHorizontal: 16,
              paddingVertical: 8,
              backgroundColor: "#e0f1ff",
            },
          ]}
        >
          <View style={{ flex: 1, minWidth: 135 }}>
            <T bold size={13}>
              Practice · {actor.email.split("@")[0]}
            </T>
            <T color={muted} size={12}>
              {small
                ? "Fictional data only"
                : "Fictional data only. Reload resets this school."}
            </T>
          </View>
          <Button
            icon="repeat"
            label="Switch role"
            onPress={() => setActor(null)}
          />
        </View>
        <Office school={academy.school} />
      </View>
    );
  return (
    <ScrollView
      style={{ backgroundColor: paper }}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: "center",
        padding: small ? 16 : 36,
      }}
    >
      <View
        style={{ width: "100%", maxWidth: 930, alignSelf: "center", gap: 20 }}
      >
        <View style={[s.row, { gap: 12 }]}>
          <Feather name="book-open" size={26} color={blue} />
          <T bold size={20}>
            School Office
          </T>
          <T style={s.caption} color={blue} bold>
            Web practice
          </T>
        </View>
        <View
          style={{
            backgroundColor: navy,
            borderRadius: 20,
            padding: small ? 22 : 32,
            gap: 10,
          }}
        >
          <T color="#a7ceff" style={s.caption} bold>
            {academy?.school.name || "Willow Academy"}
          </T>
          <T bold color="white" size={small ? 25 : 34}>
            {academy ? "Choose a staff account" : "Explore School Office"}
          </T>
          <T color="#e3edff" size={15}>
            {academy
              ? "Changes stay with the school as you switch accounts. Each view follows its current grants, assignments and teams."
              : "Start as Principal, then switch roles to see what each team can do. Use fictional information only. Reloading the page clears all changes."}
          </T>
        </View>
        {error ? (
          <T>
            Could not load practice. Reload in an up-to-date desktop browser
            with WebAssembly enabled.
          </T>
        ) : busy ? (
          <View style={[s.panel, s.center]}>
            <ActivityIndicator color={blue} />
            <T bold>Preparing your school in this tab…</T>
          </View>
        ) : academy ? (
          <View style={[s.row, { alignItems: "stretch", gap: 12 }]}>
            {academy.people.map((p, i) => (
              <View
                key={p.id}
                style={[s.panel, { flexGrow: 1, flexBasis: 270, gap: 8 }]}
              >
                <T size={12} color={muted}>
                  {p.email}
                </T>
                <T color={muted} style={{ flex: 1 }}>
                  {academy.populated || !i
                    ? p.task
                    : "Starts with basic staff access. Use the Principal account to grant permissions."}
                </T>
                <Button
                  label={
                    academy.populated || !i ? p.label : p.email.split("@")[0]
                  }
                  onPress={() => enter(p)}
                />
              </View>
            ))}
          </View>
        ) : (
          <View style={[s.row, { alignItems: "stretch", gap: 16 }]}>
            <View style={[s.panel, { flexGrow: 1, flexBasis: 300 }]}>
              <T bold size={20}>
                Tour all nine accounts
              </T>
              <T color={muted} style={{ flex: 1 }}>
                Compare two teachers’ rosters, record a fee payment or inspect
                payroll. Use Switch role to see changes from another account.
              </T>
              <View style={s.row}>
                {["Principal", "Teachers", "Finance"].map((item) => (
                  <View
                    key={item}
                    style={[
                      s.row,
                      {
                        backgroundColor: paper,
                        borderRadius: 9,
                        padding: 9,
                        gap: 6,
                      },
                    ]}
                  >
                    <Feather name="users" size={15} color={blue} />
                    <T size={13} color={navy} bold>
                      {item}
                    </T>
                  </View>
                ))}
              </View>
              <Button
                primary
                label="Explore Willow Academy"
                icon="arrow-right"
                onPress={() => start(true)}
              />
            </View>
            <View style={[s.panel, { flexGrow: 1, flexBasis: 300 }]}>
              <T bold size={20}>
                Set up a school
              </T>
              <T color={muted} style={{ flex: 1 }}>
                Start as Principal with eight unassigned staff. Create classes,
                grant roles and assign teams.
              </T>
              <Field
                label="Practice school name"
                value={name}
                change={setName}
              />
              <Button
                disabled={!name.trim() || name.trim().length > 180}
                label="Practice setup"
                icon="plus"
                onPress={() => start(false)}
              />
            </View>
          </View>
        )}
        <T color={muted} size={13}>
          Practice runs in this tab with simulated staff identities. Email
          invitations and private file storage are disabled. Downloaded exports
          stay on your computer.
        </T>
      </View>
    </ScrollView>
  );
}
