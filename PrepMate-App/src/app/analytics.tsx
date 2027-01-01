import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { auth } from "../../firebaseConfig";
import { clearPracticeSessions, loadPracticeSessions, PracticeSession } from "../services/analytics";
import { useAppTheme } from "../theme/AppTheme";

type Range = "7d" | "30d" | "90d" | "all";
type HistoryFilter = "all" | "scored" | "unscored";
const tabs: { label: string; icon: keyof typeof Ionicons.glyphMap; path: string }[] = [
  { label: "Home", icon: "home", path: "/home" },
  { label: "Practice", icon: "headset-outline", path: "/profile-setup" },
  { label: "Analytics", icon: "stats-chart", path: "/analytics" },
  { label: "Resume", icon: "document-text-outline", path: "/resume" },
  { label: "Profile", icon: "person-outline", path: "/profile" },
];
const ranges: { key: Range; label: string }[] = [{ key: "7d", label: "7 days" }, { key: "30d", label: "30 days" }, { key: "90d", label: "90 days" }, { key: "all", label: "All time" }];

export default function AnalyticsScreen() {
  const { colors: c } = useAppTheme();
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [range, setRange] = useState<Range>("30d");
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [signedIn, setSignedIn] = useState(Boolean(auth.currentUser?.uid));
  const [now, setNow] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    const nowTimer = setTimeout(() => setNow(Date.now()), 0);
    const uid = auth.currentUser?.uid;
    setSignedIn(Boolean(uid));
    setLoading(true);
    setError(false);
    if (!uid) { setSessions([]); setLoading(false); return () => { active = false; clearTimeout(nowTimer); }; }
    void loadPracticeSessions(uid).then((items) => {
      if (active) setSessions(items.sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)));
    }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; clearTimeout(nowTimer); };
  }, []));

  const visibleSessions = useMemo(() => {
    const start = range === "all" ? 0 : now - Number(range.replace("d", "")) * 24 * 60 * 60 * 1000;
    return sessions.filter((session) => {
      const time = Date.parse(session.completedAt);
      return Number.isFinite(time) && time >= start && (historyFilter === "all" || (historyFilter === "scored" ? session.score !== null : session.score === null));
    });
  }, [historyFilter, now, range, sessions]);

  const scoreSessions = visibleSessions.filter((item) => typeof item.score === "number" && item.score >= 0 && item.score <= 100);
  const versions = new Set(scoreSessions.map((item) => item.rubricVersion).filter((value): value is string => Boolean(value)));
  const comparable = scoreSessions.length > 0 && scoreSessions.every((item) => Boolean(item.rubricVersion)) && versions.size === 1;
  const average = comparable ? Math.round(scoreSessions.reduce((sum, item) => sum + (item.score ?? 0), 0) / scoreSessions.length) : null;
  const chartSessions = comparable ? [...scoreSessions].sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt)).slice(-7) : [];
  const averageTime = visibleSessions.length ? Math.round(visibleSessions.reduce((sum, item) => sum + item.elapsedSeconds, 0) / visibleSessions.length) : 0;
  const partialData = visibleSessions.some((item) => item.score === null || !item.rubricVersion);
  const filters: { key: HistoryFilter; label: string }[] = [{ key: "all", label: "All" }, { key: "scored", label: "Scored" }, { key: "unscored", label: "No score" }];
  const confirmClearHistory = () => {
    const uid = auth.currentUser?.uid;
    if (!uid || !sessions.length) return;
    Alert.alert("Delete interview history?", "This deletes your saved interview reports and progress from this account and device.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete history", style: "destructive", onPress: () => { void clearPracticeSessions(uid).then(() => setSessions([])).catch(() => Alert.alert("Could not delete history", "Please try again when you are connected.")); } },
    ]);
  };

  return <SafeAreaView style={[styles.root, { backgroundColor: c.background }]} edges={["top", "left", "right"]}>
    <StatusBar style="light" />
    <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable onPress={() => safeBack("/home")} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}><Ionicons name="arrow-back" size={21} color={c.text} /></Pressable>
        <View style={styles.heading}><Text style={[styles.title, { color: c.text }]}>Your Progress</Text><Text style={[styles.subtitle, { color: c.muted }]}>Small steps add up. Keep building your confidence.</Text></View>
        <View style={styles.back} />
      </View>

      <View style={[styles.rangeBar, { backgroundColor: c.surface, borderColor: c.border }]}>
        {ranges.map((item) => <Pressable key={item.key} onPress={() => setRange(item.key)} accessibilityRole="button" accessibilityState={{ selected: range === item.key }} style={[styles.rangeButton, range === item.key && { backgroundColor: c.accent }]}><Text style={[styles.rangeText, { color: range === item.key ? "#FFFFFF" : c.muted }]}>{item.label}</Text></Pressable>)}
      </View>

      {loading ? <StateCard icon="hourglass-outline" title="Loading your progress" body="Your practice history is being prepared." colors={c} /> : null}
      {!loading && !signedIn ? <StateCard icon="person-circle-outline" title="Sign in to see your progress" body="Analytics are kept separate for each signed-in account." colors={c} /> : null}
      {!loading && error ? <StateCard icon="cloud-offline-outline" title="Couldn’t load analytics" body="Your saved progress could not be read. Try again by reopening this page." colors={c} /> : null}
      {!loading && signedIn && !error && visibleSessions.length === 0 ? <StateCard icon="bar-chart-outline" title={sessions.length ? "No sessions in this range" : "Your progress starts here"} body={sessions.length ? "Choose a longer date range to see earlier practice." : "Complete an interview practice session and it will appear here."} colors={c} /> : null}

      {!loading && signedIn && !error && visibleSessions.length > 0 ? <>
        {partialData || (scoreSessions.length > 1 && versions.size > 1) ? <View style={[styles.partial, { backgroundColor: c.elevated }]}><Ionicons name="information-circle-outline" size={17} color={c.accent} /><Text style={[styles.partialText, { color: c.muted }]}>{versions.size > 1 ? "Scoring versions differ. Score comparisons are hidden until reports use a consistent rubric." : "Some reports do not include a score or rubric version yet. Those scores are not averaged or compared."}</Text></View> : null}

        <View style={styles.metrics}>
          <Metric label="Sessions" value={String(visibleSessions.length)} icon="chatbubbles-outline" colors={c} />
          <Metric label="Practice time" value={formatDuration(averageTime * visibleSessions.length)} icon="time-outline" colors={c} />
          <Metric label="Average score" value={average === null ? "—" : `${average}%`} icon="sparkles-outline" colors={c} />
        </View>

        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.cardHeading}><View><Text style={[styles.cardTitle, { color: c.text }]}>Score trend</Text><Text style={[styles.cardSubtitle, { color: c.muted }]}>{comparable ? `Comparable reports · ${scoreSessions.length} scored` : "Comparable, versioned reports only"}</Text></View><Ionicons name="analytics-outline" size={20} color={c.accent} /></View>
          {chartSessions.length >= 2 ? <ScoreChart sessions={chartSessions} colors={c} /> : <Text style={[styles.emptyChart, { color: c.muted }]}>{scoreSessions.length === 1 && comparable ? "One comparable score is saved. Complete another scored session to show a trend." : "A score trend will appear when at least two reports share the same rubric version."}</Text>}
        </View>

        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.cardHeading}><View><Text style={[styles.cardTitle, { color: c.text }]}>Strengths & focus areas</Text><Text style={[styles.cardSubtitle, { color: c.muted }]}>Based on category-level report data</Text></View><Ionicons name="fitness-outline" size={20} color={c.accent} /></View>
          <View style={[styles.unavailable, { backgroundColor: c.elevated }]}><Ionicons name="compass-outline" size={18} color={c.accent} /><Text style={[styles.unavailableText, { color: c.muted }]}>Category scores aren’t saved in session history yet. Your strongest and next focus areas will appear when reports provide consistent category data.</Text></View>
        </View>

        <View style={[styles.recommendation, { backgroundColor: c.accent }]}><View style={styles.recommendationTop}><Ionicons name="sparkles" size={17} color="#FFFFFF" /><Text style={styles.recommendationLabel}>NEXT PRACTICE</Text></View><Text style={styles.recommendationTitle}>Practice your target role again</Text><Text style={styles.recommendationBody}>Review your latest report, then repeat a session to build a useful, comparable progress history.</Text><Pressable onPress={() => router.push("/interview-setup" as any)} accessibilityRole="button" style={styles.recommendationButton}><Text style={[styles.recommendationButtonText, { color: c.accent }]}>Start practice</Text><Ionicons name="arrow-forward" size={15} color={c.accent} /></Pressable></View>

        <View style={styles.historyHeading}><View><Text style={[styles.cardTitle, { color: c.text }]}>Session history</Text><Text style={[styles.cardSubtitle, { color: c.muted }]}>Saved to this device and your account</Text></View><Pressable disabled={!sessions.length} onPress={confirmClearHistory} accessibilityRole="button" accessibilityLabel="Delete all interview history" style={{ opacity: sessions.length ? 1 : 0.4 }}><Ionicons name="trash-outline" size={19} color={c.accent} /></Pressable></View>
        <View style={styles.filterRow}>{filters.map((filter) => <Pressable key={filter.key} onPress={() => setHistoryFilter(filter.key)} accessibilityRole="button" accessibilityState={{ selected: historyFilter === filter.key }} style={[styles.filter, { borderColor: historyFilter === filter.key ? c.accent : c.border, backgroundColor: historyFilter === filter.key ? c.elevated : c.surface }]}><Text style={[styles.filterText, { color: historyFilter === filter.key ? c.text : c.muted }]}>{filter.label}</Text></Pressable>)}</View>
        {visibleSessions.length ? visibleSessions.map((item) => <SessionRow key={item.id} session={item} colors={c} />) : <Text style={[styles.noHistory, { color: c.muted }]}>No sessions match this filter.</Text>}
      </> : null}
    </KeyboardScrollView>
    <View style={[styles.tabBar, { backgroundColor: c.background, borderTopColor: c.border }]}>
      {tabs.map((tab) => <Pressable key={tab.label} onPress={() => { if (tab.label !== "Analytics") router.push(tab.path as any); }} accessibilityRole="tab" accessibilityState={{ selected: tab.label === "Analytics" }} style={styles.tab}>
        <Ionicons name={tab.icon} size={19} color={tab.label === "Analytics" ? c.accent : c.muted} />
        <Text style={[styles.tabLabel, { color: tab.label === "Analytics" ? c.accent : c.muted }]}>{tab.label}</Text>
      </Pressable>)}
    </View>
  </SafeAreaView>;
}

