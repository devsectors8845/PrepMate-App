import { safeBack } from "../navigation/safeBack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect } from "expo-router";
import { updateProfile } from "firebase/auth";
import { useCallback, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { auth } from "../../firebaseConfig";
import { useAppTheme } from "../theme/AppTheme";

const PROFILE_KEY = "prepmate.profile.v1";
const EXPERIENCE = ["0-1 years", "2-5 years", "6-10 years", "10+ years"];
const INDUSTRIES = ["Technology", "Finance", "Healthcare", "Education", "Marketing", "Design", "Other"];
const ROLES = ["Software Engineer", "Product Manager", "Data Analyst", "UX Designer", "Marketing Manager", "Other"];

type CareerProfile = {
  name?: string;
  role?: string;
  industry?: string;
  experience?: string;
  photoUri?: string;
  [key: string]: unknown;
};

type DropdownName = "experience" | "industry" | "role";

export default function MyProfileScreen() {
  const { colors: c } = useAppTheme();
  const [profile, setProfile] = useState<CareerProfile>({});
  const [name, setName] = useState(auth.currentUser?.displayName ?? "");
  const [role, setRole] = useState("");
  const [industry, setIndustry] = useState("");
  const [experience, setExperience] = useState("");
  const [openDropdown, setOpenDropdown] = useState<DropdownName | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    void AsyncStorage.getItem(PROFILE_KEY).then((raw) => {
      if (!active || !raw) return;
      try {
        const saved = JSON.parse(raw) as CareerProfile;
        setProfile(saved);
        setName(saved.name || auth.currentUser?.displayName || "");
        setRole(saved.role || "");
        setIndustry(saved.industry || "");
        setExperience(saved.experience || "");
      } catch {
        if (active) setError("We couldn’t load your saved career details.");
      }
    }).catch(() => {
      if (active) setError("We couldn’t load your saved career details.");
    });
    return () => { active = false; };
  }, []));

  const pickPhoto = async () => {
    setError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (!result.canceled && result.assets[0]) {
        setProfile((current) => ({ ...current, photoUri: result.assets[0].uri }));
      }
    } catch {
      setError("The photo library couldn’t be opened. Please try again.");
    }
  };

  const save = async () => {
    if (saving) return;
    if (!name.trim()) { setError("Enter your name to continue."); return; }
    if (!role.trim()) { setError("Choose or enter your target role."); return; }
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      const updated: CareerProfile = { ...profile, name: name.trim(), role: role.trim(), industry, experience };
      await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
      if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name.trim() });
      setProfile(updated);
      setSuccess(true);
    } catch {
      setError("Your changes couldn’t be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const fields: { key: DropdownName; title: string; value: string; options: string[]; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
    { key: "experience", title: "Experience", value: experience, options: EXPERIENCE, icon: "briefcase-outline" },
    { key: "industry", title: "Industry", value: industry, options: INDUSTRIES, icon: "domain" },
    { key: "role", title: "Target Role", value: role, options: ROLES, icon: "account-tie-outline" },
  ];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]} edges={["top", "left", "right"]}>
      <StatusBar style={"light"} />
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Pressable onPress={() => safeBack("/profile")} style={styles.back} accessibilityRole="button" accessibilityLabel="Go back">
              <Ionicons name="arrow-back" size={21} color={c.text} />
            </Pressable>
            <View style={styles.heading}>
              <Text style={[styles.title, { color: c.text }]}>My Profile</Text>
              <Text style={[styles.subtitle, { color: c.muted }]}>Update your career details</Text>
            </View>
            <View style={styles.back} />
          </View>

          <View style={styles.avatarArea}>
            <View style={[styles.avatarRing, { borderColor: c.accent }]}>
              <Image source={profile.photoUri ? { uri: profile.photoUri } : require("../../assets/images/coach-hero.png")} style={styles.avatar} resizeMode="cover" />
            </View>
            <Pressable onPress={() => { void pickPhoto(); }} style={[styles.editPhoto, { backgroundColor: c.accent, borderColor: c.background }]} accessibilityRole="button" accessibilityLabel="Choose profile photo from gallery">
              <Ionicons name="pencil" size={14} color="#FFFFFF" />
            </Pressable>
            <Text style={[styles.photoHint, { color: c.muted }]}>Tap to update your photo</Text>
          </View>

          <View style={[styles.formCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[styles.label, { color: c.text }]}>Full name</Text>
            <View style={[styles.textField, { backgroundColor: c.elevated, borderColor: c.border }]}>
              <MaterialCommunityIcons name="account-outline" size={19} color={c.muted} />
              <TextInput value={name} onChangeText={(value) => { setName(value); setSuccess(false); }} placeholder="Your name" placeholderTextColor={c.muted} autoCapitalize="words" returnKeyType="next" accessibilityLabel="Full name" style={[styles.input, { color: c.text }]} />
            </View>

            {fields.map((field) => (
              <View key={field.key}>
                <Text style={[styles.label, { color: c.text }]}>{field.title}</Text>
                <Pressable onPress={() => setOpenDropdown(openDropdown === field.key ? null : field.key)} accessibilityRole="button" accessibilityLabel={`${field.title}: ${field.value || "Choose"}`} accessibilityState={{ expanded: openDropdown === field.key }} style={[styles.textField, { backgroundColor: c.elevated, borderColor: openDropdown === field.key ? c.accent : c.border }]}>
                  <MaterialCommunityIcons name={field.icon} size={19} color={c.muted} />
                  <Text style={[styles.fieldValue, { color: field.value ? c.text : c.muted }]} numberOfLines={1}>{field.value || `Select ${field.title.toLowerCase()}`}</Text>
                  <Ionicons name={openDropdown === field.key ? "chevron-up" : "chevron-down"} size={16} color={c.muted} />
                </Pressable>
                {openDropdown === field.key ? (
                  <View style={[styles.options, { backgroundColor: c.elevated, borderColor: c.border }]}>
                    {field.options.map((option) => (
                      <Pressable key={option} onPress={() => {
                        if (field.key === "experience") setExperience(option);
                        else if (field.key === "industry") setIndustry(option);
                        else setRole(option);
                        setOpenDropdown(null);
                        setSuccess(false);
                      }} style={[styles.option, { borderBottomColor: c.border }]} accessibilityRole="button">
                        <Text style={[styles.optionText, { color: c.text }]}>{option}</Text>
                        {(field.value === option) ? <Ionicons name="checkmark" color={c.accent} size={17} /> : null}
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                {field.key === "role" ? (
                  <TextInput value={role} onChangeText={(value) => { setRole(value); setSuccess(false); }} placeholder="Or enter a different role" placeholderTextColor={c.muted} autoCapitalize="words" returnKeyType="done" accessibilityLabel="Custom target role" style={[styles.customRole, { backgroundColor: c.elevated, color: c.text, borderColor: c.border }]} />
                ) : null}
              </View>
            ))}
          </View>

          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          {success ? <View style={styles.successRow}><Ionicons name="checkmark-circle" size={17} color={c.success} /><Text style={[styles.success, { color: c.success }]}>Your profile has been updated.</Text></View> : null}

          <Pressable onPress={() => { void save(); }} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.saveButton, { backgroundColor: c.accent, opacity: saving ? 0.65 : pressed ? 0.85 : 1 }]}>
            {saving ? <Text style={styles.saveText}>Saving…</Text> : <><Text style={styles.saveText}>Save Changes</Text><Ionicons name="arrow-forward" color="#FFFFFF" size={17} /></>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingBottom: 28 },
  header: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { width: 38, height: 42, alignItems: "center", justifyContent: "center" },
  heading: { alignItems: "center" },
  title: { fontSize: 22, fontWeight: "800", letterSpacing: -0.4 },
  subtitle: { fontSize: 12, marginTop: 4 },
  avatarArea: { alignItems: "center", paddingTop: 16, paddingBottom: 15 },
  avatarRing: { width: 112, height: 112, borderRadius: 56, padding: 4, borderWidth: 2, backgroundColor: "#302064" },
  avatar: { width: "100%", height: "100%", borderRadius: 50 },
  editPhoto: { position: "absolute", top: 91, marginLeft: 79, width: 32, height: 32, borderRadius: 16, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  photoHint: { fontSize: 10, marginTop: 8 },
  formCard: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 15 },
  label: { fontSize: 12, fontWeight: "700", marginTop: 7, marginBottom: 7 },
  textField: { minHeight: 49, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, borderWidth: 1, borderRadius: 13 },
  input: { flex: 1, paddingVertical: 10, fontSize: 13 },
  fieldValue: { flex: 1, fontSize: 13 },
  options: { borderWidth: 1, borderRadius: 12, overflow: "hidden", marginTop: 5 },
  option: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  optionText: { fontSize: 12, fontWeight: "500" },
  customRole: { minHeight: 42, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 12, marginTop: 7 },
  error: { color: "#FF858A", fontSize: 12, marginTop: 11, textAlign: "center" },
  successRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 11 },
  success: { fontSize: 12, fontWeight: "600" },
  saveButton: { minHeight: 52, borderRadius: 15, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, marginTop: 17 },
  saveText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
});
