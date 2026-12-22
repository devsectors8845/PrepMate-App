import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signOut } from "firebase/auth";
import { auth } from "../../firebaseConfig";
import { BrandLockup } from "../components/IntroFlow";
import { useAppTheme } from "../theme/AppTheme";

type Profile = { name?: string; role?: string; industry?: string; experience?: string };
export default function ProfileScreen() {
  const { colors: c, mode, setMode } = useAppTheme();
  const [profile, setProfile] = useState<Profile>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem("prepmate.profile.v1").then((value) => {
      if (value) setProfile(JSON.parse(value) as Profile);
    }).catch(() => undefined);
  }, []);
  const name = profile.name || auth.currentUser?.displayName || "PrepMate member";
  const email = auth.currentUser?.email || "";
  const initials = name.slice(0, 1).toUpperCase();
  const logout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signOut(auth);
      router.replace("/welcome" as any);
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}><Text style={[styles.backText, { color: c.text }]}>‹</Text></Pressable>
          <BrandLockup compact />
          <View style={styles.back} />
        </View>
        <View style={[styles.identity, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.avatar, { backgroundColor: c.accent }]}><Text style={styles.avatarText}>{initials}</Text></View>
          <Text style={[styles.name, { color: c.text }]}>{name}</Text>
          <Text style={[styles.email, { color: c.muted }]}>{email}</Text>
          {profile.role ? <Text style={[styles.role, { color: c.accent }]}>{profile.role}</Text> : null}
        </View>

        <Text style={[styles.section, { color: c.muted }]}>CAREER</Text>
        <Row icon="⌖" title="Career profile" detail={profile.role || "Add your target role"} colors={c} onPress={() => router.push("/profile-setup" as any)} />
        <Text style={[styles.section, { color: c.muted }]}>PREFERENCES</Text>
        <Row icon="◐" title="Appearance" detail={mode === "dark" ? "Dark theme" : "Light theme"} colors={c} onPress={() => setMode(mode === "dark" ? "light" : "dark")} />
        <View style={[styles.note, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.noteTitle, { color: c.text }]}>Account and privacy</Text>
          <Text style={[styles.noteText, { color: c.muted }]}>Account export and deletion controls will be available when the secure account services are connected.</Text>
        </View>
        <Pressable disabled={busy} onPress={() => { void logout(); }} accessibilityRole="button" style={[styles.logout, { borderColor: c.border, opacity: busy ? 0.65 : 1 }]}>
          <Text style={styles.logoutText}>{busy ? "Signing out…" : "Sign Out"}</Text>
        </Pressable>
        <Text style={[styles.version, { color: c.muted }]}>PrepMate · Career practice</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, title, detail, colors, onPress }: { icon: string; title: string; detail: string; colors: { text: string; muted: string; surface: string; border: string; accent: string }; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.rowIcon, { backgroundColor: colors.border }]}><Text style={[styles.iconText, { color: colors.accent }]}>{icon}</Text></View>
      <View style={styles.rowCopy}><Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text><Text style={[styles.rowDetail, { color: colors.muted }]}>{detail}</Text></View>
      <Text style={[styles.chevron, { color: colors.muted }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 }, scroll: { paddingHorizontal: 22, paddingBottom: 24 },
  header: { height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, back: { width: 38, height: 40, justifyContent: "center" }, backText: { fontSize: 34, lineHeight: 38, marginTop: -3 },
  identity: { borderWidth: 1, borderRadius: 20, alignItems: "center", padding: 20, marginTop: 15 }, avatar: { width: 64, height: 64, borderRadius: 22, alignItems: "center", justifyContent: "center" }, avatarText: { color: "#FFFFFF", fontSize: 25, fontWeight: "700" }, name: { fontSize: 17, fontWeight: "700", marginTop: 12 }, email: { fontSize: 11, marginTop: 4 }, role: { fontSize: 11, fontWeight: "600", marginTop: 8 },
  section: { fontSize: 9, letterSpacing: 1.2, fontWeight: "800", marginTop: 21, marginBottom: 8 }, row: { borderWidth: 1, minHeight: 62, borderRadius: 15, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 11, marginBottom: 8 }, rowIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" }, iconText: { fontSize: 16, fontWeight: "700" }, rowCopy: { flex: 1 }, rowTitle: { fontSize: 12, fontWeight: "700" }, rowDetail: { fontSize: 10, marginTop: 3 }, chevron: { fontSize: 22, marginRight: 4 },
  note: { borderWidth: 1, borderRadius: 15, padding: 14, marginTop: 9 }, noteTitle: { fontSize: 12, fontWeight: "700" }, noteText: { fontSize: 10, lineHeight: 15, marginTop: 5 }, logout: { borderWidth: 1, minHeight: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 17 }, logoutText: { color: "#FF858A", fontSize: 12, fontWeight: "700" }, version: { textAlign: "center", fontSize: 9, marginTop: 13 },
});
