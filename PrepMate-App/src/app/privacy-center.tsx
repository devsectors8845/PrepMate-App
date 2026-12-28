import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SupportCard, SupportLink, SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

const rows = [
  { title: "Account and profile", body: "Name, email, target role, experience, and profile photo when provided.", retention: "Kept with your account; exact deletion schedule is not configured." },
  { title: "CVs and career context", body: "Resume files and job or role details you choose to add.", retention: "Retention and file deletion service are not configured in this build." },
  { title: "Practice and reports", body: "Interview sessions, answers, and generated feedback when those features are used.", retention: "Retention schedule is not yet published or implemented." },
  { title: "Voice and microphone", body: "Microphone is relevant only when you choose voice practice and grant access.", retention: "Audio retention is not a default assumption; the final service must state processing and retention before voice use." },
];

export default function PrivacyCenterScreen() {
  const { colors: c } = useAppTheme();
  return <SupportPageShell title="Privacy Center" subtitle="Review your data and privacy choices">
    <SupportNote>This screen summarizes the intended data categories. Retention periods and consent records must be provided by the production backend; no retention period is being promised here.</SupportNote>
    <View style={[styles.status, { backgroundColor: c.surface, borderColor: c.border }]}><View style={[styles.statusIcon, { backgroundColor: c.elevated }]}><Ionicons name="checkmark-circle-outline" size={19} color={c.accent} /></View><View style={styles.statusCopy}><Text style={[styles.statusTitle, { color: c.text }]}>Consent status</Text><Text style={[styles.statusBody, { color: c.muted }]}>No central consent record is available in this build. Microphone permission is requested only when voice practice is selected.</Text></View></View>
    <Text style={[styles.sectionTitle, { color: c.text }]}>Data categories</Text>
    {rows.map((row) => <View key={row.title} style={[styles.row, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={[styles.rowTitle, { color: c.text }]}>{row.title}</Text><Text style={[styles.rowBody, { color: c.muted }]}>{row.body}</Text><Text style={[styles.retention, { color: c.muted }]}>{row.retention}</Text></View>)}
    <SupportCard>
      <SupportLink icon="download-outline" title="Request a copy of my data" detail="Export request status and availability" onPress={() => router.push("/data-export" as any)} />
      <SupportLink icon="trash-outline" title="Delete my account" detail="Review the impact and confirmation step" danger onPress={() => router.push("/delete-account" as any)} />
    </SupportCard>
  </SupportPageShell>;
}

const styles = StyleSheet.create({ status: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: "row", gap: 10, alignItems: "flex-start", marginBottom: 16 }, statusIcon: { width: 33, height: 33, borderRadius: 10, justifyContent: "center", alignItems: "center" }, statusCopy: { flex: 1 }, statusTitle: { fontSize: 12, fontWeight: "800" }, statusBody: { fontSize: 10, lineHeight: 15, marginTop: 4 }, sectionTitle: { fontSize: 13, fontWeight: "800", marginBottom: 9 }, row: { borderWidth: 1, borderRadius: 13, padding: 12, marginBottom: 8 }, rowTitle: { fontSize: 11, fontWeight: "800" }, rowBody: { fontSize: 10, lineHeight: 15, marginTop: 4 }, retention: { fontSize: 9, lineHeight: 14, marginTop: 7, fontStyle: "italic" } });
