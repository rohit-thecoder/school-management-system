import { useState } from "react";
import { View } from "react-native";
import { randomUUID } from "expo-crypto";
import { type Payload, request } from "./api";
import { saveXlsx, readSheet, upload, openFile } from "./files";
import { columns } from "./excel";
import { scores } from "./analytics";
import { Button, T, s, muted } from "./ui";
import { Grid, Panel, Select, useOffice, f, options, pick } from "./workspace";

export function Attachments({
  id,
  invoice = false,
  write,
}: {
  id: string;
  invoice?: boolean;
  write: boolean;
}) {
  const { d, task } = useOffice();
  const field = invoice ? "expense_id" : "enrollment_id";
  const docs = d.documents.filter((doc) => doc[field] === id);
  return (
    <Panel
      title={invoice ? "Invoices" : "Student documents"}
      action={
        write && (
          <Button
            label="Upload"
            icon="upload"
            onPress={() =>
              task(() => upload(d.school.id, { [field]: id }), true)
            }
          />
        )
      }
    >
      {docs.length ? (
        docs.map((doc) => (
          <Button
            key={doc.id}
            label={doc.name}
            icon="file"
            onPress={() => task(() => openFile(d.school.id, doc.id))}
          />
        ))
      ) : (
        <T color={muted}>No files attached</T>
      )}
    </Panel>
  );
}
export function Progress({ id }: { id: string }) {
  const { d, section } = useOffice();
  const history = d.enrollments.filter((x) => x.student_id === id);
  const progress = d.examinations
    .flatMap((exam) =>
      scores(d, exam.id)
        .filter((e) => e.student_id === id)
        .map((e) => ({ e, exam })),
    )
    .sort((a, b) => a.exam.day.localeCompare(b.exam.day));
  return (
    <>
      <Grid
        title="Enrollment history"
        headers={["Section", "Roll", "Status"]}
        rows={history.map((e) => [section(e.section_id), e.roll, e.status])}
      />
      <Grid
        title="Academic progress"
        headers={["Exam", "Date", "Teacher", "Results", "Score"]}
        rows={progress.map(({ exam, e }) => [
          exam.name,
          exam.day,
          e.teacher,
          e.marks
            .map((x) => x.subject + " " + (x.earned ?? "—") + "/" + x.possible)
            .join(", "),
          e.percentage === null ? "Incomplete" : e.percentage.toFixed(2) + "%",
        ])}
      />
    </>
  );
}
const labels = [
  "Admission number",
  "Roll number",
  "Full name",
  "Phone",
  "Guardian",
  "Guardian phone",
];
type Row = Record<string, string>;
type Preview = {
  rows: Row[];
  errors: { row: number; reason: string }[];
  token: string;
  section_id: string;
};
export default function Students() {
  const { d, form, task, can, section, goto } = useOffice();
  const [sec, filter] = useState(""),
    [id, select] = useState(""),
    [preview, set] = useState<Preview>(),
    [status, show] = useState("Active");
  const groups = d.sections
    .filter((z) => d.entry.includes(z.id))
    .map((z) => ({ id: z.id, name: section(z.id) }));
  const assigned = d.sections
    .filter((z) => d.teaching.includes(z.id))
    .map((z) => ({ id: z.id, name: section(z.id) }));
  const chosen = sec
    ? groups.find((z) => z.id === sec)?.id
    : groups.length === 1
      ? groups[0].id
      : "";
  const students = new Map(d.students.map((st) => [st.id, st]));
  const student = (key: string) => students.get(key)!;
  const roster = d.enrollments.filter(
    (x) =>
      (!sec || x.section_id === sec) &&
      (status === "All" ||
        (status === "Archived"
          ? student(x.student_id).archived
          : x.status === "Active" && !student(x.student_id).archived)),
  );
  const current = d.enrollments.find((e) => e.id === id);
  async function check(section_id: string, rows: Row[]) {
    const { errors } = await request(d.school.id, "preview", {
      section_id,
      rows,
    });
    set({ rows, errors, section_id, token: randomUUID() });
  }
  function edit(old?: Row) {
    form({
      title: old ? "Edit student" : "New admission",
      op: "preview",
      fields: [
        ...(!old ? [pick("section_id", "Section", groups, false, chosen)] : []),
        ...columns.map((col, i) =>
          f(col, labels[i], undefined, false, old?.[col]),
        ),
      ],
      button: old ? "Save changes" : "Preview admission",
      submit: async (p) => {
        const row = Object.fromEntries(columns.map((c) => [c, String(p[c])]));
        if (old && current)
          await request(d.school.id, "edit", {
            id,
            section_id: current.section_id,
            rows: [row],
          });
        else await check(String(p.section_id), [row]);
      },
    });
  }
  if (preview) {
    const { rows, errors, token, section_id } = preview;
    const reason = (i: number) => errors.find((e) => e.row === i + 2)?.reason;
    const valid = rows.filter((_, i) => !reason(i));
    return (
      <>
        <Panel title={section(section_id) + " · Review admission"}>
          <T bold>
            {valid.length} valid · {errors.length} errors · {rows.length} total
          </T>
          <T color={muted}>
            Only valid rows will be registered. No charges are created without a
            section fee rule.
          </T>
          <View style={s.row}>
            <Button label="Cancel" onPress={() => set(undefined)} />
            {!!errors.length && (
              <Button
                label="Correction report"
                onPress={() =>
                  task(() =>
                    saveXlsx("Corrections", [
                      ["row", ...columns, "reason"],
                      ...errors.map((e) => [
                        String(e.row),
                        ...columns.map((c) => rows[e.row - 2][c]),
                        e.reason,
                      ]),
                    ]),
                  )
                }
              />
            )}
            <Button
              primary
              label="Confirm valid rows"
              disabled={!valid.length}
              onPress={() =>
                form({
                  title: "Register " + valid.length + " students?",
                  op: "register",
                  submit: async () => {
                    await request(d.school.id, "register", {
                      section_id,
                      token,
                      rows: valid,
                    });
                    set(undefined);
                    filter(section_id);
                    show("Active");
                  },
                })
              }
            />
          </View>
        </Panel>
        <Grid
          title="Preview"
          exportable={false}
          headers={["Row", "Admission", "Roll", "Name", "Validation"]}
          rows={rows.map((r, i) => [
            String(i + 2),
            r.admission,
            r.roll,
            r.name,
            reason(i) || "Valid",
          ])}
        />
      </>
    );
  }
  if (current) {
    const st = student(current.student_id),
      g = d.guardians.find((g) => g.student_id === st.id)!;
    const write =
      d.entry.includes(current.section_id) && current.status === "Active";
    const row = {
      admission: st.admission,
      roll: current.roll,
      name: st.name,
      phone: st.phone,
      guardian: g.name,
      guardian_phone: g.phone,
    };
    const op = st.archived ? "restore" : "archive";
    return (
      <>
        <Button
          label="Back to roster"
          icon="arrow-left"
          onPress={() => select("")}
        />
        <Panel
          title={st.name}
          action={<T color={muted}>{section(current.section_id)}</T>}
        >
          <T>
            Admission {st.admission} · Roll {current.roll} · {current.status}
          </T>
          <T>Phone · {st.phone}</T>
          <T>
            Guardian · {g.name} · {g.phone}
          </T>
          {write && (
            <View style={s.row}>
              <Button label="Edit" icon="edit-2" onPress={() => edit(row)} />
              {can(op) && (
                <Button
                  label={st.archived ? "Restore" : "Archive"}
                  danger={!st.archived}
                  onPress={() =>
                    form({
                      title: op + " " + st.name + "?",
                      op,
                      params: { id },
                    })
                  }
                />
              )}
              {can("promote") && !st.archived && (
                <Button
                  label="Change enrollment"
                  primary
                  onPress={() =>
                    form({
                      title: "Enrollment outcome",
                      op: "promote",
                      params: { id },
                      hint: "For promotion or repetition, choose the next session and roll number. Graduation and transfer close the current enrollment.",
                      fields: [
                        pick(
                          "status",
                          "Outcome",
                          options(
                            "Promoted",
                            "Repeated",
                            "Graduated",
                            "Transferred",
                          ),
                        ),
                        pick("section_id", "New section", groups, true),
                        f("roll", "New roll number", undefined, true),
                      ],
                    })
                  }
                />
              )}
            </View>
          )}
        </Panel>
        <Attachments id={id} write={write} />
        <Progress id={st.id} />
      </>
    );
  }
  async function sheet(p: Payload) {
    const rows = await readSheet(columns);
    if (rows) await check(String(p.section_id), rows);
  }
  return (
    <>
      <View style={[s.panel, s.row, { gap: 16 }]}>
        <View style={s.grow}>
          <Select
            label="Section"
            items={assigned}
            change={filter}
            value={sec}
            optional
          />
        </View>
        <View style={s.grow}>
          <Select
            label="Enrollment"
            items={options("Active", "Archived", "All")}
            change={show}
            value={status}
          />
        </View>
      </View>
      <View style={s.row}>
        {groups.length && (!sec || chosen) ? (
          <>
            <Button
              primary
              label="New admission"
              icon="user-plus"
              onPress={() => edit()}
            />
            <Button
              label="Excel template"
              icon="download"
              onPress={() => task(() => saveXlsx("Admissions", [columns]))}
            />
            <Button
              label="Import Excel"
              icon="upload"
              onPress={() =>
                form({
                  title: "Import admissions",
                  op: "preview",
                  hint: "Use the template, up to 1,000 rows and 3 MB.",
                  fields: [
                    pick("section_id", "Section", groups, false, chosen),
                  ],
                  button: "Choose workbook",
                  submit: sheet,
                })
              }
            />
          </>
        ) : (
          <Button
            label={d.principal ? "Set up classes" : "View my access"}
            onPress={() => goto(d.principal ? "Classes" : "My access")}
          />
        )}
      </View>
      <Grid
        title="Student directory"
        headers={["Student", "Admission", "Section", "Roll", "Status"]}
        rows={roster.map((e) => {
          const st = student(e.student_id);
          return [
            st.name,
            st.admission,
            section(e.section_id),
            e.roll,
            st.archived ? "Archived" : e.status,
          ];
        })}
        open={(i) => select(roster[i].id)}
      />
    </>
  );
}
