import { useEffect, useState, useRef } from "react";
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";
import {
  db,
  request,
  message,
  type School,
  type Snapshot,
  type Payload,
} from "./api";
import {
  s,
  T,
  Button,
  blue,
  paper,
  muted,
  Banner,
  compact,
  type Icon,
} from "./ui";
import { Context, Editor, Loading, type Dialog } from "./workspace";
import Admin from "./Admin";
import Students from "./Students";
import Results from "./Results";
import Finance from "./Finance";
import Overview from "./Overview";

export default function Office({
  school,
  switchSchool,
}: {
  school: School;
  switchSchool?: () => void;
}) {
  const small = compact(),
    [drawer, toggle] = useState(false),
    [page, setPage] = useState("Overview");
  const [d, set] = useState<Snapshot>(),
    [error, fail] = useState(""),
    [dialog, form] = useState<Dialog>(),
    [busy, wait] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null),
    serial = useRef(0);
  async function refresh() {
    const ticket = ++serial.current;
    try {
      const next = await request<Snapshot>(school.id, "snapshot");
      if (ticket === serial.current) {
        set(next);
        fail("");
      }
    } catch (e) {
      if (ticket === serial.current) {
        set(undefined);
        fail(message(e));
        form(undefined);
      }
    }
  }
  useEffect(() => {
    void refresh();
    const handle = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    const timer = setInterval(() => void refresh(), 90000);
    return () => {
      handle.remove();
      clearInterval(timer);
      serial.current++;
    };
  }, [school.id]);
  function goto(name: string) {
    setPage(name);
    toggle(false);
    fail("");
    scroll.current?.scrollTo({ y: 0 });
  }
  async function task(fn: () => Promise<unknown>, reload = false) {
    wait(true);
    fail("");
    try {
      await fn();
      if (reload) await refresh();
    } catch (e) {
      fail(message(e));
      scroll.current?.scrollTo({ y: 0 });
    } finally {
      wait(false);
    }
  }
  const logout = () =>
    task(async () => {
      const { error } = await db!.auth.signOut({ scope: "local" });
      if (error) throw error;
    });
  if (!d)
    return (
      <SafeAreaView style={[s.center, s.stack, { flex: 1, padding: 24 }]}>
        {error ? (
          <>
            <Banner>{error}</Banner>
            <Button label="Retry" onPress={refresh} />
            <Button label="Sign out" onPress={logout} />
          </>
        ) : (
          <Loading />
        )}
      </SafeAreaView>
    );
  const can = (r: string) => d.principal || d.rights.includes(r);
  const branch = (name: string) =>
    can("finance") || d.departments.some((x) => x.branch === name);
  const menu: [string, Icon, boolean][] = [
    ["Overview", "grid", true],
    ["Students", "users", d.teaching.length > 0 || d.principal],
    ["Results", "award", !!d.teaching.length || can("exam")],
    ["Classes", "layers", can("setup") || can("assign")],
    [
      "Staff",
      "user-check",
      ["invite", "delegate", "assign", "review"].some(can),
    ],
    ["Work plans", "clipboard", true],
    ["Teams", "briefcase", can("finance")],
    ["Student fees", "credit-card", branch("Fees")],
    ["Operations", "package", branch("Operations")],
    ["Payroll", "dollar-sign", branch("Payroll")],
    ["Activity", "activity", can("review")],
    ["Settings", "settings", can("settings")],
  ];
  const active = menu.some(([x, , show]) => show && x === page)
    ? page
    : "Overview";
  const staff = (id: string) =>
    d.staff_memberships.find((m) => m.user_id === id)?.name || id.slice(0, 8);
  const section = (id: string) => {
    const z = d.sections.find((z) => z.id === id);
    if (!z) return "Unavailable";
    return (
      d.classes.find((c) => c.id === z.class_id)?.name +
      " – " +
      z.name +
      " · " +
      d.academic_sessions.find((y) => y.id === z.session_id)?.name
    );
  };
  const role = d.principal
    ? "Principal"
    : d.roles
        .filter((r) =>
          d.user_roles.some(
            (g) =>
              g.member === d.user &&
              g.role_id === r.id &&
              (!g.expires || g.expires >= d.today),
          ),
        )
        .map((r) => r.name)
        .join(" · ") || (d.teaching.length ? "Teacher" : "Staff");
  const side = (
    <View
      style={{
        backgroundColor: "#102748",
        width: small ? "100%" : 232,
        flex: small ? 1 : undefined,
        padding: 16,
        gap: 14,
      }}
    >
      <View style={[s.row, { padding: 9, marginVertical: 8 }]}>
        <Feather name="book-open" size={25} color="#81b5ff" />
        <T bold color="white" size={19}>
          School Office
        </T>
      </View>
      <ScrollView contentContainerStyle={{ gap: 4 }}>
        {menu.map(
          ([name, icon, show]) =>
            show && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={name}
                accessibilityState={{ selected: active === name }}
                key={name}
                onPress={() => goto(name)}
                style={({ pressed }) => [
                  s.row,
                  {
                    minHeight: 46,
                    paddingHorizontal: 14,
                    borderRadius: 10,
                    gap: 14,
                    backgroundColor:
                      active === name
                        ? blue
                        : pressed
                          ? "#254775"
                          : "transparent",
                  },
                ]}
              >
                <Feather
                  name={icon}
                  size={18}
                  color={active === name ? "white" : "#b6c8e3"}
                />
                <T bold color={active === name ? "white" : "#d5e3f8"}>
                  {name}
                </T>
              </Pressable>
            ),
        )}
      </ScrollView>
      {switchSchool && <Button label="Switch school" onPress={switchSchool} />}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sign out"
        onPress={logout}
        style={[
          s.row,
          { padding: 12, borderTopWidth: 1, borderColor: "#324b6e" },
        ]}
      >
        <Feather name="log-out" size={17} color="white" />
        <T color="white">Sign out</T>
      </Pressable>
    </View>
  );
  async function save(p: Payload) {
    if (!dialog) return;
    if (dialog.submit) await dialog.submit(p);
    else await request(school.id, dialog.op, p);
    form(undefined);
    await refresh();
  }
  return (
    <Context.Provider value={{ d, can, task, form, goto, staff, section }}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: paper, flexDirection: "row" }}
      >
        {(!small || drawer) && side}
        {(!small || !drawer) && (
          <KeyboardAvoidingView
            style={{ flex: 1, minWidth: 0 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View
              style={[
                s.row,
                {
                  backgroundColor: "white",
                  paddingHorizontal: small ? 14 : 30,
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderColor: "#dee6f1",
                },
              ]}
            >
              {small && (
                <Button label="Menu" icon="menu" onPress={() => toggle(true)} />
              )}
              <View style={{ flex: 1 }}>
                <T bold size={15}>
                  {school.name}
                </T>
                <T color={muted} size={12}>
                  {role}
                </T>
              </View>
              {!small && <T color={muted}>{staff(d.user)}</T>}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Refresh"
                onPress={() => task(refresh)}
                style={[
                  s.center,
                  {
                    backgroundColor: paper,
                    width: 44,
                    height: 44,
                    borderRadius: 24,
                  },
                ]}
              >
                <Feather name="refresh-cw" color={blue} size={17} />
              </Pressable>
            </View>
            <ScrollView
              ref={scroll}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: small ? 14 : 30,
                gap: 20,
                width: "100%",
                maxWidth: 1480,
                alignSelf: "center",
                paddingBottom: 85,
              }}
            >
              <View style={s.spread}>
                <T bold size={small ? 26 : 31} style={{ letterSpacing: -1 }}>
                  {active}
                </T>
                <View style={s.row}>
                  <Feather name="calendar" color={muted} size={16} />
                  <T size={13} color={muted}>
                    {d.today}
                  </T>
                </View>
              </View>
              {!!error && <Banner>{error}</Banner>}
              {busy && <Loading />}
              <View key={active} style={s.stack}>
                {active === "Overview" ? (
                  <Overview />
                ) : active === "Students" ? (
                  <Students />
                ) : active === "Results" ? (
                  <Results />
                ) : ["Student fees", "Operations", "Payroll"].includes(
                    active,
                  ) ? (
                  <Finance page={active} />
                ) : (
                  <Admin page={active} />
                )}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        )}
        {dialog && (
          <Editor dialog={dialog} close={() => form(undefined)} save={save} />
        )}
      </SafeAreaView>
    </Context.Provider>
  );
}
