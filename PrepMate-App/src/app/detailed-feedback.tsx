import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { getInterview, getInterviewHistory } from "../services/ai";

type Dimension = { name: string; score?: number; definition?: string };
type Entry = { question?: string; category?: string; answer?: string; skipped?: boolean; feedback?: string; dimensions?: Dimension[]; strengths?: string[]; improvements?: string[]; evidence?: string[] };
type Params = { answersJson?: string | string[]; reportStatus?: string; role?: string; type?: string; mode?: string; score?: string; answeredCount?: string; sessionId?: string };
const defaultDimensions: Dimension[] = [
  { name: "Relevance", definition: "How directly your answer addresses the question." },
  { name: "Structure", definition: "How clearly your answer is organized." },
  { name: "Communication", definition: "How clearly your ideas come across." },
  { name: "Completeness", definition: "Whether your answer gives enough detail." },
];

function parseEntries(raw?: string | string[]) {
  if (!raw || Array.isArray(raw)) return [] as Entry[];
  try { const value: unknown = JSON.parse(raw); return Array.isArray(value) ? value as Entry[] : []; } catch { return []; }
}

export default function DetailedFeedbackScreen() {
  const params = useLocalSearchParams<Params>();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  const entries = useMemo(() => parseEntries(params.answersJson), [params.answersJson]);
  const [savedEntries, setSavedEntries] = useState<Entry[]>([]);
  const [savedStatus, setSavedStatus] = useState("");
  const [savedRole, setSavedRole] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    const load = async () => {
      let id = params.sessionId;
      if (!id && !entries.length) {
        const history = await getInterviewHistory();
       const latest = history.interviews
  .filter((item) => item.status === "completed")
  .sort((a, b) => b.createdAt - a.createdAt)[0];
id = latest?.sessionId;
if (active && latest?.settings?.role) setSavedRole(latest.settings.role);
      }
      if (!id || entries.length) return;
      const saved = await getInterview(id);
      if (!active) return;
      setSavedStatus(saved.status === "completed" ? "ready" : saved.status);
      const questions = new Map(saved.questions.map((question) => [question.id, question]));
      setSavedEntries(saved.submittedAnswers.map((item) => {
        const question = questions.get(item.questionId);
        const evaluation = saved.result?.answers.find((answer) => answer.questionId === item.questionId);
        return {
          question: question?.question,
          category: question?.category,
          answer: item.answer || evaluation?.candidateAnswer || "",
          skipped: item.skipped,
          feedback: evaluation ? `${evaluation.score}/10 · ${evaluation.explanation}` : "",
          strengths: evaluation?.positivePoints || [],
          improvements: [...(evaluation?.improvements || []), ...(evaluation?.missingConcepts || []).map((value) => `Missing concept: ${value}`)],
          evidence: [],
        };
      }));
    };
   void load().catch((error) => setNotice(error?.message || "Could not load feedback."));
    return () => { active = false; };
  }, [params.sessionId, entries.length]);
  const displayEntries = entries.length ? entries : savedEntries;
  const [index, setIndex] = useState(() => Math.max(0, entries.findIndex((item) => !item.skipped)));
  const [editing, setEditing] = useState(false);
  const [suggestedAnswer, setSuggestedAnswer] = useState("");
  const entry = displayEntries[index];
  const answer = entry?.answer?.trim() ?? "";
  const status = params.reportStatus || savedStatus || "queued";
  const evaluated = Boolean(entry?.feedback?.trim());
  const pending = ["queued", "finalizing", "delayed"].includes(status) && !evaluated;
  const dimensions = entry?.dimensions?.length ? entry.dimensions : defaultDimensions;
  const evidence = (entry?.evidence ?? []).filter((item) => Boolean(item.trim()) && Boolean(answer) && answer.includes(item));
  if (!fontsLoaded && !fontError) return <View style={styles.root} />;
  return <SafeAreaView style={styles.root}>
    <Stack.Screen options={{ headerShown: false }} /><StatusBar style="light" />
    <View style={styles.header}>
      <Pressable onPress={() => safeBack("/home")} style={styles.back} accessibilityRole="button" accessibilityLabel="Go back"><MaterialCommunityIcons name="arrow-left" size={23} color="#FFFFFF" /></Pressable>
      <View style={styles.headerCopy}><Text style={styles.headerTitle}>Detailed Feedback</Text><Text style={styles.headerSub}>{params.role || savedRole || "Interview practice"}</Text></View>
      <Pressable onPress={() => Alert.alert("Report feedback", "Issue reports are not connected yet, so nothing will be sent.", [{ text: "OK" }])} style={styles.back} accessibilityRole="button" accessibilityLabel="Report a feedback issue"><MaterialCommunityIcons name="flag-outline" size={20} color="#B995FF" /></Pressable>
    </View>
    <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.questionNav}>
        <View><Text style={styles.eyebrow}>QUESTION {displayEntries.length ? index + 1 : 0} OF {displayEntries.length}</Text><Text style={styles.category}>{entry?.category || "Category not assigned"}</Text></View>
        <View style={styles.navButtons}>
          <Pressable onPress={() => { setIndex((value) => Math.max(0, value - 1)); setEditing(false); setNotice(""); }} disabled={index <= 0} accessibilityRole="button" accessibilityLabel="Previous answer" style={[styles.navButton, index <= 0 && styles.disabled]}><MaterialCommunityIcons name="chevron-left" size={21} color="#FFFFFF" /></Pressable>
          <Pressable onPress={() => { setIndex((value) => Math.min(displayEntries.length - 1, value + 1)); setEditing(false); setNotice(""); }} disabled={index >= displayEntries.length - 1} accessibilityRole="button" accessibilityLabel="Next answer" style={[styles.navButton, index >= displayEntries.length - 1 && styles.disabled]}><MaterialCommunityIcons name="chevron-right" size={21} color="#FFFFFF" /></Pressable>
        </View>
      </View>

      {entry ? <>
        <View style={styles.questionCard}><Text style={styles.cardEyebrow}>QUESTION PROMPT</Text><Text style={styles.questionText}>{entry.question?.trim() || "Question prompt unavailable"}</Text><View style={styles.contextRow}><Text style={styles.contextText}>{params.type || "Interview practice"}</Text><Text style={styles.contextDot}>·</Text><Text style={styles.contextText}>{params.mode || "Text"} mode</Text></View></View>
        <View style={styles.answerCard}>
          <View style={styles.sectionHead}><Text style={styles.sectionTitle}>Your answer</Text><MaterialCommunityIcons name="text-recognition" size={18} color="#A99BFF" /></View>
          {entry.skipped ? <Text style={styles.transcriptEmpty}>This question was skipped. There is no answer transcript to evaluate.</Text> : answer ? <Text style={styles.transcript}>{answer}</Text> : <Text style={styles.transcriptEmpty}>Transcript unavailable for this answer. No audio recording was provided for playback.</Text>}
          {!entry.skipped && answer ? <Pressable onPress={() => { setEditing((value) => !value); setSuggestedAnswer(answer); setNotice(""); }} accessibilityRole="button" style={styles.correctionButton}><MaterialCommunityIcons name="pencil-outline" size={15} color="#B995FF" /><Text style={styles.correctionText}>{editing ? "Close correction draft" : "Suggest a transcript correction"}</Text></Pressable> : null}
          {editing ? <View style={styles.editor}><Text style={styles.editorHint}>Your suggested correction is a separate draft. The original answer stays unchanged.</Text><TextInput value={suggestedAnswer} onChangeText={setSuggestedAnswer} multiline textAlignVertical="top" accessibilityLabel="Suggested transcript correction" style={styles.editorInput} /><Pressable onPress={() => { setEditing(false); setNotice("Correction draft kept on this screen only. The original transcript was not changed or saved."); }} style={styles.saveDraft}><Text style={styles.saveDraftText}>Keep draft</Text></Pressable></View> : null}
        </View>

        <View style={styles.evaluationHeader}><View><Text style={styles.sectionTitle}>Answer evaluation</Text><Text style={styles.evaluationSub}>{evaluated ? "AI-generated feedback · Review it critically" : pending ? "Your answer is saved while feedback is pending" : status === "failed" ? "Evaluation could not be loaded" : "No evaluation is attached to this answer yet"}</Text></View><View style={[styles.statusPill, evaluated ? styles.readyPill : status === "failed" ? styles.errorPill : styles.pendingPill]}><Text style={styles.statusText}>{evaluated ? "Evaluated" : pending ? "Pending" : status === "failed" ? "Error" : "Unavailable"}</Text></View></View>

        {evaluated ? <View style={styles.feedbackCard}><Text style={styles.feedbackText}>{entry.feedback}</Text></View> : <View style={styles.pendingCard}><MaterialCommunityIcons name={status === "failed" ? "alert-circle-outline" : "clock-outline"} size={20} color={status === "failed" ? "#FF8798" : "#B995FF"} /><Text style={styles.pendingText}>{status === "failed" ? "The evaluation service did not return answer feedback. Your transcript remains available above." : pending ? "Dimension scores and coaching notes will appear here when an evaluation is returned." : "This session contains the answer transcript, but no verified evaluation details."}</Text></View>}

        <View style={styles.dimensionsCard}><Text style={styles.sectionTitle}>Scoring dimensions</Text>{dimensions.map((item, itemIndex) => <View key={`${item.name}-${itemIndex}`} style={styles.dimensionRow}><View style={styles.dimensionCopy}><Text style={styles.dimensionName}>{item.name}</Text><Text style={styles.dimensionDefinition}>{item.definition || "Evaluation definition not provided."}</Text></View><Text style={styles.dimensionScore}>{typeof item.score === "number" ? `${item.score}/100` : "—"}</Text></View>)}</View>

        <View style={styles.evidenceCard}><View style={styles.sectionHead}><Text style={styles.sectionTitle}>Answer evidence</Text><MaterialCommunityIcons name="format-quote-open" size={19} color="#32D4B2" /></View>{evidence.length ? evidence.map((quote, quoteIndex) => <View key={`${quote}-${quoteIndex}`} style={styles.evidenceQuote}><View style={styles.evidenceAccent} /><Text style={styles.evidenceText}>“{quote}”</Text></View>) : <Text style={styles.emptyEvidence}>{answer ? "Evidence highlights will appear only when the evaluator returns excerpts that match your saved answer." : "No answer text is available to support evidence highlights."}</Text>}</View>
        {evaluated && entry.strengths?.length ? <FeedbackPoints title="Strengths" items={entry.strengths} icon="check-circle-outline" color="#32D4B2" /> : null}
        {evaluated && entry.improvements?.length ? <FeedbackPoints title="Ways to improve" items={entry.improvements} icon="arrow-up-circle-outline" color="#B995FF" /> : null}
      </> : <View style={styles.emptyState}><MaterialCommunityIcons name="text-box-search-outline" size={28} color="#B995FF" /><Text style={styles.emptyTitle}>No answer details available</Text><Text style={styles.emptyBody}>The interview did not include answer-level transcript data for this session.</Text></View>}
      {notice ? <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text> : null}
      <View style={styles.footerNav}><Pressable disabled={index <= 0} onPress={() => setIndex((value) => Math.max(0, value - 1))} style={[styles.footerButton, index <= 0 && styles.disabled]}><MaterialCommunityIcons name="arrow-left" size={16} color="#D8D2F0" /><Text style={styles.footerText}>Previous</Text></Pressable><Text style={styles.aiNote}>AI practice feedback</Text><Pressable disabled={index >= displayEntries.length - 1} onPress={() => setIndex((value) => Math.min(displayEntries.length - 1, value + 1))} style={[styles.footerButton, index >= displayEntries.length - 1 && styles.disabled]}><Text style={styles.footerText}>Next</Text><MaterialCommunityIcons name="arrow-right" size={16} color="#D8D2F0" /></Pressable></View>
    </KeyboardScrollView>
  </SafeAreaView>;
}

