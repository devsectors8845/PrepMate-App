import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

export default function DataExportScreen() {
  const { colors: c } = useAppTheme();
  const [notice, setNotice] = useState("");
  return <SupportPageShell title="Data Export" subtitle="Request a copy of your PrepMate data">
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}><View style={[styles.icon, { backgroundColor: c.elevated }]}><Ionicons name="download-outline" size={21} color={c.accent} /></View><Text style={[styles.title, { color: c.text }]}>Your export request</Text><Text style={[styles.body, { color: c.muted }]}>A secure export can include your account and profile information, career context, practice sessions, and reports, subject to the final data policy.</Text><View style={[styles.state, { backgroundColor: c.elevated }]}><View style={styles.dot} /><Text style={[styles.stateText, { color: c.text }]}>Status: Not requested</Text></View></View>
    <SupportNote>Export requests must be authenticated and tracked by the account service. This build cannot create a request or notify you when an export is ready.</SupportNote>
    {notice ? <Text accessibilityRole="alert" style={[styles.notice, { color: c.muted }]}>{notice}</Text> : null}
    <Pressable onPress={() => setNotice("Your export was not requested. The secure account service is not connected yet.")} accessibilityRole="button" style={({ pressed }) => [styles.button, { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 }]}><Text style={styles.buttonText}>Request Data Export</Text></Pressable>
  </SupportPageShell>;
}

const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 16, padding: 15, marginBottom: 13 }, icon: { width: 43, height: 43, borderRadius: 13, alignItems: "center", justifyContent: "center", marginBottom: 13 }, title: { fontSize: 14, fontWeight: "800", marginBottom: 7 }, body: { fontSize: 11, lineHeight: 17 }, state: { minHeight: 39, borderRadius: 10, paddingHorizontal: 11, flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 }, dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#A3A4B8" }, stateText: { fontSize: 10, fontWeight: "700" }, notice: { textAlign: "center", fontSize: 11, lineHeight: 16, marginBottom: 10 }, button: { minHeight: 49, borderRadius: 14, alignItems: "center", justifyContent: "center" }, buttonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" } });
