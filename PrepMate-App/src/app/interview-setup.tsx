import KeyboardScrollView from "../components/KeyboardScrollView";
import { safeBack } from "../navigation/safeBack";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const optionSets = {
  type: ["Technical Interview", "Behavioral Interview", "General Practice"],
  duration: ["15 min", "30 min", "45 min"],
  difficulty: ["Beginner", "Intermediate", "Advanced"],
} as const;

type OptionKey = keyof typeof optionSets;

const labels: Record<OptionKey, string> = {
  type: "Interview Type",
  duration: "Duration",
  difficulty: "Difficulty",
};

export default function InterviewSetupScreen() {
  const { role: initialRole, jobId, resumeId, forceNew } = useLocalSearchParams<{ role?: string; jobId?: string; resumeId?: string; forceNew?: string }>();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [role, setRole] = useState(initialRole ?? "");
  const [type, setType] = useState<string>(optionSets.type[0]);
  const [duration, setDuration] = useState<string>(optionSets.duration[0]);
  const [difficulty, setDifficulty] = useState<string>(
    optionSets.difficulty[1],
  );
  const [open, setOpen] = useState<OptionKey | null>(null);

  const valueFor: Record<OptionKey, string> = { type, duration, difficulty };
  const setValue: Record<OptionKey, (value: string) => void> = {
    type: setType,
    duration: setDuration,
    difficulty: setDifficulty,
  };

  const renderSelect = (key: OptionKey) => (
    <View key={key}>
      <Pressable
        onPress={() => setOpen(open === key ? null : key)}
        accessibilityRole="button"
        accessibilityLabel={`Select ${labels[key]}`}
        style={styles.card}
      >
        <View style={styles.cardCopy}>
          <Text style={styles.label}>{labels[key]}</Text>
          <Text style={styles.value}>{valueFor[key]}</Text>
        </View>
        <MaterialCommunityIcons
          name={open === key ? "chevron-up" : "chevron-down"}
          size={26}
          color="#FFFFFF"
        />
      </Pressable>
      {open === key ? (
        <View style={styles.options}>
          {optionSets[key].map((option) => (
            <Pressable
              key={option}
              onPress={() => {
                setValue[key](option);
                setOpen(null);
              }}
              style={styles.option}
            >
              <Text style={styles.optionText}>{option}</Text>
              {valueFor[key] === option ? (
                <MaterialCommunityIcons
                  name="check"
                  size={20}
                  color="#BDA0FF"
                />
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );

  const start = () => {
    if (!role.trim()) {
      Alert.alert("Add a job role", "Enter the role you want to practice for.");
      return;
    }
    router.push({
      pathname: "/interview-preparation",
      params: {
        role: role.trim(),
        type: type.replace(" Interview", ""),
        duration,
        difficulty,
        mode: "Voice",
        language: "English",
        questionCount: duration.startsWith("15") ? "3" : duration.startsWith("30") ? "5" : "8",
        jobId: jobId || "",
        resumeId: resumeId || "",
        forceNew: forceNew || "false",
      },
    });
  };

  if (!fontsLoaded && !fontError) return <View style={styles.root} />;

  return (
    <SafeAreaView style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <KeyboardScrollView
          contentContainerStyle={styles.screen}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Pressable
              onPress={() => safeBack("/home")}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.back}
              hitSlop={10}
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={28}
                color="#FFFFFF"
              />
            </Pressable>
            <Text style={styles.title}>Interview Setup</Text>
            <View style={styles.back} />
          </View>

          <View style={styles.card}>
            <View style={styles.cardCopy}>
              <Text style={styles.label}>Paste Job Role</Text>
              <TextInput
                value={role}
                onChangeText={setRole}
                placeholder="Senior React Native Developer"
                placeholderTextColor="#8D8BAE"
                style={styles.input}
                accessibilityLabel="Job role"
              />
            </View>
          </View>

          {renderSelect("type")}
          {renderSelect("duration")}
          {renderSelect("difficulty")}

          <View style={styles.contextActions}>
            <Pressable onPress={() => router.push("/resume" as never)} accessibilityRole="button"><Text style={styles.contextAction}>Change CV</Text></Pressable>
            <Pressable onPress={() => router.push("/job-description" as never)} accessibilityRole="button"><Text style={styles.contextAction}>{jobId ? "Change job" : "Add job description"}</Text></Pressable>
          </View>

          <Pressable
            onPress={start}
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Start Preparation →</Text>
          </Pressable>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#07061C" },
  screen: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 18,
  },
  header: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  back: { width: 36, justifyContent: "center" },
  title: {
    flex: 1,
    textAlign: "center",
    fontFamily: "Inter_700Bold",
    fontSize: 21,
    color: "#FFFFFF",
  },
  card: {
    minHeight: 96,
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderRadius: 18,
    backgroundColor: "#17183D",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardCopy: { flex: 1, gap: 8 },
  label: { fontFamily: "Inter_400Regular", fontSize: 15, color: "#C3C2DA" },
  value: { fontFamily: "Inter_600SemiBold", fontSize: 16, color: "#FFFFFF" },
  input: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
    padding: 0,
    minHeight: 24,
  },
  options: {
    marginTop: 6,
    padding: 6,
    borderRadius: 16,
    backgroundColor: "#24224C",
  },
  option: {
    minHeight: 46,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionText: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: "#EAE8F5",
  },
  primary: {
    minHeight: 64,
    marginTop: "auto",
    borderRadius: 22,
    backgroundColor: "#5B22F4",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    color: "#FFFFFF",
  },
  pressed: { opacity: 0.82 },
  contextActions: { flexDirection: "row", justifyContent: "center", gap: 24 },
  contextAction: { color: "#C9A8FF", fontFamily: "Inter_600SemiBold", fontSize: 12 },
});
