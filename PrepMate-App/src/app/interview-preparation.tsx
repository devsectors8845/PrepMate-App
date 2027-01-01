import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { File } from "expo-file-system";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { Alert, Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { generateInterview } from "../services/ai";

type Params = { role?: string; type?: string; difficulty?: string; duration?: string; mode?: string; language?: string; questionCount?: string; jobId?: string; resumeId?: string; forceNew?: string };
const bars = [12, 20, 30, 22, 38, 26, 44, 25, 34, 20, 30, 16, 22, 12, 8];

export default function InterviewPreparationScreen() {
  const params = useLocalSearchParams<Params>();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });
  const [mode, setMode] = useState(params.mode === "Text" ? "Text" : "Voice");
  const [micState, setMicState] = useState<"idle" | "testing" | "passed" | "failed">("idle");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const heardVoice = useRef(false);
  const recorder = useAudioRecorder({ ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true, directory: "cache" });
  const recorderState = useAudioRecorderState(recorder, 150);
  const role = params.role?.trim() || "Your selected role";
  const interviewType = params.type || "Technical";
  const difficulty = params.difficulty || "Intermediate";
  const duration = params.duration || "15 min";
  const language = params.language || "English";
  const questionCount = params.questionCount || (duration.startsWith("15") ? "3" : duration.startsWith("30") ? "5" : "8");
  const level = recorderState.metering ?? -60;
  const meter = Math.max(0, Math.min(1, (level + 60) / 60));

  useEffect(() => {
    if (micState === "testing" && level > -52) heardVoice.current = true;
  }, [level, micState]);

  useEffect(() => {
    if (micState !== "testing") return;
    const timer = setTimeout(() => setMicState(heardVoice.current ? "passed" : "failed"), 5000);
    return () => clearTimeout(timer);
  }, [heardVoice, micState]);

  useEffect(() => {
    if (micState !== "passed" && micState !== "failed") return;
    void (async () => {
      try { await recorder.stop(); } catch { /* recorder may already be stopped */ }
      if (recorder.uri && typeof File !== "undefined") {
        try { new File(recorder.uri).delete(); } catch { /* discard temporary mic check */ }
      }
    })();
  }, [micState, recorder]);

  const testMicrophone = async () => {
    setMicState("idle");
    heardVoice.current = false;
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) { setMicState("failed"); return; }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setMicState("testing");
    } catch { setMicState("failed"); }
  };

  const startInterview = () => {
    if (starting) return;
    const nextRoute = mode === "Voice" ? "/interview-voice" : "/text-interview";
    const title = mode === "Voice" ? "AI and voice consent" : "AI interview consent";
    const message = mode === "Voice"
      ? "Gemini will receive your CV and job description to create questions. Each recording is sent to Google for transcription, then the audio is discarded. Transcripts are sent for feedback after the interview. The microphone test is temporary and discarded. Do you agree to continue?"
      : "Gemini will receive your CV and job description to create questions. Your typed answers will be sent for feedback after the interview. Do you agree to continue?";
    const begin = () => { void (async () => {
      setStarting(true);
      try {
        const generated = await generateInterview({ role, type: interviewType, difficulty, duration, questionCount: Number(questionCount), mode, resumeId: params.resumeId || undefined, jobId: params.jobId || undefined, forceNew: params.forceNew === "true", allowGroq: false });
        router.push({ pathname: nextRoute as never, params: { role, type: interviewType, difficulty, duration, mode, language, questionCount: String(generated.questions.length), jobId: params.jobId ?? "", sessionId: generated.sessionId, questionsJson: JSON.stringify(generated.questions) } } as never);
      } catch (error) {
        const detail = error instanceof Error ? error.message : "Please try again. Your preparation is saved.";
        setStartError(detail);
        if (Platform.OS === "web" && typeof window !== "undefined") window.alert(`Could not start interview\n\n${detail}`);
        else Alert.alert("Could not start interview", detail);
      } finally { setStarting(false); }
    })(); };

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(`${title}\n\n${message}`)) begin();
      return;
    }
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      { text: "I agree", onPress: begin },
    ]);
  };

  if (!fontsLoaded && !fontError) return <View style={styles.root} />;

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable onPress={() => safeBack("/interview-setup")} style={styles.back} accessibilityRole="button" accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={25} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.title}>Get Ready!</Text>
        <View style={styles.back} />
      </View>
      <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.summary}>
          <SummaryRow label="Role" value={role} />
          <SummaryRow label="Type" value={interviewType} />
          <SummaryRow label="Difficulty" value={difficulty} />
          <SummaryRow label="Duration" value={duration} />
          <SummaryRow label="Questions" value={`About ${questionCount}`} />
          <SummaryRow label="Mode" value={mode} />
          <SummaryRow label="Language" value={language} />
        </View>
        <Text style={styles.guidance}>Answer naturally and use real examples. AI feedback is only guidance.</Text>
        {mode === "Voice" ? (
          <View style={styles.micCard}>
            <View style={styles.micCircle}><Image source={require("../../assets/images/microphone-avatar.png")} style={styles.micAvatar} resizeMode="contain" accessibilityLabel="Purple microphone avatar" /></View>
            <Text style={styles.micHint}>{micState === "testing" ? "Say “Hello, testing” so we can check your mic." : "We need your mic to hear your answers."}</Text>
            <View style={styles.meter} accessibilityLabel="Microphone level meter">
              {bars.map((height, index) => <View key={index} style={[styles.meterBar, { height, backgroundColor: micState === "testing" && index / bars.length < meter ? "#B995FF" : index < 10 ? "#B995FF" : "#49436E" }]} />)}
            </View>
            {micState === "passed" ? <Text style={styles.success}>✓ Microphone is working</Text> : null}
            {micState === "failed" ? <Text style={styles.error}>We couldn’t hear you. Check permission or switch to Text.</Text> : null}
            {micState !== "testing" ? (
              <Pressable onPress={() => void testMicrophone()} style={styles.testButton} accessibilityRole="button">
                <Text style={styles.testText}>{micState === "passed" || micState === "failed" ? "Test again" : "Test Microphone"}</Text>
              </Pressable>
            ) : <Text style={styles.testing}>Listening…</Text>}
            {micState === "failed" ? <Pressable onPress={() => { setMode("Text"); setMicState("idle"); }} style={styles.switchButton} accessibilityRole="button"><Text style={styles.switchText}>Switch to Text</Text></Pressable> : null}
          </View>
        ) : (
          <View style={styles.textCard}>
            <View style={styles.micCircle}><MaterialCommunityIcons name="keyboard-outline" size={29} color="#FFFFFF" /></View>
            <Text style={styles.textTitle}>You’re practicing in Text mode</Text>
            <Text style={styles.textTip}>Read each question carefully, then write a clear answer with a real example. Take a moment to organize your thoughts.</Text>
            <Pressable onPress={() => setMode("Voice")} style={styles.switchButton} accessibilityRole="button"><Text style={styles.switchText}>Use Voice instead</Text></Pressable>
          </View>
        )}
      </KeyboardScrollView>
      <View style={styles.footer}>
        {startError ? <Text style={styles.error}>{startError} You can retry or switch to Text mode.</Text> : null}
        {mode === "Voice" && micState !== "passed" ? <Text style={styles.testing}>Test your microphone before starting, or switch to Text mode.</Text> : null}
        <Pressable onPress={startInterview} disabled={starting || (mode === "Voice" && micState !== "passed")} style={({ pressed }) => [styles.primary, (starting || (mode === "Voice" && micState !== "passed")) && styles.disabled, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={styles.primaryText}>{starting ? "Preparing questions…" : "Start Interview →"}</Text>
        </Pressable>
        {mode === "Voice" ? <Pressable onPress={() => { setMode("Text"); setMicState("idle"); }} style={styles.editButton} accessibilityRole="button"><Text style={styles.editText}>Switch to Text mode</Text></Pressable> : null}
        <View style={styles.contextActions}>
          <Pressable onPress={() => router.push("/resume" as never)} accessibilityRole="button"><Text style={styles.editText}>Change CV</Text></Pressable>
          <Pressable onPress={() => router.push("/job-description" as never)} accessibilityRole="button"><Text style={styles.editText}>Change job</Text></Pressable>
        </View>
        <Pressable onPress={() => safeBack("/interview-setup")} style={styles.editButton} accessibilityRole="button"><Text style={styles.editText}>Edit Setup</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return <View style={styles.summaryRow}><Text style={styles.rowLabel}>{label}</Text><Text style={styles.rowValue} numberOfLines={1}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#07061C" },
  header: { height: 62, paddingHorizontal: 22, flexDirection: "row", alignItems: "center" },
  back: { width: 42, alignItems: "flex-start", justifyContent: "center" },
  title: { flex: 1, textAlign: "center", color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 21 },
  content: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 18, gap: 16 },
  summary: { borderRadius: 18, paddingHorizontal: 18, paddingVertical: 15, backgroundColor: "#19183E", gap: 9 },
  summaryRow: { minHeight: 19, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14 },
  rowLabel: { color: "#BDBBD2", fontFamily: "Inter_400Regular", fontSize: 14 },
  rowValue: { flexShrink: 1, textAlign: "right", color: "#FFFFFF", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  guidance: { color: "#C2C0D7", fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20, paddingHorizontal: 4 },
  micCard: { alignItems: "center", backgroundColor: "#19183E", borderRadius: 19, paddingHorizontal: 18, paddingVertical: 18, gap: 13, minHeight: 244 },
  micCircle: { width: 82, height: 82, borderRadius: 41, backgroundColor: "#5B22F4", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  micAvatar: { width: 91, height: 91 },
  micHint: { color: "#BDBBD2", fontFamily: "Inter_600SemiBold", fontSize: 14, textAlign: "center" },
  meter: { height: 48, flexDirection: "row", alignItems: "center", gap: 4, marginTop: 1 },
  meterBar: { width: 6, borderRadius: 4 },
  success: { color: "#48D9A0", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  error: { color: "#FF8798", fontFamily: "Inter_600SemiBold", fontSize: 13, textAlign: "center" },
  testing: { color: "#B995FF", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  testButton: { minWidth: 116, minHeight: 44, borderWidth: 1, borderColor: "#7446F5", borderRadius: 15, paddingHorizontal: 17, alignItems: "center", justifyContent: "center" },
  testText: { color: "#FFFFFF", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  switchButton: { minHeight: 40, paddingHorizontal: 15, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  switchText: { color: "#B995FF", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  textCard: { alignItems: "center", backgroundColor: "#19183E", borderRadius: 19, padding: 20, gap: 13 },
  textTitle: { color: "#FFFFFF", fontFamily: "Inter_600SemiBold", fontSize: 15, textAlign: "center" },
  textTip: { color: "#C2C0D7", fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20, textAlign: "center" },
  footer: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 12, gap: 8 },
  primary: { height: 58, borderRadius: 20, backgroundColor: "#5B22F4", alignItems: "center", justifyContent: "center" },
  primaryText: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 16 },
  disabled: { opacity: 0.45 },
  editButton: { height: 38, alignItems: "center", justifyContent: "center" },
  editText: { color: "#B995FF", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  contextActions: { flexDirection: "row", justifyContent: "center", gap: 24 },
  pressed: { opacity: 0.78 },
});
