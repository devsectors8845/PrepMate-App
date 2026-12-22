import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth } from "../../firebaseConfig";
import { useAppTheme } from "../theme/AppTheme";

type Profile = { name?: string; role?: string; industry?: string; experience?: string; skills?: string[]; language?: string; notSure?: boolean };

export default function Home() {
  const { colors: c } = useAppTheme();
  const [profile, setProfile] = useState<Profile>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const value = await AsyncStorage.getItem("prepmate.profile.v1");
      setProfile(value ? JSON.parse(value) as Profile : {});
      setLoadError(false);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { void loadDashboard(); }, [loadDashboard]));

  const firstName = (profile.name?.trim() || auth.currentUser?.displayName?.trim() || "there").split(/\s+/)[0];
  const initials = (profile.name || auth.currentUser?.displayName || auth.currentUser?.email || "P").slice(0, 1).toUpperCase();
  const hasProfile = Boolean(profile.role?.trim() || profile.notSure);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void loadDashboard(); }} tintColor={c.accent} colors={[c.accent]} />}
      >
        <View style={styles.header}>
          <View style={styles.greetingBlock}>
            <Text style={[styles.greeting, { color: c.text }]}>Hello, {firstName} <Text style={{ color: c.accent }}>👋</Text></Text>
            <Text style={[styles.headerHint, { color: c.muted }]}>Tell us about your career</Text>
          </View>
          <Pressable onPress={() => router.push("/profile" as any)} accessibilityRole="button" accessibilityLabel={`Open ${firstName}'s profile`} style={[styles.avatar, { backgroundColor: c.elevated, borderColor: c.border }]}>
            <Text style={[styles.avatarText, { color: c.text }]}>{initials}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Notifications" style={[styles.notification, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={{ color: c.text, fontSize: 17 }}>♧</Text></Pressable>
        </View>

        {loading ? (
          <View accessibilityLabel="Loading dashboard" style={[styles.loadingCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={[styles.skeletonLine, { backgroundColor: c.border, width: "42%" }]} /><View style={[styles.skeletonLine, { backgroundColor: c.border, width: "77%", height: 22 }]} /><View style={[styles.skeletonLine, { backgroundColor: c.border, width: "92%" }]} />
          </View>
        ) : (
          <View style={[styles.heroCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.heroArt}>
              <View style={[styles.artGlow, { backgroundColor: c.accent }]} />
              <View style={[styles.caseHandle, { borderColor: "#B8A8FF" }]} />
              <View style={[styles.caseBody, { backgroundColor: c.accent }]}><View style={styles.caseBand} /><View style={styles.caseLock} /></View>
            </View>
            <Text style={[styles.heroTitle, { color: c.text }]}>Tell us about your career</Text>
            <Text style={[styles.body, { color: c.muted }]}>Get ready for your next interview with practice built around your goals.</Text>
            <Pressable onPress={() => router.push("/profile-setup" as any)} accessibilityRole="button" style={[styles.primary, { backgroundColor: c.accent }]}>
              <Text style={styles.primaryText}>Start Practice</Text><Text style={styles.primaryText}>→</Text>
            </Pressable>
          </View>
        )}

        {!loading && !hasProfile && (
          <Pressable onPress={() => router.push("/profile-setup" as any)} accessibilityRole="button" style={[styles.profilePrompt, { backgroundColor: c.elevated, borderColor: c.border }]}>
            <View style={[styles.promptIcon, { backgroundColor: c.accent }]}><Text style={styles.promptIconText}>✦</Text></View>
            <View style={styles.promptCopy}><Text style={[styles.promptTitle, { color: c.text }]}>Personalize your practice</Text><Text style={[styles.promptBody, { color: c.muted }]}>Add a target role and career details when you’re ready.</Text></View>
            <Text style={{ color: c.accent, fontSize: 22 }}>›</Text>
          </Pressable>
        )}

        <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: c.text }]}>Quick Actions</Text></View>
        <View style={styles.actionsRow}>
          <QuickAction icon="◉" title="Practice" colors={c} onPress={() => router.push("/profile-setup" as any)} />
          <QuickAction icon="▣" title="Analyze CV" colors={c} onPress={() => router.push("/profile" as any)} />
          <QuickAction icon="＋" title="Add job description" colors={c} onPress={() => router.push("/profile-setup" as any)} />
        </View>

        <View style={styles.sectionHeader}><Text style={[styles.sectionTitle, { color: c.text }]}>Recent Sessions</Text><Text style={[styles.sectionMeta, { color: c.muted }]}>Your latest practice</Text></View>
        {loadError ? (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={[styles.emptyTitle, { color: c.text }]}>Your dashboard couldn’t refresh</Text><Text style={[styles.emptyText, { color: c.muted }]}>Pull down to try again. Your saved career profile is still available.</Text></View>
        ) : (
          <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: c.elevated }]}><Text style={{ color: c.accent, fontSize: 19 }}>✦</Text></View>
            <View style={styles.emptyCopy}><Text style={[styles.emptyTitle, { color: c.text }]}>Your practice journey starts here</Text><Text style={[styles.emptyText, { color: c.muted }]}>Completed sessions and feedback will appear here.</Text></View>
          </View>
        )}
      </ScrollView>
      <View style={[styles.bottomNav, { backgroundColor: c.background, borderTopColor: c.border }]}>
        <View style={styles.navItem}><Text style={[styles.navGlyph, { color: c.accent }]}>⌂</Text><Text style={[styles.navLabel, { color: c.accent }]}>Home</Text></View>
        <Pressable onPress={() => router.push("/profile-setup" as any)} accessibilityRole="button" style={styles.navItem}><Text style={[styles.navGlyph, { color: c.muted }]}>◉</Text><Text style={[styles.navLabel, { color: c.muted }]}>Career</Text></Pressable>
        <Pressable onPress={() => router.push("/profile" as any)} accessibilityRole="button" style={styles.navItem}><Text style={[styles.navGlyph, { color: c.muted }]}>♙</Text><Text style={[styles.navLabel, { color: c.muted }]}>Profile</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