function Metric({ label, value, icon, colors: c }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap; colors: { surface: string; border: string; accent: string; muted: string; text: string } }) {
  return <View style={[styles.metric, { backgroundColor: c.surface, borderColor: c.border }]}><Ionicons name={icon} size={17} color={c.accent} /><Text numberOfLines={1} adjustsFontSizeToFit style={[styles.metricValue, { color: c.text }]}>{value}</Text><Text style={[styles.metricLabel, { color: c.muted }]}>{label}</Text></View>;
}

function ScoreChart({ sessions, colors: c }: { sessions: PracticeSession[]; colors: { elevated: string; accent: string; muted: string; text: string } }) {
  const summary = sessions.map((item) => `${new Date(item.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}: ${item.score} percent`).join("; ");
  return <View accessibilityRole="summary" accessibilityLabel={`Score trend. ${summary}`} style={styles.chart}>
    <View style={styles.chartLabels}><Text style={[styles.axisLabel, { color: c.muted }]}>100</Text><Text style={[styles.axisLabel, { color: c.muted }]}>50</Text><Text style={[styles.axisLabel, { color: c.muted }]}>0</Text></View>
    <View style={styles.bars}>{sessions.map((item) => <View key={item.id} style={styles.barColumn}><View style={[styles.barTrack, { backgroundColor: c.elevated }]}><View style={[styles.bar, { backgroundColor: c.accent, height: `${Math.max(5, item.score ?? 0)}%` }]} /></View><Text style={[styles.barValue, { color: c.text }]}>{item.score}</Text><Text style={[styles.barDate, { color: c.muted }]}>{new Date(item.completedAt).toLocaleDateString(undefined, { month: "numeric", day: "numeric" })}</Text></View>)}</View>
  </View>;
}

