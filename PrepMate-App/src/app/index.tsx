import { Redirect } from "expo-router";
import SplashScreen from "../screens/SplashScreen.js";
import useAppInit from "../hooks/useAppInit";

export default function Index() {
  const { route, problem, slow, retry } = useAppInit() as any;

  if (route === "Home") return <Redirect href={"/home" as any} />;
  if (route === "Welcome") return <Redirect href={"/welcome" as any} />;
  if (route === "Login") return <Redirect href={"/login" as any} />;
  if (route === "CompleteProfile") return <Redirect href={"/profile-setup" as any} />;

  return <SplashScreen showLoader={slow} problem={problem} onRetry={retry} />;
}
