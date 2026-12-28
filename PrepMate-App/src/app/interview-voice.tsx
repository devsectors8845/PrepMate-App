import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Speech from "expo-speech";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from "expo-audio";
import { File } from "expo-file-system";
import { transcribeInterviewAudio } from "../services/ai";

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
  const recorder = useAudioRecorder({ ...RecordingPresets.LOW_QUALITY, isMeteringEnabled: true, directory: "cache" });
  const recorderState = useAudioRecorderState(recorder, 150);
  const questions = (() => { try { const value=JSON.parse(params.questionsJson || "[]") as unknown; return Array.isArray(value) ? value as Question[] : []; } catch { return []; } })();
  const role = params.role || "your target role";
  const question = questions[questionNo - 1]?.question || `Tell me about your experience with ${role}.`;
  const progressKey = `prepmate.interview.v1.${params.sessionId || "legacy"}`;
  const timer = `${String(Math.floor(elapsed/60)).padStart(2,"0")}:${String(elapsed%60).padStart(2,"0")}`;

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
    if(state !== "connecting" && state !== "reconnecting") return;
    Speech.speak(question,{language:"en-US",onStart:() => setState("speaking"),onDone:() => setState(muted ? "muted" : "listening"),onError:() => setState("listening")});
  },[state,question,muted]);
  useEffect(() => {
    if(["connecting","reconnecting","paused","error"].includes(state)) return;
    const id = setInterval(() => setElapsed((value) => value+1),1000);
    return () => clearInterval(id);
  },[state]);

  const finish = (answers:Answer[],skipped:number) => { void AsyncStorage.removeItem(progressKey); router.replace({pathname:"/interview-completed" as never,params:{role,type:params.type || "",duration:params.duration ?? "",elapsed:String(elapsed),answeredCount:String(answers.filter((item) => !item.skipped).length),skippedCount:String(skipped),reportStatus:answers.some((item) => !item.skipped) ? "queued" : "partial",mode:"voice",sessionId:params.sessionId || "",answersJson:JSON.stringify(answers)}} as never); };
  const end = () => Alert.alert("End interview?","Your current session will be finished.",[
    {text:"Keep practicing",style:"cancel"},
    {text:"End interview",style:"destructive",onPress:() => finish(entries,skippedCount)},
  ]);
  const pause = () => router.replace({pathname:"/interview-pause" as never,params:{role,type:params.type || "",difficulty:params.difficulty || "",duration:params.duration ?? "",elapsed:String(elapsed),questionNo:String(questionNo),total:String(questions.length),from:"voice",answeredCount:String(answeredCount),skippedCount:String(skippedCount),sessionId:params.sessionId || "",questionsJson:params.questionsJson || "",answersJson:JSON.stringify(entries),draft:transcript}} as never);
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
      setState("listening");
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
    if (questionNo >= questions.length) finish(next,skips);
    else { setQuestionNo((value) => value + 1);setState("connecting"); }
  };
  const retry = () => {setState("reconnecting");setTimeout(() => setState("listening"),1300);};
  const report = () => Alert.alert("Report an issue","Choose a topic.",[
    {text:"Audio problem",onPress:() => Alert.alert("Report noted","Thanks. We’ve noted the audio issue.")},
    {text:"Connection problem",onPress:() => Alert.alert("Report noted","Thanks. We’ve noted the connection issue.")},
    {text:"Question problem",onPress:() => Alert.alert("Report noted","Thanks. We’ve noted the question issue.")},
    {text:"Cancel",style:"cancel"},
  ]);
  if(!fontsLoaded && !fontError) return <View style={styles.root}/>;

  return <SafeAreaView style={styles.root}>
    <Stack.Screen options={{headerShown:false}}/><StatusBar style="light"/>
    <View style={styles.header}>
      <View style={styles.headerSpacer}/>
      <View style={styles.headerCenter}><Text style={styles.headerTitle}>Interview Session</Text><Text style={styles.timer}>{timer}</Text></View>
      <Pressable onPress={end} style={styles.endButton} accessibilityRole="button" accessibilityLabel="End interview"><MaterialCommunityIcons name="stop" size={15} color="#FFF"/><Text style={styles.endText}>End</Text></Pressable>
    </View>
    <View style={styles.statusRow}><Pressable onPress={state === "error" ? retry : undefined} style={styles.statusPill} accessibilityRole="button">
      <View style={[styles.dot,{backgroundColor:state === "error" ? "#FF687D" : state === "connecting" || state === "reconnecting" ? "#FFC366" : "#45D7A5"}]}/>
      <Text style={styles.statusText}>{stateLabels[state]}</Text>{state === "error" ? <Text style={styles.retry}>Retry</Text> : null}
    </Pressable></View>
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.avatarStage}><View style={styles.halo}/>
        <Image source={require("../../assets/images/interview-coach-avatar.png")} style={styles.avatar} resizeMode="contain" accessibilityLabel="AI interview coach"/>
        {captions ? <View style={styles.captionBubble}><Text style={styles.captionText}>{question}</Text><View style={styles.captionTail}/></View> :
          <View style={styles.captionOff}><MaterialCommunityIcons name="closed-caption-outline" size={17} color="#C7B5FF"/><Text style={styles.captionOffText}>Captions are off</Text></View>}
      </View>
      <Text style={styles.progress}>Question {questionNo} of {questions.length || Number(params.questionCount || 0)}{questions[questionNo - 1]?.category ? ` · ${questions[questionNo - 1].category}` : ""}</Text>
      <View style={styles.wave}>{bars.map((height,index) => <View key={index} style={[styles.waveBar,{height,backgroundColor:["speaking","listening","processing"].includes(state) ? index%2 ? "#31BFEF" : "#A646FF" : "#37365A"}]}/>)}</View>
      {webRecording ? <Text style={styles.waveCaption}>Browser speech recognition is listening.</Text> : null}
      <Text style={styles.waveCaption}>{recorderState.isRecording ? "Recording your answer · tap to stop" : state === "speaking" ? "Listen to the question" : state === "processing" ? "Transcribing your answer…" : state === "muted" ? "Unmute when you’re ready" : "Record an answer or type below"}</Text>
      <Pressable onPress={() => void (recorderState.isRecording || webRecording ? stopRecording() : startRecording())} disabled={state === "processing" || state === "speaking" || state === "paused"} style={[styles.mainMic,(state === "processing" || state === "speaking" || state === "paused") && styles.dim]} accessibilityRole="button" accessibilityLabel={recorderState.isRecording || webRecording ? "Stop recording" : "Start recording"}><MaterialCommunityIcons name={recorderState.isRecording || webRecording ? "stop" : "microphone"} size={29} color="#FFF"/></Pressable>
      <TextInput value={transcript} onChangeText={setTranscript} multiline placeholder="Or type your answer…" placeholderTextColor="#A3A1BC" style={styles.transcriptInput} accessibilityLabel="Editable interview transcript" />
      {state === "error" ? <><Text style={styles.errorCopy}>Your interview is paused while we reconnect.</Text><Pressable onPress={() => router.replace({pathname:"/text-interview" as never,params:{role,type:params.type || "",difficulty:params.difficulty || "",duration:params.duration ?? "",elapsed:String(elapsed),questionNo:String(questionNo),total:String(questions.length),answeredCount:String(answeredCount),skippedCount:String(skippedCount),sessionId:params.sessionId || "",questionsJson:params.questionsJson || "",answersJson:JSON.stringify(entries),draft:transcript}} as never)} style={styles.textFallback}><Text style={styles.textFallbackText}>Switch to Text Interview</Text></Pressable></> : null}
    </ScrollView>
    <View style={styles.controls}>
      <Pressable onPress={() => submitAnswer(false)} style={styles.primaryControl} accessibilityRole="button"><MaterialCommunityIcons name="send" size={17} color="#FFF"/><Text style={styles.controlText}>Submit answer</Text></Pressable>
      <Pressable onPress={() => submitAnswer(true)} style={styles.pauseControl} accessibilityRole="button"><Text style={styles.controlText}>Skip question</Text></Pressable>
      <Pressable onPress={speak} style={styles.pauseControl} accessibilityRole="button"><MaterialCommunityIcons name="volume-high" size={18} color="#FFF"/><Text style={styles.controlText}>Replay question</Text></Pressable>
      <Pressable onPress={toggleMute} style={styles.primaryControl} accessibilityRole="button"><MaterialCommunityIcons name={muted ? "microphone" : "microphone-off"} size={19} color="#FFF"/><Text style={styles.controlText}>{muted ? "Unmute microphone" : "Mute microphone"}</Text></Pressable>
      <Pressable onPress={pause} style={styles.pauseControl} accessibilityRole="button"><MaterialCommunityIcons name={state === "paused" ? "play" : "pause"} size={18} color="#FFF"/><Text style={styles.controlText}>{state === "paused" ? "Resume" : "Pause"}</Text></Pressable>
      <View style={styles.utilityRow}>
        <Pressable onPress={() => setCaptions((value) => !value)} style={styles.utilityButton} accessibilityRole="button"><MaterialCommunityIcons name={captions ? "closed-caption" : "closed-caption-outline"} size={17} color="#B995FF"/><Text style={styles.utilityText}>Captions: {captions ? "on" : "off"}</Text></Pressable>
        <View style={styles.divider}/>
        <Pressable onPress={report} style={styles.utilityButton} accessibilityRole="button"><MaterialCommunityIcons name="flag-outline" size={16} color="#B995FF"/><Text style={styles.utilityText}>Report issue</Text></Pressable>
      </View>
      <Pressable onPress={() => router.replace({pathname:"/text-interview" as never,params:{role,type:params.type || "",difficulty:params.difficulty || "",duration:params.duration ?? "",elapsed:String(elapsed),questionNo:String(questionNo),total:String(questions.length),answeredCount:String(answeredCount),skippedCount:String(skippedCount),sessionId:params.sessionId || "",questionsJson:params.questionsJson || "",answersJson:JSON.stringify(entries),draft:transcript}} as never)} style={styles.textLink} accessibilityRole="button"><MaterialCommunityIcons name="keyboard-outline" size={16} color="#B995FF"/><Text style={styles.textLinkText}>Switch to Text mode</Text></Pressable>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
 root:{flex:1,backgroundColor:"#07061C"},
 header:{minHeight:58,flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:18},headerSpacer:{width:58},headerCenter:{alignItems:"center",gap:1},headerTitle:{color:"#FFF",fontFamily:"Inter_700Bold",fontSize:16},timer:{color:"#BDBBD2",fontFamily:"Inter_600SemiBold",fontSize:12},
 endButton:{minWidth:58,height:31,paddingHorizontal:10,borderRadius:16,backgroundColor:"#C61E54",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:3},endText:{color:"#FFF",fontFamily:"Inter_600SemiBold",fontSize:12},
 statusRow:{alignItems:"center",marginTop:2,marginBottom:6},statusPill:{minHeight:29,paddingHorizontal:11,borderRadius:16,backgroundColor:"#171633",flexDirection:"row",alignItems:"center",gap:7},dot:{width:7,height:7,borderRadius:4},statusText:{color:"#D7D4E9",fontFamily:"Inter_600SemiBold",fontSize:12},retry:{color:"#B995FF",fontFamily:"Inter_700Bold",fontSize:11,marginLeft:3},
 content:{flexGrow:1,alignItems:"center",justifyContent:"center",paddingHorizontal:20,paddingTop:8,paddingBottom:12},
 avatarStage:{width:"100%",minHeight:300,alignItems:"center",position:"relative"},halo:{position:"absolute",top:4,width:214,height:214,borderRadius:107,borderWidth:2,borderColor:"#5434DA",backgroundColor:"#11143D",shadowColor:"#642DFF",shadowOpacity:0.5,shadowRadius:19,elevation:8},avatar:{width:225,height:236,marginTop:-5},
 captionBubble:{position:"absolute",top:190,alignSelf:"center",maxWidth:"95%",paddingHorizontal:17,paddingVertical:13,borderRadius:18,backgroundColor:"#B9A1FF",shadowColor:"#000",shadowOpacity:0.2,shadowRadius:8,elevation:5},captionText:{color:"#11102C",fontFamily:"Inter_600SemiBold",fontSize:16,lineHeight:22},captionTail:{position:"absolute",left:20,bottom:-9,width:0,height:0,borderLeftWidth:10,borderRightWidth:2,borderTopWidth:12,borderLeftColor:"transparent",borderRightColor:"transparent",borderTopColor:"#B9A1FF"},captionOff:{position:"absolute",top:208,flexDirection:"row",alignItems:"center",gap:7},captionOffText:{color:"#BDBBD2",fontFamily:"Inter_400Regular",fontSize:13},
 progress:{color:"#D8D4EA",fontFamily:"Inter_600SemiBold",fontSize:12,marginTop:-7},wave:{height:48,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:3,marginTop:-5},waveBar:{width:4,borderRadius:3},waveCaption:{color:"#C6C1DA",fontFamily:"Inter_400Regular",fontSize:13,marginTop:4,marginBottom:9},mainMic:{width:57,height:57,borderRadius:29,backgroundColor:"#6025F5",alignItems:"center",justifyContent:"center",shadowColor:"#6B36FF",shadowOpacity:0.45,shadowRadius:10,elevation:4},transcriptInput:{width:"100%",minHeight:55,maxHeight:85,borderRadius:11,backgroundColor:"#141331",color:"#FFF",paddingHorizontal:10,paddingVertical:8,fontFamily:"Inter_400Regular",fontSize:11},dim:{opacity:0.55},
 errorCopy:{color:"#FF8798",fontFamily:"Inter_400Regular",fontSize:13,textAlign:"center",marginTop:8},textFallback:{paddingVertical:7,paddingHorizontal:12},textFallbackText:{color:"#B995FF",fontFamily:"Inter_600SemiBold",fontSize:14},
 controls:{paddingHorizontal:14,paddingTop:9,paddingBottom:9,gap:5},primaryControl:{height:41,borderRadius:13,backgroundColor:"#5B22F4",alignItems:"center",justifyContent:"center",flexDirection:"row",gap:8},pauseControl:{height:38,borderRadius:13,borderWidth:1,borderColor:"#7549EB",alignItems:"center",justifyContent:"center",flexDirection:"row",gap:8},controlText:{color:"#FFF",fontFamily:"Inter_600SemiBold",fontSize:12},
 utilityRow:{height:42,borderWidth:1,borderColor:"#6842CB",borderRadius:13,flexDirection:"row",alignItems:"center",justifyContent:"space-evenly"},utilityButton:{flex:1,height:"100%",flexDirection:"row",alignItems:"center",justifyContent:"center",gap:5},utilityText:{color:"#D7D0EC",fontFamily:"Inter_600SemiBold",fontSize:12},divider:{width:1,height:21,backgroundColor:"#423A63"},textLink:{height:30,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:6},textLinkText:{color:"#B995FF",fontFamily:"Inter_600SemiBold",fontSize:12},
 scrim:{flex:1,backgroundColor:"#03020BCC",alignItems:"center",justifyContent:"center",padding:25},pauseCard:{width:"100%",maxWidth:340,borderRadius:24,backgroundColor:"#171638",padding:24,alignItems:"center",gap:13,borderWidth:1,borderColor:"#413276"},pauseIcon:{width:56,height:56,borderRadius:28,backgroundColor:"#5B22F4",alignItems:"center",justifyContent:"center"},pauseTitle:{color:"#FFF",fontFamily:"Inter_700Bold",fontSize:19},pauseCopy:{color:"#C1BED5",fontFamily:"Inter_400Regular",fontSize:14,textAlign:"center",lineHeight:20},resume:{width:"100%",height:48,borderRadius:14,backgroundColor:"#5B22F4",alignItems:"center",justifyContent:"center",marginTop:4},resumeText:{color:"#FFF",fontFamily:"Inter_700Bold",fontSize:14},endPaused:{paddingVertical:8},endPausedText:{color:"#F38B9D",fontFamily:"Inter_600SemiBold",fontSize:13},
});
