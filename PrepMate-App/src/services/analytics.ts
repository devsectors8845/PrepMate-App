import AsyncStorage from "@react-native-async-storage/async-storage";
import { get, ref, set } from "firebase/database";
import { rtdb } from "../../firebaseConfig";
import { deleteInterviewHistory, getInterviewHistory } from "./ai";

export type PracticeSession = {
  id: string;
  completedAt: string;
  role: string;
  mode: string;
  elapsedSeconds: number;
  answeredCount: number;
  skippedCount: number;
  score: number | null;
  rubricVersion: string | null;
  reportStatus: string;
};

const storageKey = (uid: string) => `prepmate.analytics.v1.${encodeURIComponent(uid)}`;

export async function loadPracticeSessions(uid: string): Promise<PracticeSession[]> {
  const raw = await AsyncStorage.getItem(storageKey(uid));
  let local: PracticeSession[] = [];
  if (raw) {
    try { const parsed: unknown = JSON.parse(raw); if (Array.isArray(parsed)) local = parsed.filter((item): item is PracticeSession => Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.completedAt === "string")); } catch { local = []; }
  }
  try {
    const [snapshot, reportHistory] = await Promise.all([
      get(ref(rtdb, `users/${uid}/interviewHistory`)).catch(() => null),
      getInterviewHistory().catch(() => null),
    ]);
    const remote = snapshot?.exists() ? Object.values(snapshot.val() as Record<string, PracticeSession>) : [];
    const merged = new Map<string, PracticeSession>();
    for (const item of [...local, ...remote]) if (item?.id && item.completedAt) merged.set(item.id, item);
    for (const item of reportHistory?.interviews ?? []) {
      const previous = merged.get(item.sessionId);
      const result = item.result;
      merged.set(item.sessionId, {
        id: item.sessionId,
        completedAt: new Date(item.createdAt || Date.now()).toISOString(),
        role: item.settings?.role || previous?.role || "Interview practice",
        mode: item.settings?.mode || previous?.mode || "Text",
        elapsedSeconds: previous?.elapsedSeconds ?? 0,
        answeredCount: result?.answers?.length ?? previous?.answeredCount ?? 0,
        skippedCount: previous?.skippedCount ?? 0,
        score: typeof result?.overallScore === "number" ? result.overallScore : previous?.score ?? null,
        rubricVersion: result?.rubricVersion ?? previous?.rubricVersion ?? null,
        reportStatus: item.status === "completed" ? "ready" : item.status || previous?.reportStatus || "queued",
      });
    }
    return [...merged.values()].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 200);
  } catch { return local; }
}

export async function savePracticeSession(uid: string, session: PracticeSession): Promise<void> {
  const sessions = await loadPracticeSessions(uid);
  const existing = sessions.findIndex((item) => item.id === session.id);
  if (existing >= 0) sessions[existing] = { ...sessions[existing], ...session };
  else sessions.unshift(session);
  await AsyncStorage.setItem(storageKey(uid), JSON.stringify(sessions.slice(0, 200)));
  await set(ref(rtdb, `users/${uid}/interviewHistory/${session.id}`), session);
}

export async function clearPracticeSessions(uid: string): Promise<void> {
  await deleteInterviewHistory();
  await AsyncStorage.removeItem(storageKey(uid));
}
