import { ReactNode, useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import KeyboardScrollView from "./KeyboardScrollView";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

type Props = {
  timer: string;
  status: string;
  progress: string;
  question: string;
  captions: boolean;
  avatar: ReactNode;
  waveform: ReactNode;
  hint: string;
  transcript: string;
  recording: boolean;
  muted: boolean;
  paused: boolean;
  micDisabled: boolean;
  busy: boolean;
  onChangeTranscript: (text: string) => void;
  onRetry?: () => void;
  onEnd: () => void;
  onMic: () => void;
  onSubmit: () => void;
  onSkip: () => void;
  onReplay: () => void;
  onPause: () => void;
  onMute: () => void;
  onCaptions: () => void;
  onTextMode: () => void;
  onReport: () => void;
  onChangeCv: () => void;
  onChangeJob: () => void;
};

export default function InterviewLayout(p: Props) {
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <KeyboardScrollView contentContainerStyle={s.content}>
      <View style={s.header}>
        <View style={s.heading}>
          <Text style={s.title}>Interview session</Text>
          <Text style={s.muted}>{p.timer} · {p.status}</Text>
        </View>
        <Pressable style={s.end} onPress={p.onEnd} accessibilityRole="button">
          <Text style={s.buttonText}>End</Text>
        </Pressable>
      </View>

      {!typing && <View style={s.avatar}>{p.avatar}</View>}
      {!typing && <View style={s.contextActions}>
        <Pressable onPress={p.onChangeCv} accessibilityRole="button"><Text style={s.contextText}>Change CV</Text></Pressable>
        <Pressable onPress={p.onChangeJob} accessibilityRole="button"><Text style={s.contextText}>Change job</Text></Pressable>
      </View>}
      <Text style={s.progress}>{p.progress}</Text>
      {p.captions && (
        <View style={s.card}>
          <Text style={s.question}>{p.question}</Text>
        </View>
      )}
      <TextInput
        value={p.transcript}
        onChangeText={p.onChangeTranscript}
        multiline
        placeholder="Your answer appears here, or type it"
        placeholderTextColor="#A3A1BC"
        style={s.input}
        accessibilityLabel="Interview answer transcript"
      />
      {p.onRetry && (
        <Pressable onPress={p.onRetry} style={s.retry} accessibilityRole="button">
          <MaterialCommunityIcons name="refresh" size={17} color="#D4C2FF" />
          <Text style={s.link}>Connection issue. Tap to retry</Text>
        </Pressable>
      )}

      <View style={s.dock}>
        {!typing && (
          <>
            <View style={s.wave}>{p.waveform}</View>
            <Text style={[s.muted, s.center]}>{p.hint}</Text>
            <View style={s.row}>
              <Small icon="volume-high" label="Replay" onPress={p.onReplay} />
              <Pressable
                style={[s.mic, p.micDisabled && s.dim]}
                disabled={p.micDisabled}
                onPress={p.onMic}
                accessibilityRole="button"
                accessibilityLabel={p.recording ? "Stop recording" : "Start recording"}
              >
                <MaterialCommunityIcons name={p.recording ? "stop" : "microphone"} size={30} color="#FFF" />
              </Pressable>
              <Small icon={p.paused ? "play" : "pause"} label={p.paused ? "Resume" : "Pause"} onPress={p.onPause} />
            </View>
            <View style={s.muteRow}>
              <Small icon={p.muted ? "microphone" : "microphone-off"} label={p.muted ? "Unmute" : "Mute mic"} onPress={p.onMute} />
            </View>
          </>
        )}

        <Pressable
          style={[s.submit, p.busy && s.dim]}
          disabled={p.busy}
          onPress={p.onSubmit}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="send" size={17} color="#FFF" />
          <Text style={s.buttonText}>Submit answer</Text>
        </Pressable>

        {!typing && (
          <View style={s.utilityRow}>
            <Small icon="skip-next" label="Skip" onPress={p.onSkip} disabled={p.busy} />
            <Small icon="closed-caption-outline" label={p.captions ? "Captions on" : "Captions off"} onPress={p.onCaptions} />
            <Small icon="keyboard-outline" label="Text mode" onPress={p.onTextMode} />
            <Small icon="flag-outline" label="Report" onPress={p.onReport} />
          </View>
        )}
      </View>
    </KeyboardScrollView>
  );
}

function Small({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable style={[s.small, disabled && s.dim]} disabled={disabled} onPress={onPress} accessibilityRole="button">
      <MaterialCommunityIcons name={icon} size={20} color="#C7AEFF" />
      <Text style={s.smallText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14, gap: 12, alignItems: "center" },
  header: { width: "100%", flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, marginBottom: 2 },
  heading: { gap: 4 },
  title: { color: "#FFF", fontSize: 19, fontFamily: "Inter_700Bold" },
  muted: { color: "#BDBBD2", fontSize: 12, fontFamily: "Inter_400Regular" },
  center: { textAlign: "center" },
  end: { backgroundColor: "#C61E54", borderRadius: 18, paddingHorizontal: 17, paddingVertical: 9 },
  buttonText: { color: "#FFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  avatar: { width: 140, height: 140, borderRadius: 70, overflow: "hidden", backgroundColor: "#11143D", borderWidth: 2, borderColor: "#5434DA", alignItems: "center", justifyContent: "center" },
  progress: { color: "#D8D4EA", fontFamily: "Inter_600SemiBold", fontSize: 12, marginTop: 1 },
  card: { alignSelf: "stretch", backgroundColor: "#171633", borderColor: "#30294F", borderWidth: 1, borderRadius: 18, padding: 16 },
  question: { color: "#FFF", fontSize: 16, lineHeight: 23, fontFamily: "Inter_600SemiBold" },
  input: { alignSelf: "stretch", minHeight: 86, maxHeight: 150, backgroundColor: "#141331", borderColor: "#332A59", borderWidth: 1, color: "#FFF", borderRadius: 14, padding: 14, fontSize: 14, lineHeight: 20, textAlignVertical: "top", fontFamily: "Inter_400Regular" },
  retry: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 2 },
  link: { color: "#D4C2FF", fontFamily: "Inter_600SemiBold", fontSize: 12 },
  contextActions: { flexDirection: "row", justifyContent: "center", gap: 22 },
  contextText: { color: "#C9A8FF", fontFamily: "Inter_600SemiBold", fontSize: 11 },
  dock: { width: "100%", marginTop: "auto", paddingTop: 2, gap: 10 },
  wave: { height: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, overflow: "hidden" },
  row: { flexDirection: "row", justifyContent: "space-around", alignItems: "center" },
  muteRow: { alignItems: "center", marginTop: -8 },
  mic: { width: 62, height: 62, borderRadius: 31, backgroundColor: "#6025F5", alignItems: "center", justifyContent: "center", shadowColor: "#6B36FF", shadowOpacity: 0.35, shadowRadius: 8, elevation: 4 },
  submit: { minHeight: 48, backgroundColor: "#5B22F4", borderRadius: 14, paddingVertical: 13, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  dim: { opacity: 0.45 },
  small: { alignItems: "center", justifyContent: "center", minWidth: 62, paddingVertical: 5, gap: 3 },
  smallText: { color: "#D7D0EC", fontSize: 10, fontFamily: "Inter_400Regular" },
  utilityRow: { flexDirection: "row", justifyContent: "space-around", alignItems: "center", borderWidth: 1, borderColor: "#332A59", borderRadius: 14, backgroundColor: "#11102A", paddingVertical: 4 },
});
