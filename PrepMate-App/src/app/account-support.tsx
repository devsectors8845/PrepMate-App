import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SupportCard, SupportLink, SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { auth } from "../../firebaseConfig";
import { useAppTheme } from "../theme/AppTheme";

export default function AccountSupportScreen() {
  const { colors: c } = useAppTheme();
  const [signingOut, setSigningOut] = useState(false);
  const logout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut(auth);
      await AsyncStorage.removeItem("prepmate.profile.v1");
      router.replace("/" as any);
    } catch {
      Alert.alert("Couldn’t sign out", "Please check your connection and try again.");
    } finally { setSigningOut(false); }
  };
  const confirmLogout = () => Alert.alert("Log out?", "You’ll need to sign in again to access your account.", [{ text: "Cancel", style: "cancel" }, { text: "Log Out", style: "destructive", onPress: () => { void logout(); } }]);
  return <SupportPageShell title="Account & Support" subtitle="Need help? We’re here for you.">
    <View style={[styles.hero, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={[styles.heroIcon, { backgroundColor: c.elevated }]}><Ionicons name="headset-outline" size={26} color={c.accent} /></View>
      <View style={styles.heroCopy}><Text style={[styles.heroTitle, { color: c.text }]}>PrepMate Support</Text><Text style={[styles.heroText, { color: c.muted }]}>Find answers or get help with your practice.</Text></View>
    </View>
    <SupportCard>
      <SupportLink icon="chatbubble-ellipses-outline" title="Contact Support" detail="Tell us what you need help with" onPress={() => router.push("/contact-support" as any)} />
      <SupportLink icon="help-circle-outline" title="Frequently Asked Questions" detail="Practice, reports, account and more" onPress={() => router.push("/faq" as any)} />
      <SupportLink icon="lock-closed-outline" title="Privacy Center" detail="Your data, consent and download options" onPress={() => router.push("/privacy-center" as any)} />
      <SupportLink icon="download-outline" title="Request Data Export" detail="Request a copy of your account data" onPress={() => router.push("/data-export" as any)} />
      <SupportLink icon="shield-checkmark-outline" title="Privacy Policy" detail="How PrepMate handles your information" onPress={() => router.push("/privacy-policy" as any)} />
      <SupportLink icon="document-text-outline" title="Terms of Service" detail="Using PrepMate and its features" onPress={() => router.push("/terms-of-service" as any)} />
      <SupportLink icon="sparkles-outline" title="AI Limitations" detail="How to use practice feedback responsibly" onPress={() => router.push("/ai-limitations" as any)} />
      <SupportLink icon="card-outline" title="Subscription Help" detail="Billing, renewal and cancellation" onPress={() => router.push("/subscription-help" as any)} />
      <SupportLink icon="trash-outline" title="Delete Account" detail="Review account and data deletion options" danger onPress={() => router.push("/delete-account" as any)} />
    </SupportCard>
    <SupportNote>Deleting your account and exporting data require a secure service connection. We’ll clearly show when those actions become available.</SupportNote>
    <Pressable onPress={confirmLogout} disabled={signingOut} accessibilityRole="button" style={({ pressed }) => [styles.logout, { backgroundColor: c.accent, opacity: signingOut ? 0.65 : pressed ? 0.85 : 1 }]}>
      <Ionicons name="log-out-outline" size={18} color="#FFFFFF" /><Text style={styles.logoutText}>{signingOut ? "Logging out…" : "Log Out"}</Text>
    </Pressable>
  </SupportPageShell>;
}

const styles = StyleSheet.create({ hero: { minHeight: 91, borderWidth: 1, borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 }, heroIcon: { width: 50, height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center" }, heroCopy: { flex: 1 }, heroTitle: { fontSize: 14, fontWeight: "800" }, heroText: { fontSize: 10, lineHeight: 15, marginTop: 4 }, logout: { minHeight: 49, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 3 }, logoutText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" } });
