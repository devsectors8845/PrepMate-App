import { router } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrandLockup } from "../components/IntroFlow";
import { useAppTheme } from "../theme/AppTheme";

export default function Welcome() {
  const { mode, colors: c, setMode } = useAppTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <View pointerEvents="none" style={styles.glowStage}>
        <View style={[styles.glow, { backgroundColor: c.accent }]} />
      </View>
      <View style={styles.header}>
        <BrandLockup />
        <Pressable onPress={() => setMode(mode === "dark" ? "light" : "dark")} accessibilityRole="button" accessibilityLabel={`Switch to ${mode === "dark" ? "light" : "dark"} theme`} style={[styles.themeButton, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.themeText, { color: c.text }]}>{mode === "dark" ? "Light" : "Dark"}</Text>
        </Pressable>
      </View>
      <View style={styles.hero}>
        <Image source={require("../../assets/images/coach-hero.png")} resizeMode="contain" style={styles.heroImage} accessibilityIgnoresInvertColors />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.eyebrow, { color: c.accent }]}>YOUR CAREER, READY</Text>
        <Text style={[styles.title, { color: c.text }]}>Your AI Interview Coach</Text>
        <Text style={[styles.description, { color: c.muted }]}>Practice smarter, build confidence and land your dream job.</Text>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={() => router.push("/onboarding" as any)} accessibilityRole="button" style={[styles.primary, { backgroundColor: c.accent }]}>
          <Text style={styles.primaryText}>Get Started</Text><Text style={styles.arrow}>→</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/login" as any)} accessibilityRole="button" style={[styles.secondary, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.secondaryText, { color: c.text }]}>Sign In</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 22, paddingBottom: 12, overflow: "hidden" },
  glowStage: { position: "absolute", left: 0, right: 0, top: 95, bottom: 160, alignItems: "center", justifyContent: "center" },
  glow: { width: 300, height: 300, borderRadius: 150, opacity: 0.11 },
  header: { height: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  themeButton: { minHeight: 34, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, justifyContent: "center" },
  themeText: { fontSize: 11, fontWeight: "600" },
  hero: { flex: 1, minHeight: 250, maxHeight: 420, alignItems: "center", justifyContent: "center", marginTop: 3 },
  heroImage: { width: "100%", height: "100%", maxWidth: 390 },
  copy: { paddingBottom: 17 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.6, marginBottom: 8 },
  title: { fontSize: 30, lineHeight: 36, letterSpacing: -0.7, fontWeight: "700" },
  description: { fontSize: 14, lineHeight: 21, marginTop: 8 },
  actions: { gap: 9 },
  primary: { minHeight: 54, borderRadius: 17, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 9 },
  primaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  arrow: { color: "#FFFFFF", fontSize: 18 },
  secondary: { minHeight: 46, borderRadius: 15, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontSize: 13, fontWeight: "600" },
});
