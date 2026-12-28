import type { ImageSourcePropType } from "react-native";
import type { ImageRef } from "expo-image";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../theme/AppTheme";

export function BrandLockup({ compact = false }: { compact?: boolean }) {
  const { colors: c } = useAppTheme();
  return (
    <View style={styles.brandRow}>
      <View style={[styles.brandMark, { backgroundColor: c.accent }]}>
        <Text style={styles.brandMarkText}>▲</Text>
      </View>
      <Text style={[styles.brandText, compact && styles.brandCompact, { color: c.text }]}>PrepMate</Text>
    </View>
  );
}

type IntroFlowProps = {
  title: string;
  description: string;
  image: ImageSourcePropType | ImageRef;
  step: number;
  buttonLabel: string;
  onNext: () => void;
  onSkip: () => void;
  onBack?: () => void;
};

export function IntroFlow({ title, description, image, step, buttonLabel, onNext, onSkip, onBack }: IntroFlowProps) {
  const { colors: c } = useAppTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <View pointerEvents="none" style={styles.glowStage}>
        <View style={[styles.glow, { backgroundColor: c.accent }]} />
      </View>
      <View style={styles.header}>
        {onBack ? (
          <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Go back" style={styles.headerAction}>
            <Text style={[styles.backIcon, { color: c.text }]}>‹</Text>
          </Pressable>
        ) : <BrandLockup compact />}
        <Pressable onPress={onSkip} accessibilityRole="button" style={styles.headerAction}>
          <Text style={[styles.skipText, { color: c.muted }]}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.copy}>
        <Text style={[styles.title, { color: c.text }]}>{title}</Text>
        <Text style={[styles.description, { color: c.muted }]}>{description}</Text>
      </View>
      <View style={styles.illustrationStage}>
        <Image source={image as never} contentFit="contain" transition={0} style={styles.illustration} accessibilityIgnoresInvertColors />
      </View>
      <View style={styles.footer}>
        <View style={styles.pagination} accessibilityLabel={`Onboarding page ${step} of 3`}>
          {[1, 2, 3].map((dot) => (
            <View key={dot} style={[styles.dot, { backgroundColor: dot === step ? c.accent : c.elevated, width: dot === step ? 22 : 7 }]} />
          ))}
        </View>
        <Pressable onPress={onNext} accessibilityRole="button" style={[styles.primaryButton, { backgroundColor: c.accent }]}>
          <Text style={styles.primaryText}>{buttonLabel}</Text>
          {step < 3 && <Text style={styles.arrow}>→</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 22, paddingBottom: 14, overflow: "hidden" },
  glowStage: { position: "absolute", left: 0, right: 0, top: 140, bottom: 120, alignItems: "center", justifyContent: "center" },
  glow: { width: 270, height: 270, borderRadius: 135, opacity: 0.12 },
  header: { height: 54, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandMark: { width: 28, height: 28, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#FFFFFF", fontSize: 17, lineHeight: 20, fontWeight: "900" },
  brandText: { fontSize: 17, fontWeight: "700", letterSpacing: -0.3 },
  brandCompact: { fontSize: 14 },
  headerAction: { minWidth: 42, minHeight: 42, alignItems: "center", justifyContent: "center" },
  backIcon: { fontSize: 34, lineHeight: 38, marginTop: -3 },
  skipText: { fontSize: 13, fontWeight: "600" },
  copy: { paddingTop: 22, paddingHorizontal: 2 },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.6, fontWeight: "700", maxWidth: 340 },
  description: { fontSize: 14, lineHeight: 21, marginTop: 8, maxWidth: 330 },
  illustrationStage: { flex: 1, minHeight: 220, maxHeight: 410, alignItems: "center", justifyContent: "center", marginTop: 2 },
  illustration: { width: "100%", height: "100%", maxWidth: 420 },
  footer: { paddingBottom: 8 },
  pagination: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, marginBottom: 18 },
  dot: { height: 7, borderRadius: 4 },
  primaryButton: { minHeight: 54, borderRadius: 17, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 10 },
  primaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  arrow: { color: "#FFFFFF", fontSize: 18, marginTop: -1 },
});
