import { StyleSheet, Text, View } from "react-native";
import { SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

const sections = [
  ["Information in your account", "PrepMate may use account details and career information you choose to provide, such as your name, target role, experience, resume content, and practice activity, to provide app features."],
  ["Interview practice and audio", "Microphone access is used only when you choose a voice practice flow. Audio retention is not a default product assumption. The app should explain any processing and ask for required consent before voice features are used."],
  ["How information is used", "Information is intended to support profile, practice, feedback, and account features. The production service must document its providers, processing, retention, and security before launch."],
  ["Your choices", "Profile settings are available in the app. Data export and account deletion need a secure service connection and cannot be submitted from this preview yet."],
  ["Contact", "Use Contact Support in Account & Support for the current support interface. Message delivery is not connected in this preview."],
];

export default function PrivacyPolicyScreen() {
  const { colors: c } = useAppTheme();
  return <SupportPageShell title="Privacy Policy" subtitle="Your information and your choices">
    <SupportNote>Privacy information preview · Review and replace with the approved policy and service details before release.</SupportNote>
    <Text style={[styles.updated, { color: c.muted }]}>Last updated: December 25, 2026</Text>
    {sections.map(([title, body]) => <View key={title} style={[styles.section, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={[styles.heading, { color: c.text }]}>{title}</Text><Text style={[styles.body, { color: c.muted }]}>{body}</Text></View>)}
  </SupportPageShell>;
}

const styles = StyleSheet.create({ updated: { fontSize: 10, marginBottom: 12 }, section: { borderWidth: 1, borderRadius: 14, padding: 13, marginBottom: 9 }, heading: { fontSize: 12, fontWeight: "800", marginBottom: 6 }, body: { fontSize: 11, lineHeight: 17 } });
