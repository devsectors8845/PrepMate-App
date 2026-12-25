import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

const faqs = [
  { q: "What can I practice with PrepMate?", a: "PrepMate helps you prepare for job interviews with role and job focused practice, answer feedback, and coaching suggestions. Available features can vary as the app grows." },
  { q: "How do I start an interview practice session?", a: "Open Practice, add or choose your target role and interview context, then select an available practice mode and start your session." },
  { q: "Can I practice with voice?", a: "Voice practice may request microphone access when you choose that mode. You can use text practice when voice or microphone access is unavailable. Audio retention is not a default product assumption." },
  { q: "Where can I find my feedback?", a: "After completing a practice session, open its report to review your answers and coaching feedback. Feedback is for practice and does not predict hiring outcomes." },
  { q: "How do subscriptions work?", a: "Plan details and prices must come from your app store before purchase. Subscription purchase and restore are not available until store billing is connected." },
  { q: "How do I change my profile or theme?", a: "Open Profile to update your career details. Use Appearance there to switch between light and dark themes." },
  { q: "How can I request a copy or deletion of my data?", a: "Use Account & Support to find privacy and account options. Secure export and deletion requests need the account service to be connected; this prototype cannot submit them yet." },
];

export default function FAQScreen() {
  const { colors: c } = useAppTheme();
  const [open, setOpen] = useState<number | null>(0);
  return <SupportPageShell title="FAQs" subtitle="Quick answers about PrepMate">
    <SupportNote>Tap a question to see its answer. Some services are still being connected.</SupportNote>
    <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
      {faqs.map((item, index) => {
        const expanded = open === index;
        return <View key={item.q} style={[styles.item, index < faqs.length - 1 && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
          <Pressable onPress={() => setOpen(expanded ? null : index)} accessibilityRole="button" accessibilityState={{ expanded }} style={styles.question}>
            <Text style={[styles.questionText, { color: c.text }]}>{item.q}</Text><Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={17} color={c.accent} />
          </Pressable>
          {expanded ? <Text style={[styles.answer, { color: c.muted }]}>{item.a}</Text> : null}
        </View>;
      })}
    </View>
  </SupportPageShell>;
}

const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 13 }, item: { paddingVertical: 2 }, question: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12 }, questionText: { flex: 1, fontSize: 12, lineHeight: 17, fontWeight: "700" }, answer: { fontSize: 11, lineHeight: 17, paddingBottom: 14, paddingRight: 18 } });
