import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { evaluateInterview, getInterview } from "../services/ai";

type Params = { reportStatus?: string; answeredCount?: string; answersJson?: string; reportJson?: string; role?: string; score?: string; strengthsJson?: string; improvementsJson?: string; tipsJson?: string; sessionId?: string };
type Entry = { questionId?: string; question?: string; category?: string; answer?: string; skipped?: boolean; feedback?: string; strongerAnswer?: string };
type Report = { overallScore:number; technicalScore:number; communicationScore:number; problemSolvingScore:number; completenessScore:number; summary:string; strongestAreas:string[]; weakestAreas:string[]; studyTopics:string[]; roadmap:string[]; nextDifficulty:string };
type Tab = "Overview" | "Questions" | "Tips";
function parseArray<T>(value?:string):T[] { if(!value) return []; try { const parsed=JSON.parse(value) as unknown; return Array.isArray(parsed) ? parsed as T[] : []; } catch { return []; } }
export default function InterviewReportScreen() {
  const params = useLocalSearchParams<Params>();
  const [fontsLoaded,fontError] = useFonts({Inter_400Regular,Inter_600SemiBold,Inter_700Bold});
  const [tab,setTab] = useState<Tab>("Overview");
  const [retrying,setRetrying] = useState(false);
  const [retryReport,setRetryReport] = useState<Report | null>(null);
  const [storedReport,setStoredReport] = useState<Report | null>(null);
  const [storedEntries,setStoredEntries] = useState<Entry[]>([]);
  const [serverStatus,setServerStatus] = useState("");
  const passedEntries = useMemo(() => parseArray<Entry>(params.answersJson),[params.answersJson]);
  const entries = passedEntries.length ? passedEntries : storedEntries;
  const passedReport = useMemo<Report | null>(() => { if (!params.reportJson || Array.isArray(params.reportJson)) return null; try { return JSON.parse(params.reportJson) as Report; } catch { return null; } },[params.reportJson]);
  const report = retryReport || passedReport || storedReport;
  useEffect(() => {
    if (!params.sessionId || passedReport || passedEntries.length) return;
    let active = true;
    void getInterview(params.sessionId).then((saved) => {
      if (!active) return;
      setServerStatus(saved.status === "completed" ? "ready" : saved.status === "failed" ? "failed" : "queued");
      if (saved.result) setStoredReport(saved.result);
      const byId = new Map(saved.questions.map((question) => [question.id, question]));
      setStoredEntries(saved.submittedAnswers.map((item) => {
        const question = byId.get(item.questionId);
        const feedback = saved.result?.answers.find((answer) => answer.questionId === item.questionId);
        return { ...item, question: question?.question, category: question?.category, feedback: feedback ? `${feedback.score}/10 · ${feedback.explanation}` : "", strongerAnswer: feedback?.strongerAnswer || "" };
      }));
    }).catch(() => undefined);
    return () => { active = false; };
  },[params.sessionId,passedEntries.length,passedReport]);
  const strengths = useMemo(() => report?.strongestAreas ?? parseArray<string>(params.strengthsJson),[report,params.strengthsJson]);
  const improvements = useMemo(() => report?.weakestAreas ?? parseArray<string>(params.improvementsJson),[report,params.improvementsJson]);
  const tips = useMemo(() => report ? [...report.studyTopics,...report.roadmap] : parseArray<string>(params.tipsJson),[report,params.tipsJson]);
  const status = retrying ? "finalizing" : retryReport ? "ready" : serverStatus || params.reportStatus || "queued";
  const score = report?.overallScore ?? (params.score && Number.isFinite(Number(params.score)) ? Number(params.score) : null);
  const reportReady = status === "ready" || status === "partial";
  const retryEvaluation = async () => {
    if (!params.sessionId || !entries.some((item) => !item.skipped && item.answer?.trim())) return;
    setRetrying(true);
    try {
      const result = await evaluateInterview({sessionId:params.sessionId,answers:entries.map((item,index) => ({questionId:item.questionId || `q${index+1}`,answer:item.answer || "",skipped:item.skipped === true})),allowGroq:false});
      setRetryReport(result);setRetrying(false);
    } catch { setRetrying(false);setServerStatus("failed"); }
  };
  if(!fontsLoaded && !fontError) return <View style={styles.root}/>;
  return <SafeAreaView style={styles.root}>
    <Stack.Screen options={{headerShown:false}}/><StatusBar style="light"/>
    <View style={styles.header}>
      <Pressable onPress={() => safeBack("/analytics")} style={styles.back} accessibilityRole="button" accessibilityLabel="Go back"><MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF"/></Pressable>
      <Text style={styles.headerTitle}>Detailed Feedback</Text><View style={styles.back}/>
    </View>
    <View style={styles.tabs}>{(["Overview","Questions","Tips"] as Tab[]).map((item) => <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab,tab === item && styles.activeTab]} accessibilityRole="button"><Text style={[styles.tabText,tab === item && styles.activeTabText]}>{item}</Text></Pressable>)}</View>
    {status === "failed" ? <View style={styles.stateBanner}><MaterialCommunityIcons name="alert-circle-outline" size={20} color="#FF8798"/><Text style={styles.stateText}>The report could not be loaded.</Text><Pressable disabled={retrying} onPress={() => void retryEvaluation()}><Text style={styles.retryText}>{retrying ? "Retrying…" : "Retry"}</Text></Pressable></View> : !reportReady ? <View style={styles.stateBanner}><MaterialCommunityIcons name="clock-outline" size={20} color="#B995FF"/><Text style={styles.stateText}>{status === "delayed" ? "The report is delayed. You can check again later." : status === "finalizing" ? "Finalizing your interview report…" : "Your report is queued. Feedback will appear when it is ready."}</Text></View> : null}
    <KeyboardScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {tab === "Overview" ? <View style={styles.section}>
        <View style={styles.scoreRow}><View style={styles.scoreCircle}><Text style={styles.score}>{score === null ? "—" : score}</Text><Text style={styles.scoreOut}>/100</Text></View><View style={styles.scoreCopy}><Text style={styles.scoreHeading}>{score === null ? "Feedback overview" : score >= 80 ? "Strong work!" : "Keep practicing"}</Text><Text style={styles.body}>{report?.summary || (score === null ? "A score will appear when your detailed report is ready." : "Your score is an AI generated practice estimate based on the answers in this report.")}</Text>{report ? <Text style={styles.body}>Technical {report.technicalScore} · Communication {report.communicationScore} · Problem solving {report.problemSolvingScore} · Completeness {report.completenessScore}</Text> : null}</View></View>
        <FeedbackList title="Strengths" icon="check-circle" items={strengths} empty="Strengths will appear when report feedback is ready."/>
        <FeedbackList title="Areas to improve" icon="arrow-up-circle" items={improvements} empty="Suggestions will appear when report feedback is ready."/>
        {!reportReady ? <EmptyCard text="Your interview answers are saved. Detailed feedback is not available yet."/> : null}
      </View> : null}
      {tab === "Questions" ? <View style={styles.section}>
        {entries.length ? entries.map((entry,index) => <View key={index} style={styles.questionCard}>
          <View style={styles.questionTop}><Text style={styles.questionLabel}>Question {index+1}</Text>{entry.skipped ? <Text style={styles.skipped}>Skipped</Text> : null}</View>
          <Text style={styles.questionText}>{entry.question || "Interview question"}</Text>
          {!entry.skipped ? <><Text style={styles.answerLabel}>Your answer</Text><Text style={styles.answerText}>{entry.answer || "No answer text saved."}</Text><Text style={styles.answerLabel}>Feedback</Text><Text style={styles.answerText}>{entry.feedback || "Question feedback will appear when the report is ready."}</Text>{entry.strongerAnswer ? <><Text style={styles.answerLabel}>Example of a stronger answer</Text><Text style={styles.answerText}>{entry.strongerAnswer}</Text></> : null}</> : null}
        </View>) : <EmptyCard text={reportReady ? "No question details are available in this report." : "Question feedback will appear here when your report is ready."}/>}
      </View> : null}
      {tab === "Tips" ? <View style={styles.section}>{tips.length ? tips.map((tip,index) => <View key={index} style={styles.tipCard}><Text style={styles.tipNumber}>{String(index+1).padStart(2,"0")}</Text><Text style={styles.tipText}>{tip}</Text></View>) : <EmptyCard text={reportReady ? "No next-step tips are available in this report." : "Personalized next steps will appear when your report is ready."}/>}</View> : null}
    </KeyboardScrollView>
  </SafeAreaView>;
}
function FeedbackList({title,icon,items,empty}:{title:string;icon:"check-circle"|"arrow-up-circle";items:string[];empty:string}) {
  return <View style={styles.listBlock}><Text style={styles.listTitle}>{title}</Text>{items.length ? items.map((item,index) => <View key={index} style={styles.listItem}><MaterialCommunityIcons name={icon} size={17} color={icon === "check-circle" ? "#32D4B2" : "#B995FF"}/><Text style={styles.listText}>{item}</Text></View>) : <Text style={styles.emptySmall}>{empty}</Text>}</View>;
}
function EmptyCard({text}:{text:string}) { return <View style={styles.emptyCard}><MaterialCommunityIcons name="text-box-search-outline" size={22} color="#B995FF"/><Text style={styles.emptyText}>{text}</Text></View>; }
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#07061C"},header:{height:54,paddingHorizontal:18,flexDirection:"row",alignItems:"center"},back:{width:38,justifyContent:"center"},headerTitle:{flex:1,textAlign:"center",color:"#FFFFFF",fontFamily:"Inter_700Bold",fontSize:18},
 tabs:{height:43,marginHorizontal:18,marginBottom:10,padding:3,borderRadius:22,backgroundColor:"#171633",flexDirection:"row"},tab:{flex:1,borderRadius:20,alignItems:"center",justifyContent:"center"},activeTab:{backgroundColor:"#5522D9"},tabText:{color:"#C4C0D6",fontFamily:"Inter_600SemiBold",fontSize:12},activeTabText:{color:"#FFFFFF"},
 stateBanner:{marginHorizontal:18,marginBottom:8,minHeight:42,borderRadius:12,backgroundColor:"#171633",paddingHorizontal:12,paddingVertical:8,flexDirection:"row",alignItems:"center",gap:8},stateText:{flex:1,color:"#D7D3E7",fontFamily:"Inter_400Regular",fontSize:12,lineHeight:17},retryText:{color:"#B995FF",fontFamily:"Inter_700Bold",fontSize:12},
 content:{paddingHorizontal:18,paddingBottom:20},section:{gap:16},scoreRow:{minHeight:122,flexDirection:"row",alignItems:"center",gap:16,borderBottomWidth:1,borderBottomColor:"#201E3E",paddingBottom:14},scoreCircle:{width:88,height:88,borderRadius:44,borderWidth:5,borderColor:"#23CDB2",alignItems:"center",justifyContent:"center"},score:{color:"#FFFFFF",fontFamily:"Inter_700Bold",fontSize:25},scoreOut:{color:"#D2CEE2",fontFamily:"Inter_400Regular",fontSize:10},scoreCopy:{flex:1,gap:5},scoreHeading:{color:"#39DFC5",fontFamily:"Inter_700Bold",fontSize:19},body:{color:"#D0CDDF",fontFamily:"Inter_400Regular",fontSize:12,lineHeight:17},
 listBlock:{gap:8},listTitle:{color:"#FFFFFF",fontFamily:"Inter_700Bold",fontSize:15},listItem:{flexDirection:"row",alignItems:"flex-start",gap:8},listText:{flex:1,color:"#DAD7E8",fontFamily:"Inter_400Regular",fontSize:13,lineHeight:19},emptySmall:{color:"#AFAAC5",fontFamily:"Inter_400Regular",fontSize:12,lineHeight:18},
 questionCard:{backgroundColor:"#19183E",borderRadius:15,padding:14,gap:8},questionTop:{flexDirection:"row",justifyContent:"space-between"},questionLabel:{color:"#B995FF",fontFamily:"Inter_600SemiBold",fontSize:11},skipped:{color:"#FFC366",fontFamily:"Inter_700Bold",fontSize:11},questionText:{color:"#FFFFFF",fontFamily:"Inter_700Bold",fontSize:14,lineHeight:20},answerLabel:{color:"#BDBBD2",fontFamily:"Inter_600SemiBold",fontSize:11,marginTop:2},answerText:{color:"#E4E1EF",fontFamily:"Inter_400Regular",fontSize:12,lineHeight:18},
 tipCard:{backgroundColor:"#19183E",borderRadius:14,padding:14,flexDirection:"row",gap:12},tipNumber:{color:"#B995FF",fontFamily:"Inter_700Bold",fontSize:15},tipText:{flex:1,color:"#E2DFF0",fontFamily:"Inter_400Regular",fontSize:13,lineHeight:19},
 emptyCard:{minHeight:90,borderRadius:15,backgroundColor:"#19183E",padding:15,flexDirection:"row",alignItems:"center",gap:12},emptyText:{flex:1,color:"#C8C4D9",fontFamily:"Inter_400Regular",fontSize:13,lineHeight:19},
});