function FeedbackPoints({ title, items, icon, color }: { title: string; items: string[]; icon: "check-circle-outline" | "arrow-up-circle-outline"; color: string }) {
  return <View style={styles.pointsCard}><Text style={styles.sectionTitle}>{title}</Text>{items.map((item, index) => <View key={`${item}-${index}`} style={styles.point}><MaterialCommunityIcons name={icon} size={17} color={color} /><Text style={styles.pointText}>{item}</Text></View>)}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#07061C" }, header: { minHeight: 58, flexDirection: "row", alignItems: "center", paddingHorizontal: 15 }, back: { width: 38, height: 42, justifyContent: "center" }, headerCopy: { flex: 1, alignItems: "center" }, headerTitle: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 17 }, headerSub: { color: "#AFAAC5", fontFamily: "Inter_400Regular", fontSize: 9, marginTop: 2 }, content: { paddingHorizontal: 17, paddingBottom: 28 }, questionNav: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, eyebrow: { color: "#B995FF", fontFamily: "Inter_700Bold", fontSize: 10, letterSpacing: 1 }, category: { color: "#C5C0D9", fontFamily: "Inter_400Regular", fontSize: 10, marginTop: 4 }, navButtons: { flexDirection: "row", gap: 7 }, navButton: { width: 34, height: 34, borderRadius: 11, backgroundColor: "#211D45", alignItems: "center", justifyContent: "center" }, disabled: { opacity: 0.36 }, questionCard: { borderRadius: 15, backgroundColor: "#141331", padding: 14, marginBottom: 10, gap: 7 }, cardEyebrow: { color: "#AFAAC5", fontFamily: "Inter_600SemiBold", fontSize: 9, letterSpacing: 0.7 }, questionText: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 14, lineHeight: 20 }, contextRow: { flexDirection: "row", alignItems: "center", gap: 6 }, contextText: { color: "#B995FF", fontFamily: "Inter_600SemiBold", fontSize: 9 }, contextDot: { color: "#7D7897", fontSize: 10 }, answerCard: { borderRadius: 15, backgroundColor: "#11102B", borderWidth: 1, borderColor: "#242142", padding: 14, marginBottom: 12 }, sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 9 }, sectionTitle: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 13 }, transcript: { color: "#E4E1EF", fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 19 }, transcriptEmpty: { color: "#AAA6BF", fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 17 }, correctionButton: { alignSelf: "flex-start", minHeight: 32, flexDirection: "row", gap: 6, alignItems: "center", marginTop: 7 }, correctionText: { color: "#B995FF", fontFamily: "Inter_600SemiBold", fontSize: 10 }, editor: { borderTopWidth: 1, borderTopColor: "#282545", marginTop: 7, paddingTop: 10 }, editorHint: { color: "#B4AFC8", fontFamily: "Inter_400Regular", fontSize: 9, lineHeight: 14 }, editorInput: { minHeight: 96, borderRadius: 10, backgroundColor: "#1A1839", color: "#FFFFFF", padding: 10, fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 16, marginTop: 8 }, saveDraft: { minHeight: 34, alignSelf: "flex-end", justifyContent: "center", paddingHorizontal: 9 }, saveDraftText: { color: "#C7B5FF", fontFamily: "Inter_700Bold", fontSize: 10 },
  evaluationHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 9 }, evaluationSub: { color: "#AFAAC5", fontFamily: "Inter_400Regular", fontSize: 9, marginTop: 4 }, statusPill: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 }, readyPill: { backgroundColor: "#123D3B" }, pendingPill: { backgroundColor: "#262044" }, errorPill: { backgroundColor: "#422033" }, statusText: { color: "#E8E3F5", fontFamily: "Inter_600SemiBold", fontSize: 8 }, feedbackCard: { borderRadius: 13, backgroundColor: "#141331", padding: 12, marginBottom: 9 }, feedbackText: { color: "#E4E1EF", fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 17 }, pendingCard: { flexDirection: "row", alignItems: "flex-start", gap: 9, borderRadius: 13, backgroundColor: "#141331", padding: 12, marginBottom: 9 }, pendingText: { flex: 1, color: "#C5C0D9", fontFamily: "Inter_400Regular", fontSize: 10, lineHeight: 15 }, dimensionsCard: { borderRadius: 14, backgroundColor: "#11102B", padding: 12, marginBottom: 9 }, dimensionRow: { minHeight: 47, flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#2A2745", gap: 7 }, dimensionCopy: { flex: 1, paddingVertical: 7 }, dimensionName: { color: "#EAE7F6", fontFamily: "Inter_600SemiBold", fontSize: 10 }, dimensionDefinition: { color: "#AFAAC5", fontFamily: "Inter_400Regular", fontSize: 8, lineHeight: 12, marginTop: 2 }, dimensionScore: { width: 42, color: "#B995FF", fontFamily: "Inter_700Bold", fontSize: 10, textAlign: "right" }, evidenceCard: { borderRadius: 14, backgroundColor: "#11102B", padding: 12, marginBottom: 9 }, evidenceQuote: { flexDirection: "row", alignItems: "stretch", gap: 8, marginTop: 7 }, evidenceAccent: { width: 3, borderRadius: 2, backgroundColor: "#32D4B2" }, evidenceText: { flex: 1, color: "#D9D5E8", fontFamily: "Inter_400Regular", fontSize: 10, lineHeight: 15 }, emptyEvidence: { color: "#AFAAC5", fontFamily: "Inter_400Regular", fontSize: 9, lineHeight: 14 }, pointsCard: { borderRadius: 14, backgroundColor: "#11102B", padding: 12, marginBottom: 9, gap: 9 }, point: { flexDirection: "row", alignItems: "flex-start", gap: 7 }, pointText: { flex: 1, color: "#D8D4E7", fontFamily: "Inter_400Regular", fontSize: 10, lineHeight: 15 }, emptyState: { borderRadius: 15, backgroundColor: "#141331", padding: 18, alignItems: "center", marginTop: 14 }, emptyTitle: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 13, marginTop: 8 }, emptyBody: { color: "#AAA6BF", fontFamily: "Inter_400Regular", fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 5 }, notice: { color: "#BEB9D1", fontFamily: "Inter_400Regular", fontSize: 9, lineHeight: 14, textAlign: "center", marginVertical: 9 }, footerNav: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 3 }, footerButton: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 8 }, footerText: { color: "#D8D2F0", fontFamily: "Inter_600SemiBold", fontSize: 10 }, aiNote: { color: "#9D98B4", fontFamily: "Inter_400Regular", fontSize: 8 },
});
