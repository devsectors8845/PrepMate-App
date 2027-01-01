import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { get, ref, set } from "firebase/database";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, rtdb } from "../../firebaseConfig";
import { analyzeResume } from "../services/ai";

type Claim = { value: string; evidence?: string; confidence?: string };
type Suggestion = { text: string; evidence?: string; uncertainty?: string };
type Analysis = {
  summary?: { role?: Claim | string; experience?: Claim | string; strengths?: Claim[] };
  skills?: Claim[];
  experienceHighlights?: Claim[];
  education?: Claim[];
  suggestions?: Suggestion[];
  score?: number;
};
type ResumeRecord = {
  fileName?: string;
  analysisStatus?: string;
  analysisVersion?: number;
  extracted?: Analysis;
  analysis?: Analysis;
  suggestions?: Suggestion[];
  userCorrections?: { role?: string; experience?: string; updatedAt?: number };
  createdAt?: number;
};
type Status = "processing" | "ready" | "partial" | "unsupported" | "failed" | "stale";

function withTimeout<T>(promise: Promise<T>, milliseconds: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), milliseconds);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

function claim(value?: Claim | string): Claim | undefined {
  if (typeof value === "string") return value ? { value } : undefined;
  return value?.value ? value : undefined;
}

function Accordion({ title, items, emptyText }: { title: string; items: Claim[]; emptyText: string }) {
  const [open, setOpen] = useState(true);
  return (
    <View style={styles.sectionCard}>
      <Pressable onPress={() => setOpen((value) => !value)} style={styles.sectionHeader} accessibilityRole="button">
        <Text style={styles.sectionTitle}>{title}</Text>
        <MaterialCommunityIcons name={open ? "chevron-up" : "chevron-down"} size={21} color="#C6C3DC" />
      </Pressable>
      {open ? items.length ? items.map((item, index) => (
        <View key={`${item.value}-${index}`} style={styles.claimRow}>
          <Text style={styles.claimText}>{item.value}</Text>
          <Text style={styles.claimMeta}>{item.evidence ? `CV evidence: ${item.evidence}` : "Evidence not provided"}{item.confidence ? ` · ${item.confidence} confidence` : " · confidence unavailable"}</Text>
        </View>
      )) : <Text style={styles.emptyText}>{emptyText}</Text> : null}
    </View>
  );
}

const statusCopy: Record<Status, { title: string; detail: string; color: string }> = {
  processing: { title: "Processing resume", detail: "Reading the uploaded file…", color: "#37C8E7" },
  ready: { title: "Analysis ready", detail: "Extracted facts and improvement suggestions are shown separately.", color: "#20D6A1" },
  partial: { title: "CV saved", detail: "Your CV and job description will be analyzed together on the next step.", color: "#F0B75A" },
  unsupported: { title: "Unsupported layout", detail: "We couldn't read this document layout. Try uploading a text based PDF or Word file.", color: "#F0B75A" },
  failed: { title: "Analysis failed", detail: "Your CV remains saved. You can replace it and try again.", color: "#FF7388" },
  stale: { title: "Resume has changed", detail: "This analysis belongs to an older resume. Re-analyze your latest file to refresh it.", color: "#F0B75A" },
};

