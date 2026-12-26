import { useState } from "react";
import { Pressable, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import {
  type Branch,
  branches,
  categoryTotals,
  change,
  dates,
  groupPeriod,
  ledger,
  money,
  previous,
  scores,
  studentSummary,
  topTen,
  totals,
  type Range,
} from "./analytics";
import {
  Button,
  Choice,
  Field,
  T,
  s,
  blue,
  muted,
  navy,
  mint,
  compact,
  Banner,
  type Icon,
} from "./ui";
import { Exports, Grid, Panel, useOffice } from "./workspace";
import { Cost, Receipt } from "./Finance";
import { Progress } from "./Students";
const cards: { title: string; icon: Icon; color: string }[] = [
  { title: "Net collections", icon: "arrow-down-left", color: mint },
  { title: "Paid operations", icon: "package", color: blue },
  { title: "Paid staff costs", icon: "briefcase", color: "#8452be" },
  { title: "Cash surplus", icon: "trending-up", color: navy },
];
function label(range: Range) {
  return range.from === range.to ? range.from : range.from + " to " + range.to;
}
function Academics() {
  const { d, section, goto } = useOffice();
  const [student, open] = useState("");
  const latest = d.examinations
    .filter((e) => e.eligible && e.day <= d.today)
    .sort((a, b) => b.day.localeCompare(a.day))[0];
  const result = latest ? scores(d, latest.id) : [];
  const top = d.school.cross_grade ? topTen(result, d.school.include_ties) : [];
  if (student)
    return (
      <>
        <Button label="Back to rankings" onPress={() => open("")} />
        <T bold size={18}>
          {d.students.find((x) => x.id === student)?.name}
        </T>
        <Progress id={student} />
      </>
    );
  return (
    <>
      <View style={[s.row, { alignItems: "stretch" }]}>
        {[
          [
            "Students",
            d.students.filter(
              (st) =>
                !st.archived &&
                d.enrollments.some(
                  (e) => e.student_id === st.id && e.status === "Active",
                ),
            ).length,
          ],
          ["Sections", d.teaching.length],
          [
            "Incomplete results",
            latest ? result.filter((x) => x.percentage === null).length : "N/A",
          ],
        ].map(([name, n]) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            style={[s.panel, s.grow, { gap: 6 }]}
            onPress={() =>
              goto(name === "Incomplete results" ? "Results" : "Students")
            }
          >
            <T color={muted}>{name}</T>
            <T size={24} bold>
              {n}
            </T>
          </Pressable>
        ))}
      </View>
      <Grid
        title={latest ? "Top ten · " + latest.name : "Academic results"}
        tools={<Button label="View results" onPress={() => goto("Results")} />}
        headers={["Student", "Class and section", "Teacher", "Score"]}
        rows={top.map((x) => [
          x.student.name,
          section(x.section_id),
          x.teacher,
          x.percentage!.toFixed(2) + "%",
        ])}
        open={(i) => open(top[i].student_id)}
        empty={
          !latest
            ? "No comparable exam available"
            : !d.school.cross_grade
              ? "Open Results and choose a class to see its top ten."
              : "No complete results yet"
        }
      />
    </>
  );
}

