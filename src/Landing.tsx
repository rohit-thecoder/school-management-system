import { useRef, useState } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";
import { useRouter } from "expo-router";
import Campus from "./Campus";
import { Button, T, blue, s, navy, muted, line, type Icon } from "./ui";
import { appEnv } from "./api";

const services: [Icon, string, string, string][] = [
  [
    "users",
    "Student records",
    "Register students, import class lists from Excel and carry their history into the next session.",
    "#2154cd",
  ],
  [
    "layers",
    "Staff & classes",
    "Invite colleagues, assign sections and choose who can enter or review records.",
    "#097663",
  ],
  [
    "award",
    "Academic results",
    "Enter subject marks, identify missing scores and compare results across classes.",
    "#8254b9",
  ],
  [
    "bar-chart-2",
    "School finances",
    "Track fees, operating costs and staff pay. Open the transactions behind each report.",
    "#b5501e",
  ],
];
const duties = [
  [
    "Principal",
    "Give the right people access",
    "Invite your Vice Principal and grant their role. Review academic results, finance trends and the activity log.",
    "Staff",
    "Grant role",
    "Vice Principal",
  ],
  [
    "Vice Principal",
    "Give each class a teacher",
    "Create a session, class and section. Assign a teacher for the correct dates and enable roster and marks entry.",
    "Classes",
    "Assign teacher",
    "Entry enabled",
  ],
  [
    "Teacher",
    "Bring your class roster up to date",
    "Open your assigned section. Add one student or preview an Excel batch, correct any errors and confirm the valid rows.",
    "Students",
    "New admission",
    "Preview admission",
  ],
  [
    "Finance",
    "Follow each payment",
    "The Finance Head assigns teams. A fee clerk can record payments for assigned sections and check outstanding balances.",
    "Student fees",
    "Record payment",
    "Post receipt",
  ],
];
export function Brand({ light = false }: { light?: boolean }) {
  return (
    <View style={[s.row, { gap: 10 }]}>
      <View
        style={[
          s.center,
          {
            backgroundColor: light ? "#356df7" : blue,
            borderRadius: 12,
            width: 39,
            height: 39,
          },
        ]}
      >
        <Feather name="book-open" size={22} color="white" />
      </View>
      <T
        color={light ? "white" : navy}
        size={20}
        bold
        style={{ letterSpacing: -0.8 }}
      >
        School Office
      </T>
    </View>
  );
}
export default function Landing() {
  const router = useRouter(),
    scroll = useRef<React.ComponentRef<typeof ScrollView>>(null),
    points = useRef([0, 0]);
  const { width } = useWindowDimensions(),
    slim = width < 830,
    pad = slim ? 20 : Math.min(76, width * 0.055);
  const [tab, set] = useState(0),
    role = duties[tab];
  const size = slim ? Math.min(57, width * 0.114) : Math.min(68, width * 0.049);
  const login = () => router.replace("/login"),
    setup = () => router.replace("/setup");
  const jump = (i: number) =>
    scroll.current?.scrollTo({
      y: Math.max(0, points.current[i] - 26),
      animated: true,
    });
  const wrap = {
    width: "100%" as const,
    maxWidth: 1440,
    alignSelf: "center" as const,
    paddingHorizontal: pad,
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "white" }}>
      <View style={{ borderBottomWidth: 1, borderColor: line }}>
        <View style={[wrap, s.spread, { paddingVertical: slim ? 12 : 18 }]}>
          <Brand />
          <View style={[s.row, { gap: slim ? 8 : 30 }]}>
            {!slim &&
              ["Services", "How it works"].map((label, i) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  onPress={() => jump(i)}
                >
                  <T bold>{label}</T>
                </Pressable>
              ))}
            <Button label="Sign in" icon="log-in" onPress={login} primary />
          </View>
        </View>
      </View>
      <ScrollView ref={scroll}>
        <View
          style={[
            wrap,
            {
              flexDirection: slim ? "column" : "row",
              alignItems: "center",
              paddingTop: slim ? 36 : 54,
              paddingBottom: slim ? 32 : 60,
              gap: slim ? 28 : 34,
            },
          ]}
        >
          <View
            style={{
              width: slim ? "100%" : "49%",
              alignItems: "flex-start",
              gap: slim ? 18 : 22,
            }}
          >
            <View style={[s.row, { gap: 9 }]}>
              <View
                style={{ height: 3, width: 26, backgroundColor: "#eb8d36" }}
              />
              <T style={s.caption} bold color={blue}>
                School management
              </T>
            </View>
            <View>
              <T
                bold
                size={size}
                style={{
                  lineHeight: Math.ceil(size * 1.13),
                  letterSpacing: -size * 0.052,
                }}
              >
                One school.
              </T>
              <T
                bold
                size={size}
                color={blue}
                style={{
                  lineHeight: Math.ceil(size * 1.16),
                  letterSpacing: -size * 0.052,
                }}
              >
                One workspace.
              </T>
            </View>
            <T
              color={muted}
              size={slim ? 16 : 18}
              style={{ lineHeight: 28, maxWidth: 486 }}
            >
              Bring admissions, class assignments, results and fees together.
              Each staff member sees the records they need for their work.
            </T>
            <View style={[s.row, { marginTop: 4, gap: 12 }]}>
              <Button
                primary
                icon="arrow-right"
                label="Open staff portal"
                style={{ minHeight: 52, paddingHorizontal: 20 }}
                onPress={login}
              />
              <Button
                icon="home"
                label="Set up school"
                style={{ minHeight: 52 }}
                onPress={setup}
              />
            </View>
            <View style={[s.row, { gap: 8 }]}>
              <Feather name="shield" size={15} color={muted} />
              <T size={13} color={muted}>
                Invitation-only access
              </T>
              {appEnv === "development" && (
                <T color={muted} size={13}>
                  · Development
                </T>
              )}
            </View>
          </View>
          <View
            style={{
              width: slim ? "100%" : undefined,
              flex: slim ? undefined : 1,
              aspectRatio: 1.25,
              backgroundColor: "#d8ebff",
              borderRadius: slim ? 26 : 38,
              overflow: "hidden",
            }}
          >
            <Campus />
          </View>
        </View>
        <View
          onLayout={(e) => {
            points.current[0] = e.nativeEvent.layout.y;
          }}
          style={{
            backgroundColor: "#f4f7fc",
            paddingVertical: slim ? 36 : 54,
          }}
        >
          <View style={[wrap, { gap: 24 }]}>
            <View style={{ gap: 6 }}>
              <T bold color={blue} style={s.caption}>
                Services
              </T>
              <T bold size={slim ? 26 : 34} style={{ letterSpacing: -1.2 }}>
                From admission to report card
              </T>
            </View>
            <View style={[s.row, { alignItems: "stretch", gap: 16 }]}>
              {services.map(([icon, label, desc, color], i) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  onPress={() => {
                    set([2, 1, 0, 3][i]);
                    jump(1);
                  }}
                  style={({ pressed }) => [
                    s.panel,
                    {
                      flexBasis:
                        width < 550 ? "100%" : width < 1100 ? "45%" : "22%",
                      flexGrow: 1,
                      padding: 22,
                      gap: 12,
                      borderColor: pressed ? color : line,
                    },
                  ]}
                >
                  <View style={s.spread}>
                    <View
                      style={[
                        s.center,
                        {
                          width: 46,
                          height: 46,
                          borderRadius: 15,
                          backgroundColor: color + "12",
                        },
                      ]}
                    >
                      <Feather name={icon} color={color} size={22} />
                    </View>
                    <Feather name="arrow-up-right" size={18} color={muted} />
                  </View>
                  <T bold size={18} style={{ letterSpacing: -0.45 }}>
                    {label}
                  </T>
                  <T size={14} color={muted} style={{ lineHeight: 23 }}>
                    {desc}
                  </T>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
        <View
          onLayout={(e) => {
            points.current[1] = e.nativeEvent.layout.y;
          }}
          style={[wrap, { paddingVertical: slim ? 36 : 56, gap: 22 }]}
        >
          <T bold color={blue} style={s.caption}>
            How it works
          </T>
          <View style={[s.row, { gap: 8 }]}>
            {duties.map(([name], i) => (
              <Button
                key={name}
                primary={tab === i}
                label={name}
                onPress={() => set(i)}
              />
            ))}
          </View>
          <View
            style={{
              borderRadius: 24,
              padding: slim ? 22 : 38,
              backgroundColor: navy,
              gap: 18,
            }}
          >
            <T
              bold
              color="white"
              size={slim ? 24 : 30}
              style={{ letterSpacing: -1 }}
            >
              {role[1]}
            </T>
            <T color="#d3dff4" size={16} style={{ maxWidth: 690 }}>
              {role[2]}
            </T>
            <View style={s.row}>
              {role.slice(3).map((step, i) => (
                <View key={step} style={s.row}>
                  {i > 0 && (
                    <Feather color="#91b3f9" name="chevron-right" size={16} />
                  )}
                  <T
                    bold
                    color="#ffffff"
                    style={{
                      backgroundColor: "#283e61",
                      borderRadius: 9,
                      padding: 12,
                    }}
                  >
                    {step}
                  </T>
                </View>
              ))}
            </View>
          </View>
          <View style={[s.spread, { paddingVertical: 16 }]}>
            <T color={muted}>
              New staff member? Ask your school for an invitation.
            </T>
            <Button label="Staff sign in" icon="log-in" onPress={login} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