export default function ResumeAnalysisScreen() {
  const { resumeId } = useLocalSearchParams<{ resumeId?: string }>();
  const uid = auth.currentUser?.uid;
  const [record, setRecord] = useState<ResumeRecord | null>(null);
  const [status, setStatus] = useState<Status>("processing");
  const [loading, setLoading] = useState(true);
  const [roleEdit, setRoleEdit] = useState("");
  const [experienceEdit, setExperienceEdit] = useState("");
  const [saving, setSaving] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const analysis = record?.analysis ?? record?.extracted;
  const summary = analysis?.summary;
  const role = claim(summary?.role);
  const experience = claim(summary?.experience);
  const suggestions = analysis?.suggestions ?? record?.suggestions ?? [];
  const sourceDate = record?.createdAt ? new Date(record.createdAt).toLocaleString() : undefined;

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!uid || !resumeId) {
        if (active) { setStatus("failed"); setLoading(false); }
        return;
      }
      try {
        const [resumeSnapshot, latestSnapshot] = await withTimeout(Promise.all([
          get(ref(rtdb, `users/${uid}/resumes/${resumeId}/metadata`)),
          get(ref(rtdb, `users/${uid}/latestResumeId`)),
        ]), 20_000, "Loading your saved CV timed out. Check your Firebase Realtime Database connection and access, then retry.");
        if (!active) return;
        if (!resumeSnapshot.exists()) { setStatus("failed"); setLoading(false); return; }
        const resumeData = resumeSnapshot.val() as ResumeRecord;
        setRecord(resumeData);
        setRoleEdit(resumeData.userCorrections?.role ?? claim(resumeData.analysis?.summary?.role ?? resumeData.extracted?.summary?.role)?.value ?? "");
        setExperienceEdit(resumeData.userCorrections?.experience ?? claim(resumeData.analysis?.summary?.experience ?? resumeData.extracted?.summary?.experience)?.value ?? "");
        const latestResumeId = latestSnapshot.val() as string | null;
        const latest = latestResumeId && latestResumeId !== resumeId;
        setStatus(latest ? "stale" : ((resumeData.analysisStatus as Status) || "partial"));
        setLoading(false);
        if (latest || (resumeData.analysisStatus === "ready" && resumeData.analysis?.summary)) return;
        if (active) { setAnalysisError(""); setStatus("processing"); }
        const result = await analyzeResume({ resumeId });
        if (!active) return;
        const analyzedResume = result.resume as Analysis;
        const analyzedRecord = { ...resumeData, analysisStatus: "ready", analysisVersion: 4, analysis: analyzedResume, extracted: analyzedResume, suggestions: analyzedResume.suggestions } as ResumeRecord;
        setRecord(analyzedRecord);
        setRoleEdit(claim(analyzedResume.summary?.role)?.value ?? "");
        setExperienceEdit(claim(analyzedResume.summary?.experience)?.value ?? "");
        setStatus("ready");
      } catch (error) {
        if (active) {
          setAnalysisError(error instanceof Error ? error.message : "Could not load your saved CV. Check your connection and retry.");
          setStatus("failed");
          setLoading(false);
        }
      }
    };
    void load();
    return () => { active = false; };
  }, [resumeId, retryKey, uid]);

  const saveCorrections = async () => {
    if (!uid || !resumeId || saving) return;
    setSaving(true);
    try {
      await set(ref(rtdb, `users/${uid}/resumes/${resumeId}/metadata/userCorrections`), {
        role: roleEdit.trim(),
        experience: experienceEdit.trim(),
        updatedAt: Date.now(),
      });
      Alert.alert("Corrections saved", "Your corrected CV details are saved with this resume.");
    } catch {
      Alert.alert("Could not save", "Please check your connection and try again.");
    } finally { setSaving(false); }
  };

  const currentStatus = statusCopy[status] ?? statusCopy.partial;
  const facts = [
    { label: "Role", value: roleEdit, setValue: setRoleEdit, evidence: role?.evidence },
    { label: "Experience", value: experienceEdit, setValue: setExperienceEdit, evidence: experience?.evidence },
  ];

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <Pressable onPress={() => safeBack("/resume")} style={styles.headerButton} accessibilityRole="button" accessibilityLabel="Go back">
          <MaterialCommunityIcons name="chevron-left" size={27} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>CV Analysis</Text>
        <Pressable onPress={() => router.replace("/resume" as never)} style={[styles.headerButton, styles.headerRight]} accessibilityRole="button" accessibilityLabel="Upload a replacement resume">
          <MaterialCommunityIcons name="refresh" size={21} color="#D7D5EA" />
        </Pressable>
      </View>
      <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.statusBanner, { borderColor: `${currentStatus.color}55` }]}>
          {loading ? <ActivityIndicator size="small" color={currentStatus.color} /> : <View style={[styles.statusDot, { backgroundColor: currentStatus.color }]} />}
          <View style={styles.statusCopy}>
            <Text style={[styles.statusTitle, { color: currentStatus.color }]}>{loading ? "Loading analysis" : currentStatus.title}</Text>
            <Text style={styles.statusDetail}>{loading ? "Loading your saved CV details…" : analysisError || currentStatus.detail}</Text>
          </View>
        </View>

        <View style={styles.identityCard}>
          <View style={styles.resumeGlyph}><MaterialCommunityIcons name="file-document-outline" size={23} color="#FFFFFF" /></View>
          <View style={styles.identityCopy}>
            <Text numberOfLines={1} style={styles.fileName}>{record?.fileName ?? "Resume"}</Text>
            <Text style={styles.fileMeta}>Analysis v{record?.analysisVersion ?? 1}{sourceDate ? ` · ${sourceDate}` : ""}</Text>
          </View>
        </View>

        <View style={styles.scoreCard}>
          <View style={[styles.scoreRing, { borderColor: analysis?.score != null ? "#16D5B1" : "#28264E" }]}>
            <Text style={styles.scoreText}>{analysis?.score != null ? `${analysis.score}%` : "—"}</Text>
            <Text style={styles.scoreCaption}>{analysis?.score != null ? "CV quality" : "No score"}</Text>
          </View>
          <Text style={styles.scoreLabel}>{analysis?.score != null ? "Analysis score" : "No analysis score yet"}</Text>
          <Text style={styles.scoreHint}>A score appears only when supported by a completed analysis.</Text>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.cardHeadingRow}><Text style={styles.cardTitle}>CV summary</Text><Text style={styles.factBadge}>EXTRACTED FACTS</Text></View>
          {facts.map((fact) => (
            <View key={fact.label} style={styles.factBlock}>
              <Text style={styles.factLabel}>{fact.label}</Text>
              <TextInput value={fact.value} onChangeText={fact.setValue} placeholder={`Not found in CV`} placeholderTextColor="#777590" style={styles.factInput} />
              <Text style={styles.evidenceText}>{fact.evidence ? `Evidence: ${fact.evidence}` : "Evidence unavailable until text extraction is connected."}</Text>
            </View>
          ))}
          <Text style={styles.factLabel}>Key strengths</Text>
          {analysis?.summary?.strengths?.length ? analysis.summary.strengths.map((item, index) => <Text key={`${item.value}-${index}`} style={styles.factValue}>• {item.value}{item.evidence ? `  ·  ${item.evidence}` : ""}</Text>) : <Text style={styles.emptyText}>No strengths extracted yet.</Text>}
          {(roleEdit !== (role?.value ?? "") || experienceEdit !== (experience?.value ?? "")) ? <Pressable disabled={saving} onPress={() => void saveCorrections()} style={[styles.saveButton, saving && styles.dim]}><Text style={styles.saveButtonText}>{saving ? "Saving…" : "Save corrections"}</Text></Pressable> : null}
        </View>

        <Accordion title="Skills" items={analysis?.skills ?? []} emptyText="No skills have been extracted from this CV." />
        <Accordion title="Experience highlights" items={analysis?.experienceHighlights ?? []} emptyText="No experience details have been extracted." />
        <Accordion title="Education & certifications" items={analysis?.education ?? []} emptyText="No education or certifications have been extracted." />

        <View style={styles.suggestionsCard}>
          <View style={styles.cardHeadingRow}><Text style={styles.cardTitle}>Improvement suggestions</Text><Text style={styles.suggestionBadge}>AI SUGGESTIONS</Text></View>
          {suggestions.length ? suggestions.map((item, index) => (
            <View key={`${item.text}-${index}`} style={styles.suggestionRow}>
              <MaterialCommunityIcons name="lightbulb-outline" size={19} color="#D4BCFF" />
              <View style={styles.suggestionCopy}>
                <Text style={styles.suggestionText}>{item.text}</Text>
                <Text style={styles.suggestionMeta}>{item.evidence ? `CV context: ${item.evidence}` : "Based on available CV content"}{item.uncertainty ? ` · ${item.uncertainty}` : " · Review before applying"}</Text>
              </View>
            </View>
          )) : <Text style={styles.emptyText}>Suggestions will appear after a real CV analysis is connected. No recommendations have been invented.</Text>}
        </View>

        <Pressable onPress={() => {
          if (status === "failed" || status === "partial") {
            setAnalysisError("");
            setStatus("processing");
            setRetryKey((value) => value + 1);
          } else {
            router.replace("/resume" as never);
          }
        }} style={styles.reanalyzeButton} accessibilityRole="button">
          <Text style={styles.reanalyzeText}>{status === "ready" ? "Re-analyze after replacing CV" : status === "failed" || status === "partial" ? "Retry CV analysis" : "Upload or replace CV"}</Text>
          <MaterialCommunityIcons name="arrow-right" size={19} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={() => router.push("/job-description" as never)} style={styles.continueButton} accessibilityRole="button">
          <Text style={styles.reanalyzeText}>Continue to Job Description</Text>
          <MaterialCommunityIcons name="arrow-right" size={19} color="#FFFFFF" />
        </Pressable>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#07061C" },
  header: { minHeight: 52, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerButton: { width: 34, height: 42, justifyContent: "center" },
  headerRight: { alignItems: "flex-end" },
  headerTitle: { flex: 1, color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  content: { paddingHorizontal: 18, paddingTop: 7, paddingBottom: 28, gap: 13 },
  statusBanner: { flexDirection: "row", gap: 10, alignItems: "center", borderRadius: 14, borderWidth: 1, backgroundColor: "#101027", padding: 12 },
  statusDot: { width: 9, height: 9, borderRadius: 5 },
  statusCopy: { flex: 1 },
  statusTitle: { fontSize: 12, fontWeight: "700" },
  statusDetail: { color: "#C0BED2", fontSize: 10, lineHeight: 15, marginTop: 3 },
  identityCard: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 11, padding: 10, borderRadius: 15, backgroundColor: "#11102E" },
  resumeGlyph: { width: 39, height: 39, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#8025E9" },
  identityCopy: { flex: 1 },
  fileName: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  fileMeta: { color: "#AAA8C3", fontSize: 9, marginTop: 4 },
  scoreCard: { alignItems: "center", padding: 17, borderRadius: 18, backgroundColor: "#0E0E29" },
  scoreRing: { width: 110, height: 110, borderRadius: 56, borderWidth: 7, alignItems: "center", justifyContent: "center" },
  scoreText: { color: "#FFFFFF", fontSize: 26, fontWeight: "700" },
  scoreCaption: { color: "#C5C2DA", fontSize: 9, marginTop: 2 },
  scoreLabel: { color: "#21D7B4", fontSize: 13, fontWeight: "700", marginTop: 11 },
  scoreHint: { color: "#A6A4BD", fontSize: 10, textAlign: "center", marginTop: 4 },
  summaryCard: { padding: 14, borderRadius: 17, backgroundColor: "#11102E" },
  cardHeadingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 },
  cardTitle: { flex: 1, color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  factBadge: { color: "#49D8C2", fontSize: 8, fontWeight: "700", letterSpacing: 0.7 },
  suggestionBadge: { color: "#D0B5FF", fontSize: 8, fontWeight: "700", letterSpacing: 0.6 },
  factBlock: { marginTop: 7 },
  factLabel: { color: "#B8B6CE", fontSize: 10, fontWeight: "600" },
  factInput: { minHeight: 38, marginTop: 4, paddingHorizontal: 10, borderRadius: 9, backgroundColor: "#1B1A3B", color: "#FFFFFF", fontSize: 12 },
  evidenceText: { color: "#87859F", fontSize: 9, lineHeight: 13, marginTop: 4, marginBottom: 5 },
  factValue: { color: "#E6E4F0", fontSize: 11, marginTop: 6 },
  emptyText: { color: "#9B99B2", fontSize: 10, lineHeight: 15, paddingVertical: 5 },
  saveButton: { alignSelf: "flex-start", marginTop: 11, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: "#30216E" },
  saveButtonText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  dim: { opacity: 0.6 },
  sectionCard: { paddingHorizontal: 14, paddingVertical: 12, borderRadius: 15, backgroundColor: "#11102E" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  claimRow: { paddingTop: 10, marginTop: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#343251" },
  claimText: { color: "#E9E7F5", fontSize: 11, fontWeight: "600" },
  claimMeta: { color: "#9795AF", fontSize: 9, lineHeight: 14, marginTop: 4 },
  suggestionsCard: { padding: 14, borderRadius: 16, backgroundColor: "#14112E" },
  suggestionRow: { flexDirection: "row", gap: 9, paddingTop: 9, marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#34304E" },
  suggestionCopy: { flex: 1 },
  suggestionText: { color: "#F1EDFF", fontSize: 11, lineHeight: 16 },
  suggestionMeta: { color: "#AAA4C0", fontSize: 9, lineHeight: 13, marginTop: 4 },
  reanalyzeButton: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 14, backgroundColor: "#242044", borderWidth: 1, borderColor: "#39345A" },
  continueButton: { minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 14, backgroundColor: "#5922F5" },
  reanalyzeText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
