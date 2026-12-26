import { View } from "react-native";
import { s, T, Button, muted, blue, mint } from "./ui";
import { useOffice, Panel } from "./workspace";

export default function Access() {
  const { d, section, goto, can } = useOffice();
  const roles = d.user_roles
    .filter((g) => g.member === d.user && (!g.expires || g.expires >= d.today))
    .map((g) => d.roles.find((r) => r.id === g.role_id)?.name)
    .filter(Boolean);
  const teacher = roles.includes("Class Teacher") || d.teaching.length > 0;
  return (
    <>
      <Panel title="Your permissions">
        <T bold color={blue} size={17}>
          {roles.join(" · ") || (teacher ? "Section teacher" : "School staff")}
        </T>
        <T>Active permissions: {d.rights.join(", ") || "Basic membership"}</T>
        {!d.rights.length && !d.teaching.length && !d.departments.length && (
          <T color={muted}>
            {teacher
              ? "Your teacher role is active. Ask the Vice Principal to open Classes → Assign teacher and check the start and end dates."
              : "Your invitation was accepted. Ask the Principal or Vice Principal to open Staff → Grant role. Finance staff also need a team assignment."}
          </T>
        )}
        {can("assign") && (
          <T>
            Manage section dates and entry permission under Classes. Use Staff
            for invitations and role grants.
          </T>
        )}
        <T color={muted}>
          After a change, use Refresh at the top of the screen.
        </T>
      </Panel>
      {teacher && (
        <Panel title="My sections">
          {!d.teaching.length && <T>No active section for {d.today}.</T>}
          {d.teaching.map((id) => (
            <View key={id} style={s.spread}>
              <T bold>{section(id)}</T>
              <T color={d.entry.includes(id) ? mint : muted}>
                {d.entry.includes(id) ? "Entry enabled" : "Read only"}
              </T>
            </View>
          ))}
          {!!d.teaching.length && (
            <Button label="View roster" onPress={() => goto("Students")} />
          )}
          {d.teaching.some((id) => !d.entry.includes(id)) && (
            <T>
              For editing, ask the Vice Principal to use Classes → Change entry
              rights.
            </T>
          )}
        </Panel>
      )}
      {!!d.departments.length && (
        <Panel title="Finance teams">
          {d.departments.map((t) => (
            <T key={t.id}>
              {t.name} · {t.branch}
            </T>
          ))}
        </Panel>
      )}
    </>
  );
}
