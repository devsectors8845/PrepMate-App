import { StyleSheet, Text, View } from "react-native";
import { SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

const sections = [
  ["Using PrepMate", "PrepMate provides tools for interview practice, career preparation, and coaching. Keep your account information secure and use only information you have the right to provide."],
  ["Practice feedback", "Interview feedback is educational practice guidance. It is not a hiring prediction, professional certification, or guarantee of an employment outcome."],
  ["Plans and billing", "Any paid plan must show the app store’s localized price, billing period, renewal details, and cancellation terms before purchase. Store billing is not connected in this preview."],
  ["Availability and your data", "Features may change as the service develops. Account export and deletion requests must be handled by the secure account service; those actions are not available in this preview."],
];

export default function TermsOfServiceScreen() {
  const { colors: c } = useAppTheme();
  return <SupportPageShell title="Terms of Service" subtitle="Guidelines for using PrepMate">
    <SupportNote>Terms preview · Have the final terms reviewed and approved before release.</SupportNote>
    <Text style={[styles.updated, { color: c.muted }]}>Last updated: December 25, 2026</Text>
    {sections.map(([title, body]) => <View key={title} style={[styles.section, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={[styles.heading, { color: c.text }]}>{title}</Text><Text style={[styles.body, { color: c.muted }]}>{body}</Text></View>)}
  </SupportPageShell>;
}

const styles = StyleSheet.create({ updated: { fontSize: 10, marginBottom: 12 }, section: { borderWidth: 1, borderRadius: 14, padding: 13, marginBottom: 9 }, heading: { fontSize: 12, fontWeight: "800", marginBottom: 6 }, body: { fontSize: 11, lineHeight: 17 } });
