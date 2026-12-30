import { Ionicons } from "@expo/vector-icons";
import { SupportCard, SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";
import { StyleSheet, Text, View } from "react-native";

const appVersion = "1.0.0";

export default function AboutAppScreen() {
  const { colors: c } = useAppTheme();

  return (
    <SupportPageShell title="About PrepMate" subtitle="Your career practice companion">
      <View style={[styles.hero, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={[styles.heroIcon, { backgroundColor: c.elevated }]}>
          <Ionicons name="information-circle-outline" size={30} color={c.accent} />
        </View>
        <Text style={[styles.appName, { color: c.text }]}>PrepMate</Text>
        <Text style={[styles.tagline, { color: c.muted }]}>Prepare with confidence. Practice for what’s next.</Text>
      </View>

      <SupportCard>
        <View style={styles.infoRow}>
          <Text style={[styles.label, { color: c.muted }]}>Version</Text>
          <Text style={[styles.value, { color: c.text }]}>{appVersion}</Text>
        </View>
        <View style={[styles.infoRow, styles.lastRow, { borderBottomColor: c.border }]}>
          <Text style={[styles.label, { color: c.muted }]}>What you can do</Text>
          <Text style={[styles.value, { color: c.text }]}>Practice interviews, review feedback, and prepare your resume.</Text>
        </View>
      </SupportCard>

      <SupportNote>PrepMate helps you prepare for career opportunities with guided practice and feedback.</SupportNote>
    </SupportPageShell>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 170, borderWidth: 1, borderRadius: 16, padding: 20, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  heroIcon: { width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  appName: { fontSize: 20, fontWeight: "800" },
  tagline: { fontSize: 11, marginTop: 5, textAlign: "center" },
  infoRow: { minHeight: 55, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "transparent" },
  lastRow: { alignItems: "flex-start", paddingVertical: 14, borderBottomWidth: 0 },
  label: { fontSize: 11, fontWeight: "600" },
  value: { flex: 1, fontSize: 11, fontWeight: "700", textAlign: "right", lineHeight: 16 },
});