function SessionRow({ session, colors: c }: { session: PracticeSession; colors: { surface: string; border: string; accent: string; muted: string; text: string } }) {
  return <Pressable onPress={() => router.push({ pathname: "/interview-report" as never, params: { sessionId: session.id, role: session.role, reportStatus: session.score === null ? session.reportStatus : "ready", score: session.score === null ? "" : String(session.score) } } as never)} style={[styles.session, { backgroundColor: c.surface, borderColor: c.border }]} accessibilityRole="button" accessibilityLabel={`Open interview report for ${session.role}`}><View style={[styles.sessionIcon, { backgroundColor: c.border }]}><Ionicons name={session.mode.toLowerCase() === "voice" ? "mic-outline" : "chatbubble-ellipses-outline"} size={17} color={c.accent} /></View><View style={styles.sessionCopy}><Text numberOfLines={1} style={[styles.sessionRole, { color: c.text }]}>{session.role}</Text><Text style={[styles.sessionMeta, { color: c.muted }]}>{new Date(session.completedAt).toLocaleDateString()} · {session.mode} · {formatDuration(session.elapsedSeconds)}</Text></View><Text style={[styles.sessionScore, { color: session.score === null ? c.muted : c.accent }]}>{session.score === null ? "Pending" : `${session.score}%`}</Text></Pressable>;
}

function StateCard({ icon, title, body, colors: c }: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string; colors: { surface: string; border: string; accent: string; muted: string; text: string } }) {
  return <View style={[styles.stateCard, { backgroundColor: c.surface, borderColor: c.border }]}><Ionicons name={icon} size={27} color={c.accent} /><Text style={[styles.stateTitle, { color: c.text }]}>{title}</Text><Text style={[styles.stateBody, { color: c.muted }]}>{body}</Text></View>;
}

