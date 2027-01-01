import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "../../firebaseConfig";
import { savePracticeSession } from "../services/analytics";
import { evaluateInterview, getInterview, type InterviewResult } from "../services/ai";

type Params = { role?: string; type?: string; duration?: string; answeredCount?: string; skippedCount?: string; reportStatus?: string; answersJson?: string; questionCount?: string; mode?: string; elapsed?: string; score?: string; rubricVersion?: string; sessionId?: string };
type SubmittedAnswer = { questionId: string; question: string; answer: string; skipped: boolean; category?: string };
type ReportStatus = "finalizing" | "queued" | "ready" | "delayed" | "failed" | "partial";
const statusCopy: Record<ReportStatus,string> = {finalizing:"Finalizing report",queued:"Report queued",ready:"Report ready",delayed:"Report delayed",failed:"Report unavailable",partial:"Partial report"};
const confetti = [
  {left:"8%",top:"25%",color:"#6F28FF",w:4,h:8,r:"-24deg"},{left:"17%",top:"13%",color:"#842FFF",w:3,h:6,r:"30deg"},
  {left:"28%",top:"19%",color:"#B43BFF",w:4,h:7,r:"-40deg"},{left:"70%",top:"14%",color:"#7B30FC",w:4,h:7,r:"32deg"},
  {left:"82%",top:"23%",color:"#A536FF",w:3,h:8,r:"-25deg"},{left:"91%",top:"33%",color:"#772CF2",w:4,h:6,r:"42deg"},
  {left:"5%",top:"46%",color:"#9235FC",w:3,h:7,r:"20deg"},{left:"13%",top:"56%",color:"#A83EFF",w:4,h:6,r:"-35deg"},
  {left:"88%",top:"51%",color:"#8A31FF",w:4,h:7,r:"35deg"},{left:"77%",top:"62%",color:"#BA3BFF",w:3,h:6,r:"-22deg"},
  {left:"24%",top:"70%",color:"#7F32F2",w:3,h:7,r:"18deg"},{left:"68%",top:"75%",color:"#8D31F4",w:4,h:6,r:"-35deg"},
];
export default function InterviewCompletedScreen() {
  const params = useLocalSearchParams<Params>();
  const [fontsLoaded,fontError] = useFonts({Inter_400Regular,Inter_600SemiBold,Inter_700Bold});
  const [evaluation,setEvaluation] = useState<InterviewResult | null>(null);
  const [evaluationStatus,setEvaluationStatus] = useState<ReportStatus>((params.reportStatus || "queued") as ReportStatus);
  const [retryKey,setRetryKey] = useState(0);
  const startedEvaluation = useRef("");
  const submitted = useMemo<SubmittedAnswer[]>(() => { try { const value=JSON.parse(params.answersJson || "[]") as unknown; return Array.isArray(value) ? value as SubmittedAnswer[] : []; } catch { return []; } },[params.answersJson]);
  const answered = Number(params.answeredCount || 0);
  const skipped = Number(params.skippedCount || 0);
  const status = evaluationStatus;
  const score = evaluation?.overallScore ?? (params.score && Number.isFinite(Number(params.score)) ? Number(params.score) : null);
  const sessionId = useRef("");
  useEffect(() => {
    const interviewId = params.sessionId;
    if (!interviewId || !submitted.length || startedEvaluation.current === interviewId) return;
    startedEvaluation.current = interviewId;
    setEvaluationStatus("finalizing");
    void getInterview(interviewId).then((saved) => saved.result || evaluateInterview({ sessionId: interviewId, answers: submitted.map(({ questionId, answer, skipped }) => ({ questionId, answer, skipped })), allowGroq: false }))
      .then((result) => { setEvaluation(result); setEvaluationStatus("ready"); void AsyncStorage.removeItem(`prepmate.interview.v1.${interviewId}`); })
      .catch(() => setEvaluationStatus("failed"));
  }, [params.sessionId, retryKey, submitted]);
  useEffect(() => {
    if (!sessionId.current) sessionId.current = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const uid = auth.currentUser?.uid;
    if (!uid || answered < 1) return;
    void savePracticeSession(uid, {
      id: params.sessionId || sessionId.current,
      completedAt: new Date().toISOString(),
      role: params.role || "Interview practice",
      mode: params.mode || "Text",
      elapsedSeconds: Math.max(0, Number(params.elapsed) || 0),
      answeredCount: answered,
      skippedCount: skipped,
      score,
      rubricVersion: params.rubricVersion || null,
      reportStatus: status,
    }).catch(() => undefined);
  }, [answered, params.elapsed, params.mode, params.role, params.rubricVersion, params.sessionId, score, skipped, status]);
  const openFeedback = () => {
    const reviewEntries = submitted.map((entry) => {
      const result = evaluation?.answers.find((item) => item.questionId === entry.questionId);
      return { ...entry, feedback: result ? `${result.score}/10 · ${result.explanation}` : "", strengths: result?.positivePoints || [], improvements: [...(result?.improvements || []), ...(result?.missingConcepts || []).map((item) => `Missing concept: ${item}`)], strongerAnswer: result?.strongerAnswer || "" };
    });
    router.push({pathname:"/interview-report" as never,params:{reportStatus:status,answeredCount:String(answered),answersJson:JSON.stringify(reviewEntries),reportJson:evaluation ? JSON.stringify(evaluation) : "",sessionId:params.sessionId || "",role:params.role || "",score:score === null ? "" : String(score),type:params.type || "",mode:params.mode || ""}} as never);
  };
  if(!fontsLoaded && !fontError) return <View style={styles.root}/>;
  return <SafeAreaView style={styles.root}>
    <Stack.Screen options={{headerShown:false}}/><StatusBar style="light"/>
    <View style={styles.shell}>
      <Pressable onPress={() => router.replace("/home" as never)} style={styles.back} accessibilityRole="button" accessibilityLabel="Go home"><MaterialCommunityIcons name="arrow-left" size={23} color="#FFFFFF"/></Pressable>
      <View pointerEvents="none" style={styles.confetti}>{confetti.map((item,index) => <View key={index} style={{position:"absolute",left:item.left,top:item.top,width:item.w,height:item.h,borderRadius:2,backgroundColor:item.color,transform:[{rotate:item.r}]}}/>)}</View>
      <View style={styles.hero}>
        <Image source={require("../../assets/images/completion-trophy.png")} style={styles.trophy} resizeMode="contain" accessibilityLabel="Gold trophy"/>
        <Text style={styles.title}>Interview Completed!</Text>
        <Text style={styles.scoreLabel}>Your Score</Text>
        <Text style={styles.score}>{score === null ? "—/100" : `${score}/100`}</Text>
      </View>
      <View style={styles.meta}>
        <Text style={styles.sessionName}>{params.role || "Interview session"}{params.duration ? ` · ${params.duration}` : ""}</Text>
        <Text style={styles.questionSummary}>{answered} questions answered{skipped ? ` · ${skipped} skipped` : ""}</Text>
        <View style={styles.reportStatus}>
          <View style={[styles.statusDot,{backgroundColor:status === "ready" || status === "partial" ? "#4AD6BB" : status === "failed" ? "#F17C91" : "#A784FF"}]}/>
          <Text style={styles.statusText}>{statusCopy[status] || statusCopy.queued}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={openFeedback} disabled={answered < 1} style={[styles.primary,answered < 1 && styles.disabled]} accessibilityRole="button">
          <Text style={styles.primaryText}>View Feedback →</Text>
        </Pressable>
        {status === "failed" ? <Pressable onPress={() => { startedEvaluation.current = ""; setEvaluationStatus("queued"); setRetryKey((value) => value + 1); }} style={styles.practice} accessibilityRole="button"><Text style={styles.practiceText}>Retry report</Text></Pressable> : null}
        <Pressable onPress={() => router.replace("/interview-setup" as never)} style={styles.practice} accessibilityRole="button"><Text style={styles.practiceText}>Practice Again</Text></Pressable>
        <Pressable onPress={() => router.replace("/home" as never)} style={styles.home} accessibilityRole="button"><Text style={styles.homeText}>Home</Text></Pressable>
        {answered < 1 ? <Text style={styles.lockHint}>Submit an answer to unlock your report.</Text> : null}
      </View>
    </View>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#03051A",paddingHorizontal:7,paddingVertical:7},
 shell:{flex:1,overflow:"hidden",borderRadius:25,borderWidth:2,borderColor:"#604DD8",backgroundColor:"#05091F",shadowColor:"#5937FF",shadowOpacity:0.55,shadowRadius:15,elevation:10,paddingHorizontal:25,paddingTop:12,paddingBottom:10,justifyContent:"space-between"},
 back:{position:"absolute",top:13,left:16,zIndex:2,width:38,height:38,justifyContent:"center"},
 confetti:{position:"absolute",left:0,right:0,top:12,bottom:0},
 hero:{alignItems:"center",paddingTop:20,gap:5},
 trophy:{width:96,height:94,marginBottom:2},
 title:{color:"#F7F6FF",fontFamily:"Inter_700Bold",fontSize:23,textAlign:"center",marginTop:3},
 scoreLabel:{color:"#E8E6F5",fontFamily:"Inter_600SemiBold",fontSize:16,marginTop:1},
 score:{color:"#42DDF2",fontFamily:"Inter_700Bold",fontSize:37,lineHeight:44,letterSpacing:0.4},
 meta:{alignItems:"center",gap:5,marginTop:8},
 sessionName:{color:"#D5D2E5",fontFamily:"Inter_600SemiBold",fontSize:13,textAlign:"center"},
 questionSummary:{color:"#BEBAD2",fontFamily:"Inter_400Regular",fontSize:12,textAlign:"center"},
 reportStatus:{flexDirection:"row",alignItems:"center",gap:6,marginTop:4},
 statusDot:{width:7,height:7,borderRadius:4},
 statusText:{color:"#CFCBE1",fontFamily:"Inter_400Regular",fontSize:11},
 actions:{gap:7,paddingBottom:3},
 primary:{height:49,borderRadius:14,backgroundColor:"#5B18F2",alignItems:"center",justifyContent:"center",shadowColor:"#762FFF",shadowOpacity:0.34,shadowRadius:8,elevation:4},
 primaryText:{color:"#FFFFFF",fontFamily:"Inter_700Bold",fontSize:14},
 disabled:{opacity:0.42},
 practice:{height:40,borderRadius:13,backgroundColor:"#11153A",alignItems:"center",justifyContent:"center"},
 practiceText:{color:"#D9C6FF",fontFamily:"Inter_600SemiBold",fontSize:13},
 home:{height:27,alignItems:"center",justifyContent:"center"},
 homeText:{color:"#AFAAC5",fontFamily:"Inter_400Regular",fontSize:12},
 lockHint:{color:"#BDBBD2",fontFamily:"Inter_400Regular",fontSize:10,textAlign:"center"},
});
