import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Stack, router } from "expo-router";
import { push, ref, update } from "firebase/database";
import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { auth, rtdb } from "../../firebaseConfig";

type JobFile = { name: string; uri: string; size?: number; mimeType?: string };
const MAX_FILE_BYTES = 7 * 1024 * 1024;

async function readJobFile(file: JobFile) {
  if (Platform.OS === "web") {
    const response = await fetch(file.uri);
    if (!response.ok) throw new Error("The selected job file could not be read.");
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? "").split(",").slice(1).join(","));
      reader.onerror = () => reject(new Error("The selected job file could not be read."));
      reader.readAsDataURL(blob);
    });
  }
  const localFile = new File(file.uri);
  if (!localFile.exists) throw new Error("The selected job file is no longer available.");
  return localFile.base64();
}

function labeledValue(text: string, label: string) {
  return text.match(new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, "im"))?.[1]?.trim() ?? "";
}

function labeledList(text: string, label: string) {
  const value = labeledValue(text, label);
  return value ? value.split(/[,;|]/).map((part) => part.trim()).filter(Boolean) : [];
}

export default function JobDescriptionScreen() {
  const [description, setDescription] = useState("");
  const [jobFile, setJobFile] = useState<JobFile | null>(null);
  const [saving, setSaving] = useState(false);

  const chooseJobFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!result.canceled) setJobFile(result.assets[0]);
    } catch {
      Alert.alert("Could not open files", "Please try selecting the job description again.");
    }
  };

  const continueWithDescription = async () => {
    const user = auth.currentUser;
    if (!description.trim() && !jobFile) {
      Alert.alert("Add a job description", "Paste the job description or upload a file to continue.");
      return;
    }
    if (!user) {
      Alert.alert("Sign in required", "Please sign in before continuing.");
      return;
    }
    if (saving) return;

    setSaving(true);
    try {
      let fileData: { fileName: string; fileSize: number; contentType: string; fileBase64: string } | null = null;
      if (jobFile) {
        const fileSize = jobFile.size ?? (Platform.OS === "web" ? undefined : new File(jobFile.uri).size);
        if (!fileSize) throw new Error("The selected job file is empty or its size could not be read.");
        if (fileSize > MAX_FILE_BYTES) throw new Error("This no-billing upload supports files up to 7 MB.");
        fileData = {
          fileName: jobFile.name,
          fileSize,
          contentType: jobFile.mimeType || "application/octet-stream",
          fileBase64: await readJobFile(jobFile),
        };
      }
      const jobRef = push(ref(rtdb, `users/${user.uid}/jobDescriptions`));
      if (!jobRef.key) throw new Error("Could not create a job description record.");
      await update(ref(rtdb, `users/${user.uid}`), {
        [`jobDescriptions/${jobRef.key}`]: {
          description: description.trim(),
          title: labeledValue(description, "(?:Job Title|Role|Position)"),
          company: labeledValue(description, "Company"),
          location: labeledValue(description, "Location"),
          requiredSkills: [
            ...labeledList(description, "Required Skills"),
            ...labeledList(description, "Skills"),
          ],
          responsibilities: labeledList(description, "Responsibilities"),
          ...(fileData ?? {}),
          ownerUid: user.uid,
          createdAt: Date.now(),
        },
        latestJobDescriptionId: jobRef.key,
      });
      router.push({ pathname: "/job-match-analysis", params: { jobId: jobRef.key } });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Unknown database error";
      Alert.alert("Could not continue", `We couldn't save the job description. ${detail}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled" bounces={false}>
          <View style={styles.header}>
            <Pressable onPress={() => safeBack("/resume-analysis")} accessibilityRole="button" accessibilityLabel="Go back" style={styles.headerSide}>
              <MaterialCommunityIcons name="chevron-left" size={28} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.title}>Add Job Description</Text>
            <Pressable onPress={() => { setDescription(""); setJobFile(null); }} accessibilityRole="button" accessibilityLabel="Clear job description" style={[styles.headerSide, styles.headerRight]}>
              <MaterialCommunityIcons name="history" size={22} color="#D8D6EE" />
            </Pressable>
          </View>

          <Text style={styles.instruction}>Paste the job description or{`\n`}enter job details.</Text>

          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Paste job description here..."
            placeholderTextColor="#B8B6D0"
            multiline
            textAlignVertical="top"
            accessibilityLabel="Job description"
            style={styles.input}
          />

          <Pressable onPress={() => router.push("/resume" as never)} accessibilityRole="button" style={styles.contextAction}><Text style={styles.contextActionText}>Change CV</Text></Pressable>

          <Pressable onPress={() => void chooseJobFile()} accessibilityRole="button" style={({ pressed }) => [styles.fileButton, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="file-upload-outline" size={20} color="#FFFFFF" />
            <Text numberOfLines={1} style={styles.fileButtonText}>{jobFile?.name || "Or upload file"}</Text>
            {jobFile ? <Pressable accessibilityRole="button" accessibilityLabel="Remove job description file" onPress={() => setJobFile(null)} hitSlop={8}><MaterialCommunityIcons name="close" size={20} color="#D9D8E8" /></Pressable> : null}
          </Pressable>

          <Pressable onPress={() => void continueWithDescription()} disabled={saving} accessibilityRole="button" style={({ pressed }) => [styles.continueButton, pressed && styles.pressed, saving && styles.disabled]}>
            <Text style={styles.continueText}>{saving ? "Saving..." : "Continue"}</Text>
            {!saving ? <MaterialCommunityIcons name="arrow-right" size={23} color="#FFFFFF" /> : null}
          </Pressable>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#050514" },
  screen: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 25, paddingBottom: 20 },
  header: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerSide: { width: 34, height: 40, justifyContent: "center" },
  headerRight: { alignItems: "flex-end" },
  title: { flex: 1, color: "#FFFFFF", fontSize: 21, lineHeight: 27, fontWeight: "700", letterSpacing: -0.4 },
  instruction: { color: "#D4D2E5", fontSize: 15, lineHeight: 23, marginTop: 17, marginBottom: 21 },
  input: { minHeight: 220, flexGrow: 1, maxHeight: 390, borderRadius: 16, backgroundColor: "#17183D", color: "#FFFFFF", paddingHorizontal: 17, paddingTop: 16, paddingBottom: 16, fontSize: 15, lineHeight: 22 },
  fileButton: { height: 62, marginTop: 12, paddingHorizontal: 14, borderRadius: 15, backgroundColor: "#17183D", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  fileButtonText: { maxWidth: "88%", color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  continueButton: { minHeight: 60, marginTop: 20, borderRadius: 16, backgroundColor: "#5922F5", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, shadowColor: "#5A25FF", shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 6 },
  continueText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  contextAction: { alignItems: "center", paddingVertical: 9 },
  contextActionText: { color: "#C9A8FF", fontSize: 12, fontWeight: "700" },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.65 },
});
