import KeyboardScrollView from "./KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { Ionicons } from "@expo/vector-icons";
import { PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useAppTheme } from "../theme/AppTheme";

export function SupportPageShell({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle: string }>) {
  const { colors: c } = useAppTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]} edges={["top", "left", "right"]}>
      <StatusBar style="light" />
      <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => safeBack("/profile")} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
            <Ionicons name="arrow-back" size={21} color={c.text} />
          </Pressable>
          <View style={styles.heading}><Text style={[styles.title, { color: c.text }]}>{title}</Text><Text style={[styles.subtitle, { color: c.muted }]}>{subtitle}</Text></View>
          <View style={styles.back} />
        </View>
        {children}
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

export function SupportCard({ children }: PropsWithChildren) {
  const { colors: c } = useAppTheme();
  return <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>{children}</View>;
}

export function SupportNote({ children }: PropsWithChildren) {
  const { colors: c } = useAppTheme();
  return <View style={[styles.note, { backgroundColor: c.elevated }]}><Ionicons name="information-circle-outline" size={18} color={c.accent} /><Text style={[styles.noteText, { color: c.muted }]}>{children}</Text></View>;
}

export function SupportLink({ icon, title, detail, onPress, danger = false }: { icon: keyof typeof Ionicons.glyphMap; title: string; detail?: string; onPress: () => void; danger?: boolean }) {
  const { colors: c } = useAppTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.link, { borderBottomColor: c.border, opacity: pressed ? 0.75 : 1 }]}>
    <View style={[styles.icon, { backgroundColor: danger ? "#5A2033" : c.elevated }]}><Ionicons name={icon} size={18} color={danger ? "#FF7588" : c.accent} /></View>
    <View style={styles.linkCopy}><Text style={[styles.linkTitle, { color: danger ? "#FF7588" : c.text }]}>{title}</Text>{detail ? <Text style={[styles.linkDetail, { color: c.muted }]}>{detail}</Text> : null}</View>
    <Ionicons name="chevron-forward" size={16} color={c.muted} />
  </Pressable>;
}

const styles = StyleSheet.create({
  root: { flex: 1 }, content: { paddingHorizontal: 18, paddingBottom: 28 }, header: { minHeight: 66, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }, back: { width: 38, height: 42, justifyContent: "center" }, heading: { alignItems: "center", flex: 1 }, title: { fontSize: 20, fontWeight: "800", letterSpacing: -0.3, textAlign: "center" }, subtitle: { fontSize: 11, marginTop: 4, textAlign: "center" }, card: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, overflow: "hidden", marginBottom: 13 }, link: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 9 }, icon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" }, linkCopy: { flex: 1 }, linkTitle: { fontSize: 12, fontWeight: "700" }, linkDetail: { fontSize: 10, marginTop: 3, lineHeight: 14 }, note: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 12, borderRadius: 12, marginBottom: 14 }, noteText: { flex: 1, fontSize: 10, lineHeight: 15 },
});
