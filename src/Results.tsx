import { useState } from "react";
import { View } from "react-native";
import { Button, T, muted, s } from "./ui";
import { Grid, useOffice, f, pick, Select } from "./workspace";
import { Progress } from "./Students";
import { scores, topTen } from "./analytics";
import { request } from "./api";
import { readSheet, saveXlsx } from "./files";
export default function Results() {
  const { d, can, form, task, section } = useOffice();
  const [eid, exam] = useState(""),
    [cls, group] = useState(""),
    [sec, choose] = useState(""),
    [student, open] = useState("");
  const x = d.examinations.find((e) => e.id === eid) ?? d.examinations[0];
  const subjects = d.subjects.filter((b) => b.exam_id === x?.id);
  const sections = d.sections
    .filter(
      (z) =>
        z.session_id === x?.session_id &&
        d.teaching.includes(z.id) &&
        (!cls || z.class_id === cls),
    )
    .map((z) => ({ ...z, name: section(z.id) }));
  const selected = sections.find((z) => z.id === sec);
  const list = scores(d, x?.id).filter(
    (e) => (!cls || e.class_id === cls) && (!selected || e.section_id === sec),
  );
  const missing = list.filter((e) => e.percentage === null),
    eligible = x?.eligible && (d.school.cross_grade || !!cls || !!selected);
  const header = ["admission", "earned"];
  if (student)
    return (
      <>
        <Button label="Back to results" onPress={() => open("")} />
        <T bold size={21}>
          {d.students.find((st) => st.id === student)?.name}
        </T>
        <Progress id={student} />
      </>
    );
  const table = (title: string, rows: typeof list, rank = false) => (
    <Grid
      title={title}
      headers={["Student", "Section", "Teacher at exam", "Score", "Marks"]}
      rows={rows.map((e, i) => [
        (rank ? i + 1 + ". " : "") + e.student.name,
        section(e.section_id),
        e.teacher,
        e.percentage === null ? "Incomplete" : e.percentage.toFixed(2) + "%",
        e.marks
          .map((b) => b.subject + " " + (b.earned ?? "—") + "/" + b.possible)
          .join(", "),
      ])}
      open={(i) => open(rows[i].student_id)}
    />
  );
  const entry = sections.filter((z) => d.entry.includes(z.id));
  const markFields = [
    pick("section_id", "Section", entry, false, selected?.id),
    pick(
      "subject_id",
      "Subject",
      subjects.map((b) => ({ id: b.id, name: b.name + " / " + b.possible })),
    ),
  ];
  return (
    <>
      <View style={s.row}>
        {can("exam") && (
          <>
            <Button
              primary
              label="New exam"
              icon="plus"
              onPress={() =>
                form({
                  title: "Create examination",
                  op: "exam",
                  fields: [
                    pick("session_id", "Session", d.academic_sessions),
                    f("name", "Exam name"),
                    f("day", "Exam date", "date"),
                    f("eligible", "Comparable for ranking", "bool"),
                  ],
                })
              }
            />
            {x && (
              <Button
                label="New subject"
                icon="plus"
                onPress={() =>
                  form({
                    title: "Add subject to " + x.name,
                    op: "subject",
                    params: { exam_id: x.id },
                    fields: [
                      f("name", "Subject"),
                      f("possible", "Maximum marks", "number"),
                    ],
                  })
                }
              />
            )}
          </>
        )}
      </View>
      {!x ? (
        <T color={muted}>No examinations available.</T>
      ) : (
        <>
          <View style={s.row}>
            <View style={s.grow}>
              <Select
                label="Examination"
                value={x.id}
                items={d.examinations.map((e) => ({
                  id: e.id,
                  name: e.name + " · " + e.day,
                }))}
                change={(v) => {
                  exam(v);
                  choose("");
                  group("");
                }}
              />
            </View>
            <View style={s.grow}>
              <Select
                optional
                label="Class"
                value={cls}
                change={(v) => {
                  group(v);
                  choose("");
                }}
                items={d.classes}
              />
            </View>
            <View style={s.grow}>
              <Select
                optional
                label="Section"
                value={sec}
                change={choose}
                items={sections}
              />
            </View>
          </View>
          {!!entry.length && !!subjects.length && (
            <View style={s.row}>
              <Button
                primary
                label="Enter marks"
                onPress={() =>
                  form({
                    title: "Enter or correct marks",
                    op: "marks",
                    fields: [
                      ...markFields,
                      f("admission", "Admission number"),
                      f("earned", "Marks obtained", "number"),
                    ],
                    submit: async (p) => {
                      await request(d.school.id, "marks", {
                        ...p,
                        rows: [{ admission: p.admission!, earned: p.earned! }],
                      });
                    },
                  })
                }
              />
              <Button
                label="Marks template"
                onPress={() => task(() => saveXlsx("Marks", [header]))}
              />
              <Button
                label="Import marks"
                onPress={() =>
                  form({
                    title: "Import marks",
                    op: "marks",
                    fields: markFields,
                    hint: "Matching results will be replaced. Invalid rows roll back the entire workbook.",
                    button: "Choose and import",
                    submit: async (p) => {
                      const rows = await readSheet(header);
                      if (rows)
                        await request(d.school.id, "marks", { ...p, rows });
                    },
                  })
                }
              />
            </View>
          )}
          <T color={muted}>
            {!x.eligible
              ? "Exam excluded from rankings."
              : !eligible
                ? "Select a class or section to compare like results."
                : "Total earned ÷ total possible · " +
                  (d.school.include_ties
                    ? "Includes ties at rank ten"
                    : "Ten places, admission number breaks ties")}
          </T>
          {eligible &&
            table("Top ten", topTen(list, d.school.include_ties), true)}
          {table("Incomplete", missing)}
          {table("Exam records", list)}
          <Grid
            title="Class trends"
            headers={["Exam", "Date", "Completed", "Mean"]}
            rows={d.examinations
              .filter((e) => e.session_id === x.session_id)
              .sort((a, b) => a.day.localeCompare(b.day))
              .map((e) => {
                const cohort = scores(d, e.id).filter(
                  (a) =>
                    (!cls || a.class_id === cls) &&
                    (!selected || a.section_id === sec) &&
                    a.percentage !== null,
                );
                return [
                  e.name,
                  e.day,
                  String(cohort.length),
                  cohort.length
                    ? (
                        cohort.reduce((n, r) => n + r.percentage!, 0) /
                        cohort.length
                      ).toFixed(2) + "%"
                    : "N/A",
                ];
              })}
          />
        </>
      )}
    </>
  );
}
