import { StyleSheet, Text, View } from "react-native";
import { SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

const items = [
  ["Practice guidance, not a hiring prediction", "PrepMate feedback is intended to help you practice. It cannot predict whether an employer will hire you or guarantee an interview outcome."],
  ["AI can make mistakes", "Feedback may be incomplete or inaccurate. Check suggestions against your experience, the role, and trusted professional advice."],
  ["Use your own facts", "Treat drafted answer suggestions as starting points. Do not present invented experience, credentials, or results as your own."],
  ["Protect sensitive information", "Only provide career details you are comfortable using in the app. Avoid entering passwords, access codes, or unrelated sensitive information."],
];

export default function AiLimitationsScreen() {
  const { colors: c } = useAppTheme();
  return <SupportPageShell title="AI Limitations" subtitle="Use coaching feedback thoughtfully">
    <SupportNote>AI coaching supports your preparation. You remain responsible for deciding what to use in an application or interview.</SupportNote>
    {items.map(([title, body]) => <View key={title} style={[styles.section, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={[styles.title, { color: c.text }]}>{title}</Text><Text style={[styles.body, { color: c.muted }]}>{body}</Text></View>)}
  </SupportPageShell>;
}

const styles = StyleSheet.create({ section: { borderWidth: 1, borderRadius: 14, padding: 13, marginBottom: 9 }, title: { fontSize: 12, fontWeight: "800", marginBottom: 6 }, body: { fontSize: 11, lineHeight: 17 } });
