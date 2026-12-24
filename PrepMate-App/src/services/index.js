import AsyncStorage from "@react-native-async-storage/async-storage";
import { auth } from "../../firebaseConfig";

const ONBOARDING_KEY = "interviewpilot.onboarding.complete";
const PROFILE_KEY = "prepmate.profile.v1";

export const loadTheme = async () => AsyncStorage.getItem("prepmate.theme.v1");
export const loadConfig = async () => ({ updateRequired: false, maintenance: false });

export const getToken = async () => {
  await auth.authStateReady();
  return auth.currentUser?.getIdToken() ?? null;
};

export const hasLoggedInBefore = async () =>
  (await AsyncStorage.getItem(ONBOARDING_KEY)) === "true";

export const refreshSession = async () => {
  const profile = await AsyncStorage.getItem(PROFILE_KEY);
  let profileComplete = false;
  if (profile) {
    try {
      profileComplete = Boolean(JSON.parse(profile)?.role?.trim());
    } catch {
      profileComplete = false;
    }
  }
  return { profileComplete };
};
