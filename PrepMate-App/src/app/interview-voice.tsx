import InterviewLayout from "../components/InterviewLayout";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Image, Platform, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Speech from "expo-speech";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { File } from "expo-file-system";
import { saveInterviewProgress, transcribeInterviewAudio } from "../services/ai";

type SessionState = "connecting" | "speaking" | "listening" | "processing" | "muted" | "reconnecting" | "error" | "paused";
type Question = { id: string; question: string; category: string; difficulty: string; timeLimitSeconds: number };
type Answer = { questionId: string; question: string; answer: string; skipped: boolean; category: string };
type BrowserRecognition = { continuous: boolean; interimResults: boolean; lang: string; onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
type BrowserRecognitionConstructor = new () => BrowserRecognition;
type BrowserWindow = typeof globalThis & { SpeechRecognition?: BrowserRecognitionConstructor; webkitSpeechRecognition?: BrowserRecognitionConstructor };
type Params = { role?: string; type?: string; difficulty?: string; duration?: string; demoState?: string; elapsed?: string; resume?: string; questionNo?: string; questionCount?: string; answeredCount?: string; sessionId?: string; questionsJson?: string; answersJson?: string; skippedCount?: string };
const bars = [12,20,15,30,21,38,25,45,29,18,34,23,43,18,31,47,27,16,37,22,42,18,32,25,40,20,34,16,28,14,22];
const stateLabels: Record<SessionState,string> = {connecting:"Connecting…",speaking:"AI is speaking",listening:"Listening",processing:"Processing",muted:"Microphone muted",reconnecting:"Reconnecting…",error:"Connection issue",paused:"Interview paused"};

export default function InterviewVoiceScreen() {
  const params = useLocalSearchParams<Params>();
  const [fontsLoaded,fontError] = useFonts({Inter_400Regular,Inter_600SemiBold,Inter_700Bold});
  const [state,setState] = useState<SessionState>(params.resume === "true" ? "listening" : params.demoState === "error" ? "error" : "connecting");
  const [captions,setCaptions] = useState(true);
  const [muted,setMuted] = useState(false);
  const [elapsed,setElapsed] = useState(Number(params.elapsed || 0));
  const [answeredCount,setAnsweredCount] = useState(Number(params.answeredCount || 0));
  const [questionNo,setQuestionNo] = useState(Number(params.questionNo || 1));
  const [transcript,setTranscript] = useState("");
  const [webRecording,setWebRecording] = useState(false);
  const recognition = useRef<BrowserRecognition | null>(null);
  const [entries,setEntries] = useState<Answer[]>(() => { try { const value=JSON.parse(params.answersJson || "[]") as unknown; return Array.isArray(value) ? value as Answer[] : []; } catch { return []; } });
  const [skippedCount,setSkippedCount] = useState(Number(params.skippedCount || 0));
  const [progressLoaded,setProgressLoaded] = useState(false);
  const progressRef = useRef({ questionNo: 1, elapsedSeconds: 0, entries: [] as Answer[], transcript: "" });
  const recorder = useAudioRecorder({ ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true, directory: "cache" });
  const recorderState = useAudioRecorderState(recorder, 150);
  const questions = (() => { try { const value=JSON.parse(params.questionsJson || "[]") as unknown; return Array.isArray(value) ? value as Question[] : []; } catch { return []; } })();
  const role = params.role || "your target role";
  const question = questions[questionNo - 1]?.question || `Tell me about your experience with ${role}.`;
  const progressKey = `prepmate.interview.v1.${params.sessionId || "legacy"}`;
  const timer = `${String(Math.floor(elapsed/60)).padStart(2,"0")}:${String(elapsed%60).padStart(2,"0")}`;
  useEffect(() => {
    progressRef.current = { questionNo, elapsedSeconds: elapsed, entries, transcript };
  },[elapsed,entries,questionNo,transcript]);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(progressKey).then((raw) => {
      if (!active) return;
      if (raw) {
        try { const saved=JSON.parse(raw) as {questionNo?:number;transcript?:string;entries?:Answer[];skippedCount?:number;elapsed?:number}; if(saved.questionNo) setQuestionNo(saved.questionNo); if(typeof saved.transcript === "string") setTranscript(saved.transcript); if(Array.isArray(saved.entries)) setEntries(saved.entries); if(typeof saved.skippedCount === "number") setSkippedCount(saved.skippedCount); if(typeof saved.elapsed === "number") setElapsed(saved.elapsed); } catch { /* Ignore an incomplete local draft. */ }
      }
      setProgressLoaded(true);
    }).catch(() => { if (active) setProgressLoaded(true); });
    return () => { active=false; };
  },[progressKey]);
  useEffect(() => { if(progressLoaded) void AsyncStorage.setItem(progressKey,JSON.stringify({questionNo,transcript,entries,skippedCount,elapsed})); },[elapsed,entries,progressKey,progressLoaded,questionNo,skippedCount,transcript]);
  useEffect(() => {
    if (!progressLoaded || !params.sessionId) return;
    const timer = setTimeout(() => {
      const current = progressRef.current;
      void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo: current.questionNo, elapsedSeconds: current.elapsedSeconds, answers: current.entries, draft: current.transcript }).catch(() => undefined);
    }, 400);
    return () => clearTimeout(timer);
  },[entries,params.sessionId,progressLoaded,questionNo,skippedCount,transcript]);
  useEffect(() => {
    if (!progressLoaded || !params.sessionId) return;
    const timer = setInterval(() => {
      const current = progressRef.current;
      void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo: current.questionNo, elapsedSeconds: current.elapsedSeconds, answers: current.entries, draft: current.transcript }).catch(() => undefined);
    }, 15_000);
    return () => clearInterval(timer);
  },[params.sessionId,progressLoaded]);

  useEffect(() => {
    if(state !== "connecting" && state !== "reconnecting") return;
    Speech.speak(question,{language:"en-US",onStart:() => setState("speaking"),onDone:() => setState(muted ? "muted" : "listening"),onError:() => setState("listening")});
  },[state,question,muted]);
  useEffect(() => {
    if(["connecting","reconnecting","paused","error"].includes(state)) return;
    const id = setInterval(() => setElapsed((value) => value+1),1000);
    return () => clearInterval(id);
  },[state]);

  const finish = (answers:Answer[],skipped:number) => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers, draft: transcript }).catch(() => undefined); router.replace({pathname:"/interview-completed" as never,params:{role,type:params.type || "",duration:params.duration ?? "",elapsed:String(elapsed),answeredCount:String(answers.filter((item) => !item.skipped).length),skippedCount:String(skipped),reportStatus:answers.some((item) => !item.skipped) ? "queued" : "partial",mode:"voice",sessionId:params.sessionId || "",answersJson:JSON.stringify(answers)}} as never); };
  const end = () => Alert.alert("End interview?","Your current session will be finished.",[
    {text:"Keep practicing",style:"cancel"},
    {text:"End interview",style:"destructive",onPress:() => finish(entries,skippedCount)},
  ]);
  const pause = () => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: entries, draft: transcript }).catch(() => undefined); router.replace({pathname:"/interview-pause" as never,params:{role,type:params.type || "",difficulty:params.difficulty || "",duration:params.duration ?? "",elapsed:String(elapsed),questionNo:String(questionNo),total:String(questions.length),from:"voice",answeredCount:String(answeredCount),skippedCount:String(skippedCount),sessionId:params.sessionId || "",questionsJson:params.questionsJson || "",answersJson:JSON.stringify(entries),draft:transcript}} as never); };
  const toggleMute = () => {const next = !muted;setMuted(next);setState(next ? "muted" : "listening");};
  const speak = () => { if(muted || state === "paused") return; setState("speaking"); Speech.speak(question,{language:"en-US",onDone:() => setState("listening"),onError:() => setState("listening")}); };
  const startRecording = async () => {
    if (!params.sessionId || !questions[questionNo - 1]) { Alert.alert("Question unavailable","Return to interview preparation and generate questions again."); return; }
    try {
      await Speech.stop();
      if (Platform.OS === "web") {
        const browser = globalThis as BrowserWindow;
        const Recognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
        if (Recognition) {
          const service = new Recognition();
          service.continuous = true; service.interimResults = true; service.lang = "en-US";
          service.onresult = (event) => {
            let value = "";
            for (let index = 0; index < event.results.length; index++) value += `${event.results[index][0]?.transcript || ""} `;
            setTranscript(value.trim());
          };
          service.onerror = () => { setWebRecording(false); setState("listening"); Alert.alert("Speech recognition issue", "You can retry or type your answer instead."); };
          service.onend = () => { setWebRecording(false); setState("listening"); };
          recognition.current = service; service.start(); setWebRecording(true); setState("listening"); return;
        }
      }
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) { Alert.alert("Microphone permission needed","Allow microphone access in your device settings, or switch to Text mode."); return; }
      await setAudioModeAsync({allowsRecording:true,playsInSilentMode:true});
      await recorder.prepareToRecordAsync();
      recorder.record();
      setTranscript("");setState("listening");
    } catch { setState("error");Alert.alert("Could not start recording","Check microphone permission or switch to Text mode."); }
  };
  const stopRecording = async () => {
    if (recognition.current) { recognition.current.stop(); recognition.current = null; setWebRecording(false); setState("listening"); return; }
    setState("processing");
    try {
      await recorder.stop();
      if (!recorder.uri) throw new Error("The recording is unavailable.");
      const recording = new File(recorder.uri);
      if (recording.size > 7 * 1024 * 1024) throw new Error("This answer is over 7 MB. Please record a shorter answer.");
      const type = recorder.uri.toLowerCase().endsWith(".webm") ? "audio/webm" : recorder.uri.toLowerCase().endsWith(".wav") ? "audio/wav" : "audio/mp4";
      const audioBase64 = await recording.base64();
      const result = await transcribeInterviewAudio({sessionId:params.sessionId || "",questionId:questions[questionNo - 1]?.id || "",audioBase64,mimeType:type,consent:true});
      setTranscript(result.transcript);setState("listening");
      try { recording.delete(); } catch { /* Cache cleanup is best effort. */ }
    } catch (error) {
      setState("error");
      Alert.alert("Transcription failed",error instanceof Error ? `${error.message} You can type your answer instead.` : "Please retry or type your answer instead.");
    }
  };
  const submitAnswer = (skip = false) => {
    const current = questions[questionNo - 1];
    if (!current) return;
    if (!skip && !transcript.trim()) { Alert.alert("Add your answer","Record an answer or type a transcript before submitting.");return; }
    const next = [...entries,{questionId:current.id,question:current.question,answer:skip ? "" : transcript.trim(),skipped:skip,category:current.category}];
    const skips = skippedCount + (skip ? 1 : 0);
    setEntries(next);setAnsweredCount(next.filter((item) => !item.skipped).length);setSkippedCount(skips);setTranscript("");
    void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo: Math.min(questionNo + 1, questions.length), elapsedSeconds: elapsed, answers: next, draft: "" }).catch(() => undefined);
    if (questionNo >= questions.length) finish(next,skips);
    else { setQuestionNo((value) => value + 1);setState("connecting"); }
  };
  const retry = () => { if (state === "error") { void startRecording(); return; } setState("reconnecting");setTimeout(() => setState("listening"),1300); };
  const report = () => Alert.alert("Report an issue","Choose a topic.",[
    {text:"Audio problem",onPress:() => Alert.alert("Report noted","Thanks. We’ve noted the audio issue.")},
    {text:"Connection problem",onPress:() => Alert.alert("Report noted","Thanks. We’ve noted the connection issue.")},
    {text:"Question problem",onPress:() => Alert.alert("Report noted","Thanks. We’ve noted the question issue.")},
    {text:"Cancel",style:"cancel"},
  ]);
  if(!fontsLoaded && !fontError) return <View style={styles.root}/>;

  const recording = recorderState.isRecording || webRecording;
  const micDisabled = state === "processing" || state === "speaking" || state === "paused";
  const status = stateLabels[state];
  const hint = webRecording
    ? "Browser speech recognition is listening."
    : recorderState.isRecording
      ? "Recording your answer · tap to stop"
      : state === "speaking"
        ? "Listen to the question"
        : state === "processing"
          ? "Transcribing your answer…"
          : state === "muted"
            ? "Unmute when you’re ready"
            : "Record an answer or type below";
  const textMode = () => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: entries, draft: transcript }).catch(() => undefined); router.replace({pathname:"/text-interview" as never,params:{role,type:params.type || "",difficulty:params.difficulty || "",duration:params.duration ?? "",elapsed:String(elapsed),questionNo:String(questionNo),total:String(questions.length),answeredCount:String(answeredCount),skippedCount:String(skippedCount),sessionId:params.sessionId || "",questionsJson:params.questionsJson || "",answersJson:JSON.stringify(entries),draft:transcript}} as never); };

  return <SafeAreaView style={styles.root}>
    <Stack.Screen options={{headerShown:false}}/><StatusBar style="light"/>
    <InterviewLayout
      timer={timer}
      status={status}
      progress={`Question ${questionNo} of ${questions.length || Number(params.questionCount || 0)}${questions[questionNo - 1]?.category ? ` · ${questions[questionNo - 1].category}` : ""}`}
      question={question}
      captions={captions}
      avatar={<Image source={require("../../assets/images/interview-coach-avatar.png")} style={{width:"100%",height:"100%"}} resizeMode="contain" accessibilityLabel="AI interview coach" />}
      waveform={<>{bars.map((height,index) => <View key={index} style={{width:4,height,borderRadius:3,backgroundColor:["speaking","listening","processing"].includes(state) ? index%2 ? "#31BFEF" : "#A646FF" : "#37365A"}} />)}</>}
      hint={hint}
      transcript={transcript}
      recording={recording}
      muted={muted}
      paused={state === "paused"}
      micDisabled={micDisabled}
      busy={state === "processing"}
      onChangeTranscript={setTranscript}
      onRetry={state === "error" ? retry : undefined}
      onEnd={end}
      onMic={() => void (recording ? stopRecording() : startRecording())}
      onSubmit={() => submitAnswer(false)}
      onSkip={() => submitAnswer(true)}
      onReplay={speak}
      onPause={pause}
      onMute={toggleMute}
      onCaptions={() => setCaptions((value) => !value)}
      onTextMode={textMode}
      onReport={report}
      onChangeCv={() => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: entries, draft: transcript }).catch(() => undefined); router.push("/resume" as never); }}
      onChangeJob={() => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: entries, draft: transcript }).catch(() => undefined); router.push("/job-description" as never); }}
    />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
 root:{flex:1,backgroundColor:"#07061C"},
});
