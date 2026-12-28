import { analyzeResume as analyzeResumeThroughBackend } from "./ai";

// Backward-compatible service name; all AI traffic now uses the local Axios backend.
export async function analyzeResume(resumeId: string) {
  return analyzeResumeThroughBackend({ resumeId });
}
