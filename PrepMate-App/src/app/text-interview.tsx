import KeyboardScrollView from "../components/KeyboardScrollView";
import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { saveInterviewProgress } from "../services/ai";

type Params = {role?:string;type?:string;difficulty?:string;duration?:string;language?:string;questionNo?:string;total?:string;elapsed?:string;draft?:string;answersJson?:string;skippedCount?:string;sessionId?:string;questionsJson?:string};
type InterviewQuestion = {id:string;question:string;category:string;difficulty:string;timeLimitSeconds:number};
type Entry = {questionId:string;question:string;answer:string;skipped:boolean};
export default function InterviewTextScreen() {
  const params = useLocalSearchParams<Params>();
  const [fontsLoaded,fontError] = useFonts({Inter_400Regular,Inter_600SemiBold,Inter_700Bold});
  const questions = (() => { try { const parsed=JSON.parse(params.questionsJson || "[]") as unknown; return Array.isArray(parsed) ? parsed as InterviewQuestion[] : []; } catch { return []; } })();
  const [questionNo,setQuestionNo] = useState(Number(params.questionNo || 1));
  const [answer,setAnswer] = useState(params.draft || "");
  const [entries,setEntries] = useState<Entry[]>(() => { try { const parsed = JSON.parse(params.answersJson || "" ) as unknown; return Array.isArray(parsed) ? parsed as Entry[] : []; } catch { return []; } });
  const [skippedCount,setSkippedCount] = useState(Number(params.skippedCount || 0));
  const [showPrevious,setShowPrevious] = useState(false);
  const [progressLoaded,setProgressLoaded] = useState(false);
  const total = Number(params.total || questions.length || 0);
  const elapsed = Number(params.elapsed || 0);
  const role = params.role || "your target role";
  const currentQuestion = questions[questionNo - 1];
  const question = currentQuestion?.question || "Interview questions are unavailable. Return to preparation and try again.";
  const session = {role,type:params.type || "",difficulty:params.difficulty || "",duration:params.duration || "",language:params.language || "",total:String(total),questionNo:String(questionNo),elapsed:String(elapsed),sessionId:params.sessionId || "",questionsJson:params.questionsJson || ""};
  const progressKey = `prepmate.interview.v1.${params.sessionId || "legacy"}`;
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(progressKey).then((raw) => {
      if (!active) return;
      if (raw) {
        try {
          const saved = JSON.parse(raw) as { questionNo?:number; answer?:string; entries?:Entry[]; skippedCount?:number };
          if (saved.questionNo) setQuestionNo(saved.questionNo);
          if (typeof saved.answer === "string") setAnswer(saved.answer);
          if (Array.isArray(saved.entries)) setEntries(saved.entries);
          if (typeof saved.skippedCount === "number") setSkippedCount(saved.skippedCount);
        } catch { /* Ignore an incomplete local draft. */ }
      }
      setProgressLoaded(true);
    }).catch(() => { if (active) setProgressLoaded(true); });
    return () => { active = false; };
  },[progressKey]);
  useEffect(() => {
    if (!progressLoaded) return;
    void AsyncStorage.setItem(progressKey,JSON.stringify({questionNo,answer,entries,skippedCount}));
  },[answer,entries,progressKey,progressLoaded,questionNo,skippedCount]);

  useEffect(() => {
    if (!progressLoaded || !params.sessionId) return;
    const timer = setTimeout(() => {
      void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: entries, draft: answer }).catch(() => undefined);
    }, 400);
    return () => clearTimeout(timer);
  },[answer,elapsed,entries,params.sessionId,progressLoaded,questionNo]);

  const finish = (nextEntries:Entry[],nextSkipped:number) => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: nextEntries, draft: answer }).catch(() => undefined); router.replace({pathname:"/interview-completed" as never,params:{...session,answeredCount:String(nextEntries.filter((item) => !item.skipped).length),skippedCount:String(nextSkipped),reportStatus:nextEntries.some((item) => !item.skipped) ? "queued" : "partial",answersJson:JSON.stringify(nextEntries),mode:"text"}} as never); };
  const pause = () => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: entries, draft: answer }).catch(() => undefined); router.replace({pathname:"/interview-pause" as never,params:{...session,from:"text",draft:answer,answeredCount:String(entries.filter((item) => !item.skipped).length),skippedCount:String(skippedCount),answersJson:JSON.stringify(entries)}} as never); };
  const changeContext = (path: "/resume" | "/job-description") => { void saveInterviewProgress({ sessionId: params.sessionId || "", questionNo, elapsedSeconds: elapsed, answers: entries, draft: answer }).catch(() => undefined); router.push(path as never); };
  const end = () => Alert.alert("End interview?","Your current session will be finished.",[
    {text:"Keep practicing",style:"cancel"},
    {text:"End interview",style:"destructive",onPress:() => finish(entries,skippedCount)},
  ]);
  const nextQuestion = (submit:boolean) => {
    if(submit && !answer.trim()){Alert.alert("Add your answer","Write an answer before submitting.");return;}
    const nextEntries = [...entries,{questionId:currentQuestion?.id || `q${questionNo}`,question,answer:submit ? answer.trim() : "",skipped:!submit}];
    const nextSkipped = skippedCount + (submit ? 0 : 1);
    setEntries(nextEntries);setSkippedCount(nextSkipped);setAnswer("");
    if(questionNo >= total){finish(nextEntries,nextSkipped);return;}
    setQuestionNo((value) => value+1);
  };
  if(!fontsLoaded && !fontError) return <View style={styles.root}/>;
  return <SafeAreaView style={styles.root}>
    <Stack.Screen options={{headerShown:false}}/><StatusBar style="light"/>
    <View style={styles.topline}><Text style={styles.progress}>Question {questionNo} of {total}</Text><View style={styles.topActions}><Pressable onPress={pause}><Text style={styles.topLink}>Pause</Text></Pressable><Text style={styles.topDot}>·</Text><Pressable onPress={end}><Text style={styles.topLink}>End</Text></Pressable></View></View>
    <KeyboardScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.questionCard}><Text style={styles.eyebrow}>{currentQuestion?.category || "Interviewer"}</Text><Text style={styles.question}>{question}</Text></View>
      <View style={styles.contextActions}><Pressable onPress={() => changeContext("/resume")}><Text style={styles.contextText}>Change CV</Text></Pressable><Pressable onPress={() => changeContext("/job-description")}><Text style={styles.contextText}>Change job</Text></Pressable></View>
      <View style={styles.answerCard}><TextInput value={answer} onChangeText={setAnswer} placeholder="Type your answer..." placeholderTextColor="#A3A1BC" multiline maxLength={1500} textAlignVertical="top" style={styles.input} accessibilityLabel="Type your interview answer"/><Text style={styles.counter}>{answer.length} / 1500</Text></View>
      <Pressable onPress={() => setShowPrevious((value) => !value)} style={styles.previousToggle}><Text style={styles.previousLabel}>{showPrevious ? "⌄" : "›"} Previous answers ({entries.filter((item) => !item.skipped).length})</Text></Pressable>
      {showPrevious ? <View style={styles.previousPanel}>{entries.filter((item) => !item.skipped).length ? entries.filter((item) => !item.skipped).map((item,index) => <View key={index} style={styles.previousItem}><Text style={styles.previousQuestion}>{item.question}</Text><Text style={styles.previousAnswer}>{item.answer}</Text></View>) : <Text style={styles.previousAnswer}>Your submitted answers will appear here.</Text>}</View> : null}
    </KeyboardScrollView>
    <View style={styles.footer}><Pressable onPress={() => nextQuestion(true)} disabled={!currentQuestion} style={[styles.submit,!currentQuestion && {opacity:0.5}]}><Text style={styles.submitText}>Submit Answer</Text></Pressable><Pressable onPress={() => nextQuestion(false)} disabled={!currentQuestion} style={styles.skip}><Text style={styles.skipText}>Skip question</Text></Pressable><Text style={styles.note}>Skipped questions show in your report.</Text></View>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#07061C"},topline:{height:43,paddingHorizontal:20,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},progress:{color:"#D8D4EA",fontFamily:"Inter_400Regular",fontSize:12},topActions:{flexDirection:"row",alignItems:"center",gap:7},topLink:{color:"#B995FF",fontFamily:"Inter_600SemiBold",fontSize:12},topDot:{color:"#77728E"},
 contextActions:{flexDirection:"row",justifyContent:"center",gap:22,paddingVertical:3},contextText:{color:"#C9A8FF",fontFamily:"Inter_600SemiBold",fontSize:11},
 content:{paddingHorizontal:18,paddingTop:5,paddingBottom:15,gap:9},questionCard:{minHeight:74,borderRadius:16,backgroundColor:"#19183E",paddingHorizontal:14,paddingVertical:12,gap:6},eyebrow:{color:"#C8C4DC",fontFamily:"Inter_400Regular",fontSize:11},question:{color:"#FFF",fontFamily:"Inter_700Bold",fontSize:15,lineHeight:20},
 answerCard:{minHeight:280,backgroundColor:"#19183E",borderRadius:16,paddingHorizontal:14,paddingTop:14,paddingBottom:12,justifyContent:"space-between"},input:{flex:1,minHeight:235,color:"#FFF",fontFamily:"Inter_400Regular",fontSize:13,lineHeight:19,padding:0},counter:{color:"#D8D4EA",fontFamily:"Inter_400Regular",fontSize:11},
 previousToggle:{paddingVertical:5},previousLabel:{color:"#E7E3F4",fontFamily:"Inter_400Regular",fontSize:12},previousPanel:{backgroundColor:"#14132E",borderRadius:12,padding:12,gap:10},previousItem:{gap:4},previousQuestion:{color:"#B995FF",fontFamily:"Inter_600SemiBold",fontSize:11},previousAnswer:{color:"#D8D4EA",fontFamily:"Inter_400Regular",fontSize:12,lineHeight:17},
 footer:{paddingHorizontal:18,paddingTop:8,paddingBottom:9,gap:5},submit:{height:42,borderRadius:13,backgroundColor:"#5B22F4",alignItems:"center",justifyContent:"center"},submitText:{color:"#FFF",fontFamily:"Inter_700Bold",fontSize:12},skip:{height:40,borderRadius:13,borderWidth:1,borderColor:"#7549EB",alignItems:"center",justifyContent:"center"},skipText:{color:"#FFF",fontFamily:"Inter_600SemiBold",fontSize:12},note:{color:"#D8D4EA",fontFamily:"Inter_400Regular",fontSize:10,marginTop:1},
});
