import KeyboardScrollView from "../components/KeyboardScrollView";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, router, useFocusEffect } from "expo-router";
import { get, ref } from "firebase/database";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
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
import { auth, rtdb } from "../../firebaseConfig";
import { getInterview, getInterviewHistory, type InterviewHistoryItem } from "../services/ai";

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
  const [unfinished, setUnfinished] = useState<InterviewHistoryItem | null>(null);
  const [practiceBusy, setPracticeBusy] = useState(false);
  const [practiceError, setPracticeError] = useState("");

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

  const goToFirstIncompleteStep = async (forceNew = false) => {
    const uid = auth.currentUser?.uid;
    if (!uid) { router.push("/login" as never); return; }
    const profileJson = await AsyncStorage.getItem(`prepmate.profile.v1.${uid}`).catch(() => null);
    let savedProfile: { role?: string } = {};
    try { if (profileJson) savedProfile = JSON.parse(profileJson) as { role?: string }; } catch { savedProfile = {}; }
    if (!profileJson) { router.push({ pathname: "/profile-setup", params: { flow: "practice" } } as never); return; }
    const [resumeIdSnapshot, jobIdSnapshot] = await Promise.all([
      get(ref(rtdb, `users/${uid}/latestResumeId`)),
      get(ref(rtdb, `users/${uid}/latestJobDescriptionId`)),
    ]);
    const resumeId = resumeIdSnapshot.exists() ? String(resumeIdSnapshot.val()) : "";
    const jobId = jobIdSnapshot.exists() ? String(jobIdSnapshot.val()) : "";
    if (!resumeId) { router.push("/resume" as never); return; }
    const resumeSnapshot = await get(ref(rtdb, `users/${uid}/resumes/${resumeId}/metadata`));
    const resume = resumeSnapshot.val() as { analysisStatus?: string; analysis?: { summary?: unknown }; extracted?: { summary?: unknown } } | null;
    if (!resume || resume.analysisStatus !== "ready" || !(resume.analysis?.summary || resume.extracted?.summary)) {
      router.push({ pathname: "/resume-analysis", params: { resumeId } } as never);
      return;
    }
    if (!jobId) { router.push("/job-description" as never); return; }
    const jobSnapshot = await get(ref(rtdb, `users/${uid}/jobDescriptions/${jobId}`));
    const job = jobSnapshot.val() as { aiAnalysis?: { resumeId?: string; result?: unknown } } | null;
    if (!job?.aiAnalysis?.result || job.aiAnalysis.resumeId !== resumeId) {
      router.push({ pathname: "/job-match-analysis", params: { jobId } } as never);
      return;
    }
    router.push({ pathname: "/interview-setup", params: { role: savedProfile.role || "", resumeId, jobId, forceNew: forceNew ? "true" : "false" } } as never);
  };

  const startPractice = async () => {
    if (practiceBusy) return;
    setPracticeBusy(true);
    try {
      const result = await getInterviewHistory().catch(() => null);
      const candidate = result?.interviews.filter((item) => ["active", "failed"].includes(item.status) && item.sessionId && !item.result).sort((a, b) => b.createdAt - a.createdAt)[0];
      if (candidate) { setPracticeError(""); setUnfinished(candidate); return; }
      await goToFirstIncompleteStep(true);
    } catch {
      await goToFirstIncompleteStep(true);
    } finally { setPracticeBusy(false); }
  };

  const continueInterview = async () => {
    if (!unfinished) return;
    setPracticeBusy(true);
    try {
      const saved = await getInterview(unfinished.sessionId);
      const settings = unfinished.settings;
      const progress = saved.progress;
      const answers = (progress?.answers || saved.submittedAnswers).map((item) => {
        const question = saved.questions.find((candidate) => candidate.id === item.questionId);
        return { ...item, question: question?.question || "", category: question?.category || "" };
      });
      if (saved.status === "failed" && answers.length >= saved.questions.length) {
        router.replace({ pathname: "/interview-completed", params: { sessionId: saved.sessionId, role: unfinished.settings.role || "", type: unfinished.settings.type || "", duration: unfinished.settings.duration || "", mode: unfinished.settings.mode || "Text", answeredCount: String(answers.filter((item) => !item.skipped).length), skippedCount: String(answers.filter((item) => item.skipped).length), answersJson: JSON.stringify(answers), reportStatus: "queued" } } as never);
        setUnfinished(null);
        return;
      }
      const params = {
        role: settings.role || "", type: settings.type || "", difficulty: settings.difficulty || "", duration: settings.duration || "",
        mode: settings.mode || "Text", language: "English", questionNo: String(progress?.questionNo || answers.length + 1),
        total: String(saved.questions.length), questionCount: String(settings.questionCount || saved.questions.length),
        elapsed: String(progress?.elapsedSeconds || 0), sessionId: saved.sessionId, questionsJson: JSON.stringify(saved.questions),
        answersJson: JSON.stringify(answers), skippedCount: String(progress?.skippedCount || 0), draft: progress?.draft || "",
      };
      router.replace({ pathname: params.mode === "Text" ? "/text-interview" : "/interview-voice", params } as never);
      setUnfinished(null);
    } catch {
      setPracticeError("Could not load this saved interview. Check your connection and tap Continue to retry.");
    } finally { setPracticeBusy(false); }
  };

  if (!fontsLoaded && !fontError) return <View style={styles.root} />;

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <KeyboardScrollView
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
          onPress={() => void startPractice()}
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
              onPress={() => { if (item.title === "Analyze CV") void (async () => {
                const uid = auth.currentUser?.uid;
                if (!uid) { router.push("/login" as never); return; }
                const latest = await get(ref(rtdb, `users/${uid}/latestResumeId`)).catch(() => null);
                if (latest?.exists()) router.push({ pathname: "/resume-analysis", params: { resumeId: String(latest.val()) } } as never);
                else go(item.path);
              })(); else go(item.path); }}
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
      </KeyboardScrollView>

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
      <Modal visible={Boolean(unfinished)} transparent animationType="fade" onRequestClose={() => setUnfinished(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Interview in progress</Text>
            <Text style={styles.modalDetail}>{practiceError || `Continue your saved ${unfinished?.settings.role || "practice"} interview, or start fresh.`}</Text>
            <Pressable disabled={practiceBusy} onPress={() => void continueInterview()} style={styles.modalPrimary} accessibilityRole="button"><Text style={styles.modalPrimaryText}>{practiceBusy ? "Loading…" : "Continue"}</Text></Pressable>
            <Pressable disabled={practiceBusy} onPress={() => { setUnfinished(null); void goToFirstIncompleteStep(true); }} style={styles.modalSecondary} accessibilityRole="button"><Text style={styles.modalSecondaryText}>Start new</Text></Pressable>
            <Pressable onPress={() => { setUnfinished(null); setPracticeError(""); }} style={styles.modalCancel} accessibilityRole="button"><Text style={styles.modalCancelText}>Not now</Text></Pressable>
          </View>
        </View>
      </Modal>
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
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.72)", alignItems: "center", justifyContent: "center", padding: 24 },
  modalCard: { width: "100%", maxWidth: 380, borderRadius: 22, borderWidth: 1, borderColor: "#5B42A7", backgroundColor: "#11102E", padding: 22, gap: 12 },
  modalTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "700", textAlign: "center" },
  modalDetail: { color: "#C3C2DA", fontSize: 13, lineHeight: 19, textAlign: "center", marginBottom: 5 },
  modalPrimary: { minHeight: 50, borderRadius: 14, backgroundColor: "#5B22F4", alignItems: "center", justifyContent: "center" },
  modalPrimaryText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  modalSecondary: { minHeight: 46, borderRadius: 14, borderWidth: 1, borderColor: "#7549EB", alignItems: "center", justifyContent: "center" },
  modalSecondaryText: { color: "#D9C6FF", fontSize: 14, fontWeight: "600" },
  modalCancel: { minHeight: 34, alignItems: "center", justifyContent: "center" },
  modalCancelText: { color: "#AFAAC5", fontSize: 12 },
});

