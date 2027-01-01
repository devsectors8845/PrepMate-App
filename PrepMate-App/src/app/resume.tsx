import { safeBack } from "../navigation/safeBack";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Stack, router } from "expo-router";
import { get, push, ref, update } from "firebase/database";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { auth, rtdb } from "../../firebaseConfig";
import { analyzeResume } from "../services/ai";

const acceptedTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

type ResumeFile = {
  name: string;
  size?: number;
  mimeType?: string;
  uri: string;
};
type SavedResume = { id: string; fileName?: string; fileSize?: number; analysisStatus?: string };

const MAX_CV_BYTES = 7 * 1024 * 1024;

async function readCvBase64(file: ResumeFile) {
  if (Platform.OS === "web") {
    const response = await fetch(file.uri);
    if (!response.ok) throw new Error("The selected CV could not be read.");
    const blob = await response.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result ?? "");
        const base64 = result.slice(result.indexOf(",") + 1);
        resolve(base64);
      };
      reader.onerror = () => reject(new Error("The selected CV could not be read."));
      reader.readAsDataURL(blob);
    });
  }

  const localFile = new File(file.uri);
  if (!localFile.exists) throw new Error("The selected CV is no longer available. Please select it again.");
  return localFile.base64();
}

function formatFileSize(bytes?: number) {
  if (!bytes) return "CV selected";
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ResumeScreen() {
  const [file, setFile] = useState<ResumeFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [savedResume, setSavedResume] = useState<SavedResume | null>(null);
  const [loadingSavedResume, setLoadingSavedResume] = useState(Boolean(auth.currentUser));

  useEffect(() => {
    let active = true;
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    void get(ref(rtdb, `users/${uid}/latestResumeId`)).then(async (snapshot) => {
      if (!snapshot.exists()) return;
      const id = String(snapshot.val());
      const metadata = await get(ref(rtdb, `users/${uid}/resumes/${id}/metadata`));
      if (active && metadata.exists()) {
        const value = metadata.val() as Omit<SavedResume, "id">;
        setSavedResume({ id, ...value });
      }
    }).catch(() => undefined).finally(() => { if (active) setLoadingSavedResume(false); });
    return () => { active = false; };
  }, []);

  const chooseFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: acceptedTypes,
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (!result.canceled) setFile(result.assets[0]);
    } catch {
      Alert.alert(
        "Could not open files",
        "Please try selecting your CV again.",
      );
    }
  };

  const uploadResume = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert(
        "Sign in required",
        "Please sign in before uploading your CV.",
      );
      return;
    }
    if (!file) {
      if (savedResume) {
        router.push({ pathname: "/resume-analysis", params: { resumeId: savedResume.id } });
        return;
      }
      await chooseFile();
      return;
    }
    if (busy) return;

    setBusy(true);
    try {
      const contentType = file.mimeType || "application/octet-stream";
      const fileSize = file.size ?? (Platform.OS === "web" ? undefined : new File(file.uri).size);
      if (!fileSize) throw new Error("The selected CV is empty or its size could not be read.");
      if (fileSize > MAX_CV_BYTES) {
        throw new Error("This no-billing upload supports CVs up to 7 MB. Please choose a smaller file.");
      }

      setUploadProgress(10);
      const fileBase64 = await readCvBase64(file);
      setUploadProgress(65);
      const resumeRef = push(ref(rtdb, `users/${user.uid}/resumes`));
      if (!resumeRef.key) throw new Error("Could not create a resume record. Please try again.");
      await update(ref(rtdb, `users/${user.uid}`), {
        [`resumes/${resumeRef.key}`]: {
          fileBase64,
          metadata: {
            fileName: file.name,
            fileSize,
            contentType,
            ownerUid: user.uid,
            analysisVersion: 1,
            analysisStatus: "partial",
            extracted: {},
            suggestions: [],
            createdAt: Date.now(),
          },
        },
        latestResumeId: resumeRef.key,
      });
      setUploadProgress(80);
      let analysisReady = false;
      try {
        await analyzeResume({ resumeId: resumeRef.key });
        analysisReady = true;
      } catch {
        // The analysis screen retries and shows a user-facing error if the backend is unavailable.
      }
      setUploadProgress(100);
      setSavedResume({ id: resumeRef.key, fileName: file.name, fileSize, analysisStatus: analysisReady ? "ready" : "partial" });
      setFile(null);
      router.push({ pathname: "/resume-analysis", params: { resumeId: resumeRef.key } });
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Unknown upload error";
      Alert.alert(
        "Upload failed",
        `We couldn't save your CV. ${detail} If the database is in locked mode, publish the owner-only Realtime Database rules first.`,
      );
    } finally {
      setBusy(false);
      setUploadProgress(0);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.screen}>
        <View style={styles.topLine}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => safeBack("/home")}
            style={styles.backButton}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={28}
              color="#FFFFFF"
            />
          </Pressable>
          <Text style={styles.topLabel}>RESUME MANAGEMENT</Text>
          <View style={styles.backButton} />
        </View>

        <Text style={styles.title}>My Resume</Text>
        <Text style={styles.subtitle}>Your saved CV is shared with Home and interview practice.</Text>

        {savedResume && !file ? (
          <View style={styles.fileCard}>
            <View style={styles.fileIcon}><MaterialCommunityIcons name="file-document-outline" size={27} color="#FFFFFF" /></View>
            <View style={styles.fileCopy}>
              <Text numberOfLines={1} style={styles.fileName}>{savedResume.fileName || "Saved CV"}</Text>
              <Text style={styles.fileSize}>{savedResume.analysisStatus === "ready" ? "Analysis saved" : "CV saved · analysis can be retried"}</Text>
            </View>
          </View>
        ) : null}

        <Pressable
          onPress={() => void chooseFile()}
          accessibilityRole="button"
            accessibilityLabel="Tap to upload a PDF or DOCX resume"
          style={({ pressed }) => [styles.dropZone, pressed && styles.pressed]}
        >
          <MaterialCommunityIcons
            name="cloud-upload-outline"
            size={46}
            color="#F5F2FF"
          />
          <Text style={styles.dropTitle}>Tap to upload</Text>
          <Text style={styles.dropHint}>(PDF, DOCX)</Text>
        </Pressable>

        {file ? (
          <View style={styles.fileCard}>
            <View style={styles.fileIcon}>
              <MaterialCommunityIcons
                name="file-pdf-box"
                size={28}
                color="#FFFFFF"
              />
            </View>
            <View style={styles.fileCopy}>
              <Text numberOfLines={1} style={styles.fileName}>
                {file.name}
              </Text>
              <Text style={styles.fileSize}>{formatFileSize(file.size)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Remove selected CV"
              onPress={() => setFile(null)}
              hitSlop={10}
              style={styles.removeButton}
            >
              <MaterialCommunityIcons name="close" size={23} color="#D9D8E8" />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.bottom}>
          <Pressable
            onPress={() => void uploadResume()}
            disabled={busy}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.uploadButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <Text style={styles.uploadText}>
              {busy ? uploadProgress >= 80 ? "Analyzing CV..." : `Uploading${uploadProgress ? ` ${uploadProgress}%` : "..."}` : file ? "Replace CV" : savedResume ? "Continue with saved CV" : loadingSavedResume ? "Loading saved CV..." : "Choose CV"}
            </Text>
            {!busy && !savedResume ? (
              <MaterialCommunityIcons
                name="arrow-right"
                size={19}
                color="#FFFFFF"
              />
            ) : null}
          </Pressable>
          {savedResume && !file ? <Pressable onPress={() => router.push({ pathname: "/resume-analysis", params: { resumeId: savedResume.id } })} style={styles.savedAction} accessibilityRole="button"><Text style={styles.savedActionText}>View saved analysis</Text></Pressable> : null}
          {savedResume && !file ? <Pressable onPress={() => router.push("/job-description" as never)} style={styles.savedAction} accessibilityRole="button"><Text style={styles.savedActionText}>Change job description</Text></Pressable> : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#07061C" },
  screen: { flex: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 18 },
  topLine: {
    height: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  backButton: { width: 34, alignItems: "flex-start", justifyContent: "center" },
  topLabel: {
    color: "#9291B3",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.3,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 25,
    lineHeight: 31,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  subtitle: { color: "#C3C2DA", fontSize: 14, marginTop: 4 },
  dropZone: {
    height: 148,
    marginTop: 21,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#5541D9",
    borderRadius: 15,
    backgroundColor: "#10143A",
    alignItems: "center",
    justifyContent: "center",
  },
  dropTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 6,
  },
  dropHint: { color: "#CFCEE3", fontSize: 11, marginTop: 2 },
  fileCard: {
    minHeight: 60,
    marginTop: 15,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 13,
    backgroundColor: "#11102E",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  fileIcon: {
    height: 38,
    width: 38,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#8025E9",
  },
  fileCopy: { flex: 1 },
  fileName: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  fileSize: { color: "#B6B5CD", fontSize: 10, marginTop: 2 },
  removeButton: { padding: 4 },
  bottom: { marginTop: "auto" },
  uploadButton: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: "#551EF0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  uploadText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  savedAction: { alignItems: "center", paddingVertical: 10 },
  savedActionText: { color: "#C9A8FF", fontSize: 12, fontWeight: "700" },
  pressed: { opacity: 0.82 },
  disabled: { opacity: 0.65 },
});
