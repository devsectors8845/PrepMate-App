import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

export default function ContactSupportScreen() {
  const { colors: c } = useAppTheme();
  const [topic, setTopic] = useState("Account or sign in");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  return <SupportPageShell title="Contact Support" subtitle="Share what you’re having trouble with">
    <SupportNote>This form is a preview. Support requests can’t be delivered until a support service is connected. Please don’t include passwords, access codes, or private interview material.</SupportNote>
    <Text style={[styles.label, { color: c.text }]}>What do you need help with?</Text>
    <View style={styles.choices}>{["Account or sign in", "Practice session", "Feedback or report", "Subscription", "Privacy", "Something else"].map((item) => <Pressable key={item} onPress={() => setTopic(item)} accessibilityRole="radio" accessibilityState={{ selected: topic === item }} style={[styles.choice, { backgroundColor: topic === item ? c.elevated : c.surface, borderColor: topic === item ? c.accent : c.border }]}><Text style={[styles.choiceText, { color: topic === item ? c.text : c.muted }]}>{item}</Text></Pressable>)}</View>
    <Text style={[styles.label, { color: c.text }]}>Message</Text>
    <TextInput value={message} onChangeText={(value) => { setMessage(value); setNotice(""); }} multiline textAlignVertical="top" placeholder="Describe the issue and what you were trying to do…" placeholderTextColor={c.muted} accessibilityLabel="Support message" style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border }]} />
    {notice ? <Text accessibilityRole="alert" style={[styles.notice, { color: c.muted }]}>{notice}</Text> : null}
    <Pressable onPress={() => setNotice(message.trim().length < 10 ? "Please add a little more detail before continuing." : "Support delivery isn’t connected yet, so your message has not been sent.")} accessibilityRole="button" style={({ pressed }) => [styles.button, { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 }]}><Ionicons name="paper-plane-outline" size={17} color="#FFFFFF" /><Text style={styles.buttonText}>Send Message</Text></Pressable>
  </SupportPageShell>;
}

const styles = StyleSheet.create({ label: { fontSize: 12, fontWeight: "800", marginBottom: 8 }, choices: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 17 }, choice: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 8 }, choiceText: { fontSize: 10, fontWeight: "600" }, input: { borderWidth: 1, borderRadius: 14, minHeight: 140, padding: 13, fontSize: 12, lineHeight: 18, marginBottom: 13 }, notice: { fontSize: 11, lineHeight: 16, textAlign: "center", marginBottom: 10 }, button: { minHeight: 49, borderRadius: 14, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 }, buttonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" } });
