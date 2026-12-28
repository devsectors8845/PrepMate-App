import axios, { isAxiosError } from "axios";
import { auth } from "../../firebaseConfig";

const apiBaseUrl = (process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:5000/api").replace(/\/+$/, "");

export type PreparedAnalysis = {
  resume: Record<string, unknown>;
  job: { title: string; requiredSkills: string[]; preferredSkills: string[]; experienceRequirements: string[]; responsibilities: string[]; qualifications: string[]; keywords: string[]; seniority: string };
  match: { overall: number; technical: number; experience: number; education: number; keywordCoverage: number; matchingSkills: string[]; missingSkills: string[]; recommendations: string[]; roadmap: string[]; rubric: string };
  scoreIsEstimate: boolean;
};

export type InterviewQuestion = { id: string; question: string; category: string; difficulty: string; timeLimitSeconds: number };
export type InterviewResult = {
  overallScore: number;
  technicalScore: number;
  communicationScore: number;
  problemSolvingScore: number;
  completenessScore: number;
  summary: string;
  strongestAreas: string[];
  weakestAreas: string[];
  studyTopics: string[];
  roadmap: string[];
  nextDifficulty: string;
  rubricVersion?: string;
  answers: { questionId: string; candidateAnswer: string; score: number; explanation: string; positivePoints: string[]; missingConcepts: string[]; improvements: string[]; strongerAnswer: string }[];
  scoreIsEstimate: boolean;
};

type Method = "GET" | "POST" | "DELETE";

async function callApi<T>(method: Method, path: string, body?: unknown, timeout = 120_000): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new Error("Sign in to use AI preparation.");
  const request = (token: string) => axios.request<T>({
    method,
    url: `${apiBaseUrl}${path}`,
    data: body,
    timeout,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });

  try {
    const response = await request(await user.getIdToken());
    return response.data;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) {
      if (auth.currentUser?.uid !== user.uid) {
        throw new Error("Your sign-in changed. Sign in again, then retry.");
      }
      try {
        const refreshedResponse = await request(await user.getIdToken(true));
        return refreshedResponse.data;
      } catch (retryError) {
        if (isAxiosError(retryError)) {
          const detail = retryError.response?.data?.error?.message;
          if (typeof detail === "string" && detail) throw new Error(detail);
        }
        throw new Error("Your sign-in could not be refreshed. Sign out, sign in again, and retry.");
      }
    }
    if (isAxiosError(error)) {
      const detail = error.response?.data?.error?.message;
      if (typeof detail === "string" && detail) throw new Error(detail);
      if (error.code === "ECONNABORTED") throw new Error("The local AI backend took too long to respond. Check that it is running and try again.");
      if (!error.response) throw new Error(`Cannot reach the local AI backend at ${apiBaseUrl}. Check the API URL and that your phone and computer are on the same network.`);
    }
    throw error;
  }
}

export function analyzePreparation(input: { resumeId: string; jobId: string; allowGroq?: boolean }) {
  return callApi<PreparedAnalysis>("POST", "/match", input);
}

export function analyzeJobDescription(input: { resumeId: string; jobId: string; allowGroq?: boolean }) {
  return callApi<PreparedAnalysis>("POST", "/job/analyze", input);
}

export function analyzeResume(input: { resumeId: string; allowGroq?: boolean }) {
  return callApi<{ resume: PreparedAnalysis["resume"]; provider: string; model?: string; analyzedAt?: number; cached: boolean }>("POST", "/cv/analyze", input);
}

export function generateInterview(input: { role: string; type: string; difficulty: string; duration: string; questionCount: number; jobId?: string; allowGroq?: boolean }) {
  return callApi<{ sessionId: string; questions: InterviewQuestion[] }>("POST", "/interview/generate", input, 90_000);
}

export function evaluateInterview(input: { sessionId: string; answers: { questionId: string; answer: string; skipped: boolean }[]; allowGroq?: boolean }) {
  return callApi<InterviewResult>("POST", "/interview/evaluate", input, 120_000);
}

export function getInterview(sessionId: string) {
  return callApi<{ sessionId: string; status: string; questions: InterviewQuestion[]; result: InterviewResult | null; submittedAnswers: { questionId: string; answer: string; skipped: boolean }[] }>("POST", "/interview/get", { sessionId });
}

export type InterviewHistoryItem = { sessionId: string; status: string; createdAt: number; result: InterviewResult | null; settings: { role?: string; mode?: string; duration?: string } };

export function getInterviewHistory() {
  return callApi<{ history: Record<string, unknown>; interviews: InterviewHistoryItem[] }>("GET", "/interview/history");
}

export function transcribeInterviewAudio(input: { sessionId: string; questionId: string; audioBase64: string; mimeType: string; consent: true }) {
  return callApi<{ transcript: string }>("POST", "/voice/transcribe", input, 90_000);
}

export function deleteInterviewHistory() {
  return callApi<{ deleted: boolean }>("DELETE", "/interview/history");
}
