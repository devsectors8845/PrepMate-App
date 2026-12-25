import AsyncStorage from "@react-native-async-storage/async-storage";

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
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is PracticeSession => Boolean(item && typeof item === "object" && typeof item.id === "string" && typeof item.completedAt === "string"));
}

export async function savePracticeSession(uid: string, session: PracticeSession): Promise<void> {
  const sessions = await loadPracticeSessions(uid);
  if (sessions.some((item) => item.id === session.id)) return;
  await AsyncStorage.setItem(storageKey(uid), JSON.stringify([session, ...sessions].slice(0, 200)));
}
