import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StatusBar, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../theme/AppTheme";

type Plan = "free" | "monthly" | "annual";

const features = [
  { label: "Interview practice", free: "3 sessions / month", pro: "Unlimited" },
  { label: "Detailed AI feedback", free: "Basic", pro: "In-depth coaching" },
  { label: "Practice modes", free: "Text", pro: "Text + voice" },
  { label: "Progress insights", free: "Essential", pro: "Full history" },
];

export default function SubscriptionScreen() {
  const { colors: c } = useAppTheme();
  const [selected, setSelected] = useState<Plan>("annual");
  const [notice, setNotice] = useState("");

  const choose = (plan: Plan) => { setSelected(plan); setNotice(""); };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]} edges={["top", "left", "right"]}>
      <StatusBar barStyle="light-content" />
      <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => safeBack("/profile")} style={styles.back} accessibilityRole="button" accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={21} color={c.text} />
          </Pressable>
          <Text style={[styles.headerLabel, { color: c.muted }]}>SUBSCRIPTION</Text>
          <View style={styles.back} />
        </View>

        <View style={styles.hero}>
          <View style={styles.crown}><Ionicons name="sparkles" size={23} color="#FFFFFF" /></View>
          <Text style={[styles.title, { color: c.text }]}>Go Premium</Text>
          <Text style={[styles.subtitle, { color: c.muted }]}>Unlock more practice and deeper coaching</Text>
        </View>

        <View style={styles.plans}>
          <PlanCard title="Free" cadence="/ month" price="$0" selected={selected === "free"} colors={c} onPress={() => choose("free")} />
          <PlanCard title="Pro Monthly" cadence="/ month" price="Store price" selected={selected === "monthly"} colors={c} onPress={() => choose("monthly")} />
          <PlanCard title="Pro Annual" cadence="/ year" price="Store price" selected={selected === "annual"} colors={c} onPress={() => choose("annual")} badge="Best value" />
        </View>

        <View style={[styles.comparison, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.compareHeader}>
            <Text style={[styles.compareTitle, { color: c.text }]}>What’s included</Text>
            <Text style={[styles.columnLabel, { color: c.muted }]}>FREE</Text>
            <Text style={[styles.columnLabel, { color: c.accent }]}>PRO</Text>
          </View>
          {features.map((feature, index) => (
            <View key={feature.label} style={[styles.featureRow, index < features.length - 1 && { borderBottomColor: c.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
              <Text style={[styles.featureName, { color: c.text }]}>{feature.label}</Text>
              <Text style={[styles.featureValue, { color: c.muted }]}>{feature.free}</Text>
              <Text style={[styles.featureValue, { color: c.text }]}>{feature.pro}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.disclosure, { backgroundColor: c.elevated }]}>
          <Ionicons name="information-circle-outline" size={17} color={c.accent} />
          <Text style={[styles.disclosureText, { color: c.muted }]}>Store pricing and billing details will appear here when subscriptions are connected. Subscriptions renew automatically unless cancelled through your app store account.</Text>
        </View>

        {notice ? <Text accessibilityRole="alert" style={[styles.notice, { color: c.muted }]}>{notice}</Text> : null}
        <Pressable onPress={() => setNotice("Subscriptions aren’t available yet. Store billing will be added before purchases are enabled.")} accessibilityRole="button" style={({ pressed }) => [styles.cta, { backgroundColor: c.accent, opacity: pressed ? 0.86 : 1 }]}>
          <Text style={styles.ctaText}>{selected === "free" ? "Continue with Free" : "Upgrade to Pro"}</Text>
          <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={() => setNotice("Restore will be available when store billing is connected.")} accessibilityRole="button" style={styles.restore}>
          <Ionicons name="refresh" size={15} color={c.muted} /><Text style={[styles.restoreText, { color: c.muted }]}>Restore purchases</Text>
        </Pressable>

        <Text style={[styles.legal, { color: c.muted }]}>By subscribing, you agree to our <Text style={{ color: c.text }}>Terms of Use</Text> and <Text style={{ color: c.text }}>Privacy Policy</Text>.</Text>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

function PlanCard({ title, price, cadence, selected, colors: c, onPress, badge }: { title: string; price: string; cadence: string; selected: boolean; colors: { surface: string; elevated: string; border: string; text: string; muted: string; accent: string }; onPress: () => void; badge?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }} style={[styles.planCard, { backgroundColor: selected ? c.elevated : c.surface, borderColor: selected ? c.accent : c.border }]}>
      {badge ? <View style={[styles.badge, { backgroundColor: c.accent }]}><Text style={styles.badgeText}>{badge}</Text></View> : null}
      <View style={[styles.radio, { borderColor: selected ? c.accent : c.muted }]}>{selected ? <View style={[styles.radioDot, { backgroundColor: c.accent }]} /> : null}</View>
      <Text numberOfLines={1} style={[styles.planTitle, { color: c.text }]}>{title}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.price, { color: c.text }]}>{price}</Text>
      <Text style={[styles.cadence, { color: c.muted }]}>{cadence}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 }, content: { paddingHorizontal: 18, paddingBottom: 24 },
  header: { height: 46, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, back: { width: 38, height: 40, justifyContent: "center" }, headerLabel: { fontSize: 10, letterSpacing: 1.8, fontWeight: "800" },
  hero: { alignItems: "center", paddingTop: 13, paddingBottom: 21 }, crown: { width: 48, height: 48, borderRadius: 16, backgroundColor: "#7957F5", alignItems: "center", justifyContent: "center", marginBottom: 10 }, title: { fontSize: 25, fontWeight: "800", letterSpacing: -0.6 }, subtitle: { fontSize: 12, marginTop: 5, textAlign: "center" },
  plans: { flexDirection: "row", gap: 8, marginBottom: 16 }, planCard: { flex: 1, minHeight: 126, borderRadius: 15, borderWidth: 1.5, paddingHorizontal: 9, paddingTop: 13, paddingBottom: 10, alignItems: "center", justifyContent: "center" }, radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginBottom: 7 }, radioDot: { width: 8, height: 8, borderRadius: 4 }, planTitle: { fontSize: 11, fontWeight: "700", textAlign: "center" }, price: { fontSize: 18, fontWeight: "800", marginTop: 7 }, cadence: { fontSize: 9, marginTop: 1 }, badge: { position: "absolute", top: -9, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 }, badgeText: { color: "#FFFFFF", fontSize: 8, fontWeight: "800" },
  comparison: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 11 }, compareHeader: { minHeight: 30, flexDirection: "row", alignItems: "center" }, compareTitle: { flex: 1, fontSize: 13, fontWeight: "800" }, columnLabel: { width: 66, textAlign: "center", fontSize: 9, fontWeight: "800", letterSpacing: 0.7 }, featureRow: { minHeight: 44, flexDirection: "row", alignItems: "center", paddingVertical: 5 }, featureName: { flex: 1, fontSize: 10, fontWeight: "600", paddingRight: 5 }, featureValue: { width: 66, textAlign: "center", fontSize: 9, lineHeight: 13 },
  disclosure: { flexDirection: "row", gap: 8, padding: 11, borderRadius: 12, marginTop: 12 }, disclosureText: { flex: 1, fontSize: 10, lineHeight: 15 }, notice: { fontSize: 11, textAlign: "center", marginTop: 10, lineHeight: 15 }, cta: { minHeight: 49, borderRadius: 14, marginTop: 14, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8 }, ctaText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 }, restore: { minHeight: 39, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }, restoreText: { fontSize: 11, fontWeight: "600" }, legal: { textAlign: "center", fontSize: 9, lineHeight: 14, marginTop: 3 },
});
