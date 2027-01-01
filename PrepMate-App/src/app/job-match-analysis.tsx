import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { get, push, ref, set } from "firebase/database";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, rtdb } from "../../firebaseConfig";
import { analyzePreparation, type PreparedAnalysis } from "../services/ai";

type Claim = { value: string; evidence?: string; confidence?: string };
type JobRecord = {
  description?: string;
  title?: string;
  company?: string;
  location?: string;
  requiredSkills?: string[];
  responsibilities?: string[];
  flags?: Record<string, unknown>;
  aiAnalysis?: { resumeId?: string; result?: PreparedAnalysis; updatedAt?: number };
};
type ResumeMetadata = { extracted?: { skills?: Claim[] } };
type Profile = { role?: string; experience?: string; skills?: string[]; history?: string };
type SourceSkill = { name: string; source: string; evidence: string };
type State = "analyzing" | "ready" | "incomplete" | "no-cv" | "no-job" | "error";

function normalize(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function withTimeout<T>(promise: Promise<T>, milliseconds: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), milliseconds);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

export default function JobMatchAnalysisScreen() {
  const { jobId } = useLocalSearchParams<{ jobId?: string }>();
  const uid = auth.currentUser?.uid;
  const [state, setState] = useState<State>("analyzing");
  const [job, setJob] = useState<JobRecord | null>(null);
  const [profile, setProfile] = useState<Profile>({});
  const [resumeMetadata, setResumeMetadata] = useState<ResumeMetadata | null>(null);
  const [currentResumeId, setCurrentResumeId] = useState("");
  const [analysis, setAnalysis] = useState<PreparedAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [analysisStage, setAnalysisStage] = useState("Loading your saved CV and job description…");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!uid || !jobId) { if (active) setState("no-job"); return; }
      try {
        setAnalysisStage("Loading your saved CV and job description…");
        const [jobSnapshot, latestResumeSnapshot, profileJson] = await withTimeout(Promise.all([
          get(ref(rtdb, `users/${uid}/jobDescriptions/${jobId}`)),
          get(ref(rtdb, `users/${uid}/latestResumeId`)),
          AsyncStorage.getItem("prepmate.profile.v1"),
        ]), 25_000, "Loading your CV and job description timed out. Check Firebase Database access and retry.");
        if (!active) return;
        if (!jobSnapshot.exists()) { setState("no-job"); return; }
        const jobData = jobSnapshot.val() as JobRecord;
        setJob(jobData);
        let profileData: Profile = {};
        if (profileJson) {
          try { profileData = JSON.parse(profileJson) as Profile; } catch { profileData = {}; }
        }
        setProfile(profileData);
        const currentResumeId = latestResumeSnapshot.val() as string | null;
        setCurrentResumeId(currentResumeId || "");
        let resumeData: ResumeMetadata | null = null;
        if (currentResumeId) {
          const metadataSnapshot = await withTimeout(get(ref(rtdb, `users/${uid}/resumes/${currentResumeId}/metadata`)), 20_000, "Loading your saved CV timed out. Check Firebase Database access and retry.");
          if (metadataSnapshot.exists()) {
            resumeData = metadataSnapshot.val() as ResumeMetadata;
            setResumeMetadata(resumeData);
          }
        }
        if (!currentResumeId) { setState("no-cv"); return; }
        if (jobData.aiAnalysis?.resumeId === currentResumeId && jobData.aiAnalysis.result) {
          setAnalysis(jobData.aiAnalysis.result);
          setResumeMetadata({ ...resumeData, extracted: jobData.aiAnalysis.result.resume as ResumeMetadata["extracted"] });
          setJob({ ...jobData, title: jobData.aiAnalysis.result.job.title, requiredSkills: jobData.aiAnalysis.result.job.requiredSkills, responsibilities: jobData.aiAnalysis.result.job.responsibilities });
          setState("ready");
          return;
        }
        setAnalysisStage("Sending the saved CV facts and job description to Gemini…");
        const prepared = await withTimeout(analyzePreparation({ resumeId: currentResumeId, jobId }), 125_000, "Gemini comparison timed out after two minutes. Check the backend terminal for the request status, then retry.");
        if (!active) return;
        setAnalysis(prepared);
        setResumeMetadata({ ...resumeData, extracted: prepared.resume as ResumeMetadata["extracted"] });
        setJob({ ...jobData, title: prepared.job.title, requiredSkills: prepared.job.requiredSkills, responsibilities: prepared.job.responsibilities });
        setState("ready");
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : "Check your connection and try again.";
          const normalized = message.toLowerCase();
          setAnalysisError(normalized.includes("404") || normalized.includes("not-found") || normalized.includes("does not exist") || (normalized.includes("function") && normalized.includes("not found"))
            ? "The backend returned 404. Confirm analyzePreparation is deployed in us-central1 and that this signed-in account has both the CV and job records. Restart or rebuild the app after updating it, then retry."
            : message);
          setState("error");
        }
      }
    };
    void load();
    return () => { active = false; };
  }, [jobId, retryKey, uid]);

  const sourceSkills = useMemo<SourceSkill[]>(() => {
    const cvSkills = resumeMetadata?.extracted?.skills ?? [];
    return [
      ...cvSkills.map((item) => ({ name: item.value, source: "Uploaded CV", evidence: item.evidence || "CV extraction" })),
      ...(profile.skills ?? []).map((name) => ({ name, source: "Career profile", evidence: `Profile skill: ${name}` })),
    ];
  }, [profile.skills, resumeMetadata]);

  const required = job?.requiredSkills ?? [];
  const skillsCompared = required.map((requirement) => {
    const source = sourceSkills.find((skill) => normalize(skill.name) === normalize(requirement));
    return { requirement, source };
  });
  const matched = analysis?.match.matchingSkills.map((requirement) => ({ requirement, source: sourceSkills.find((skill) => normalize(skill.name) === normalize(requirement)) })) ?? skillsCompared.filter((item) => item.source);
  const gaps = analysis?.match.missingSkills.map((requirement) => ({ requirement, source: undefined })) ?? skillsCompared.filter((item) => !item.source);
  const roleName = job?.title || "Target job";

  const flagItem = async (text: string) => {
    if (!uid || !jobId) return;
    try {
      const flagRef = push(ref(rtdb, `users/${uid}/jobDescriptions/${jobId}/flags`));
      await set(flagRef, { text, ownerUid: uid, createdAt: Date.now() });
      Alert.alert("Thanks for the feedback", "We’ve flagged this item for correction.");
    } catch {
      Alert.alert("Could not save feedback", "Please try again.");
    }
  };

  const startDetails = () => router.push({
    pathname: "/interview-setup",
    params: { jobId: jobId ?? "", resumeId: currentResumeId, role: roleName === "Target job" ? profile.role || "" : roleName },
  });

  const handlePrimary = () => {
    if (state === "no-job") {
      router.replace("/job-description" as never);
      return;
    }
    if (state === "error") {
      setAnalysisError("");
      setState("analyzing");
      setRetryKey((value) => value + 1);
      return;
    }
    startDetails();
  };

  const stateText: Record<State, { title: string; detail: string; color: string }> = {
    analyzing: { title: "Analyzing your preparation", detail: "Reviewing the CV and job description with Gemini. This may take a moment.", color: "#39C7E8" },
    ready: { title: "AI comparison ready", detail: "Scores are practice estimates based on your CV and the supplied job description, not official ATS results.", color: "#28D8B2" },
    incomplete: { title: "Low-confidence comparison", detail: "Some structured skills or CV facts are missing. No match score is shown.", color: "#F0BA62" },
    "no-cv": { title: "No CV found", detail: "Upload a CV to compare it with this job. You can still continue to interview setup.", color: "#F0BA62" },
    "no-job": { title: "No job description found", detail: "Add a job description before viewing match insights.", color: "#F0BA62" },
    error: { title: "Could not load comparison", detail: analysisError || "Check your connection and try again.", color: "#FF758A" },
  };
  const banner = stateText[state];

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => safeBack("/job-description")} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="Go back">
          <MaterialCommunityIcons name="chevron-left" size={27} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Job Match Insight</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={() => router.push("/resume" as never)} accessibilityRole="button"><Text style={styles.headerActionText}>Change CV</Text></Pressable>
          <Pressable onPress={() => router.push("/job-description" as never)} accessibilityRole="button"><Text style={styles.headerActionText}>Change job</Text></Pressable>
        </View>
      </View>
      <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.statusBanner, { borderColor: `${banner.color}55` }]}>
          {state === "analyzing" ? <ActivityIndicator color={banner.color} size="small" /> : <View style={[styles.dot, { backgroundColor: banner.color }]} />}
          <View style={styles.bannerCopy}>
            <Text style={[styles.bannerTitle, { color: banner.color }]}>{banner.title}</Text>
            <Text style={styles.bannerDetail}>{state === "analyzing" ? analysisStage : banner.detail}</Text>
          </View>
        </View>

        <View style={styles.jobCard}>
          <Text style={styles.eyebrow}>TARGET ROLE</Text>
          <Text style={styles.jobTitle}>{roleName}</Text>
          {(job?.company || job?.location) ? <Text style={styles.jobMeta}>{[job.company, job.location].filter(Boolean).join(" · ")}</Text> : <Text style={styles.jobMeta}>Company and location not provided</Text>}
        </View>

        <View style={styles.overview}>
          <View style={[styles.ring, { borderColor: state === "ready" ? "#20D7AF" : "#51426F" }]}>
            <MaterialCommunityIcons name={state === "ready" ? "check" : "chart-donut"} size={29} color={state === "ready" ? "#20D7AF" : "#C6A9FF"} />
            <Text style={styles.ringLabel}>{state === "ready" ? "Reviewed" : "Partial"}</Text>
          </View>
          <Text style={styles.overviewTitle}>{matched.length} matched · {gaps.length} not found</Text>
          <Text style={styles.overviewDetail}>No probability of getting hired is calculated.</Text>
          {analysis ? <Text style={styles.overviewDetail}>Estimated match {analysis.match.overall}/100 · Technical {analysis.match.technical} · Experience {analysis.match.experience} · Education {analysis.match.education} · Keywords {analysis.match.keywordCoverage}</Text> : null}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Matched skills</Text>
          {matched.length ? (
            <View style={styles.chips}>
              {matched.map(({ requirement, source }) => <View key={requirement} style={styles.matchedChip}><Text style={styles.chipText}>{requirement}</Text></View>)}
            </View>
          ) : <Text style={styles.emptyText}>No exact matches from the structured facts supplied.</Text>}
          {matched.map(({ requirement, source }) => (
            <View key={`evidence-${requirement}`} style={styles.evidenceRow}>
              <MaterialCommunityIcons name="check-circle" size={17} color="#29D6B0" />
              <View style={styles.evidenceCopy}><Text style={styles.evidenceText}>{source?.evidence}</Text><Text style={styles.evidenceSource}>{source?.source} · job requirement: {requirement}</Text></View>
              <Pressable onPress={() => void flagItem(requirement)} accessibilityRole="button"><Text style={styles.flagText}>Flag</Text></Pressable>
            </View>
          ))}
        </View>

        <View style={styles.gapCard}>
          <Text style={styles.sectionTitle}>Not found in supplied materials</Text>
          <Text style={styles.gapHint}>These items were not found in the CV/profile data we could compare. This does not prove you lack the skill.</Text>
          {gaps.length ? gaps.map(({ requirement }) => (
            <View key={requirement} style={styles.gapRow}>
              <View style={styles.gapChip}><Text style={styles.chipText}>{requirement}</Text></View>
              <Pressable onPress={() => void flagItem(requirement)} accessibilityRole="button"><Text style={styles.flagText}>Flag</Text></Pressable>
            </View>
          )) : <Text style={styles.emptyText}>{required.length ? "All listed requirements were found in supplied profile facts." : "No structured skill requirements were provided in the job description."}</Text>}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Experience & responsibilities</Text>
          <Text style={styles.alignmentText}>Profile role: {profile.role || "Not provided"}</Text>
          <Text style={styles.alignmentText}>Experience: {profile.experience || "Not provided"}</Text>
          {job?.responsibilities?.length ? job.responsibilities.map((item, index) => <Text key={`${item}-${index}`} style={styles.responsibility}>• {item}</Text>) : <Text style={styles.emptyText}>No labeled responsibilities were extracted from the supplied job text.</Text>}
          <Text style={styles.evidenceSource}>Alignment is shown as context only; it is not scored.</Text>
        </View>

        <View style={styles.prepCard}>
          <Text style={styles.sectionTitle}>Preparation priorities</Text>
          {analysis?.match.recommendations.length ? analysis.match.recommendations.map((item, index) => <Text key={`recommendation-${index}`} style={styles.prepText}>• {item}</Text>) : gaps.length ? gaps.slice(0, 5).map(({ requirement }) => <Text key={requirement} style={styles.prepText}>• Prepare a concrete example for {requirement}.</Text>) : <Text style={styles.prepText}>• Prepare evidence-backed examples for the job responsibilities and skills listed above.</Text>}
          {analysis?.match.roadmap.map((item, index) => <Text key={`roadmap-${index}`} style={styles.prepText}>• {item}</Text>)}
          {analysis ? <Text style={styles.evidenceSource}>{analysis.match.rubric}</Text> : null}
        </View>

        <Pressable onPress={handlePrimary} style={styles.startButton} accessibilityRole="button">
          <Text style={styles.startText}>{state === "no-job" ? "Add Job Description" : state === "error" ? "Retry Analysis" : state === "no-cv" ? "Continue to Interview Setup" : "Start Details"}</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color="#FFFFFF" />
        </Pressable>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#07061C" },
  header: { minHeight: 52, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerButton: { width: 34, height: 42, justifyContent: "center" },
  headerTitle: { flex: 1, color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  headerActions: { alignItems: "flex-end", gap: 5, minWidth: 72 },
  headerActionText: { color: "#C9A8FF", fontSize: 10, fontWeight: "700" },
  content: { paddingHorizontal: 18, paddingTop: 7, paddingBottom: 26, gap: 13 },
  statusBanner: { flexDirection: "row", gap: 10, alignItems: "center", borderRadius: 14, borderWidth: 1, backgroundColor: "#101027", padding: 12 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  bannerCopy: { flex: 1 },
  bannerTitle: { fontSize: 12, fontWeight: "700" },
  bannerDetail: { color: "#C0BED2", fontSize: 10, lineHeight: 15, marginTop: 3 },
  jobCard: { padding: 15, borderRadius: 16, backgroundColor: "#11102E" },
  eyebrow: { color: "#AAA7C3", fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  jobTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "700", marginTop: 6 },
  jobMeta: { color: "#B8B6CD", fontSize: 10, marginTop: 5 },
  overview: { alignItems: "center", padding: 16, borderRadius: 17, backgroundColor: "#0E0E29" },
  ring: { width: 100, height: 100, borderRadius: 50, borderWidth: 6, alignItems: "center", justifyContent: "center", gap: 2 },
  ringLabel: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  overviewTitle: { color: "#FFFFFF", fontSize: 14, fontWeight: "700", marginTop: 10 },
  overviewDetail: { color: "#A6A4BD", fontSize: 9, textAlign: "center", marginTop: 4 },
  sectionCard: { padding: 14, borderRadius: 16, backgroundColor: "#11102E" },
  sectionTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "700", marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  matchedChip: { backgroundColor: "#125045", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6 },
  gapChip: { backgroundColor: "#46213D", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6 },
  chipText: { color: "#F5F2FF", fontSize: 10, fontWeight: "600" },
  evidenceRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingTop: 10, marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#343251" },
  evidenceCopy: { flex: 1 },
  evidenceText: { color: "#E7E5F2", fontSize: 10, lineHeight: 15 },
  evidenceSource: { color: "#9795AF", fontSize: 9, lineHeight: 14, marginTop: 4 },
  flagText: { color: "#CBB3FF", fontSize: 9, fontWeight: "700", padding: 4 },
  emptyText: { color: "#9B99B2", fontSize: 10, lineHeight: 15 },
  gapCard: { padding: 14, borderRadius: 16, backgroundColor: "#1B112C" },
  gapHint: { color: "#B7AFC7", fontSize: 9, lineHeight: 14, marginBottom: 7 },
  gapRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 8, marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "#42304E" },
  alignmentText: { color: "#D7D5E7", fontSize: 10, marginTop: 5 },
  responsibility: { color: "#D7D5E7", fontSize: 10, lineHeight: 15, marginTop: 6 },
  prepCard: { padding: 14, borderRadius: 16, backgroundColor: "#15112F" },
  prepText: { color: "#DDD7F1", fontSize: 10, lineHeight: 16, marginTop: 4 },
  startButton: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 14, backgroundColor: "#5922F5" },
  startText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
