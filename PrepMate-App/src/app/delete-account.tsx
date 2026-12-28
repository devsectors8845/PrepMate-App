import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

export default function DeleteAccountScreen() {
  const { colors: c } = useAppTheme();
  const [notice, setNotice] = useState("");
  const confirmDeletion = () => Alert.alert("Delete your PrepMate account?", "Your profile, saved CVs, practice sessions, and reports may become inaccessible and be deleted or anonymized under the published retention policy. This cannot be undone. Any Apple or Google subscription must be cancelled separately in that store.", [{ text: "Keep Account", style: "cancel" }, { text: "Continue", style: "destructive", onPress: () => setNotice("Deletion was not submitted. Secure identity confirmation and the account deletion service are not connected yet.") }]);
  return <SupportPageShell title="Delete Account" subtitle="Review the impact before you continue">
    <View style={[styles.warning, { backgroundColor: c.surface, borderColor: c.border }]}><View style={styles.icon}><Ionicons name="trash-outline" size={22} color="#FF7588" /></View><Text style={[styles.title, { color: c.text }]}>What account deletion affects</Text><Text style={[styles.body, { color: c.muted }]}>Your profile, saved CVs, interview sessions, and reports may become inaccessible and be deleted or anonymized under the published retention policy. The retention schedule must be confirmed before production.</Text><Text style={[styles.body, styles.spaced, { color: c.muted }]}>Deleting your PrepMate account does not cancel an Apple or Google subscription. Cancel it separately in your store account.</Text></View>
    <SupportNote>Account deletion requires a secure backend flow and identity confirmation. This app preview cannot submit or complete a deletion request.</SupportNote>
    {notice ? <Text accessibilityRole="alert" style={[styles.notice, { color: c.muted }]}>{notice}</Text> : null}
    <Pressable onPress={confirmDeletion} accessibilityRole="button" style={({ pressed }) => [styles.button, { borderColor: "#FF7588", opacity: pressed ? 0.8 : 1 }]}><Text style={styles.buttonText}>Continue to Delete Account</Text></Pressable>
  </SupportPageShell>;
}

const styles = StyleSheet.create({ warning: { borderWidth: 1, borderRadius: 16, padding: 15, marginBottom: 13 }, icon: { width: 43, height: 43, borderRadius: 13, backgroundColor: "#5A2033", alignItems: "center", justifyContent: "center", marginBottom: 13 }, title: { fontSize: 14, fontWeight: "800", marginBottom: 7 }, body: { fontSize: 11, lineHeight: 17 }, spaced: { marginTop: 9 }, notice: { fontSize: 11, lineHeight: 16, textAlign: "center", marginBottom: 12 }, button: { minHeight: 49, borderRadius: 14, borderWidth: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 12 }, buttonText: { color: "#FF7588", fontSize: 12, fontWeight: "800" } });
