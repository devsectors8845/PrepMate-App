import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, router, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { auth } from "../../firebaseConfig";

type Profile = { name?: string };
type IconName = keyof typeof Ionicons.glyphMap;
type ActionIcon = keyof typeof MaterialCommunityIcons.glyphMap;

const actions: { title: string; icon: ActionIcon; path: string }[] = [
  { title: "Analyze CV", icon: "clipboard-account-outline", path: "/resume" },
  {
    title: "Job Match",
    icon: "account-search-outline",
    path: "/job-description",
  },
  { title: "View Feedback", icon: "account-group", path: "/detailed-feedback" },
];

const tabs: { label: string; icon: IconName; path: string }[] = [
  { label: "Home", icon: "home", path: "/home" },
  { label: "Practice", icon: "headset-outline", path: "/profile-setup" },
  { label: "Analytics", icon: "stats-chart", path: "/analytics" },
  { label: "Resume", icon: "document-text-outline", path: "/resume" },
  { label: "Profile", icon: "person-circle-outline", path: "/profile" },
];

const go = (path: string) => router.push(path as any);

export default function Home() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [profile, setProfile] = useState<Profile>({});

  useFocusEffect(
    useCallback(() => {
      void AsyncStorage.getItem("prepmate.profile.v1")
        .then((value) => {
          setProfile(value ? (JSON.parse(value) as Profile) : {});
        })
        .catch(() => undefined);
    }, []),
  );

  const firstName = (
    profile.name?.trim() ||
    auth.currentUser?.displayName?.trim() ||
    "there"
  ).split(/\s+/)[0];

  if (!fontsLoaded && !fontError) return <View style={styles.root} />;

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.greeting} numberOfLines={1} adjustsFontSizeToFit>
          Hello, {firstName}
        </Text>
        <Text style={styles.headline}>Tell us about your career</Text>
        <Text style={styles.subline}>your interview practice.</Text>

        <View style={styles.hero}>
          <Image
            source={require("../../assets/images/career-bag.png")}
            resizeMode="contain"
            style={styles.bag}
            accessibilityLabel="Purple career briefcase"
          />
        </View>

        <Pressable
          onPress={() => router.push({ pathname: "/profile-setup", params: { flow: "practice" } } as any)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>Start Practice </Text>
        </Pressable>

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          {actions.map((item, index) => (
            <Pressable
              key={item.title}
              onPress={() => go(item.path)}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.card,
                index === 0 && styles.cardActive,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name={item.icon}
                size={32}
                color="#FFFFFF"
              />
              <Text style={styles.cardText}>{item.title}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View style={styles.nav}>
        {tabs.map((tab) => {
          const active = tab.label === "Home";
          return (
            <Pressable
              key={tab.label}
              onPress={() => {
                if (!active) go(tab.path);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.navItem, active && styles.navActive]}
            >
              <Ionicons
                name={tab.icon}
                size={23}
                color={active ? "#C9A8FF" : "#9291B3"}
              />
              <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#07061C" },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 14,
  },
  greeting: { fontFamily: "Inter_700Bold", fontSize: 28, color: "#FFFFFF" },
  headline: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 20,
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 24,
  },
  subline: {
    fontFamily: "Inter_400Regular",
    fontSize: 17,
    color: "#C3C2DA",
    textAlign: "center",
    marginTop: 8,
  },
  hero: { flex: 1, minHeight: 230, marginHorizontal: -22, marginVertical: 8 },
  bag: { width: "100%", height: "100%" },
  primary: {
    height: 58,
    borderRadius: 18,
    backgroundColor: "#5B1FF2",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    color: "#FFFFFF",
  },
  sectionTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 17,
    color: "#FFFFFF",
    marginTop: 22,
    marginBottom: 12,
  },
  actionsRow: { flexDirection: "row", gap: 12 },
  card: {
    flex: 1,
    height: 108,
    borderRadius: 16,
    backgroundColor: "#100F2B",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  cardActive: { backgroundColor: "#1C2255" },
  cardText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: "#FFFFFF",
    textAlign: "center",
  },
  nav: {
    flexDirection: "row",
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#0C0B24",
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 16,
    gap: 4,
  },
  navActive: { backgroundColor: "#211A52" },
  navLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: "#9291B3" },
  navLabelActive: { fontFamily: "Inter_600SemiBold", color: "#FFFFFF" },
  pressed: { opacity: 0.8 },
});