function FinanceReport({ available }: { available: Branch[] }) {
  const { d, can, goto } = useOffice();
  const small = compact();
  const [listView, showList] = useState(false);
  const [mode, setMode] = useState("Month"),
    [compare, setCompare] = useState("Previous period"),
    [branch, setBranch] = useState<string>(available[0]);
  const [end, until] = useState(d.today),
    [start, since] = useState(d.today.slice(0, 7) + "-01");
  const [point, select] = useState<Range>(),
    [category, filter] = useState(""),
    [detail, open] = useState("");
  const active = available.find((x) => x === branch) ?? available[0];
  const ix = branches.indexOf(active);
  const entries = ledger(d);
  function clear() {
    select(undefined);
    filter("");
    open("");
  }
  function switchBranch(name: string) {
    clear();
    setBranch(name);
  }
  let period: Range | undefined;
  try {
    period = dates(mode, end, start);
  } catch {
    period = undefined;
  }
  const controls = (
    <View style={{ gap: 14 }}>
      <View style={s.spread}>
        <Choice
          items={["Day", "Week", "Month", "Year", "Custom"]}
          value={mode}
          choose={(name) => {
            setMode(name);
            clear();
          }}
        />
        <Choice
          items={["Previous period", "Prior year"]}
          value={compare}
          choose={setCompare}
        />
      </View>
      <View style={[s.row, { maxWidth: 580, alignItems: "flex-end" }]}>
        {mode === "Custom" && (
          <View style={s.grow}>
            <Field
              label="From"
              value={start}
              change={(v) => {
                since(v);
                clear();
              }}
              placeholder="YYYY-MM-DD"
            />
          </View>
        )}
        <View style={s.grow}>
          <Field
            label="Through"
            icon="calendar"
            value={end}
            change={(v) => {
              until(v);
              clear();
            }}
            placeholder="YYYY-MM-DD"
          />
        </View>
        <Button
          label="Today"
          onPress={() => {
            until(d.today);
            clear();
          }}
        />
      </View>
    </View>
  );
  if (!period)
    return (
      <>
        {controls}
        <Banner>Enter a valid date range using YYYY-MM-DD.</Banner>
      </>
    );
  if (detail)
    return (
      <>
        <Button
          icon="arrow-left"
          label="Back to report"
          onPress={() => open("")}
        />
        {active === "Fees" ? <Receipt id={detail} /> : <Cost id={detail} />}
      </>
    );
  const prior = previous(period, compare === "Prior year");
  const current = totals(entries, period),
    before = totals(entries, prior);
  const visible = cards
    .map((_, i) => i)
    .filter((i) =>
      i === 3 ? can("finance") : available.includes(branches[i]),
    );
  const buckets = groupPeriod(period, entries);
  const priorBuckets = groupPeriod(prior, entries);
  const max = Math.max(
    1,
    ...[...buckets, ...priorBuckets].map((b) => Math.abs(b.values[ix])),
  );

  const scope = point ?? period;
  const transactions = entries.filter(
    (x) => x.branch === active && x.day >= scope.from && x.day <= scope.to,
  );
  const categories = categoryTotals(transactions);
  const filtered = transactions.filter(
    (x) => !category || x.category === category,
  );
  const summary = studentSummary(d);
  const pending = d.expenses.filter(
    (x) =>
      !x.paid &&
      x.status !== "Returned" &&
      (x.employee_id ? "Payroll" : "Operations") === active,
  );
  const pendingSum = pending.reduce((n, e) => n + e.amount!, 0);
  const exportRows = [
    ["Measure", label(period), label(prior), "Change"],
    ...visible.map((i) => [
      cards[i].title,
      money(current[i]),
      money(before[i]),
      change(current[i], before[i]),
    ]),
    [active, "As of " + d.today],
    ...(active === "Fees"
      ? Object.entries(summary).map(([key, v]) => [
          key,
          key === "due" ? money(v) : String(v),
        ])
      : [["Pending", money(pendingSum)]]),
    ["From", "Through", active],
    ...buckets.map((b) => [b.from, b.to, money(b.values[ix])]),
  ];
  return (
    <>
      {controls}
      <View style={s.spread}>
        <T color={muted} size={13}>
          {label(period)} · Compared with {label(prior)}
        </T>
        <Exports title="Financial overview" values={exportRows} />
      </View>
      <View style={[s.row, { alignItems: "stretch" }]}>
        {visible.map((i) => {
          const { title, icon, color } = cards[i];
          return (
            <Pressable
              key={i}
              disabled={i === 3}
              accessibilityRole={i === 3 ? undefined : "button"}
              accessibilityLabel={title + " " + money(current[i])}
              onPress={() => switchBranch(branches[i])}
              style={[
                s.panel,
                {
                  flexGrow: 1,
                  flexBasis: small ? 145 : 188,
                  padding: 16,
                  gap: 10,
                  backgroundColor: i === 3 ? navy : "white",
                  borderColor: i === ix ? color : "#dde5f0",
                },
              ]}
            >
              <View style={s.spread}>
                <T size={13} color={i === 3 ? "#d7e7ff" : muted}>
                  {title}
                </T>
                <View
                  style={[
                    s.center,
                    {
                      width: 31,
                      height: 31,
                      backgroundColor: i === 3 ? "#2b466b" : color + "12",
                      borderRadius: 10,
                    },
                  ]}
                >
                  <Feather
                    name={icon}
                    color={i === 3 ? "white" : color}
                    size={17}
                  />
                </View>
              </View>
              <T bold size={small ? 20 : 24} color={i === 3 ? "white" : navy}>
                {money(current[i])}
              </T>
              <T color={i === 3 ? "#bfd4f5" : muted} size={12}>
                {change(current[i], before[i])}
              </T>
            </Pressable>
          );
        })}
      </View>
      <Panel
        title="Cash movement"
        action={
          <Choice items={available} value={active} choose={switchBranch} />
        }
      >
        <View style={s.spread}>
          <View style={s.row}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                backgroundColor: cards[ix].color,
              }}
            />
            <T size={12}>Selected period</T>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                backgroundColor: "#bacce4",
              }}
            />
            <T size={12}>{compare}</T>
          </View>
          <Button
            label={listView ? "Show chart" : "Show values"}
            icon={listView ? "bar-chart-2" : "list"}
            onPress={() => showList(!listView)}
          />
        </View>
        {listView || small ? (
          buckets.map((b) => {
            const value = b.values[ix],
              name = label(b);
            return (
              <Pressable
                key={b.from}
                accessibilityRole="button"
                accessibilityLabel={name + " " + money(value)}
                accessibilityState={{ selected: point?.from === b.from }}
                onPress={() => {
                  select(b.from === point?.from ? undefined : b);
                  filter("");
                }}
                style={{
                  minHeight: 44,
                  gap: 7,
                  justifyContent: "center",
                  backgroundColor:
                    point?.from === b.from ? "#eef5ff" : undefined,
                }}
              >
                <View style={s.spread}>
                  <T size={13} color={muted}>
                    {name}
                  </T>
                  <T bold>{money(value)}</T>
                </View>
                <View
                  style={{
                    height: 9,
                    borderRadius: 6,
                    backgroundColor: "#edf2f9",
                  }}
                >
                  <View
                    style={{
                      height: 9,
                      width: ((Math.abs(value) * 100) / max +
                        "%") as `${number}%`,
                      backgroundColor: value < 0 ? "#c04a4a" : cards[ix].color,
                      borderRadius: 6,
                    }}
                  />
                </View>
              </Pressable>
            );
          })
        ) : (
          <View style={{ gap: 10 }}>
            <View style={{ height: 192, flexDirection: "row", gap: 5 }}>
              {[0, 1, 2, 3, 4].map((n) => (
                <View
                  key={n}
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 24 + n * 40,
                    height: 1,
                    backgroundColor: "#e5edf7",
                  }}
                />
              ))}
              {buckets.map((b, i) => {
                const v = b.values[ix],
                  base = priorBuckets[i]?.values[ix],
                  selected = point?.from === b.from;
                const date = new Date(b.from + "T00:00:00Z").toLocaleDateString(
                  "en-GB",
                  { day: "numeric", month: "short", timeZone: "UTC" },
                );
                return (
                  <Pressable
                    key={b.from}
                    accessibilityRole="button"
                    accessibilityLabel={label(b) + " " + money(v)}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      select(selected ? undefined : b);
                      filter("");
                    }}
                    style={({ pressed }) => ({
                      flex: 1,
                      justifyContent: "flex-end",
                      alignItems: "center",
                      gap: 6,
                      borderRadius: 8,
                      backgroundColor:
                        pressed || selected ? "#edf4ff" : "transparent",
                    })}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        gap: 3,
                        alignItems: "flex-end",
                        justifyContent: "center",
                        width: "100%",
                      }}
                    >
                      {base !== undefined && (
                        <View
                          style={{
                            width: "27%",
                            maxWidth: 26,
                            height: Math.max(2, (Math.abs(base) * 155) / max),
                            backgroundColor: "#bacce4",
                            borderRadius: 5,
                          }}
                        />
                      )}
                      <View
                        style={{
                          width: "27%",
                          maxWidth: 26,
                          height: Math.max(2, (Math.abs(v) * 155) / max),
                          backgroundColor: v < 0 ? "#bc3945" : cards[ix].color,
                          borderRadius: 5,
                        }}
                      />
                    </View>
                    <T size={11} color={muted}>
                      {date}
                    </T>
                  </Pressable>
                );
              })}
            </View>
            <T color={muted} size={13}>
              {point
                ? label(point) + " · " + money(totals(entries, point)[ix])
                : "Select a bar to filter transactions below. Red indicates net reversals."}
            </T>
          </View>
        )}
      </Panel>
      <Panel
        title={active === "Fees" ? "Current balances" : "Pending costs"}
        action={
          <Button
            label="Open ledger"
            icon="arrow-up-right"
            onPress={() => goto(active === "Fees" ? "Student fees" : active)}
          />
        }
      >
        {active === "Fees" ? (
          <>
            <T bold size={23}>
              {money(summary.due)} outstanding
            </T>
            <View style={s.row}>
              {(["Paid", "Partial", "Unpaid", "Overdue"] as const).map((k) => (
                <View key={k} style={{ flexBasis: 100, flexGrow: 1 }}>
                  <T color={muted}>{k}</T>
                  <T bold size={20}>
                    {summary[k]}
                  </T>
                </View>
              ))}
            </View>
            <T size={12} color={muted}>
              Students with charges across authorized sessions, as of {d.today}.
              Overdue can include partial and unpaid balances.
            </T>
          </>
        ) : (
          <T bold size={20}>
            {money(pendingSum)} · {pending.length} awaiting approval or payment
          </T>
        )}
      </Panel>
      <Panel
        title={"Breakdown · " + label(scope)}
        action={
          (point || !!category) && (
            <Button label="Clear filters" onPress={clear} />
          )
        }
      >
        {categories.length ? (
          <View style={s.row}>
            {categories.map(([key, total]) => (
              <Button
                key={key}
                label={key + " · " + money(total)}
                primary={category === key}
                onPress={() => filter(category === key ? "" : key)}
              />
            ))}
          </View>
        ) : (
          <T color={muted}>No posted entries in this range.</T>
        )}
      </Panel>
      <Grid
        title={active + " transactions"}
        headers={["Date", "Description", "Category", "Amount"]}
        rows={filtered.map((e) => [
          e.day,
          e.detail,
          e.category,
          money(e.amount),
        ])}
        open={(i) => open(filtered[i].id)}
      />
    </>
  );
}
export default function Overview() {
  const { d, can, goto, section } = useOffice();
  const available = branches.filter(
    (b) => can("finance") || d.departments.some((x) => x.branch === b),
  );
  const academic = !!d.teaching.length || d.principal;
  return (
    <>
      <View
        style={[
          s.panel,
          { backgroundColor: "#e8efff", borderColor: "#ccdafa", padding: 22 },
        ]}
      >
        <T size={11} bold color={blue} style={{ letterSpacing: 1.6 }}>
          QUICK ACTIONS
        </T>
        <T bold size={22}>
          {d.principal
            ? "School administration"
            : can("assign")
              ? "Staff & academic coordination"
              : academic
                ? "My classroom"
                : available.length
                  ? "Finance workspace"
                  : "Your school access"}
        </T>
        {!d.principal && !academic && !available.length && !d.rights.length && (
          <T color={muted}>
            Your membership is active. Check My access for the role or section
            assignment you still need.
          </T>
        )}
        <View style={s.row}>
          {can("invite") && (
            <Button
              primary
              label="Manage staff"
              icon="user-plus"
              onPress={() => goto("Staff")}
            />
          )}
          {(can("assign") || can("setup")) && (
            <Button
              label="Classes & assignments"
              icon="layers"
              onPress={() => goto("Classes")}
            />
          )}
          {!d.principal && academic && (
            <Button
              primary
              label="Open roster"
              icon="users"
              onPress={() => goto("Students")}
            />
          )}
          {!d.principal && (academic || can("exam")) && (
            <Button
              label="Exams & results"
              icon="award"
              onPress={() => goto("Results")}
            />
          )}
          {!d.principal && can("finance") && (
            <Button
              primary
              label="Manage teams"
              onPress={() => goto("Teams")}
            />
          )}
          {can("review") && (
            <Button
              label="Review plans"
              icon="clipboard"
              onPress={() => goto("Work plans")}
            />
          )}
          {!d.principal && (
            <Button
              label="Check access"
              icon="shield"
              onPress={() => goto("My access")}
            />
          )}
        </View>
      </View>
      {!d.principal && (can("assign") || can("review")) && (
        <View style={[s.row, { alignItems: "stretch" }]}>
          {(
            [
              [
                "Active staff",
                d.staff_memberships.filter((m) => m.active).length,
              ],
              ["Sections", d.sections.length],
              [
                "Current assignments",
                d.teacher_assignments.filter(
                  (a) => a.starts <= d.today && a.ends >= d.today,
                ).length,
              ],
              [
                "Plans to review",
                d.staff_plans.filter((p) => p.status !== "Reviewed").length,
              ],
            ] as const
          ).map(([label, n]) => (
            <View key={label} style={[s.panel, s.grow, { gap: 4 }]}>
              <T color={muted}>{label}</T>
              <T size={28} bold>
                {n}
              </T>
            </View>
          ))}
        </View>
      )}
      {!d.principal && can("assign") && (
        <Panel title="Section coverage">
          {!d.sections.length && (
            <T color={muted}>
              Start in Classes. Add the academic session, create a class, then
              create each section.
            </T>
          )}
          {d.sections.slice(0, 6).map((z) => {
            const a = d.teacher_assignments.find(
              (x) =>
                x.section_id === z.id &&
                x.starts <= d.today &&
                x.ends >= d.today,
            );
            return (
              <View
                key={z.id}
                style={[
                  s.spread,
                  {
                    paddingVertical: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: "#e4ebf4",
                  },
                ]}
              >
                <T bold>{section(z.id)}</T>
                <T color={muted}>{a?.teacher || "No current teacher"}</T>
                <T bold color={a?.entry ? mint : blue}>
                  {!a
                    ? "Needs assignment"
                    : a.entry
                      ? "Entry enabled"
                      : "Read only"}
                </T>
              </View>
            );
          })}
          <View style={s.row}>
            <Button
              label="Manage assignments"
              icon="layers"
              onPress={() => goto("Classes")}
            />
            {can("delegate") && (
              <Button
                label="Grant staff roles"
                icon="users"
                onPress={() => goto("Staff")}
              />
            )}
          </View>
        </Panel>
      )}
      {!d.principal && !!d.teaching.length && (
        <Panel title="Assigned sections">
          {d.teaching.map((id) => (
            <View key={id} style={s.spread}>
              <T bold>{section(id)}</T>
              <T color={d.entry.includes(id) ? mint : muted}>
                {d.entry.includes(id)
                  ? "Roster and marks entry enabled"
                  : "Read only · Contact the Vice Principal"}
              </T>
            </View>
          ))}
        </Panel>
      )}
      {!!available.length && <FinanceReport available={available} />}
      {academic && <Academics />}
    </>
  );
}
