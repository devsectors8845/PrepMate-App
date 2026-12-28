import { safeBack } from "../navigation/safeBack";
import { useEffect, useState } from "react";
import type { ImageRef } from "expo-image";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { IntroFlow } from "../components/IntroFlow";
import { preloadOnboardingImages } from "../components/onboardingImages";

const steps = [
  {
    title: "AI-Powered Interview Practice",
    description: "Get personalized questions for your target role.",
    image: require("../../assets/images/onboarding-robot.png"),
  },
  {
    title: "Get Detailed Feedback",
    description: "Know your strengths and the areas where you can improve.",
    image: require("../../assets/images/onboarding-feedback.png"),
  },
  {
    title: "Boost Your Career",
    description: "Prepare for your next interview and build confidence with every practice.",
    image: require("../../assets/images/onboarding-rocket.png"),
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [images, setImages] = useState<ImageRef[] | null>(null);

  useEffect(() => {
    void preloadOnboardingImages().then(setImages);
  }, []);
  const finish = async () => {
    await AsyncStorage.setItem("interviewpilot.onboarding.complete", "true").catch(() => undefined);
    router.replace("/signup" as any);
  };
  return (
    <IntroFlow
      {...steps[step]}
      image={images?.[step] ?? steps[step].image}
      step={step + 1}
      buttonLabel={step === steps.length - 1 ? "Get Started" : "Next"}
      onNext={() => { if (step === steps.length - 1) void finish(); else setStep(step + 1); }}
      onSkip={() => { void finish(); }}
      onBack={() => { if (step > 0) setStep(step - 1); else safeBack("/welcome"); }}
    />
  );
}