function QuickAction({ icon, title, colors, onPress }: { icon: string; title: string; colors: { text: string; muted: string; surface: string; border: string; accent: string }; onPress: () => void }) {
  return <Pressable onPress={onPress} accessibilityRole="button" style={[styles.actionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.actionIcon, { color: colors.accent }]}>{icon}</Text><Text style={[styles.actionTitle, { color: colors.text }]}>{title}</Text></Pressable>;
}

const styles = StyleSheet.create({
  root: { flex: 1 }, scroll: { paddingHorizontal: 22, paddingBottom: 18 },
  header: { minHeight: 56, flexDirection: "row", alignItems: "center", marginBottom: 14 }, greetingBlock: { flex: 1 }, greeting: { fontSize: 18, fontWeight: "700" }, headerHint: { fontSize: 11, marginTop: 4 },
  avatar: { width: 40, height: 40, borderWidth: 1, borderRadius: 20, alignItems: "center", justifyContent: "center", marginLeft: 12 }, avatarText: { fontSize: 14, fontWeight: "700" }, notification: { width: 40, height: 40, borderWidth: 1, borderRadius: 20, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  heroCard: { minHeight: 282, borderWidth: 1, borderRadius: 24, overflow: "hidden", padding: 17, alignItems: "center", justifyContent: "flex-end" }, heroArt: { height: 122, width: "100%", alignItems: "center", justifyContent: "center", marginBottom: 3 }, artGlow: { position: "absolute", width: 168, height: 70, borderRadius: 84, opacity: 0.24, bottom: 2 }, caseHandle: { width: 42, height: 24, borderWidth: 5, borderBottomWidth: 0, borderTopLeftRadius: 10, borderTopRightRadius: 10, marginBottom: -2 }, caseBody: { width: 124, height: 75, borderRadius: 18, alignItems: "center", justifyContent: "center", shadowColor: "#7957F5", shadowOpacity: 0.42, shadowRadius: 17, elevation: 8 }, caseBand: { position: "absolute", top: 0, width: 12, height: 75, backgroundColor: "#957CFF", opacity: 0.7 }, caseLock: { width: 14, height: 17, borderRadius: 4, backgroundColor: "#FFD873", borderWidth: 2, borderColor: "#E9AA49" }, heroTitle: { fontSize: 20, lineHeight: 25, fontWeight: "700", letterSpacing: -0.4, marginTop: 6, textAlign: "center" }, body: { fontSize: 11, lineHeight: 16, marginTop: 5, textAlign: "center" }, primary: { minHeight: 42, borderRadius: 14, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "stretch", marginTop: 12 }, primaryText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  loadingCard: { borderWidth: 1, borderRadius: 24, padding: 19, minHeight: 185, justifyContent: "center", gap: 12 }, skeletonLine: { height: 11, borderRadius: 6 }, profilePrompt: { borderWidth: 1, borderRadius: 17, padding: 13, flexDirection: "row", alignItems: "center", gap: 10, marginTop: 13 }, promptIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" }, promptIconText: { color: "#FFF", fontSize: 17 }, promptCopy: { flex: 1 }, promptTitle: { fontSize: 11, fontWeight: "700" }, promptBody: { fontSize: 9, lineHeight: 14, marginTop: 3 },
  sectionHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 20, marginBottom: 9 }, sectionTitle: { fontSize: 15, fontWeight: "700" }, sectionMeta: { fontSize: 9 }, actionsRow: { flexDirection: "row", gap: 9 }, actionCard: { flex: 1, minHeight: 75, borderWidth: 1, borderRadius: 16, padding: 11, justifyContent: "center" }, actionIcon: { fontSize: 19, marginBottom: 5 }, actionTitle: { fontSize: 10, fontWeight: "700" },
  emptyCard: { borderWidth: 1, borderRadius: 17, padding: 14, flexDirection: "row", alignItems: "center", gap: 11 }, emptyIcon: { width: 35, height: 35, borderRadius: 12, alignItems: "center", justifyContent: "center" }, emptyCopy: { flex: 1 }, emptyTitle: { fontSize: 12, fontWeight: "700" }, emptyText: { fontSize: 10, lineHeight: 15, marginTop: 3 },
  bottomNav: { minHeight: 58, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-around", alignItems: "center", paddingBottom: 3 }, navItem: { minWidth: 66, alignItems: "center", justifyContent: "center", gap: 1 }, navGlyph: { fontSize: 18 }, navLabel: { fontSize: 9, fontWeight: "600" },
});
