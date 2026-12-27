import { randomUUID } from "expo-crypto";
import { createContext, useContext, useState, type ReactNode } from "react";
import {
  Modal,
  Pressable,
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Feather from "@expo/vector-icons/Feather";
import { request, message, type Payload, type Snapshot } from "./api";
import { paise } from "./analytics";
import { printReport, saveXlsx } from "./files";
import {
  Field,
  T,
  s,
  blue,
  muted,
  navy,
  Button,
  Banner,
  compact,
  line,
  Tag,
} from "./ui";
export type Option = { id: string; name: string };
export type Input = {
  key: string;
  label: string;
  options?: Option[];
  kind?: "amount" | "date" | "multi" | "bool" | "number";
  optional?: boolean;
  initial?: string;
};
export const f = (
  key: string,
  label: string,
  kind?: Input["kind"],
  optional = false,
  initial?: string,
): Input => ({ key, label, kind, optional, initial });
export const options = (...items: string[]) =>
  items.map((name) => ({ id: name, name }));
export const pick = (
  key: string,
  label: string,
  opts: Option[],
  optional = false,
  initial?: string,
): Input => ({ key, label, options: opts, optional, initial });
export type Dialog = {
  title: string;
  op: string;
  fields?: Input[];
  params?: Payload;
  hint?: string;
  submit?: (p: Payload) => Promise<void>;
  button?: string;
};
type Workspace = {
  d: Snapshot;
  can: (right: string) => boolean;
  form: (dialog: Dialog) => void;
  task: (fn: () => Promise<unknown>, refresh?: boolean) => Promise<void>;
  goto: (page: string) => void;
  section: (id: string) => string;
  staff: (id: string) => string;
};
export const Context = createContext<Workspace>(null!);
export const useOffice = () => useContext(Context);
export function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <View style={s.panel}>
      <View style={s.spread}>
        <T bold size={18}>
          {title}
        </T>
        {action}
      </View>
      {children}
    </View>
  );
}
export function Select({
  label,
  value,
  items,
  change,
  optional = false,
}: {
  label: string;
  value: string;
  items: Option[];
  change: (v: string) => void;
  optional?: boolean;
}) {
  const [show, set] = useState(false),
    [search, filter] = useState("");
  const list = items.filter((o) =>
    o.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <View style={{ gap: 6 }}>
      {!!label && (
        <T bold size={13}>
          {label}
        </T>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          label + " " + (items.find((x) => x.id === value)?.name || "Select")
        }
        onPress={() => set(!show)}
        style={[s.input, s.spread]}
      >
        <T style={{ flex: 1 }} color={value ? navy : muted}>
          {items.find((x) => x.id === value)?.name ||
            (!items.length
              ? "No options available"
              : optional
                ? "All / none"
                : "Select…")}
        </T>
        <Feather
          name={show ? "chevron-up" : "chevron-down"}
          size={16}
          color={muted}
        />
      </Pressable>
      {show && (
        <View
          style={{
            padding: 8,
            borderWidth: 1,
            borderColor: line,
            borderRadius: 10,
            gap: 4,
          }}
        >
          {items.length > 6 && (
            <Field
              label=""
              value={search}
              change={filter}
              placeholder={"Find " + label.toLowerCase()}
              icon="search"
            />
          )}
          <ScrollView
            style={{ maxHeight: 215 }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            {(optional
              ? [{ id: "", name: "Clear selection" }, ...list]
              : list
            ).map((x) => (
              <Pressable
                key={x.id}
                accessibilityRole="button"
                onPress={() => {
                  change(x.id);
                  set(false);
                  filter("");
                }}
                style={{
                  padding: 12,
                  backgroundColor: x.id === value ? "#eef4ff" : "white",
                }}
              >
                <T>{x.name}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
export function Editor({
  dialog,
  close,
  save,
}: {
  dialog: Dialog;
  close: () => void;
  save: (data: Payload) => Promise<void>;
}) {
  const [token] = useState(() => randomUUID());
  const fields = dialog.fields ?? [];
  const [values, set] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.initial ?? ""])),
  );
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  async function confirm() {
    if (busy) return;
    wait(true);
    fail("");
    try {
      const data: Payload = { ...dialog.params };
      if (["payroll", "operation"].includes(dialog.op)) data.token = token;
      for (const x of fields) {
        const v = values[x.key].trim();
        if (x.kind === "multi") {
          data[x.key] = v ? v.split(",") : [];
          continue;
        }
        if (x.kind === "bool") {
          data[x.key] = v === "Yes";
          continue;
        }
        if (!v) {
          if (x.optional) continue;
          throw Error(x.label + " is required");
        }
        if (
          x.kind === "date" &&
          (!/^\d{4}-\d\d-\d\d$/.test(v) ||
            isNaN(Date.parse(v)) ||
            new Date(v).toISOString().slice(0, 10) !== v)
        )
          throw Error("Use YYYY-MM-DD for " + x.label);
        if (x.kind === "number" && !/^\d+(\.\d{1,2})?$/.test(v))
          throw Error("Enter a valid number");
        data[x.key] = x.kind === "amount" ? paise(v) : v;
      }
      await save(data);
    } catch (e) {
      fail(message(e));
      wait(false);
    }
  }
  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) close();
      }}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0b1f4266" }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={[s.center, { flex: 1, padding: 14 }]}
        >
          <View
            style={[
              s.panel,
              { width: "100%", maxWidth: 530, maxHeight: "95%" },
            ]}
          >
            <View style={s.spread}>
              <T bold size={21} style={{ flex: 1 }}>
                {dialog.title}
              </T>
              <Button label="Cancel" disabled={busy} onPress={close} />
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ gap: 16, paddingBottom: 4 }}
            >
              {dialog.hint && <T color={muted}>{dialog.hint}</T>}
              {fields.map((x) => {
                const value = values[x.key],
                  change = (v: string) => set({ ...values, [x.key]: v }),
                  label = x.label + (x.optional ? " (optional)" : "");
                const selected = value.split(",").filter(Boolean);
                return x.kind === "multi" ? (
                  <View key={x.key} style={{ gap: 8 }}>
                    <T bold>{label}</T>
                    <View style={s.row}>
                      {x.options?.map((o) => (
                        <Button
                          key={o.id}
                          label={o.name}
                          primary={selected.includes(o.id)}
                          onPress={() =>
                            change(
                              (selected.includes(o.id)
                                ? selected.filter((i) => i !== o.id)
                                : [...selected, o.id]
                              ).join(","),
                            )
                          }
                        />
                      ))}
                    </View>
                  </View>
                ) : x.kind === "bool" ? (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: value === "Yes" }}
                    key={x.key}
                    style={[s.row, { minHeight: 44 }]}
                    onPress={() => change(value === "Yes" ? "No" : "Yes")}
                  >
                    <Feather
                      name={value === "Yes" ? "check-square" : "square"}
                      size={20}
                      color={blue}
                    />
                    <T>{label}</T>
                  </Pressable>
                ) : x.options ? (
                  <Select
                    key={x.key}
                    items={x.options}
                    value={value}
                    change={change}
                    label={label}
                    optional={x.optional}
                  />
                ) : (
                  <Field
                    key={x.key}
                    value={value}
                    change={change}
                    label={label}
                    email={x.key === "email"}
                    placeholder={
                      x.kind === "date"
                        ? "YYYY-MM-DD"
                        : x.kind === "amount"
                          ? "₹ 0.00"
                          : undefined
                    }
                    money={x.kind === "amount" || x.kind === "number"}
                  />
                );
              })}
            </ScrollView>
            {!!error && <Banner>{error}</Banner>}
            <Button
              primary
              label={
                busy
                  ? "Working…"
                  : (dialog.button ??
                    (fields.length ? "Save changes" : "Confirm"))
              }
              disabled={busy}
              onPress={confirm}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
