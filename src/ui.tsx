import Feather from "@expo/vector-icons/Feather";
import { useState, type ComponentProps, type ReactNode } from "react";
import {
  Pressable,
  View,
  Text,
  TextInput,
  StyleSheet,
  useWindowDimensions,
  type ViewStyle,
  type TextStyle,
} from "react-native";
export const navy = "#102547",
  blue = "#2556d8",
  muted = "#50637f",
  line = "#dce4f0",
  paper = "#f4f7fc",
  mint = "#087862",
  red = "#ac3443";
export type Icon = ComponentProps<typeof Feather>["name"];
export const compact = () => useWindowDimensions().width < 850;
export function T({
  children,
  size = 14,
  bold = false,
  color = navy,
  style,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  color?: string;
  style?: TextStyle;
}) {
  return (
    <Text
      style={[
        {
          color,
          fontFamily: bold ? "Strong" : "Regular",
          fontSize: size,
          lineHeight: Math.ceil(size * 1.48),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
  },
  spread: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexWrap: "wrap",
  },
  panel: {
    padding: 18,
    backgroundColor: "white",
    borderRadius: 18,
    boxShadow: "0px 3px 9px rgba(21,48,89,0.035)",
    borderColor: "#e0e7f1",
    borderWidth: 1,
    gap: 16,
  },
  input: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#cdd8e9",
    backgroundColor: "white",
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  caption: { letterSpacing: 1.4, textTransform: "uppercase", fontSize: 11 },
  grow: { flexGrow: 1, flexBasis: 200 },
  stack: { gap: 16 },
  center: { alignItems: "center", justifyContent: "center" },
});
export function Button({
  label,
  icon,
  onPress,
  primary = false,
  danger = false,
  disabled = false,
  style,
}: {
  label: string;
  icon?: Icon;
  onPress: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const [hover, highlight] = useState(false);
  const color = primary ? "white" : danger ? red : blue;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onHoverIn={() => highlight(true)}
      onHoverOut={() => highlight(false)}
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        s.center,
        {
          paddingHorizontal: 15,
          minHeight: 44,
          paddingVertical: 9,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: primary ? blue : hover ? "#98afec" : line,
          backgroundColor: primary
            ? hover
              ? "#1747bd"
              : blue
            : hover
              ? "#f0f5ff"
              : "white",
          opacity: disabled ? 0.48 : pressed ? 0.72 : 1,
        },
        style,
      ]}
    >
      {icon && <Feather name={icon} size={17} color={color} />}
      <T bold color={color}>
        {label}
      </T>
    </Pressable>
  );
}
export function Field({
  label,
  value,
  change,
  placeholder,
  icon,
  secret,
  email,
  money,
  submit,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  placeholder?: string;
  icon?: Icon;
  secret?: boolean;
  email?: boolean;
  money?: boolean;
  submit?: () => void;
}) {
  const [show, toggle] = useState(false),
    [focused, focus] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      {!!label && (
        <T bold size={13}>
          {label}
        </T>
      )}
      <View style={[s.input, focused && { borderColor: blue }]}>
        {icon && <Feather name={icon} size={18} color={muted} />}
        <TextInput
          accessibilityLabel={label || placeholder}
          style={{
            flex: 1,
            minWidth: 0,
            color: navy,
            fontFamily: "Regular",
            fontSize: 15,
            paddingVertical: 10,
          }}
          autoCapitalize="none"
          autoCorrect={false}
          value={value}
          onChangeText={change}
          placeholder={placeholder}
          placeholderTextColor="#72829c"
          secureTextEntry={secret && !show}
          keyboardType={
            email ? "email-address" : money ? "decimal-pad" : "default"
          }
          onFocus={() => focus(true)}
          onBlur={() => focus(false)}
          onSubmitEditing={submit}
        />
        {secret && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={show ? "Hide password" : "Show password"}
            hitSlop={10}
            onPress={() => toggle(!show)}
          >
            <Feather name={show ? "eye-off" : "eye"} size={18} color={muted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}
export function Tag({ text }: { text: string }) {
  const color = ["Active", "Paid", "Reviewed", "Enabled"].includes(text)
    ? mint
    : ["Overdue", "Returned", "Archived", "Suspended"].includes(text)
      ? red
      : blue;
  return (
    <View
      style={{
        paddingVertical: 4,
        paddingHorizontal: 10,
        backgroundColor: color + "10",
        borderRadius: 8,
        alignSelf: "flex-start",
      }}
    >
      <T color={color} size={12} bold>
        {text}
      </T>
    </View>
  );
}
export function Choice({
  items,
  value,
  choose,
}: {
  items: string[];
  value: string;
  choose: (v: string) => void;
}) {
  return (
    <View style={s.row}>
      {items.map((x) => (
        <Button
          key={x}
          label={x}
          primary={x === value}
          onPress={() => choose(x)}
        />
      ))}
    </View>
  );
}
export function Banner({ children }: { children: ReactNode }) {
  return (
    <View
      accessibilityRole="alert"
      style={{ padding: 12, borderRadius: 10, backgroundColor: "#fff1ee" }}
    >
      <T color={red}>{children}</T>
    </View>
  );
}