function formatDuration(seconds: number) {
  const minutes = Math.max(0, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

const styles = StyleSheet.create({
  root: { flex: 1 }, content: { paddingHorizontal: 17, paddingBottom: 28 }, header: { minHeight: 69, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, back: { width: 38, height: 42, justifyContent: "center" }, heading: { flex: 1, alignItems: "center" }, title: { fontSize: 21, fontWeight: "800", letterSpacing: -0.4 }, subtitle: { textAlign: "center", fontSize: 10, marginTop: 4 }, rangeBar: { flexDirection: "row", borderWidth: 1, borderRadius: 13, padding: 4, gap: 3, marginTop: 6, marginBottom: 13 }, rangeButton: { flex: 1, minHeight: 33, paddingHorizontal: 3, borderRadius: 9, alignItems: "center", justifyContent: "center" }, rangeText: { fontSize: 9, fontWeight: "700" },
  metrics: { flexDirection: "row", gap: 8, marginBottom: 11 }, metric: { flex: 1, minWidth: 0, minHeight: 91, borderWidth: 1, borderRadius: 14, padding: 10, justifyContent: "space-between" }, metricValue: { fontSize: 18, fontWeight: "800", marginTop: 7 }, metricLabel: { fontSize: 9, fontWeight: "600" }, card: { borderWidth: 1, borderRadius: 15, padding: 13, marginBottom: 10 }, cardHeading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }, cardTitle: { fontSize: 13, fontWeight: "800" }, cardSubtitle: { fontSize: 9, marginTop: 3 }, emptyChart: { fontSize: 10, lineHeight: 16, paddingVertical: 17, textAlign: "center" }, chart: { minHeight: 136, flexDirection: "row", gap: 7 }, chartLabels: { width: 24, justifyContent: "space-between", paddingBottom: 23, paddingTop: 1 }, axisLabel: { fontSize: 8 }, bars: { flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", gap: 7, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#77777744" }, barColumn: { flex: 1, alignItems: "center", height: 136, justifyContent: "flex-end", gap: 3 }, barTrack: { width: "64%", height: 93, borderRadius: 6, justifyContent: "flex-end", overflow: "hidden" }, bar: { width: "100%", borderTopLeftRadius: 5, borderTopRightRadius: 5 }, barValue: { fontSize: 8, fontWeight: "700" }, barDate: { fontSize: 7, marginBottom: 3 },
  partial: { flexDirection: "row", alignItems: "flex-start", gap: 7, padding: 10, borderRadius: 11, marginBottom: 10 }, partialText: { flex: 1, fontSize: 9, lineHeight: 14 }, unavailable: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 11, borderRadius: 11 }, unavailableText: { flex: 1, fontSize: 10, lineHeight: 15 }, recommendation: { borderRadius: 16, padding: 14, marginBottom: 16 }, recommendationTop: { flexDirection: "row", gap: 6, alignItems: "center" }, recommendationLabel: { color: "#FFFFFF", fontSize: 9, fontWeight: "800", letterSpacing: 1 }, recommendationTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800", marginTop: 10 }, recommendationBody: { color: "#F0EBFF", fontSize: 10, lineHeight: 15, marginTop: 5 }, recommendationButton: { minHeight: 34, paddingHorizontal: 11, borderRadius: 10, backgroundColor: "#FFFFFF", alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, marginTop: 11 }, recommendationButtonText: { fontSize: 10, fontWeight: "800" }, historyHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 9 }, filterRow: { flexDirection: "row", gap: 7, marginBottom: 8 }, filter: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6 }, filterText: { fontSize: 9, fontWeight: "700" }, session: { minHeight: 58, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, flexDirection: "row", alignItems: "center", gap: 9, marginBottom: 7 }, sessionIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" }, sessionCopy: { flex: 1 }, sessionRole: { fontSize: 10, fontWeight: "800" }, sessionMeta: { fontSize: 8, marginTop: 3 }, sessionScore: { fontSize: 11, fontWeight: "800" }, noHistory: { textAlign: "center", fontSize: 10, paddingVertical: 18 }, stateCard: { borderWidth: 1, borderRadius: 15, padding: 18, alignItems: "center", marginTop: 9, marginBottom: 12 }, stateTitle: { fontSize: 13, fontWeight: "800", marginTop: 9 }, stateBody: { fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 5 }, tabBar: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-around", borderTopWidth: StyleSheet.hairlineWidth, paddingBottom: 4 }, tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, paddingVertical: 6 }, tabLabel: { fontSize: 9, fontWeight: "600" },
});
