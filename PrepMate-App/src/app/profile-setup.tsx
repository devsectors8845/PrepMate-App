import KeyboardScrollView from "../components/KeyboardScrollView";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import { updateProfile } from "firebase/auth";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth } from "../../firebaseConfig";
import { BrandLockup } from "../components/IntroFlow";
import { useAppTheme } from "../theme/AppTheme";

const PROFILE_KEY = "prepmate.profile.v1";
const getProfileKey = (uid: string) => `${PROFILE_KEY}.${uid}`;

const EXPERIENCE = ["Student", "0-2 years", "3-5 years", "6+ years"];
const SKILLS = ["Communication", "Leadership", "Problem solving", "Teamwork", "Project management", "Data analysis"];
const LANGUAGES = ["English", "Urdu", "Arabic", "Other"];
const INDUSTRIES = ["Technology", "Finance", "Healthcare", "Education", "Marketing", "Design", "Other"];

export default function ProfileSetup() {
  const { flow } = useLocalSearchParams<{ flow?: string }>();
  const { colors: c } = useAppTheme();
  const [name, setName] = useState(auth.currentUser?.displayName ?? "");
  const [role, setRole] = useState("");
  const [industry, setIndustry] = useState("");
  const [experience, setExperience] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [language, setLanguage] = useState("English");
  const [goal, setGoal] = useState("");
  const [history, setHistory] = useState("");
  const [notSure, setNotSure] = useState(false);
  const [industrySearch, setIndustrySearch] = useState("");
  const [showIndustries, setShowIndustries] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.resolve(auth.currentUser ? AsyncStorage.getItem(getProfileKey(auth.currentUser.uid)) : null).then((value) => {
      if (!active || !value) return;
      try {
        const saved = JSON.parse(value) as { name?: string; role?: string; industry?: string; experience?: string; skills?: string[]; language?: string; goal?: string; history?: string; notSure?: boolean };
        setName(saved.name || auth.currentUser?.displayName || "");
        setRole(saved.role || ""); setIndustry(saved.industry || ""); setExperience(saved.experience || "");
        setSkills(saved.skills || []); setLanguage(saved.language || "English"); setGoal(saved.goal || ""); setHistory(saved.history || ""); setNotSure(Boolean(saved.notSure));
      } catch { setError("We couldn’t load your saved career profile."); }
    }).catch(() => { if (active) setError("We couldn’t load your saved career profile."); });
    return () => { active = false; };
  }, []);

  const save = async (skip = false) => {
    if (saving) return;
    if (!notSure && !role.trim()) {
      setError("Add a target role or choose Not sure yet.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const profile = { name: name.trim(), role: notSure ? "" : role.trim(), industry: industry.trim(), experience, skills, language, goal: goal.trim(), history: history.trim(), notSure };
      if (auth.currentUser) {
        await AsyncStorage.setItem(getProfileKey(auth.currentUser.uid), JSON.stringify(profile));
      } else {
        throw new Error("Sign in is required to save your profile.");
      }
      if (auth.currentUser && name.trim()) {
        await updateProfile(auth.currentUser, { displayName: name.trim() });
      }
      router.replace((flow === "practice" ? "/resume" : "/home") as any);
    } catch {
      setError("Your profile couldn’t be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <KeyboardScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}><BrandLockup compact /><Text style={[styles.step, { color: c.accent }]}>STEP 1 OF 2</Text></View>
        <View style={[styles.progressTrack, { backgroundColor: c.border }]}><View style={[styles.progressFill, { backgroundColor: c.accent }]} /></View>
        <Text style={[styles.title, { color: c.text }]}>Tell Us About You</Text>
        <Text style={[styles.subtitle, { color: c.muted }]}>A little context helps us shape interview practice around the role you want.</Text>

        <Text style={[styles.label, { color: c.text }]}>Target role <Text style={{ color: c.accent }}>• Required</Text></Text>
        <TextInput editable={!notSure} value={role} onChangeText={setRole} placeholder="e.g. Product Designer" placeholderTextColor={c.muted} autoCapitalize="words" returnKeyType="done" accessibilityLabel="Target role" style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border, opacity: notSure ? 0.5 : 1 }]} />
        <Pressable onPress={() => { setNotSure(!notSure); setRole(""); }} accessibilityRole="checkbox" accessibilityState={{ checked: notSure }} style={styles.checkRow}><Text style={{ color: c.accent, fontSize: 16 }}>{notSure ? "☑" : "□"}</Text><Text style={[styles.checkText, { color: c.muted }]}>Not sure yet — help me explore</Text></Pressable>
        <Text style={[styles.label, { color: c.text }]}>Experience level <Text style={{ color: c.muted }}>· Optional</Text></Text>
        <View style={styles.options}>{EXPERIENCE.map((item) => { const active = experience === item; return <Pressable key={item} onPress={() => setExperience(active ? "" : item)} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.option, { backgroundColor: active ? c.accent : c.surface, borderColor: active ? c.accent : c.border }]}><Text style={{ color: active ? "#FFFFFF" : c.text, fontWeight: "600", fontSize: 12 }}>{item}</Text></Pressable>; })}</View>
        <Text style={[styles.helper, { color: c.muted }]}>Helps us choose the right difficulty and examples.</Text>
        <Text style={[styles.label, { color: c.text }]}>Industry <Text style={{ color: c.muted }}>· Optional</Text></Text>
        <Pressable onPress={() => setShowIndustries(!showIndustries)} style={[styles.input, styles.selector, { backgroundColor: c.surface, borderColor: c.border }]}><Text style={{ color: industry ? c.text : c.muted, fontSize: 13 }}>{industry || "Search or select an industry"}</Text><Text style={{ color: c.muted }}>⌄</Text></Pressable>
        {showIndustries && <View><TextInput value={industrySearch} onChangeText={setIndustrySearch} placeholder="Search industries" placeholderTextColor={c.muted} style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border, marginTop: 6 }]} />{INDUSTRIES.filter((item) => item.toLowerCase().includes(industrySearch.toLowerCase())).map((item) => <Pressable key={item} onPress={() => { setIndustry(item); setShowIndustries(false); }} style={styles.industryOption}><Text style={{ color: c.text, fontSize: 13 }}>{item}</Text></Pressable>)}</View>}
        <Text style={[styles.helper, { color: c.muted }]}>Makes your questions fit the work and hiring context.</Text>
        <Text style={[styles.label, { color: c.text }]}>Skills <Text style={{ color: c.muted }}>· Optional</Text></Text>
        <View style={styles.options}>{SKILLS.map((item) => { const active = skills.includes(item); return <Pressable key={item} onPress={() => setSkills(active ? skills.filter((skill) => skill !== item) : [...skills, item])} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.option, { backgroundColor: active ? c.accent : c.surface, borderColor: active ? c.accent : c.border }]}><Text style={{ color: active ? "#FFFFFF" : c.text, fontWeight: "600", fontSize: 11 }}>{item}</Text></Pressable>; })}</View>
        <Text style={[styles.helper, { color: c.muted }]}>Lets us include questions about the strengths you want to show.</Text>
        <Text style={[styles.label, { color: c.text }]}>Preferred language</Text>
        <View style={styles.options}>{LANGUAGES.map((item) => { const active = language === item; return <Pressable key={item} onPress={() => setLanguage(item)} accessibilityRole="button" accessibilityState={{ selected: active }} style={[styles.option, { backgroundColor: active ? c.accent : c.surface, borderColor: active ? c.accent : c.border }]}><Text style={{ color: active ? "#FFFFFF" : c.text, fontWeight: "600", fontSize: 12 }}>{item}</Text></Pressable>; })}</View>
        <Text style={[styles.label, { color: c.text }]}>Work history <Text style={{ color: c.muted }}>· Optional</Text></Text><TextInput value={history} onChangeText={setHistory} placeholder="A role or achievement you’d like to discuss" placeholderTextColor={c.muted} multiline accessibilityLabel="Work history" style={[styles.input, styles.multiline, { color: c.text, backgroundColor: c.surface, borderColor: c.border }]} />
        <Text style={[styles.helper, { color: c.muted }]}>Adds relevant examples to your interview questions.</Text>
        <Text style={[styles.label, { color: c.text }]}>Career goal <Text style={{ color: c.muted }}>· Optional</Text></Text><TextInput value={goal} onChangeText={setGoal} placeholder="What would you like to achieve next?" placeholderTextColor={c.muted} multiline accessibilityLabel="Career goal" style={[styles.input, styles.multiline, { color: c.text, backgroundColor: c.surface, borderColor: c.border }]} />
        <Text style={[styles.helper, { color: c.muted }]}>Helps us focus practice on your next step.</Text>
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        <Pressable disabled={saving} onPress={() => { void save(); }} accessibilityRole="button" style={[styles.primary, { backgroundColor: c.accent, opacity: saving ? 0.65 : 1 }]}><Text style={styles.primaryText}>{saving ? "Saving…" : "Continue"}</Text><Text style={styles.primaryText}>→</Text></Pressable>
        <Pressable disabled={saving} onPress={() => { void save(true); }} accessibilityRole="button" style={styles.skip}><Text style={[styles.skipText, { color: c.muted }]}>Skip optional fields</Text></Pressable>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 16 },
  header: { height: 50, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }, progressTrack: { height: 3, borderRadius: 3, marginTop: 8 }, progressFill: { width: "50%", height: 3, borderRadius: 3 },
  step: { fontSize: 9, letterSpacing: 1.2, fontWeight: "800" },
  title: { fontSize: 28, lineHeight: 35, letterSpacing: -0.6, fontWeight: "700", marginTop: 20 },
  subtitle: { fontSize: 13, lineHeight: 20, marginTop: 7, marginBottom: 14 },
  label: { fontSize: 12, fontWeight: "700", marginTop: 12, marginBottom: 7 },
  input: { minHeight: 49, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, fontSize: 14 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 7 }, checkRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 9 }, checkText: { fontSize: 11, fontWeight: "600" }, selector: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, industryOption: { padding: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#292B49" }, multiline: { minHeight: 76, paddingTop: 12, textAlignVertical: "top" }, helper: { fontSize: 10, lineHeight: 14, marginTop: 4 },
  option: { minHeight: 38, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, alignItems: "center", justifyContent: "center" },
  error: { color: "#FF858A", fontSize: 12, marginTop: 10 },
  primary: { minHeight: 52, borderRadius: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 17 },
  primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  skip: { minHeight: 40, justifyContent: "center", alignItems: "center" },
  skipText: { fontSize: 12, fontWeight: "600" },
});
