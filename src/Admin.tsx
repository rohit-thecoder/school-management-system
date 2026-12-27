import { useState } from "react";
import { View } from "react-native";
import { db } from "./api";
import { s, T, Button, muted, Field, blue } from "./ui";
import {
  Grid,
  Panel,
  Select,
  useOffice,
  f,
  pick,
  options,
  type Input,
} from "./workspace";
const rights = options(
  "invite",
  "delegate",
  "assign",
  "setup",
  "review",
  "exam",
  "finance",
  "export",
  "settings",
  "archive",
  "restore",
  "reverse",
  "promote",
);
const name = f("name", "Name"),
  starts = f("starts", "Start date", "date"),
  ends = f("ends", "End date", "date"),
  expires = f("expires", "Valid through", "date", true);
export default function Admin({ page }: { page: string }) {
  const { d, can, form, staff, section, goto } = useOffice();
  const [from, start] = useState(""),
    [to, end] = useState(""),
    [actor, select] = useState(""),
    [action, filter] = useState("");
  const people = d.staff_memberships
    .filter((m) => m.active && !m.principal && m.user_id !== d.user)
    .map((m) => ({ id: m.user_id, name: staff(m.user_id) }));
  const ceiling = new Set(
    d.roles
      .filter((r) =>
        d.user_roles.some(
          (g) =>
            g.member === d.user &&
            g.role_id === r.id &&
            (!g.expires || g.expires >= d.today),
        ),
      )
      .flatMap((r) => r.ceiling),
  );
  const permitted = d.roles.filter(
    (r) =>
      d.principal ||
      (r.name !== "Vice Principal" &&
        [...r.rights, ...r.ceiling].every((x) => ceiling.has(x))),
  );
  const member = pick("member", "Staff member", people);
  const group = pick(
    "section_id",
    "Section",
    d.sections.map((z) => ({ id: z.id, name: section(z.id) })),
  );
  const trigger = (
    label: string,
    op: string,
    fields: Input[],
    primary = false,
  ) => (
    <Button
      label={label}
      primary={primary}
      icon="plus"
      onPress={() =>
        form({
          title: label,
          op,
          fields,
          hint:
            op === "assign"
              ? "Choose an active staff member and a section. Dates must be within the academic session. Enable entry to allow admissions and marks."
              : op === "grant"
                ? "Only staff who accepted an invitation appear here. Class teachers also need an active section under Classes."
                : undefined,
        })
      }
    />
  );
  if (page === "Settings")
    return (
      <>
        <Panel title="School preferences">
          {[
            [
              "School timezone",
              d.school.timezone,
              "Sets the local date for access, reports and assignments.",
            ],
            [
              "Operating expense review",
              d.school.threshold === null
                ? "Disabled"
                : "From ₹" + d.school.threshold / 100,
              "A blank threshold disables review. Zero sends every operating cost for review.",
            ],
            [
              "Student rankings",
              d.school.cross_grade ? "Across grades" : "Within a class",
              "Only comparable exams with complete marks count toward the top ten.",
            ],
            [
              "Ties in tenth place",
              d.school.include_ties ? "Include tied scores" : "Ten places",
              "Including ties can show more than ten students.",
            ],
          ].map(([label, value, description]) => (
            <View
              key={label}
              style={{
                paddingVertical: 12,
                borderTopWidth: 1,
                borderColor: "#e8edf5",
                gap: 6,
              }}
            >
              <View style={s.spread}>
                <T bold size={16}>
                  {label}
                </T>
                <T
                  color={blue}
                  bold
                  size={13}
                  style={{
                    borderRadius: 9,
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    backgroundColor: "#eef3ff",
                  }}
                >
                  {value}
                </T>
              </View>
              <T color={muted}>{description}</T>
            </View>
          ))}
          <View style={s.row}>
            <Button
              label="Edit school settings"
              primary
              onPress={() =>
                form({
                  title: "School settings",
                  op: "settings",
                  hint: "Blank threshold disables review. Zero requires review for every operating cost. Cross-grade ranking is for comparable exams only.",
                  fields: [
                    f(
                      "timezone",
                      "IANA timezone",
                      undefined,
                      false,
                      d.school.timezone,
                    ),
                    f(
                      "threshold",
                      "Review threshold",
                      "amount",
                      true,
                      d.school.threshold === null
                        ? ""
                        : String(d.school.threshold / 100),
                    ),
                    f(
                      "cross_grade",
                      "Allow school-wide comparisons",
                      "bool",
                      false,
                      d.school.cross_grade ? "Yes" : "No",
                    ),
                    f(
                      "include_ties",
                      "Include ties at tenth place",
                      "bool",
                      false,
                      d.school.include_ties ? "Yes" : "No",
                    ),
                  ],
                })
              }
            />
          </View>
        </Panel>
      </>
    );
  if (page === "Activity") {
    const day = (v: string) =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: d.school.timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(v));
    const logs = d.audit_logs
      .filter(
        (a) =>
          (!from || day(a.recorded) >= from) &&
          (!to || day(a.recorded) <= to) &&
          (!actor || actor === a.actor) &&
          (!action || action === a.action),
      )
      .sort((a, b) => b.recorded.localeCompare(a.recorded));
    return (
      <>
        <View style={s.row}>
          <View style={s.grow}>
            <Field
              label="From"
              value={from}
              change={start}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={s.grow}>
            <Field
              label="Through"
              value={to}
              change={end}
              placeholder="YYYY-MM-DD"
            />
          </View>
          <View style={s.grow}>
            <Select
              label="Actor"
              value={actor}
              items={d.staff_memberships.map((x) => ({
                id: x.user_id,
                name: staff(x.user_id),
              }))}
              change={select}
              optional
            />
          </View>
          <View style={s.grow}>
            <Select
              label="Action"
              value={action}
              items={options(...new Set(d.audit_logs.map((a) => a.action)))}
              change={filter}
              optional
            />
          </View>
        </View>
        <Grid
          title="Activity history"
          headers={["Timestamp", "Staff", "Action", "Record"]}
          rows={logs.map((a) => [
            new Date(a.recorded).toLocaleString("en-IN", {
              timeZone: d.school.timezone,
            }),
            staff(a.actor),
            a.action,
            a.target?.slice(0, 8) ?? "—",
          ])}
        />
      </>
    );
  }
  if (page === "Work plans")
    return (
      <Grid
        title="Plans and requests"
        tools={trigger(
          "Submit plan",
          "plan",
          [f("name", "Work plan or section entry request")],
          true,
        )}
        headers={["Staff", "Request", "Status", "Review"]}
        rows={d.staff_plans.map((p) => [
          staff(p.member),
          p.name,
          p.status!,
          p.review || "—",
        ])}
        open={
          can("review")
            ? (i) =>
                form({
                  op: "review",
                  title: "Review plan",
                  hint: d.staff_plans[i].name,
                  fields: [f("review", "Feedback")],
                  params: { id: d.staff_plans[i].id },
                })
            : undefined
        }
      />
    );
  if (page === "Classes")
    return (
      <>
        <T color={muted}>
          Create a session, class and section in order. One teacher can cover
          multiple sections. Each section needs its own dated assignment.
        </T>
        {can("setup") && (
          <View style={s.row}>
            {trigger("Session", "session", [name, starts, ends], true)}
            {trigger("Class", "class", [name])}
            {trigger("Section", "section", [
              pick("session_id", "Session", d.academic_sessions),
              pick("class_id", "Class", d.classes),
              name,
            ])}
          </View>
        )}
        <Grid
          title="Sessions"
          headers={["Session", "Starts", "Ends"]}
          rows={d.academic_sessions.map((y) => [y.name, y.starts, y.ends])}
        />
        <Grid
          title="Classes"
          headers={["Class", "Sections"]}
          rows={d.classes.map((c) => [
            c.name,
            d.sections
              .filter((z) => z.class_id === c.id)
              .map((z) => section(z.id))
              .join(", ") || "—",
          ])}
        />
        {can("assign") && (
          <>
            <View style={s.row}>
              {trigger(
                "Assign teacher",
                "assign",
                [
                  member,
                  group,
                  starts,
                  ends,
                  f("entry", "Allow roster and marks entry", "bool"),
                ],
                true,
              )}
              {trigger("Change entry rights", "entry", [
                pick(
                  "id",
                  "Assignment",
                  d.teacher_assignments.map((a) => ({
                    id: a.id,
                    name:
                      staff(a.member) +
                      " · " +
                      section(a.section_id) +
                      " · " +
                      a.starts,
                  })),
                ),
                f("entry", "Allow entry", "bool"),
              ])}
            </View>
            <Grid
              title="Teacher assignments"
              headers={["Teacher", "Section", "From", "Through", "Entry"]}
              rows={d.teacher_assignments.map((a) => [
                staff(a.member),
                section(a.section_id),
                a.starts,
                a.ends,
                a.entry ? "Enabled" : "Read only",
              ])}
              open={(i) =>
                form({
                  title: "End assignment today?",
                  op: "unassign",
                  hint: "Historical dates before today will remain available.",
                  params: { id: d.teacher_assignments[i].id },
                })
              }
            />
          </>
        )}
      </>
    );
  if (page === "Teams")
    return (
      <>
        <View style={s.row}>
          {trigger(
            "New department",
            "department",
            [
              name,
              pick(
                "branch",
                "Branch",
                options("Fees", "Operations", "Payroll"),
              ),
              pick("parent_id", "Parent team", d.departments, true),
              { ...group, optional: true, label: "Section for fee teams" },
            ],
            true,
          )}
          {trigger("Add member", "join", [
            member,
            pick(
              "department_id",
              "Team",
              d.departments.filter((x) => x.branch !== "Fees" || x.section_id),
            ),
            expires,
          ])}
        </View>
        <Grid
          title="Departments"
          headers={["Team", "Branch", "Parent", "Section"]}
          rows={d.departments.map((t) => [
            t.name,
            t.branch,
            d.departments.find((x) => x.id === t.parent_id)?.name || "—",
            t.section_id ? section(t.section_id) : "—",
          ])}
        />
        <Grid
          title="Members"
          headers={["Staff", "Department", "Through"]}
          rows={d.department_members.map((x) => [
            staff(x.member),
            d.departments.find((t) => t.id === x.department_id)!.name,
            x.expires || "Open",
          ])}
          open={(i) =>
            form({
              title: "Remove from team?",
              op: "leave",
              params: {
                member: d.department_members[i].member,
                department_id: d.department_members[i].department_id,
              },
            })
          }
        />
      </>
    );
  const roleForm = (i?: number) => {
    const r = i === undefined ? null : d.roles[i];
    form({
      title: r ? "Edit role" : "Create role",
      op: "role",
      params: r ? { name: r.name } : {},
      fields: [
        ...(r ? [] : [name]),
        {
          key: "rights",
          label: "Permissions",
          options: rights,
          kind: "multi",
          initial: r?.rights.join(","),
        },
        {
          key: "ceiling",
          label: "May delegate",
          kind: "multi",
          options: rights,
          initial: r?.ceiling.join(","),
        },
      ],
      hint: "Delegation requires the delegate permission. Section assignments and finance teams are managed separately.",
    });
  };
  return (
    <>
      <View style={s.row}>
        {can("invite") && (
          <Button
            label="Invite staff"
            icon="mail"
            primary
            onPress={() =>
              form({
                title: "Invite staff",
                op: "invite",
                hint: "Enter the staff member’s own sign-in address. After they accept and sign in, return here to grant their role.",
                fields: [f("email", "Staff email")],
                button: "Send invitation",
                submit: async (p) => {
                  const r = await db!.functions.invoke("staff-invite", {
                    body: { school: d.school.id, email: p.email },
                  });
                  if (r.error)
                    throw Error(
                      "Could not send the invitation. Check address, permissions and email delivery.",
                    );
                },
              })
            }
          />
        )}
        {can("delegate") &&
          trigger("Grant role", "grant", [
            member,
            pick("role_id", "Role", permitted),
            expires,
          ])}
        {d.principal && (
          <Button label="New role" icon="plus" onPress={() => roleForm()} />
        )}
      </View>
      <View
        style={[
          s.panel,
          { backgroundColor: "#edf4ff", borderColor: "#cedffc", gap: 8 },
        ]}
      >
        <T bold size={16} color={blue}>
          Staff access
        </T>
        <T>
          1. Invite a colleague. They must open the link, set a password and
          sign in before you can assign access.
        </T>
        {can("delegate") && (
          <T>
            2. Grant a role to the accepted member.{" "}
            {d.principal
              ? "Choose Vice Principal for school administration."
              : "Choose Class Teacher for teaching staff or Finance Head for finance administration."}
          </T>
        )}
        {can("assign") && (
          <View style={s.spread}>
            <T>3. Assign teachers to a section and enable entry.</T>
            <Button
              label="Open classes"
              icon="arrow-right"
              onPress={() => goto("Classes")}
            />
          </View>
        )}
      </View>
      <Grid
        title="School staff"
        headers={["Name", "Status", "Roles"]}
        rows={d.staff_memberships.map((m) => [
          staff(m.user_id),
          m.active ? "Active" : "Suspended",
          m.principal
            ? "Principal"
            : d.user_roles
                .filter(
                  (g) =>
                    g.member === m.user_id &&
                    (!g.expires || g.expires >= d.today),
                )
                .map((g) => d.roles.find((r) => r.id === g.role_id)?.name)
                .join(", ") || "Staff",
        ])}
        open={
          d.principal
            ? (i) => {
                const m = d.staff_memberships[i];
                if (!m.principal)
                  form({
                    title:
                      (m.active ? "Suspend " : "Reactivate ") + m.name + "?",
                    op: "access",
                    params: { member: m.user_id, active: !m.active },
                  });
              }
            : undefined
        }
      />
      {can("invite") && (
        <Grid
          title="Invitations"
          headers={["Email", "Expires"]}
          rows={d.invites.map((i) => [i.email, i.expires!.slice(0, 10)])}
          open={(i) =>
            form({
              op: "cancelInvite",
              title: "Cancel invitation?",
              params: { id: d.invites[i].id },
            })
          }
        />
      )}
      <T color={muted}>
        Select a grant to revoke it. Role changes apply on the next request.
      </T>
      <Grid
        title="Role grants"
        headers={["Staff", "Role", "Through"]}
        rows={d.user_roles.map((g) => [
          staff(g.member),
          d.roles.find((r) => r.id === g.role_id)?.name || "—",
          g.expires || "Open",
        ])}
        open={
          can("delegate")
            ? (i) =>
                form({
                  title: "Revoke role?",
                  op: "revoke",
                  params: {
                    member: d.user_roles[i].member,
                    role_id: d.user_roles[i].role_id,
                  },
                })
            : undefined
        }
      />
      <Grid
        title="Roles"
        headers={["Role", "Permissions", "May delegate"]}
        rows={d.roles.map((r) => [
          r.name,
          r.rights.join(", "),
          r.ceiling.join(", "),
        ])}
        open={d.principal ? roleForm : undefined}
      />
    </>
  );
}
