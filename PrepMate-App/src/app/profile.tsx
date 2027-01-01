import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { auth } from "../../firebaseConfig";
import { useAppTheme } from "../theme/AppTheme";

type Profile = { name?: string; email?: string };
type MenuItem = { title: string; icon: keyof typeof MaterialCommunityIcons.glyphMap };

const menuItems: MenuItem[] = [
  { title: "My Profile", icon: "account-outline" },
  { title: "Subscription", icon: "card-account-details-outline" },
  { title: "Notifications", icon: "bell-outline" },
  { title: "Appearance", icon: "palette-outline" },
  { title: "Help & Support", icon: "help-circle-outline" },
  { title: "About App", icon: "information-outline" },
];

const tabs: { label: string; icon: keyof typeof Ionicons.glyphMap; path: string }[] = [
  { label: "Home", icon: "home", path: "/home" },
  { label: "Practice", icon: "musical-notes-outline", path: "/profile-setup" },
  { label: "Analytics", icon: "stats-chart", path: "/analytics" },
  { label: "Resume", icon: "document-text-outline", path: "/resume" },
  { label: "Profile", icon: "person-outline", path: "/profile" },
];

export default function ProfileScreen() {
  const { colors: c, mode, setMode } = useAppTheme();
  const [profile, setProfile] = useState<Profile>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem("prepmate.profile.v1").then((saved) => {
      if (saved) {
        try { setProfile(JSON.parse(saved) as Profile); } catch { setProfile({}); }
      }
    }).catch(() => undefined);
  }, []);

  const name = profile.name || auth.currentUser?.displayName || "PrepMate member";
  const email = auth.currentUser?.email || profile.email || "";
  const avatarSource = auth.currentUser?.photoURL
    ? { uri: auth.currentUser.photoURL }
    : require("../../assets/images/coach-hero.png");

  const logout = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signOut(auth);
      router.replace("/" as any);
    } finally {
      setBusy(false);
    }
  };

  const openAccountMenu = () => Alert.alert("Account", "Manage your PrepMate account.", [
    { text: "Cancel", style: "cancel" },
    { text: busy ? "Signing out…" : "Sign Out", style: "destructive", onPress: () => { void logout(); } },
  ]);

  const onMenuPress = (title: string) => {
    switch (title) {
      case "My Profile": router.push("/my-profile" as any); break;
      case "Subscription": router.push("/subscription" as any); break;
      case "Notifications": Alert.alert("Notifications", "Notification preferences will be available soon."); break;
      case "Appearance": setMode(mode === "dark" ? "light" : "dark"); break;
      case "Help & Support": router.push("/account-support" as any); break;
      case "About App": router.push("/about-app" as any); break;
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]} edges={["top", "left", "right"]}>
      <StatusBar style="light" />
      <KeyboardScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => safeBack("/home")} accessibilityRole="button" accessibilityLabel="Go back" style={styles.headerButton}>
            <Ionicons name="arrow-back" size={21} color={c.text} />
          </Pressable>
          <Text style={[styles.headerLabel, { color: c.muted }]}>PROFILE</Text>
          <Pressable onPress={openAccountMenu} accessibilityRole="button" accessibilityLabel="Account settings" style={styles.headerButton}>
            <Ionicons name="settings-outline" size={20} color={c.text} />
          </Pressable>
        </View>

        <View style={styles.identity}>
          <View style={styles.avatarHalo}>
            <Image source={avatarSource} style={styles.avatarImage} resizeMode="cover" />
          </View>
          <Text numberOfLines={1} style={[styles.name, { color: c.text }]}>{name}</Text>
          <Text numberOfLines={1} style={[styles.email, { color: c.muted }]}>{email}</Text>
        </View>

        <View style={styles.menu}>
          {menuItems.map((item) => (
            <Pressable key={item.title} onPress={() => onMenuPress(item.title)} accessibilityRole="button" style={({ pressed }) => [styles.menuRow, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.8 : 1 }]}>
              <View style={[styles.menuIcon, { backgroundColor: c.border }]}>
                <MaterialCommunityIcons name={item.icon} size={19} color={c.text} />
              </View>
              <Text style={[styles.menuTitle, { color: c.text }]}>{item.title}</Text>
              {item.title === "Appearance" ? <Text style={[styles.modeLabel, { color: c.muted }]}>{mode === "dark" ? "Dark" : "Light"}</Text> : null}
              <Ionicons name="chevron-forward" size={17} color={c.muted} />
            </Pressable>
          ))}
        </View>
      </KeyboardScrollView>

      <View style={[styles.tabBar, { backgroundColor: c.background, borderTopColor: c.border }]}>
        {tabs.map((tab) => {
          const active = tab.label === "Profile";
          return (
            <Pressable key={tab.label} onPress={() => { if (!active) router.push(tab.path as any); }} accessibilityRole="button" accessibilityLabel={tab.label} style={styles.tab}>
              <Ionicons name={tab.icon} size={19} color={active ? c.accent : c.muted} />
              <Text style={[styles.tabLabel, { color: active ? c.accent : c.muted }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingBottom: 20, flexGrow: 1 },
  header: { height: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerButton: { width: 36, height: 40, alignItems: "center", justifyContent: "center" },
  headerLabel: { fontSize: 10, letterSpacing: 2, fontWeight: "800" },
  identity: { alignItems: "center", paddingTop: 13, paddingBottom: 20 },
  avatarHalo: { width: 102, height: 102, borderRadius: 51, alignItems: "center", justifyContent: "center", backgroundColor: "#31116F", borderWidth: 2, borderColor: "#8B52FF", overflow: "hidden", shadowColor: "#773DFF", shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 0 }, elevation: 8 },
  avatarImage: { width: 94, height: 94, borderRadius: 47 },
  name: { fontSize: 19, fontWeight: "800", marginTop: 9 },
  email: { fontSize: 12, marginTop: 3 },
  menu: { gap: 7 },
  menuRow: { borderWidth: 1, minHeight: 51, borderRadius: 12, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 10 },
  menuIcon: { width: 31, height: 31, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  menuTitle: { flex: 1, fontSize: 12, fontWeight: "600" },
  modeLabel: { fontSize: 10, marginRight: 3 },
  tabBar: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-around", borderTopWidth: StyleSheet.hairlineWidth, paddingBottom: 4 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 6 },
  tabLabel: { fontSize: 9, fontWeight: "600" },
});
