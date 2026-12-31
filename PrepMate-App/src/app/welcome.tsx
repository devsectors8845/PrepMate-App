import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { router } from "expo-router";
import { useEffect } from "react";
import { preloadOnboardingImages } from "../components/onboardingImages";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrandLockup } from "../components/IntroFlow";
import { useAppTheme } from "../theme/AppTheme";

export default function Welcome() {
  const { mode, colors: c, setMode } = useAppTheme();
  useEffect(() => {
    void preloadOnboardingImages();
  }, []);

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <View pointerEvents="none" style={styles.glowStage}>
        <View style={[styles.glow, { backgroundColor: c.accent }]} />
      </View>
      <View style={styles.header}>
        <BrandLockup />
        <Pressable
          onPress={() => setMode(mode === "dark" ? "light" : "dark")}
          accessibilityRole="button"
          accessibilityLabel={`Switch to ${mode === "dark" ? "light" : "dark"} theme`}
          style={[
            styles.themeButton,
            { backgroundColor: c.surface, borderColor: c.border },
          ]}
        >
          <Text style={[styles.themeText, { color: c.text }]}>
            {mode === "dark" ? "Light" : "Dark"}
          </Text>
        </Pressable>
      </View>
      <View style={styles.hero}>
        <Image
          source={require("../../assets/images/coach-hero.png")}
          resizeMode="contain"
          style={styles.heroImage}
          accessibilityIgnoresInvertColors
        />
      </View>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: c.text }]}>
          {"Your AI\nInterview Coach"}
        </Text>
        <View style={styles.descriptionBlock}>
          {[
            "Practice smarter, build confidence",
            "and land your dream job.",
          ].map((line) => (
            <Text
              key={line}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.description, { color: c.text }]}
            >
              {line}
            </Text>
          ))}
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable
          onPress={() => router.push("/onboarding" as any)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            styles.primary,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryText}>{"Get Started \u2192"}</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/login" as any)}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            styles.secondary,
            { backgroundColor: c.surface, borderColor: c.border },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.secondaryText, { color: c.text }]}>Sign In</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 16,
    overflow: "hidden",
  },
  glowStage: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 95,
    bottom: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  glow: { width: 300, height: 300, borderRadius: 150, opacity: 0.11 },
  header: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  themeButton: {
    minHeight: 34,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  themeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  hero: {
    flex: 1,
    minHeight: 220,
    maxHeight: 420,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 3,
  },
  heroImage: { width: "100%", height: "100%", maxWidth: 390 },
  copy: { paddingBottom: 24 },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 34,
    lineHeight: 41,
    letterSpacing: -0.5,
    textAlign: "left",
  },
  descriptionBlock: { marginTop: 12 },
  description: {
    fontFamily: "Inter_400Regular",
    fontSize: 18,
    lineHeight: 27,
    opacity: 0.85,
    textAlign: "left",
  },
  actions: { gap: 12 },
  button: {
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: "#5B2EF5" },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  secondary: { borderWidth: 1 },
  secondaryText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  pressed: { opacity: 0.8 },
});