export function Exports({
  title,
  values,
}: {
  title: string;
  values: string[][];
}) {
  const { d, can, task } = useOffice();
  if (!can("export") || values.length < 2) return null;
  function run(pdf: boolean) {
    void task(async () => {
      const fresh = await request<Snapshot>(d.school.id, "export");
      // Reject stale data rather than exporting an old scope after revocation.
      const comparable = (v: Snapshot) =>
        JSON.stringify({ ...v, audit_logs: undefined });
      if (
        comparable(fresh) !== comparable(d) ||
        d.audit_logs.some((a) => !fresh.audit_logs.some((b) => b.id === a.id))
      )
        throw Error("Records changed. Refresh before exporting.");
      await (pdf ? printReport : saveXlsx)(title, values);
    });
  }
  return (
    <View style={s.row}>
      <Button label="Excel" icon="download" onPress={() => run(false)} />
      <Button label="PDF" icon="printer" onPress={() => run(true)} />
    </View>
  );
}
export function Grid({
  title,
  headers,
  rows,
  open,
  tools,
  empty,
  exportable = true,
}: {
  title: string;
  headers: string[];
  rows: string[][];
  open?: (i: number) => void;
  tools?: ReactNode;
  empty?: string;
  exportable?: boolean;
}) {
  const small = compact(),
    [query, search] = useState(""),
    [order, sort] = useState(-1),
    [desc, reverse] = useState(false),
    [page, jump] = useState(0);
  const data = rows
    .map((row, i) => ({ row, i }))
    .filter((x) => x.row.join(" ").toLowerCase().includes(query.toLowerCase()));
  if (order >= 0)
    data.sort(
      (a, b) =>
        (desc ? -1 : 1) *
        a.row[order].localeCompare(b.row[order], "en", { numeric: true }),
    );
  const n = Math.max(1, Math.ceil(data.length / 12)),
    at = Math.min(n - 1, page);
  const header = (h: string, i: number) => (
    <Pressable
      key={h}
      accessibilityRole="button"
      onPress={() => {
        sort(i);
        reverse(order === i && !desc);
        jump(0);
      }}
      style={{
        flex: small ? undefined : 1,
        justifyContent: "center",
        minHeight: 44,
      }}
    >
      <T color={muted} size={12} bold>
        {h}
        {order === i ? (desc ? " ↓" : " ↑") : ""}
      </T>
    </Pressable>
  );
  return (
    <Panel title={title + " · " + data.length} action={tools}>
      {(rows.length > 0 || query !== "") && (
        <View style={s.spread}>
          <View style={s.grow}>
            <Field
              label=""
              value={query}
              change={(v) => {
                search(v);
                jump(0);
              }}
              placeholder={"Search " + title.toLowerCase()}
              icon="search"
            />
          </View>
          {exportable && (
            <Exports
              title={title}
              values={[headers, ...data.map((x) => x.row)]}
            />
          )}
        </View>
      )}
      {data.length === 0 ? (
        <View style={[s.center, { padding: 18, gap: 10 }]}>
          <Feather name="inbox" size={25} color={muted} />
          <T color={muted}>
            {query ? "No matching records" : empty || "No records yet"}
          </T>
        </View>
      ) : (
        <View>
          <View
            style={[
              s.row,
              {
                backgroundColor: "#eef3fb",
                borderRadius: 9,
                paddingHorizontal: 10,
                paddingRight: open && !small ? 38 : 10,
              },
            ]}
          >
            {headers.map(header)}
          </View>
          {data.slice(at * 12, at * 12 + 12).map(({ row, i }) => (
            <Pressable
              key={i}
              accessibilityRole={open ? "button" : undefined}
              disabled={!open}
              onPress={() => open?.(i)}
              style={({ pressed }) => [
                {
                  backgroundColor: pressed
                    ? "#edf5ff"
                    : i % 2
                      ? "#f8faff"
                      : "white",
                  paddingVertical: 16,
                  paddingHorizontal: 10,
                  borderBottomWidth: 1,
                  borderColor: "#e5ecf5",
                  gap: 10,
                },
                !small && s.row,
              ]}
            >
              {row.map((v, j) => (
                <View style={small ? s.spread : { flex: 1 }} key={j}>
                  {small && (
                    <T color={muted} size={12}>
                      {headers[j]}
                    </T>
                  )}
                  {headers[j] === "Status" ? (
                    <Tag text={v} />
                  ) : (
                    <T size={13} bold={!j} color={j ? muted : navy}>
                      {v || "—"}
                    </T>
                  )}
                </View>
              ))}
              {open &&
                (small ? (
                  <T color={blue} bold>
                    Open →
                  </T>
                ) : (
                  <Feather name="chevron-right" size={18} color={blue} />
                ))}
            </Pressable>
          ))}
          {n > 1 && (
            <View style={[s.spread, { marginTop: 16 }]}>
              <Button
                label="Previous"
                disabled={!at}
                onPress={() => jump(at - 1)}
              />
              <T>
                {at + 1} / {n}
              </T>
              <Button
                label="Next"
                disabled={at === n - 1}
                onPress={() => jump(at + 1)}
              />
            </View>
          )}
        </View>
      )}
    </Panel>
  );
}
export const Loading = () => (
  <ActivityIndicator style={{ padding: 40 }} color={blue} />
);
