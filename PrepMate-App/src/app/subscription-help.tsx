import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SupportCard, SupportLink, SupportNote, SupportPageShell } from "../components/SupportPageShell";
import { useAppTheme } from "../theme/AppTheme";

const items = [
  ["Price and billing period", "Before a real purchase, the App Store or Google Play localized price and billing period must be shown."],
  ["Renewal and cancellation", "Store subscriptions renew according to the terms shown at purchase. Cancel or manage a subscription from the Apple or Google account that purchased it."],
  ["Restore purchases", "Restore uses your store account to find earlier purchases. Store billing and restore are not connected in this build."],
  ["Account deletion", "Deleting your PrepMate account does not cancel a store subscription. Cancel it separately through Apple or Google."],
];

export default function SubscriptionHelpScreen() {
  const { colors: c } = useAppTheme();
  return <SupportPageShell title="Subscription Help" subtitle="Billing, renewal, cancellation and restore">
    <SupportNote>Subscriptions are not available until store billing is connected. No price shown in the app preview is a final storefront price.</SupportNote>
    {items.map(([title, body]) => <View key={title} style={[styles.section, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={[styles.title, { color: c.text }]}>{title}</Text><Text style={[styles.body, { color: c.muted }]}>{body}</Text></View>)}
    <SupportCard><SupportLink icon="card-outline" title="Open Subscription Plans" detail="View current plan screen" onPress={() => router.push("/subscription" as any)} /></SupportCard>
  </SupportPageShell>;
}

const styles = StyleSheet.create({ section: { borderWidth: 1, borderRadius: 14, padding: 13, marginBottom: 9 }, title: { fontSize: 12, fontWeight: "800", marginBottom: 6 }, body: { fontSize: 11, lineHeight: 17 } });
