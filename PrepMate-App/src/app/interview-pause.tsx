import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Params = { from?: string; role?: string; type?: string; difficulty?: string; duration?: string; language?: string; questionNo?: string; total?: string; elapsed?: string; draft?: string; answeredCount?: string; questionCount?: string; answersJson?: string; skippedCount?: string; sessionId?: string; questionsJson?: string };
export default function InterviewPauseScreen() {
  const params = useLocalSearchParams<Params>();
  const [fontsLoaded,fontError] = useFonts({Inter_400Regular,Inter_600SemiBold,Inter_700Bold});
  const questionNo = params.questionNo || "2";
  const total = params.total || "8";
  const elapsed = Number(params.elapsed || 0);
  const time = `${String(Math.floor(elapsed/60)).padStart(2,"0")}:${String(elapsed%60).padStart(2,"0")}`;
  const session = {role:params.role || "",type:params.type || "",difficulty:params.difficulty || "",duration:params.duration || "",language:params.language || "",questionNo,total,elapsed:String(elapsed),draft:params.draft || "",answeredCount:params.answeredCount || "0",questionCount:params.questionCount || total,answersJson:params.answersJson || "",skippedCount:params.skippedCount || "0",sessionId:params.sessionId || "",questionsJson:params.questionsJson || ""};
  const resume = () => router.replace({pathname:params.from === "text" ? "/text-interview" as never : "/interview-voice" as never,params:{...session,resume:"true"}} as never);
  const switchToText = () => router.replace({pathname:"/text-interview" as never,params:{...session,from:"pause"}} as never);
  const end = () => Alert.alert("End interview?","Your current session will be finished.",[
    {text:"Keep practicing",style:"cancel"},
    {text:"End interview",style:"destructive",onPress:() => router.replace({pathname:"/interview-completed" as never,params:{...session}} as never)},
  ]);
  if(!fontsLoaded && !fontError) return <View style={styles.root}/>;
  return <SafeAreaView style={styles.root}>
    <Stack.Screen options={{headerShown:false}}/><StatusBar style="light"/>
    <View style={styles.header}><Text style={styles.headerTitle}>Interview paused</Text></View>
    <View style={styles.center}>
      <View style={styles.card}>
        <Text style={styles.title}>Interview paused</Text>
        <Text style={styles.meta}>Question {questionNo} of {total} · {time} elapsed</Text>
        <Text style={styles.detail}>Your answer is saved. A long pause may end the session.</Text>
        <Pressable onPress={resume} style={styles.primary} accessibilityRole="button"><Text style={styles.primaryText}>Resume Interview</Text></Pressable>
        <Pressable onPress={switchToText} style={styles.secondary} accessibilityRole="button"><Text style={styles.secondaryText}>Switch to text mode</Text></Pressable>
        <View style={styles.contextActions}>
          <Pressable onPress={() => router.push("/resume" as never)} accessibilityRole="button"><Text style={styles.contextAction}>Change CV</Text></Pressable>
          <Pressable onPress={() => router.push("/job-description" as never)} accessibilityRole="button"><Text style={styles.contextAction}>Change job</Text></Pressable>
        </View>
        <Pressable onPress={end} style={styles.secondary} accessibilityRole="button"><Text style={styles.secondaryText}>End Interview</Text></Pressable>
      </View>
    </View>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:"#07061C"},
 header:{height:54,justifyContent:"center",paddingHorizontal:22},
 headerTitle:{color:"#BDBBD2",fontFamily:"Inter_600SemiBold",fontSize:15},
 center:{flex:1,justifyContent:"center",paddingHorizontal:20,paddingBottom:54},
 card:{backgroundColor:"#19183E",borderWidth:1,borderColor:"#5B42A7",borderRadius:18,padding:14,gap:8},
 title:{color:"#FFFFFF",fontFamily:"Inter_700Bold",fontSize:17,textAlign:"center"},
 meta:{color:"#C6B5FF",fontFamily:"Inter_400Regular",fontSize:11,textAlign:"center"},
 detail:{color:"#C9C6DA",fontFamily:"Inter_400Regular",fontSize:12,lineHeight:17,textAlign:"center",marginVertical:1},
 primary:{height:42,borderRadius:13,backgroundColor:"#5B22F4",alignItems:"center",justifyContent:"center",marginTop:2},
 primaryText:{color:"#FFFFFF",fontFamily:"Inter_700Bold",fontSize:12},
 secondary:{height:39,borderRadius:13,borderWidth:1,borderColor:"#5B42A7",alignItems:"center",justifyContent:"center"},
 secondaryText:{color:"#FFFFFF",fontFamily:"Inter_600SemiBold",fontSize:12},
 contextActions:{flexDirection:"row",justifyContent:"center",gap:22,paddingVertical:2},
 contextAction:{color:"#C9A8FF",fontFamily:"Inter_600SemiBold",fontSize:11},
});
